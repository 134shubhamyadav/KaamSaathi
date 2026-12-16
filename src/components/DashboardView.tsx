import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Mic,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import {
  computeDashboardMetrics,
  computeKaamScore,
  computeSevenDayForecast,
  filterTransactionsByDays,
  formatINR,
} from "../lib/financeEngine";
import { CATEGORY_LABELS, UI_COPY } from "../lib/i18n";
import { EASE_OUT_EXPO, STAGGER_CONTAINER, STAGGER_ITEM } from "../lib/motion";
import { AnimatedNumber, SegmentedControl, VoiceWaveform } from "./MotionPrimitives";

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
        label: new Date(`${item.date}T00:00:00`).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
        }),
      }));
  }, [transactions, dateRangeDays]);

  const filteredLedger = useMemo(() => {
    const periodTxns = filterTransactionsByDays(transactions, dateRangeDays);
    const q = searchQuery.trim().toLowerCase();
    return periodTxns
      .filter((t) => (typeFilter === "all" ? true : t.type === typeFilter))
      .filter((t) =>
        q
          ? t.description.toLowerCase().includes(q) ||
            t.platform.toLowerCase().includes(q) ||
            CATEGORY_LABELS[t.category].toLowerCase().includes(q)
          : true
      )
      .slice(0, 12);
  }, [transactions, dateRangeDays, searchQuery, typeFilter]);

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

  return (
    <div className="space-y-6">
      {/* Split Command Hero (Hiregram-inspired asymmetric studio layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-medium text-slate-700">{activeProfile.name}</span>
              <span aria-hidden="true">·</span>
              <span>{activeProfile.city}</span>
              <span aria-hidden="true">·</span>
              <span>{activeProfile.platforms.join(", ")}</span>
              {activeProfile.isSyntheticDemo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#0D9488] font-medium">{copy.dashboard.syntheticBadge}</span>
                </>
              )}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-2 tracking-tight text-balance">
              Your Work. Your Money. Your Safety Net.
            </h2>
            <p className="text-sm text-slate-600 mt-2 max-w-xl leading-relaxed">
              {forecast.shortfallDaysCount > 0
                ? `${forecast.shortfallDaysCount} tight cash-flow day(s) ahead next week. Keep daily spend within your Safe-to-Spend cap.`
                : `Steady cash trajectory over the next 7 days, closing near ${formatINR(forecast.projectedEndBalance)} across ${activeProfile.platforms.length} platforms.`}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setActiveRoute("assistant")}
                className="px-4 py-2.5 text-xs font-semibold rounded-xl bg-[#002E6E] text-white hover:bg-[#0B1F42] active:scale-[0.98] transition-all flex items-center gap-2 whitespace-nowrap"
              >
                <Mic className="w-3.5 h-3.5 text-[#00BAF2]" />
                <span>Ask Voice AI</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveRoute("statements")}
                className="px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 active:scale-[0.98] transition-all whitespace-nowrap"
              >
                Upload Payouts
              </button>
            </div>

            <SegmentedControl<7 | 30 | 90>
              layoutId="dash-range-pill"
              value={dateRangeDays}
              onChange={setDateRangeDays}
              options={[
                { value: 7, label: "7 Days" },
                { value: 30, label: "30 Days" },
                { value: 90, label: "90 Days" },
              ]}
            />
          </div>
        </div>

        {/* Right Interactive AI Pulse & Safe-to-Spend Studio Card */}
        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
          className="lg:col-span-5 bg-[#061329] text-white border border-[#0B1F42] rounded-2xl p-6 flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-[#00BAF2]">{copy.dashboard.safeToSpend}</div>
              <div className="mt-1.5 font-mono text-3xl font-bold tabular-nums">
                <AnimatedNumber value={metrics.safeToSpendToday} formatter={(v) => formatINR(v)} />
              </div>
              <div className="mt-1 text-xs text-slate-300 tabular-nums">
                Reserved {formatINR(metrics.upcoming7DayObligations)} for EMI & rent
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveRoute("kaamscore")}
              className="text-right group shrink-0"
            >
              <div className="text-[11px] text-slate-400 group-hover:text-slate-200 transition-colors">
                {copy.dashboard.kaamScore}
              </div>
              <div className="font-mono text-2xl font-bold text-white tabular-nums">
                {kaamScore.status === "ready" ? (
                  <AnimatedNumber value={kaamScore.totalScore} formatter={(v) => String(Math.round(v))} />
                ) : (
                  "—"
                )}
                <span className="text-xs font-normal text-slate-400">/1000</span>
              </div>
              <div className="text-[11px] font-semibold text-[#00BAF2]">{kaamScore.tier}</div>
            </button>
          </div>

          <div className="mt-4 w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: Math.min(1, kaamScore.totalScore / 1000) }}
              transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
              className="w-full h-full origin-left bg-[#00BAF2] rounded-full"
            />
          </div>

          <button
            type="button"
            onClick={() => setActiveRoute("assistant")}
            className="mt-5 w-full p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between gap-3 transition-colors text-left"
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white">KaamSaathi Voice Coach</div>
              <div className="text-[11px] text-slate-300 truncate">
                Tap to speak in English, हिन्दी, or मराठी
              </div>
            </div>
            <VoiceWaveform active={true} mode="listening" barCount={10} />
          </button>
        </motion.div>
      </div>

      {/* 4-Column Bento KPI Strip */}
      <motion.div
        variants={STAGGER_CONTAINER}
        initial="initial"
        animate="animate"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <motion.div
          variants={STAGGER_ITEM}
          whileHover={{ y: -2 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
          className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-5 transition-colors"
        >
          <div className="text-xs font-medium text-slate-500">{copy.dashboard.earnings}</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            <AnimatedNumber value={metrics.totalEarnings} formatter={(v) => formatINR(v)} />
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            {metrics.activeWorkDays} active workdays · Avg {formatINR(metrics.dailyAverageEarnings)}/day
          </div>
        </motion.div>

        <motion.div
          variants={STAGGER_ITEM}
          whileHover={{ y: -2 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
          className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-5 transition-colors"
        >
          <div className="text-xs font-medium text-slate-500">{copy.dashboard.expenses}</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            <AnimatedNumber value={metrics.totalExpenses} formatter={(v) => formatINR(v)} />
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            {metrics.expenseRatioPct}% of gross payouts · Avg {formatINR(metrics.dailyAverageExpenses)}/day
          </div>
        </motion.div>

        <motion.div
          variants={STAGGER_ITEM}
          whileHover={{ y: -2 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
          className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-5 transition-colors"
        >
          <div className="text-xs font-medium text-slate-500">{copy.dashboard.surplus}</div>
          <div
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              metrics.netSurplus >= 0 ? "text-emerald-700" : "text-rose-700"
            }`}
          >
            <AnimatedNumber value={metrics.netSurplus} formatter={(v) => formatINR(v)} />
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            Liquid balance now: {formatINR(activeProfile.currentBalance)}
          </div>
        </motion.div>

        <motion.div
          variants={STAGGER_ITEM}
          whileHover={{ y: -2 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
          className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-5 transition-colors flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">{copy.dashboard.emergencyFund}</span>
              <span className="text-xs font-semibold text-[#0D9488]">
                {metrics.emergencyRunwayDays}d runway
              </span>
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              <AnimatedNumber value={activeProfile.emergencySavings} formatter={(v) => formatINR(v)} />
            </div>
          </div>
          <div className="mt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveRoute("savings")}
              className="text-xs font-semibold text-[#002E6E] hover:underline"
            >
              Add buffer →
            </button>
            <button
              type="button"
              onClick={() => setActiveRoute("emergency")}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Simulate →
            </button>
          </div>
        </motion.div>
      </motion.div>

      {/* 7-Day Outlook Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-slate-500">Next 7 Days Outlook</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span
              className={`font-semibold ${
                forecast.shortfallDaysCount > 0 ? "text-amber-700" : "text-emerald-700"
              }`}
            >
              {forecast.shortfallDaysCount > 0
                ? `${forecast.shortfallDaysCount} tight day(s)`
                : "On track"}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-slate-500">Confidence: {forecast.confidence}</span>
          </div>
          <div className="mt-1 text-sm text-slate-700 tabular-nums">
            Expected earnings{" "}
            <span className="font-mono font-bold text-slate-900">
              {formatINR(forecast.totalExpectedEarnings)}
            </span>{" "}
            · Projected Day-7 balance{" "}
            <span className="font-mono font-bold text-slate-900">
              {formatINR(forecast.projectedEndBalance)}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveRoute("forecast")}
          className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#002E6E] whitespace-nowrap self-start sm:self-auto"
        >
          Adjust workdays & scenarios →
        </button>
      </div>

      {/* Main Chart + AI Financial Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Income vs Expenses Trend Chart */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-base text-slate-900">
                Daily Earnings vs Expenses
              </h3>
              <p className="text-xs text-slate-500">
                Last {dateRangeDays} days cash-flow rhythm across {activeProfile.platforms.join(" & ")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveRoute("analytics")}
              className="text-xs font-semibold text-[#002E6E] hover:underline whitespace-nowrap"
            >
              Deep analytics →
            </button>
          </div>

          <div className="flex-1 min-h-[260px]">
            {chartData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
                <TrendingUp className="w-8 h-8 text-slate-300 mb-2" />
                <p className="text-sm font-medium text-slate-700">No transactions in this period</p>
                <p className="text-xs mt-1">Upload a payout statement or switch date window.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="earnGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00BAF2" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#00BAF2" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "#64748B" }}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={22}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748B" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `₹${v}`}
                  />
                  <Tooltip
                    formatter={(val, name) => [
                      formatINR(Number(val ?? 0)),
                      name === "earnings" ? "Earnings" : "Expenses",
                    ]}
                    contentStyle={{
                      borderRadius: "10px",
                      border: "1px solid #E2E8F0",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="earnings"
                    stroke="#00BAF2"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#earnGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="expenses"
                    stroke="#D97706"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#expGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* AI Financial Insights */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#00BAF2]" />
              <h3 className="font-display font-semibold text-base text-slate-900">
                {copy.dashboard.aiInsights}
              </h3>
            </div>
            <button
              type="button"
              onClick={fetchInsights}
              disabled={insightsLoading}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors disabled:opacity-50"
              title="Refresh AI Insights"
            >
              <RefreshCw className={`w-4 h-4 ${insightsLoading ? "animate-spin" : ""}`} />
            </button>
          </div>

          <div className="flex-1 space-y-3">
            {insightsLoading && (
              <div className="space-y-3">
                <div className="h-4 bg-slate-100 rounded animate-pulse w-3/4" />
                <div className="h-20 bg-slate-100 rounded-lg animate-pulse" />
                <div className="h-20 bg-slate-100 rounded-lg animate-pulse" />
              </div>
            )}

            {!insightsLoading && aiInsights && (
              <>
                <p className="text-xs font-medium text-slate-700 leading-relaxed">
                  {aiInsights.headline}
                </p>
                <div className="divide-y divide-slate-100">
                  {aiInsights.insights.map((item, idx) => (
                    <div key={idx} className="py-3 first:pt-1 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">{item.title}</span>
                        <span
                          className={`text-[11px] font-medium ${
                            item.priority === "high"
                              ? "text-amber-700"
                              : item.priority === "positive"
                              ? "text-emerald-700"
                              : "text-slate-500"
                          }`}
                        >
                          {item.priority === "high"
                            ? "Priority"
                            : item.priority === "positive"
                            ? "Strength"
                            : "Action"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">{item.detail}</p>
                    </div>
                  ))}
                </div>
                <div className="pt-2 text-[11px] text-slate-400">
                  Model: {aiInsights.providerUsed} · {aiInsights.modelUsed}
                </div>
              </>
            )}

            {!insightsLoading && !aiInsights && (
              <div className="space-y-3">
                {insightsError ? (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                    <div>
                      <div className="font-semibold">AI provider error</div>
                      <div className="mt-0.5">{insightsError}</div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    No external AI API key is active yet—showing deterministic insights computed from your ledger:
                  </p>
                )}
                <div className="divide-y divide-slate-100">
                  <div className="py-2.5">
                    <div className="text-xs font-semibold text-slate-900">Safe Daily Spending Cap</div>
                    <p className="mt-1 text-xs text-slate-600">
                      Keep personal discretionary spend under {formatINR(Math.round(metrics.safeToSpendToday / 4))}/day to protect your {formatINR(metrics.upcoming7DayObligations)} upcoming obligations.
                    </p>
                  </div>
                  <div className="py-2.5">
                    <div className="text-xs font-semibold text-slate-900">KaamScore Lever</div>
                    <p className="mt-1 text-xs text-slate-600">{kaamScore.recommendations[0]}</p>
                  </div>
                  <div className="py-2.5">
                    <div className="text-xs font-semibold text-slate-900">7-Day Cash Cushion</div>
                    <p className="mt-1 text-xs text-slate-600">
                      {forecast.shortfallDaysCount > 0
                        ? `Watch out: ${forecast.shortfallDaysCount} day(s) next week dip below ₹1,500 buffer.`
                        : `Your projected balance stays healthy through next week at ${formatINR(forecast.projectedEndBalance)}.`}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setActiveRoute("assistant")}
            className="mt-4 w-full py-2.5 px-4 rounded-lg border border-slate-200 text-xs font-semibold text-[#002E6E] hover:bg-slate-50 transition-colors"
          >
            Ask KaamSaathi AI in EN / हिंदी / मराठी
          </button>
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h3 className="font-display font-semibold text-base text-slate-900">
            {copy.dashboard.recentTransactions}
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search platform or note..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00BAF2]/40 w-48"
              />
            </div>
            <SegmentedControl<"all" | "credit" | "debit">
              layoutId="dash-type-pill"
              value={typeFilter}
              onChange={setTypeFilter}
              buttonClassName="px-2.5 py-1 capitalize"
              options={[
                { value: "all", label: "All" },
                { value: "credit", label: "Credit" },
                { value: "debit", label: "Debit" },
              ]}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-medium text-slate-500">
                <th className="py-2.5 pr-4">Date</th>
                <th className="py-2.5 pr-4">Description</th>
                <th className="py-2.5 pr-4">Platform</th>
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredLedger.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No matching transactions found for this filter.
                  </td>
                </tr>
              ) : (
                filteredLedger.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 pr-4 font-mono text-slate-500 whitespace-nowrap tabular-nums">
                      {tx.date}
                    </td>
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      <div className="flex items-center gap-2">
                        {tx.type === "credit" ? (
                          <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <span className="truncate max-w-[240px]">{tx.description}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-600 whitespace-nowrap">{tx.platform}</td>
                    <td className="py-3 pr-4 text-slate-500 whitespace-nowrap">
                      {CATEGORY_LABELS[tx.category]}
                    </td>
                    <td
                      className={`py-3 text-right font-mono font-semibold whitespace-nowrap tabular-nums ${
                        tx.type === "credit" ? "text-emerald-700" : "text-slate-900"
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
  );
};
