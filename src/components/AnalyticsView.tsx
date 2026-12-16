import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useWorkspace } from "../context/WorkspaceContext";
import { filterTransactionsByDays, formatINR } from "../lib/financeEngine";
import { CATEGORY_COLORS, CATEGORY_LABELS } from "../lib/i18n";
import type { TransactionCategory } from "../types/finance";
import { SegmentedControl } from "./MotionPrimitives";

export const AnalyticsView: React.FC = () => {
  const { transactions } = useWorkspace();
  const [granularity, setGranularity] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [windowDays, setWindowDays] = useState<30 | 90>(90);

  const periodTxns = useMemo(
    () => filterTransactionsByDays(transactions, windowDays),
    [transactions, windowDays]
  );

  // 1. Income vs Expense time series by granularity
  const flowSeries = useMemo(() => {
    const buckets = new Map<string, { label: string; income: number; expense: number; savings: number }>();

    const sorted = [...periodTxns].sort((a, b) => a.date.localeCompare(b.date));
    for (const t of sorted) {
      let key = t.date;
      let label = new Date(`${t.date}T00:00:00`).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      });

      if (granularity === "weekly") {
        const d = new Date(`${t.date}T00:00:00`);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        const monday = new Date(d.setDate(diff));
        key = monday.toISOString().slice(0, 10);
        label = `Wk ${monday.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
      } else if (granularity === "monthly") {
        key = t.date.slice(0, 7);
        label = new Date(`${key}-01T00:00:00`).toLocaleDateString("en-IN", {
          month: "short",
          year: "2-digit",
        });
      }

      const b = buckets.get(key) ?? { label, income: 0, expense: 0, savings: 0 };
      if (t.type === "credit") b.income += t.amount;
      else if (t.category === "savings_transfer") b.savings += t.amount;
      else b.expense += t.amount;
      buckets.set(key, b);
    }

    return Array.from(buckets.values());
  }, [periodTxns, granularity]);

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

  // 3. Expense Category Breakdown
  const expenseCategories = useMemo(() => {
    const map = new Map<TransactionCategory, number>();
    for (const t of periodTxns) {
      if (t.type === "debit" && t.category !== "savings_transfer") {
        map.set(t.category, (map.get(t.category) ?? 0) + t.amount);
      }
    }
    return Array.from(map.entries())
      .map(([cat, value]) => ({
        category: cat,
        name: CATEGORY_LABELS[cat],
        value,
        color: CATEGORY_COLORS[cat],
      }))
      .sort((a, b) => b.value - a.value);
  }, [periodTxns]);

  // 4. Platform-wise Earnings
  const platformEarnings = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of periodTxns) {
      if (t.type === "credit") {
        map.set(t.platform, (map.get(t.platform) ?? 0) + t.amount);
      }
    }
    return Array.from(map.entries())
      .map(([platform, earnings]) => ({ platform, earnings }))
      .sort((a, b) => b.earnings - a.earnings);
  }, [periodTxns]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Financial Analytics</h2>
          <p className="text-xs text-slate-500 mt-1">
            Platform split, expense leakage, and savings momentum across your gig shifts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl<"daily" | "weekly" | "monthly">
            layoutId="analytics-granularity-pill"
            value={granularity}
            onChange={setGranularity}
            options={[
              { value: "daily", label: "Daily" },
              { value: "weekly", label: "Weekly" },
              { value: "monthly", label: "Monthly" },
            ]}
          />

          <SegmentedControl<30 | 90>
            layoutId="analytics-window-pill"
            value={windowDays}
            onChange={setWindowDays}
            options={[
              { value: 30, label: "30D" },
              { value: 90, label: "90D" },
            ]}
          />
        </div>
      </div>

      {/* Row 1: Income vs Expenses Bar + Platform Earnings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="font-display font-semibold text-base text-slate-900 mb-1">
            Income vs Expenses ({granularity})
          </h3>
          <p className="text-xs text-slate-500 mb-4">Comparing gross payouts against operating & living costs</p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={flowSeries} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#64748B" }} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
              <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} />
              <Bar dataKey="income" name="Income" fill="#00BAF2" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" name="Expenses" fill="#002E6E" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="font-display font-semibold text-base text-slate-900 mb-1">
            Platform-Wise Earnings ({windowDays}D)
          </h3>
          <p className="text-xs text-slate-500 mb-4">Which gig apps generate your core cash flow</p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={platformEarnings}
              layout="vertical"
              margin={{ top: 5, right: 20, left: 10, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: "#64748B" }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
              <YAxis type="category" dataKey="platform" tick={{ fontSize: 12, fill: "#0F172A" }} width={100} />
              <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} />
              <Bar dataKey="earnings" name="Earnings" fill="#0D9488" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 2: Expense Category Breakdown + Savings Progression */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="font-display font-semibold text-base text-slate-900 mb-1">
            Expense Category Breakdown
          </h3>
          <p className="text-xs text-slate-500 mb-4">Where earnings go across fuel, EMI, rent, and meals</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={expenseCategories}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={2}
                >
                  {expenseCategories.map((entry) => (
                    <Cell key={entry.category} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 text-xs">
              {expenseCategories.slice(0, 6).map((item) => (
                <div key={item.category} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate text-slate-700">{item.name}</span>
                  </div>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                    {formatINR(item.value)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="font-display font-semibold text-base text-slate-900 mb-1">
            Cumulative Surplus & Vault Savings Progression
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Tracks net retained cash alongside explicit emergency vault transfers
          </p>
          <ResponsiveContainer width="100%" height={230}>
            <LineChart data={savingsProgression} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#64748B" }} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
              <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} />
              <Line
                type="monotone"
                dataKey="cumulativeSurplus"
                name="Cumulative Net Surplus"
                stroke="#002E6E"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="vaultDeposits"
                name="Emergency Vault Transfers"
                stroke="#0D9488"
                strokeWidth={2.5}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
};
