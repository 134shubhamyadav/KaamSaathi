import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Layers, PieChart as PieIcon, TrendingUp, Wallet } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import {
  computeDashboardMetrics,
  filterTransactionsByDays,
  formatINR,
} from "../lib/financeEngine";
import { CATEGORY_COLORS, UI_COPY, getCategoryLabel } from "../lib/i18n";
import { EASE_OUT_EXPO, STAGGER_CONTAINER, STAGGER_ITEM } from "../lib/motion";
import type { TransactionCategory } from "../types/finance";
import { AnimatedNumber, SegmentedControl } from "./MotionPrimitives";

export const AnalyticsView: React.FC = () => {
  const { activeProfile, transactions, language } = useWorkspace();
  const copy = UI_COPY[language];
  const m = copy.modules;
  const d = copy.dashboard;
  const locale = language === "hi" ? "hi-IN" : language === "mr" ? "mr-IN" : "en-IN";

  const [granularity, setGranularity] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [windowDays, setWindowDays] = useState<30 | 90>(90);
  const [flowChartMode, setFlowChartMode] = useState<"area" | "bar">("area");

  const periodTxns = useMemo(
    () => filterTransactionsByDays(transactions, windowDays),
    [transactions, windowDays]
  );

  const periodMetrics = useMemo(
    () => computeDashboardMetrics(activeProfile, transactions, windowDays),
    [activeProfile, transactions, windowDays]
  );

  // 1. Income vs Expense time series by granularity
  const flowSeries = useMemo(() => {
    const buckets = new Map<
      string,
      { label: string; income: number; expense: number; savings: number; net: number }
    >();

    const sorted = [...periodTxns].sort((a, b) => a.date.localeCompare(b.date));
    for (const t of sorted) {
      let key = t.date;
      let label = new Date(`${t.date}T00:00:00`).toLocaleDateString(locale, {
        day: "numeric",
        month: "short",
      });

      if (granularity === "weekly") {
        const dt = new Date(`${t.date}T00:00:00`);
        const day = dt.getDay();
        const diff = dt.getDate() - day + (day === 0 ? -6 : 1);
        const monday = new Date(dt.setDate(diff));
        key = monday.toISOString().slice(0, 10);
        label = monday.toLocaleDateString(locale, { day: "numeric", month: "short" });
      } else if (granularity === "monthly") {
        key = t.date.slice(0, 7);
        label = new Date(`${key}-01T00:00:00`).toLocaleDateString(locale, {
          month: "short",
          year: "2-digit",
        });
      }

      const b = buckets.get(key) ?? { label, income: 0, expense: 0, savings: 0, net: 0 };
      if (t.type === "credit") b.income += t.amount;
      else if (t.category === "savings_transfer") b.savings += t.amount;
      else b.expense += t.amount;
      b.net = b.income - b.expense;
      buckets.set(key, b);
    }

    return Array.from(buckets.values());
  }, [periodTxns, granularity, locale]);

  const avgBucketIncome = useMemo(() => {
    if (flowSeries.length === 0) return 0;
    return Math.round(
      flowSeries.reduce((acc, item) => acc + item.income, 0) / flowSeries.length
    );
  }, [flowSeries]);

  // 2. Cumulative Savings Progression
  const savingsProgression = useMemo(() => {
    let cumSurplus = 0;
    let cumVault = 0;
    return flowSeries.map((b) => {
      cumSurplus += b.income - b.expense;
      cumVault += b.savings;
      return {
        label: b.label,
        cumulativeSurplus: cumSurplus,
        vaultDeposits: cumVault,
      };
    });
  }, [flowSeries]);

  // 3. Expense Category Breakdown + % share
  const expenseCategories = useMemo(() => {
    const map = new Map<TransactionCategory, number>();
    let total = 0;
    for (const t of periodTxns) {
      if (t.type === "debit" && t.category !== "savings_transfer") {
        map.set(t.category, (map.get(t.category) ?? 0) + t.amount);
        total += t.amount;
      }
    }
    return Array.from(map.entries())
      .map(([cat, value]) => ({
        category: cat,
        name: getCategoryLabel(cat, language),
        value,
        sharePct: total > 0 ? Math.round((value / total) * 100) : 0,
        color: CATEGORY_COLORS[cat],
      }))
      .sort((a, b) => b.value - a.value);
  }, [periodTxns, language]);

  const totalCategoryExpenses = useMemo(
    () => expenseCategories.reduce((acc, c) => acc + c.value, 0),
    [expenseCategories]
  );

  // 4. Platform-wise Earnings + share %
  const platformEarnings = useMemo(() => {
    const map = new Map<string, { earnings: number; shifts: number }>();
    let total = 0;
    for (const t of periodTxns) {
      if (t.type === "credit") {
        const cur = map.get(t.platform) ?? { earnings: 0, shifts: 0 };
        cur.earnings += t.amount;
        cur.shifts += 1;
        map.set(t.platform, cur);
        total += t.amount;
      }
    }
    return Array.from(map.entries())
      .map(([platform, data]) => ({
        platform,
        earnings: data.earnings,
        shifts: data.shifts,
        sharePct: total > 0 ? Math.round((data.earnings / total) * 100) : 0,
      }))
      .sort((a, b) => b.earnings - a.earnings);
  }, [periodTxns]);

  const darkTooltipStyle = {
    backgroundColor: "#071B35",
    borderRadius: "12px",
    border: "1px solid rgba(255,255,255,0.14)",
    color: "#F8FAFC",
    fontSize: "12px",
    boxShadow: "0 14px 32px rgba(7,27,53,0.3)",
  };

  const granularityLabel =
    granularity === "daily" ? m.daily : granularity === "weekly" ? m.weekly : m.monthly;

  const retentionRatePct =
    periodMetrics.totalEarnings > 0
      ? Math.max(0, Math.round((periodMetrics.netSurplus / periodMetrics.totalEarnings) * 100))
      : 0;

  const topPlatform = platformEarnings[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Header + Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[#071B35] tracking-tight">
            {m.analyticsTitle}
          </h2>
          <p className="text-xs text-[#667085] mt-1">{m.analyticsSub}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl<"daily" | "weekly" | "monthly">
            layoutId="analytics-granularity-pill"
            value={granularity}
            onChange={setGranularity}
            options={[
              { value: "daily", label: m.daily },
              { value: "weekly", label: m.weekly },
              { value: "monthly", label: m.monthly },
            ]}
          />

          <SegmentedControl<30 | 90>
            layoutId="analytics-window-pill"
            value={windowDays}
            onChange={setWindowDays}
            options={[
              { value: 30, label: language === "en" ? "30D" : language === "hi" ? "30 दिन" : "30 दि" },
              { value: 90, label: language === "en" ? "90D" : language === "hi" ? "90 दिन" : "90 दि" },
            ]}
          />
        </div>
      </div>

      {/* AdStuff-inspired Top KPI Summary Strip */}
      <motion.div
        variants={STAGGER_CONTAINER}
        initial="initial"
        animate="animate"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <motion.div variants={STAGGER_ITEM} className="ks-dark-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#00BAF2]">
            <span>{d.earnings}</span>
            <TrendingUp className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
            <AnimatedNumber value={periodMetrics.totalEarnings} formatter={(v) => formatINR(v)} />
          </div>
          <div className="mt-1.5 text-[11px] text-slate-300 tabular-nums">
            {periodMetrics.activeWorkDays} {d.shiftsSuffix} · {formatINR(periodMetrics.dailyAverageEarnings)}
            {d.daySuffix}
          </div>
        </motion.div>

        <motion.div variants={STAGGER_ITEM} className="ks-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>{d.surplus}</span>
            <Wallet className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#16A34A] tabular-nums">
            <AnimatedNumber value={periodMetrics.netSurplus} formatter={(v) => formatINR(v)} />
          </div>
          <div className="mt-1.5 text-[11px] text-[#667085] tabular-nums">
            {retentionRatePct}%{" "}
            {language === "hi"
              ? "कमाई बचत दर"
              : language === "mr"
              ? "उत्पन्न बचत प्रमाण"
              : "net retention rate"}
          </div>
        </motion.div>

        <motion.div variants={STAGGER_ITEM} className="ks-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>{d.expenses}</span>
            <PieIcon className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#071B35] tabular-nums">
            <AnimatedNumber value={periodMetrics.totalExpenses} formatter={(v) => formatINR(v)} />
          </div>
          <div className="mt-1.5 text-[11px] text-[#667085] tabular-nums">
            {periodMetrics.expenseRatioPct}
            {d.payoutPctSuffix}
          </div>
        </motion.div>

        <motion.div variants={STAGGER_ITEM} className="ks-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>{m.platformWise}</span>
            <Layers className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
          </div>
          <div className="mt-2 font-display text-xl font-bold text-[#071B35] truncate">
            {topPlatform ? topPlatform.platform : "—"}
          </div>
          <div className="mt-1.5 text-[11px] text-[#14B8A6] font-mono font-semibold tabular-nums">
            {topPlatform
              ? `${topPlatform.sharePct}% · ${formatINR(topPlatform.earnings)}`
              : "—"}
          </div>
        </motion.div>
      </motion.div>

      {/* Row 1: Income vs Expenses (Switchable Gradient Area / Bar) + Platform Earnings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 ks-card p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="font-display font-bold text-base text-[#071B35]">
                {m.incomeVsExpenses} ({granularityLabel})
              </h3>
              <p className="text-xs text-[#667085] mt-0.5">
                {language === "hi"
                  ? "कुल कमाई बनाम कामकाजी और घरेलू खर्च"
                  : language === "mr"
                  ? "एकूण उत्पन्न विरुद्ध कामकाजाचा व घरगुती खर्च"
                  : "Comparing gross payouts against operating & living costs"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-3 text-[11px] font-medium">
                <span className="inline-flex items-center gap-1.5 text-[#071B35]">
                  <span className="w-2 h-2 rounded-full bg-[#00BAF2]" />
                  {d.earnings}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#667085]">
                  <span className="w-2 h-2 rounded-full bg-[#071B35]" />
                  {d.expenses}
                </span>
              </div>
              <SegmentedControl<"area" | "bar">
                layoutId="analytics-flow-mode"
                value={flowChartMode}
                onChange={setFlowChartMode}
                buttonClassName="px-2.5 py-1"
                options={[
                  { value: "area", label: language === "hi" ? "ट्रेंड" : language === "mr" ? "ट्रेंड" : "Area" },
                  { value: "bar", label: language === "hi" ? "बार" : language === "mr" ? "बार" : "Bar" },
                ]}
              />
            </div>
          </div>

          <ResponsiveContainer width="100%" height={275}>
            {flowChartMode === "area" ? (
              <AreaChart data={flowSeries} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="anIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00BAF2" stopOpacity={0.34} />
                    <stop offset="95%" stopColor="#00BAF2" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="anExpGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#071B35" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#071B35" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7ECF2" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#667085" }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#667085" }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₹${v}`}
                />
                <Tooltip
                  formatter={(val) => formatINR(Number(val ?? 0))}
                  contentStyle={darkTooltipStyle}
                  itemStyle={{ color: "#F8FAFC" }}
                  labelStyle={{ color: "#94A3B8" }}
                />
                {avgBucketIncome > 0 && (
                  <ReferenceLine
                    y={avgBucketIncome}
                    stroke="#2563EB"
                    strokeDasharray="4 4"
                    strokeOpacity={0.55}
                    label={{
                      value: `${formatINR(avgBucketIncome)}`,
                      position: "insideTopRight",
                      fill: "#2563EB",
                      fontSize: 10,
                      fontWeight: 600,
                    }}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="income"
                  name={d.earnings}
                  stroke="#00BAF2"
                  strokeWidth={2.4}
                  fill="url(#anIncomeGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  name={d.expenses}
                  stroke="#071B35"
                  strokeWidth={2}
                  fill="url(#anExpGrad)"
                />
              </AreaChart>
            ) : (
              <BarChart data={flowSeries} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7ECF2" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#667085" }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#667085" }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₹${v}`}
                />
                <Tooltip
                  formatter={(val) => formatINR(Number(val ?? 0))}
                  contentStyle={darkTooltipStyle}
                  itemStyle={{ color: "#F8FAFC" }}
                  labelStyle={{ color: "#94A3B8" }}
                />
                <Bar dataKey="income" name={d.earnings} fill="#00BAF2" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expense" name={d.expenses} fill="#071B35" radius={[6, 6, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Platform-Wise Split with Proportional Share Bars */}
        <div className="lg:col-span-5 ks-card p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display font-bold text-base text-[#071B35] mb-1">
              {m.platformWise} ({windowDays}
              {language === "en" ? "D" : language === "hi" ? " दिन" : " दि"})
            </h3>
            <p className="text-xs text-[#667085] mb-5">
              {language === "hi"
                ? "किस ऐप से आपकी मुख्य कमाई हो रही है"
                : language === "mr"
                ? "कोणत्या अ‍ॅपवरून तुमचे मुख्य उत्पन्न येते"
                : "Which gig apps generate your core cash flow"}
            </p>

            <div className="space-y-4">
              {platformEarnings.map((p, idx) => {
                const barColors = ["#00BAF2", "#14B8A6", "#2563EB", "#F59E0B"];
                const barColor = barColors[idx % barColors.length];
                return (
                  <div key={p.platform} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: barColor }}
                        />
                        <span className="font-semibold text-[#071B35] truncate">{p.platform}</span>
                        <span className="text-[11px] text-[#667085] tabular-nums">
                          · {p.shifts} {d.shiftsSuffix}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                        <span className="text-[11px] font-semibold text-[#667085]">
                          {p.sharePct}%
                        </span>
                        <span className="font-bold text-[#071B35]">{formatINR(p.earnings)}</span>
                      </div>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#F5F7FB] border border-[#E7ECF2] overflow-hidden">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: Math.max(0.04, p.sharePct / 100) }}
                        transition={{ duration: 0.5, delay: idx * 0.06, ease: EASE_OUT_EXPO }}
                        className="w-full h-full origin-left rounded-full"
                        style={{ backgroundColor: barColor }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#E7ECF2] flex items-center justify-between text-xs text-[#667085]">
            <span>{d.earnings}</span>
            <span className="font-mono font-bold text-[#071B35] tabular-nums">
              {formatINR(periodMetrics.totalEarnings)}
            </span>
          </div>
        </div>
      </div>

      {/* Row 2: Expense Category Breakdown + Cumulative Savings Progression */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 ks-card p-6">
          <h3 className="font-display font-bold text-base text-[#071B35] mb-1">
            {m.expenseBreakdown}
          </h3>
          <p className="text-xs text-[#667085] mb-4">
            {language === "hi"
              ? "ईंधन, EMI, किराये और खाने पर खर्च का ब्यौरा"
              : language === "mr"
              ? "इंधन, EMI, भाडे आणि जेवणावरील खर्चाचा तपशील"
              : "Where earnings go across fuel, EMI, rent, and meals"}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-5 relative">
              <ResponsiveContainer width="100%" height={210}>
                <PieChart>
                  <Pie
                    data={expenseCategories}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={56}
                    outerRadius={82}
                    paddingAngle={2.5}
                  >
                    {expenseCategories.map((entry) => (
                      <Cell key={entry.category} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => formatINR(Number(val ?? 0))}
                    contentStyle={darkTooltipStyle}
                    itemStyle={{ color: "#F8FAFC" }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[10px] font-medium text-[#667085] uppercase tracking-wider">
                  {d.expenses}
                </span>
                <span className="font-mono text-xs font-bold text-[#071B35] tabular-nums mt-0.5">
                  {formatINR(totalCategoryExpenses)}
                </span>
              </div>
            </div>

            <div className="sm:col-span-7 space-y-2.5 text-xs">
              {expenseCategories.slice(0, 6).map((item) => (
                <div key={item.category} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate text-[#667085]">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                    <span className="text-[11px] text-[#667085]">{item.sharePct}%</span>
                    <span className="font-semibold text-[#071B35]">{formatINR(item.value)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 ks-card p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="font-display font-bold text-base text-[#071B35] mb-1">
                {m.savingsProgression}
              </h3>
              <p className="text-xs text-[#667085]">
                {language === "hi"
                  ? "संचित शुद्ध अधिशेष और आपातकालीन वॉल्ट में जमा राशि की प्रगति"
                  : language === "mr"
                  ? "संचित निव्वळ शिल्लक आणि आपत्कालीन व्हॉल्टमधील जमा रकमेची प्रगती"
                  : "Tracks net retained cash alongside explicit emergency vault transfers"}
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium">
              <span className="inline-flex items-center gap-1.5 text-[#071B35]">
                <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
                {d.surplus}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#0D9488]">
                <span className="w-2 h-2 rounded-full bg-[#14B8A6]" />
                {d.emergencyFund}
              </span>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={235}>
            <AreaChart
              data={savingsProgression}
              margin={{ top: 8, right: 12, left: -10, bottom: 0 }}
            >
              <defs>
                <linearGradient id="anSurplusGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="anVaultGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#14B8A6" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#14B8A6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E7ECF2" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#667085" }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#667085" }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
              />
              <Tooltip
                formatter={(val) => formatINR(Number(val ?? 0))}
                contentStyle={darkTooltipStyle}
                itemStyle={{ color: "#F8FAFC" }}
                labelStyle={{ color: "#94A3B8" }}
              />
              <Area
                type="monotone"
                dataKey="cumulativeSurplus"
                name={d.surplus}
                stroke="#2563EB"
                strokeWidth={2.4}
                fill="url(#anSurplusGrad)"
              />
              <Area
                type="monotone"
                dataKey="vaultDeposits"
                name={d.emergencyFund}
                stroke="#14B8A6"
                strokeWidth={2.4}
                fill="url(#anVaultGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
};
