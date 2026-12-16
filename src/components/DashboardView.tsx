import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  FileUp,
  Mic,
  PiggyBank,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import {
  computeDashboardMetrics,
  computeKaamScore,
  computeSevenDayForecast,
  filterTransactionsByDays,
  formatINR,
} from "../lib/financeEngine";
import {
  UI_COPY,
  getCategoryLabel,
  getConfidenceLabel,
  getOccupationLabel,
  getTierLabel,
} from "../lib/i18n";
import { EASE_OUT_EXPO, STAGGER_CONTAINER, STAGGER_ITEM } from "../lib/motion";
import { AnimatedNumber, SegmentedControl, VoiceWaveform } from "./MotionPrimitives";
import { WorkerAvatar } from "./AppShell";

interface AiInsightItem {
  title: string;
  detail: string;
  priority: "high" | "medium" | "positive";
}

interface AiInsightResponse {
  headline: string;
  insights: AiInsightItem[];
  providerUsed: string;
  modelUsed: string;
}

export const DashboardView: React.FC = () => {
  const {
    activeProfile,
    transactions,
    language,
    setActiveRoute,
    aiProvider,
    aiModel,
    enableFallback,
    availableProviders,
  } = useWorkspace();

  const copy = UI_COPY[language];
  const d = copy.dashboard;
  const locale = language === "hi" ? "hi-IN" : language === "mr" ? "mr-IN" : "en-IN";

  const [dateRangeDays, setDateRangeDays] = useState<7 | 30 | 90>(30);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "credit" | "debit">("all");

  const [aiInsights, setAiInsights] = useState<AiInsightResponse | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState<string | null>(null);

  const metrics = useMemo(
    () => computeDashboardMetrics(activeProfile, transactions, dateRangeDays),
    [activeProfile, transactions, dateRangeDays]
  );

  const kaamScore = useMemo(
    () => computeKaamScore(activeProfile, transactions),
    [activeProfile, transactions]
  );

  const forecast = useMemo(
    () =>
      computeSevenDayForecast(activeProfile, transactions, {
        expectedWorkDays: 6,
        demandMultiplier: 1,
        extraPlannedExpense: 0,
      }),
    [activeProfile, transactions]
  );

  // Build daily chart series
  const chartData = useMemo(() => {
    const filtered = filterTransactionsByDays(transactions, dateRangeDays);
    const dayMap = new Map<string, { date: string; earnings: number; expenses: number }>();

    for (const t of filtered) {
      const existing = dayMap.get(t.date) ?? { date: t.date, earnings: 0, expenses: 0 };
      if (t.type === "credit") existing.earnings += t.amount;
      else if (t.category !== "savings_transfer") existing.expenses += t.amount;
      dayMap.set(t.date, existing);
    }

    return Array.from(dayMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((item) => ({
        ...item,
        label: new Date(`${item.date}T00:00:00`).toLocaleDateString(locale, {
          day: "numeric",
          month: "short",
        }),
      }));
  }, [transactions, dateRangeDays, locale]);

  const filteredLedger = useMemo(() => {
    const periodTxns = filterTransactionsByDays(transactions, dateRangeDays);
    const q = searchQuery.trim().toLowerCase();
    return periodTxns
      .filter((t) => (typeFilter === "all" ? true : t.type === typeFilter))
      .filter((t) =>
        q
          ? t.description.toLowerCase().includes(q) ||
            t.platform.toLowerCase().includes(q) ||
            getCategoryLabel(t.category, language).toLowerCase().includes(q)
          : true
      )
      .slice(0, 12);
  }, [transactions, dateRangeDays, searchQuery, typeFilter, language]);

  const hasAnyAiProvider = availableProviders.some((p) => p.available);

  const fetchInsights = async () => {
    setInsightsLoading(true);
    setInsightsError(null);
    try {
      const res = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: aiProvider,
          model: aiModel || undefined,
          enableFallback,
          language,
          financialContext: {
            workerName: activeProfile.name,
            city: activeProfile.city,
            occupation: activeProfile.occupation,
            platforms: activeProfile.platforms,
            periodDays: dateRangeDays,
            totalEarningsINR: metrics.totalEarnings,
            totalExpensesINR: metrics.totalExpenses,
            netSurplusINR: metrics.netSurplus,
            safeToSpendTodayINR: metrics.safeToSpendToday,
            emergencySavingsINR: activeProfile.emergencySavings,
            emergencyRunwayDays: metrics.emergencyRunwayDays,
            existingMonthlyEmiINR: activeProfile.existingMonthlyEmi,
            kaamScore: kaamScore.totalScore,
            kaamScoreTier: kaamScore.tier,
            next7DaysExpectedEarningsINR: forecast.totalExpectedEarnings,
            next7DaysShortfallRiskCount: forecast.shortfallDaysCount,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Unable to fetch AI insights.");
      }
      setAiInsights(data as AiInsightResponse);
    } catch (err) {
      setInsightsError(err instanceof Error ? err.message : "AI service unavailable.");
      setAiInsights(null);
    } finally {
      setInsightsLoading(false);
    }
  };

  useEffect(() => {
    if (hasAnyAiProvider) {
      fetchInsights();
    } else {
      setAiInsights(null);
      setInsightsError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProfile.id, dateRangeDays, language, hasAnyAiProvider]);

  const firstName = activeProfile.name.split(" ")[0];
  const dayCap = formatINR(Math.round(metrics.safeToSpendToday / 4));
  const obligationsAmt = formatINR(metrics.upcoming7DayObligations);

  return (
    <div className="space-y-6">
      {/* Editorial Top Header + Quick Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-2">
        <div className="flex items-start gap-3.5">
          <WorkerAvatar
            name={activeProfile.name}
            avatarUrl={activeProfile.avatarUrl}
            sizeClass="w-12 h-12"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#667085]">
              <span className="font-semibold text-[#071B35]">
                {getOccupationLabel(activeProfile.occupation, language)}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeProfile.city}</span>
              <span aria-hidden="true">·</span>
              <span>{activeProfile.platforms.join(" · ")}</span>
              {activeProfile.isSyntheticDemo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#14B8A6] font-semibold">{d.syntheticBadge}</span>
                </>
              )}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#071B35] mt-1 tracking-tight">
              {d.welcomePrefix} {firstName}.
            </h2>
            <p className="text-xs sm:text-sm text-[#667085] mt-0.5 max-w-2xl">
              {forecast.shortfallDaysCount > 0
                ? `${forecast.shortfallDaysCount} ${d.shortfallSummary}`
                : `${d.steadySummaryPrefix} ${formatINR(forecast.projectedEndBalance)} ${d.steadySummaryMid} ${metrics.activeWorkDays} ${d.steadySummarySuffix}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl<7 | 30 | 90>
            layoutId="dash-range-pill"
            value={dateRangeDays}
            onChange={setDateRangeDays}
            options={[
              { value: 7, label: language === "en" ? "7D" : language === "hi" ? "7 दिन" : "7 दि" },
              { value: 30, label: language === "en" ? "30D" : language === "hi" ? "30 दिन" : "30 दि" },
              { value: 90, label: language === "en" ? "90D" : language === "hi" ? "90 दिन" : "90 दि" },
            ]}
          />
          <button
            type="button"
            onClick={() => setActiveRoute("assistant")}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#071B35] text-white hover:bg-[#102844] active:scale-[0.98] transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5 text-[#00BAF2]" />
            <span>{d.askVoiceAi}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveRoute("statements")}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-[#E7ECF2] bg-white text-[#071B35] hover:bg-[#F9FAFC] transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <FileUp className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>{d.uploadPayouts}</span>
          </button>
        </div>
      </div>

      {/* Moniqo Centerpiece Split: Primary Cash-Flow Canvas (8 cols) + Midnight Navy Intelligence Rail (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Editorial Cash-Flow Hero Card + Annotated Chart */}
        <div className="lg:col-span-8 ks-card-elevated bg-white p-6 sm:p-7 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E7ECF2]">
            <div className="flex flex-wrap items-baseline gap-6 sm:gap-9">
              <div>
                <div className="text-xs font-medium text-[#667085]">{d.surplus}</div>
                <div
                  className={`mt-1 font-mono text-3xl sm:text-4xl font-bold tabular-nums ${
                    metrics.netSurplus >= 0 ? "text-[#071B35]" : "text-[#EF4444]"
                  }`}
                >
                  <AnimatedNumber value={metrics.netSurplus} formatter={(v) => formatINR(v)} />
                </div>
                <div className="mt-1 text-xs text-[#667085] tabular-nums">
                  {d.liquidBalanceLabel}{" "}
                  <span className="font-semibold text-[#071B35]">
                    {formatINR(activeProfile.currentBalance)}
                  </span>
                </div>
              </div>

              <div className="h-10 w-px bg-[#E7ECF2] hidden sm:block self-center" aria-hidden="true" />

              <div>
                <div className="text-xs font-medium text-[#667085]">{d.earnings}</div>
                <div className="mt-1 font-mono text-xl font-bold text-[#16A34A] tabular-nums">
                  <AnimatedNumber value={metrics.totalEarnings} formatter={(v) => formatINR(v)} />
                </div>
                <div className="mt-0.5 text-[11px] text-[#667085] tabular-nums">
                  {metrics.activeWorkDays} {d.shiftsSuffix}
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-[#667085]">{d.expenses}</div>
                <div className="mt-1 font-mono text-xl font-bold text-[#071B35] tabular-nums">
                  <AnimatedNumber value={metrics.totalExpenses} formatter={(v) => formatINR(v)} />
                </div>
                <div className="mt-0.5 text-[11px] text-[#667085] tabular-nums">
                  {metrics.expenseRatioPct}
                  {d.payoutPctSuffix}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 self-start">
              <div className="hidden sm:flex items-center gap-3 text-[11px] font-medium">
                <span className="inline-flex items-center gap-1.5 text-[#071B35]">
                  <span className="w-2 h-2 rounded-full bg-[#00BAF2]" />
                  {d.earnings}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#667085]">
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
                  {d.expenses}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveRoute("analytics")}
                className="text-xs font-semibold text-[#2563EB] hover:text-[#071B35] whitespace-nowrap cursor-pointer"
              >
                {d.deepAnalytics}
              </button>
            </div>
          </div>

          <div className="pt-5 flex-1 min-h-[275px]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-sm text-[#071B35]">{d.chartTitle}</h3>
              <span className="text-[11px] text-[#667085]">
                {d.chartSubtitlePrefix} {dateRangeDays} {d.chartSubtitleMid}{" "}
                {activeProfile.platforms.join(" & ")}
              </span>
            </div>
            {chartData.length === 0 ? (
              <div className="h-[255px] flex flex-col items-center justify-center text-center p-6 text-[#667085]">
                <TrendingUp className="w-8 h-8 text-slate-300 mb-2" />
                <p className="text-sm font-semibold text-[#071B35]">{d.noTxnsTitle}</p>
                <p className="text-xs mt-1">{d.noTxnsDesc}</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={chartData} margin={{ top: 12, right: 12, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="ksEarnGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00BAF2" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#00BAF2" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="ksExpGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7ECF2" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "#667085" }}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={22}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#667085" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `₹${v}`}
                  />
                  <Tooltip
                    formatter={(val, name) => [
                      formatINR(Number(val ?? 0)),
                      name === "earnings" ? d.earnings : d.expenses,
                    ]}
                    contentStyle={{
                      backgroundColor: "#071B35",
                      borderRadius: "12px",
                      border: "1px solid rgba(255,255,255,0.14)",
                      color: "#F8FAFC",
                      fontSize: "12px",
                      boxShadow: "0 12px 28px rgba(7,27,53,0.28)",
                    }}
                    itemStyle={{ color: "#F8FAFC" }}
                    labelStyle={{ color: "#94A3B8", marginBottom: "4px" }}
                  />
                  {metrics.dailyAverageEarnings > 0 && (
                    <ReferenceLine
                      y={metrics.dailyAverageEarnings}
                      stroke="#2563EB"
                      strokeDasharray="4 4"
                      strokeOpacity={0.55}
                      label={{
                        value: `${formatINR(metrics.dailyAverageEarnings)}${d.daySuffix}`,
                        position: "insideTopRight",
                        fill: "#2563EB",
                        fontSize: 10,
                        fontWeight: 600,
                      }}
                    />
                  )}
                  <Area
                    type="monotone"
                    dataKey="earnings"
                    stroke="#00BAF2"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#ksEarnGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="expenses"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#ksExpGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Right: Midnight Navy Intelligence Rail (Safe-to-Spend + KaamScore + Emergency Shield + Voice Coach) */}
        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
          className="lg:col-span-4 ks-dark-panel rounded-2xl p-6 flex flex-col justify-between shadow-[0_24px_56px_-18px_rgba(7,27,53,0.44)]"
        >
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#00BAF2]">
                  {d.safeToSpend}
                </div>
                <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-white">
                  <AnimatedNumber value={metrics.safeToSpendToday} formatter={(v) => formatINR(v)} />
                </div>
                <div className="mt-1 text-xs text-slate-300 tabular-nums">
                  {d.protectedLabel} {obligationsAmt}
                </div>
              </div>
              <Wallet className="w-5 h-5 text-[#00BAF2] shrink-0 mt-1" aria-hidden="true" />
            </div>

            {/* KaamScore Progress Block */}
            <button
              type="button"
              onClick={() => setActiveRoute("kaamscore")}
              className="w-full p-4 rounded-xl bg-white/6 hover:bg-white/10 border border-white/10 transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">{d.kaamScore}</span>
                <span className="font-semibold text-[#14B8A6]">
                  {getTierLabel(kaamScore.tier, language)}
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="font-mono text-2xl font-bold text-white tabular-nums">
                  {kaamScore.status === "ready" ? (
                    <AnimatedNumber
                      value={kaamScore.totalScore}
                      formatter={(v) => String(Math.round(v))}
                    />
                  ) : (
                    "—"
                  )}
                  <span className="text-xs font-normal text-slate-400"> / 1000</span>
                </span>
                <span className="text-[11px] font-mono text-slate-300 tabular-nums">
                  {Math.round((kaamScore.totalScore / 1000) * 100)}%
                </span>
              </div>
              <div className="mt-2.5 w-full h-2 bg-white/10 rounded-full overflow-hidden">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: Math.min(1, kaamScore.totalScore / 1000) }}
                  transition={{ duration: 0.65, ease: EASE_OUT_EXPO }}
                  className="w-full h-full origin-left bg-gradient-to-r from-[#2563EB] via-[#00BAF2] to-[#14B8A6] rounded-full"
                />
              </div>
            </button>

            {/* Emergency Buffer Compact Readout */}
            <div className="flex items-center justify-between px-1 text-xs">
              <div>
                <div className="text-slate-400">{d.emergencyFund}</div>
                <div className="font-mono text-base font-bold text-white tabular-nums mt-0.5">
                  <AnimatedNumber
                    value={activeProfile.emergencySavings}
                    formatter={(v) => formatINR(v)}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveRoute("savings")}
                className="text-right text-xs font-semibold text-[#14B8A6] hover:underline cursor-pointer"
              >
                {metrics.emergencyRunwayDays} {d.runwayTopUp}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveRoute("assistant")}
            className="mt-5 w-full p-3.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 flex items-center justify-between gap-3 transition-colors text-left cursor-pointer"
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white">{d.voiceCoachTitle}</div>
              <div className="text-[11px] text-slate-300 truncate">{d.voiceCoachSubtitle}</div>
            </div>
            <VoiceWaveform active={true} mode="listening" barCount={10} />
          </button>
        </motion.div>
      </div>

      {/* 7-Day Outlook Bar + 3 Daily Telemetry Benchmarks */}
      <motion.div
        variants={STAGGER_CONTAINER}
        initial="initial"
        animate="animate"
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
      >
        <motion.div
          variants={STAGGER_ITEM}
          className="lg:col-span-6 ks-card p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs flex-wrap">
              <span className="font-semibold text-[#071B35]">{d.next7Radar}</span>
              <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
              <span
                className={`font-semibold ${
                  forecast.shortfallDaysCount > 0 ? "text-[#F59E0B]" : "text-[#16A34A]"
                }`}
              >
                {forecast.shortfallDaysCount > 0
                  ? `${forecast.shortfallDaysCount} ${d.tightDays}`
                  : d.healthyRunway}
              </span>
            </div>
            <div className="text-xs sm:text-sm text-[#667085] tabular-nums">
              {d.expectedEarnings}{" "}
              <span className="font-mono font-bold text-[#071B35]">
                {formatINR(forecast.totalExpectedEarnings)}
              </span>{" "}
              · {d.projectedDay7}{" "}
              <span className="font-mono font-bold text-[#14B8A6]">
                {formatINR(forecast.projectedEndBalance)}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveRoute("forecast")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E7ECF2] hover:bg-[#F5F7FB] text-xs font-semibold text-[#071B35] whitespace-nowrap self-start sm:self-center cursor-pointer"
          >
            <span>{d.adjustWorkdays}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#00BAF2]" />
          </button>
        </motion.div>

        <motion.div variants={STAGGER_ITEM} className="lg:col-span-3 ks-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>{d.earnings} / {d.daySuffix.replace("/", "")}</span>
            <TrendingUp className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
          </div>
          <div className="mt-1.5 font-mono text-xl font-bold text-[#071B35] tabular-nums">
            {formatINR(metrics.dailyAverageEarnings)}
          </div>
          <div className="text-[11px] text-[#667085] mt-0.5 tabular-nums">
            {metrics.activeWorkDays} {d.shiftsSuffix}
          </div>
        </motion.div>

        <motion.div variants={STAGGER_ITEM} className="lg:col-span-3 ks-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>{d.confidenceLabel}</span>
            <ShieldCheck className="w-4 h-4 text-[#14B8A6]" aria-hidden="true" />
          </div>
          <div className="mt-1.5 font-display text-lg font-bold text-[#071B35]">
            {getConfidenceLabel(forecast.confidence, language)}
          </div>
          <div className="text-[11px] text-[#667085] mt-0.5 tabular-nums">
            {formatINR(metrics.dailyAverageExpenses)}{d.daySuffix} {d.expenses.toLowerCase()}
          </div>
        </motion.div>
      </motion.div>

      {/* Quick Action Strip for Safety Net Modules */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setActiveRoute("savings")}
          className="ks-card p-4 text-left hover:border-[#00BAF2] transition-colors flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#14B8A6]/12 text-[#14B8A6] flex items-center justify-center shrink-0">
              <PiggyBank className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#071B35] truncate">{d.quickSavingsTitle}</p>
              <p className="text-[11px] text-[#667085] truncate">{d.quickSavingsDesc}</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#667085] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => setActiveRoute("loans")}
          className="ks-card p-4 text-left hover:border-[#00BAF2] transition-colors flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#2563EB]/12 text-[#2563EB] flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#071B35] truncate">{d.quickLoansTitle}</p>
              <p className="text-[11px] text-[#667085] truncate">{d.quickLoansDesc}</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#667085] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => setActiveRoute("emergency")}
          className="ks-card p-4 text-left hover:border-[#00BAF2] transition-colors flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#F59E0B]/15 text-[#D97706] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#071B35] truncate">{d.quickEmergencyTitle}</p>
              <p className="text-[11px] text-[#667085] truncate">{d.quickEmergencyDesc}</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#667085] shrink-0" />
        </button>
      </div>

      {/* Balanced 5 / 7 Editorial Split: AI Financial Insights + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* AI Financial Insights (5 cols) */}
        <div className="lg:col-span-5 ks-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#00BAF2]" />
                <h3 className="font-display font-bold text-base text-[#071B35]">
                  {d.aiInsights}
                </h3>
              </div>
              <button
                type="button"
                onClick={fetchInsights}
                disabled={insightsLoading}
                aria-label="Refresh AI Insights"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#667085] hover:text-[#071B35] hover:bg-[#F5F7FB] transition-colors disabled:opacity-50 cursor-pointer"
                title="Refresh AI Insights"
              >
                <RefreshCw className={`w-4 h-4 ${insightsLoading ? "animate-spin" : ""}`} />
              </button>
            </div>

            <div className="space-y-3">
              {insightsLoading && (
                <div className="space-y-3">
                  <div className="h-4 bg-[#F5F7FB] rounded animate-pulse w-3/4" />
                  <div className="h-20 bg-[#F5F7FB] rounded-xl animate-pulse" />
                  <div className="h-20 bg-[#F5F7FB] rounded-xl animate-pulse" />
                </div>
              )}

              {!insightsLoading && aiInsights && (
                <>
                  <p className="text-xs font-semibold text-[#071B35] leading-relaxed">
                    {aiInsights.headline}
                  </p>
                  <div className="divide-y divide-[#E7ECF2]">
                    {aiInsights.insights.map((item, idx) => (
                      <div key={idx} className="py-3 first:pt-1 last:pb-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#071B35]">{item.title}</span>
                          <span
                            className={`text-[11px] font-semibold ${
                              item.priority === "high"
                                ? "text-[#F59E0B]"
                                : item.priority === "positive"
                                ? "text-[#14B8A6]"
                                : "text-[#667085]"
                            }`}
                          >
                            {item.priority === "high"
                              ? d.priorityBadge
                              : item.priority === "positive"
                              ? d.strengthBadge
                              : d.actionBadge}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#667085] leading-relaxed">{item.detail}</p>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 text-[11px] text-[#667085]">
                    {aiInsights.providerUsed} · {aiInsights.modelUsed}
                  </div>
                </>
              )}

              {!insightsLoading && !aiInsights && (
                <div className="space-y-3">
                  {insightsError ? (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#F59E0B]" />
                      <div>
                        <div className="font-semibold">AI</div>
                        <div className="mt-0.5">{insightsError}</div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#667085]">{d.deterministicLead}</p>
                  )}
                  <div className="divide-y divide-[#E7ECF2]">
                    <div className="py-2.5">
                      <div className="text-xs font-semibold text-[#071B35]">{d.safeCapTitle}</div>
                      <p className="mt-1 text-xs text-[#667085]">
                        {language === "hi"
                          ? `आगामी ${obligationsAmt} के किराये व EMI सुरक्षित रखने के लिए रोज़ाना व्यक्तिगत खर्च ${dayCap} से कम रखें।`
                          : language === "mr"
                          ? `पुढील ${obligationsAmt} भाडे आणि EMI सुरक्षित ठेवण्यासाठी दैनंदिन वैयक्तिक खर्च ${dayCap} च्या आत ठेवा.`
                          : `Keep personal discretionary spend under ${dayCap}/day to protect ${obligationsAmt} in upcoming obligations.`}
                      </p>
                    </div>
                    <div className="py-2.5">
                      <div className="text-xs font-semibold text-[#071B35]">
                        {d.kaamScoreLeverTitle}
                      </div>
                      <p className="mt-1 text-xs text-[#667085]">
                        {language === "hi"
                          ? `कामस्कोर ${kaamScore.totalScore}/1000 (${getTierLabel(kaamScore.tier, "hi")}) है। नियमित शिफ्ट व आपातकालीन बचत से स्कोर तेज़ी से बढ़ेगा।`
                          : language === "mr"
                          ? `कामस्कोअर ${kaamScore.totalScore}/1000 (${getTierLabel(kaamScore.tier, "mr")}) आहे. नियमित शिफ्ट आणि आपत्कालीन बचतीमुळे स्कोर वेगाने वाढेल.`
                          : kaamScore.recommendations[0]}
                      </p>
                    </div>
                    <div className="py-2.5">
                      <div className="text-xs font-semibold text-[#071B35]">{d.cashCushionTitle}</div>
                      <p className="mt-1 text-xs text-[#667085]">
                        {forecast.shortfallDaysCount > 0
                          ? language === "hi"
                            ? `सावधान: अगले हफ्ते ${forecast.shortfallDaysCount} दिन बैलेंस ₹1,500 बफ़र से नीचे जा सकता है।`
                            : language === "mr"
                            ? `सावधान: पुढच्या आठवड्यात ${forecast.shortfallDaysCount} दिवस बॅलन्स ₹1,500 बफरच्या खाली जाऊ शकतो.`
                            : `Watch out: ${forecast.shortfallDaysCount} day(s) next week dip below ₹1,500 buffer.`
                          : language === "hi"
                          ? `अगले हफ्ते के अंत तक संभावित बैलेंस ${formatINR(forecast.projectedEndBalance)} पर सुरक्षित रहेगा।`
                          : language === "mr"
                          ? `पुढच्या आठवड्याअखेरीस अंदाजित बॅलन्स ${formatINR(forecast.projectedEndBalance)} पातळीवर सुरक्षित राहील.`
                          : `Projected balance stays healthy through next week at ${formatINR(
                              forecast.projectedEndBalance
                            )}.`}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveRoute("assistant")}
            className="mt-5 w-full py-2.5 px-4 rounded-xl bg-[#F5F7FB] hover:bg-[#E7ECF2]/70 border border-[#E7ECF2] text-xs font-semibold text-[#071B35] transition-colors cursor-pointer"
          >
            {d.askAiBtn}
          </button>
        </div>

        {/* Recent Transactions Ledger (7 cols) */}
        <div className="lg:col-span-7 ks-card p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <h3 className="font-display font-bold text-base text-[#071B35]">
              {d.recentTransactions}
            </h3>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:flex-initial">
                <Search
                  className="w-3.5 h-3.5 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={d.searchPlaceholder}
                  aria-label={d.searchPlaceholder}
                  className="pl-8 pr-3 py-1.5 text-xs border border-[#E7ECF2] rounded-xl w-full sm:w-44"
                />
              </div>
              <SegmentedControl<"all" | "credit" | "debit">
                layoutId="dash-type-pill"
                value={typeFilter}
                onChange={setTypeFilter}
                buttonClassName="px-2.5 py-1"
                options={[
                  { value: "all", label: d.filterAll },
                  { value: "credit", label: d.filterCredit },
                  { value: "debit", label: d.filterDebit },
                ]}
              />
            </div>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E7ECF2] text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                  <th className="py-2.5 pr-3">{d.colDate}</th>
                  <th className="py-2.5 pr-3">{d.colDesc}</th>
                  <th className="py-2.5 pr-3">{d.colPlatform}</th>
                  <th className="py-2.5 pr-3">{d.colCategory}</th>
                  <th className="py-2.5 text-right">{d.colAmount}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7ECF2]/70 text-xs">
                {filteredLedger.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[#667085]">
                      {d.noMatchTxns}
                    </td>
                  </tr>
                ) : (
                  filteredLedger.slice(0, 8).map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#F5F7FB]/80 transition-colors">
                      <td className="py-3 pr-3 font-mono text-[#667085] whitespace-nowrap tabular-nums">
                        {tx.date}
                      </td>
                      <td className="py-3 pr-3 font-medium text-[#101828]">
                        <div className="flex items-center gap-2">
                          {tx.type === "credit" ? (
                            <ArrowDownLeft className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                          ) : (
                            <ArrowUpRight className="w-3.5 h-3.5 text-[#667085] shrink-0" />
                          )}
                          <span className="truncate max-w-[175px]">{tx.description}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-[#667085] whitespace-nowrap">{tx.platform}</td>
                      <td className="py-3 pr-3 text-[#667085] whitespace-nowrap">
                        {getCategoryLabel(tx.category, language)}
                      </td>
                      <td
                        className={`py-3 text-right font-mono font-semibold whitespace-nowrap tabular-nums ${
                          tx.type === "credit" ? "text-[#16A34A]" : "text-[#101828]"
                        }`}
                      >
                        {tx.type === "credit" ? "+" : "-"}
                        {formatINR(tx.amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
