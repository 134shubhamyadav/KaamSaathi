import React, { useMemo, useState } from "react";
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
import { AlertTriangle, CheckCircle2, SlidersHorizontal } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { computeSevenDayForecast, formatINR } from "../lib/financeEngine";
import { AnimatedNumber, SegmentedControl } from "./MotionPrimitives";

export const ForecastView: React.FC = () => {
  const { activeProfile, transactions } = useWorkspace();

  const [expectedWorkDays, setExpectedWorkDays] = useState(6);
  const [demandMultiplier, setDemandMultiplier] = useState(1);
  const [extraPlannedExpense, setExtraPlannedExpense] = useState(0);

  const forecast = useMemo(
    () =>
      computeSevenDayForecast(activeProfile, transactions, {
        expectedWorkDays,
        demandMultiplier,
        extraPlannedExpense,
      }),
    [activeProfile, transactions, expectedWorkDays, demandMultiplier, extraPlannedExpense]
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Seven-Day Cash Flow Forecast
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Deterministic projection built from your day-of-week shift earnings, fuel burn, and scheduled EMI/rent reserves.
          </p>
        </div>
        <div className="text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg px-3.5 py-2 self-start sm:self-auto">
          Forecast Confidence:{" "}
          <span className="font-semibold text-[#002E6E]">{forecast.confidence}</span>
        </div>
      </div>

      {/* Interactive Scenario Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <SlidersHorizontal className="w-4 h-4 text-[#00BAF2]" />
          <h3 className="font-display font-semibold text-sm text-slate-900">
            Interactive Next-Week Scenario Adjustments
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-2">
              <span>Planned Work Days</span>
              <span className="font-mono font-semibold text-[#002E6E] tabular-nums">
                {expectedWorkDays} / 7 days
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={7}
              value={expectedWorkDays}
              onChange={(e) => setExpectedWorkDays(Number(e.target.value))}
              className="w-full accent-[#002E6E]"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1">
              <span>1 day (Rest)</span>
              <span>7 days (Full week)</span>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-700 mb-2">Demand Condition</div>
            <SegmentedControl<number>
              layoutId="forecast-demand-pill"
              value={demandMultiplier}
              onChange={setDemandMultiplier}
              className="w-full grid grid-cols-3"
              options={[
                { value: 0.8, label: "Slow (-20%)" },
                { value: 1, label: "Normal" },
                { value: 1.2, label: "Surge (+20%)" },
              ]}
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-2">
              <span>Extra Planned Expense (₹)</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatINR(extraPlannedExpense)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={6000}
              step={250}
              value={extraPlannedExpense}
              onChange={(e) => setExtraPlannedExpense(Number(e.target.value))}
              className="w-full accent-[#002E6E]"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1">
              <span>₹0</span>
              <span>₹6,000 (e.g. family/repair)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Shortfall Warning or Healthy Status */}
      {forecast.shortfallDaysCount > 0 ? (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-sm">
              Cash Cushion Alert: {forecast.shortfallDaysCount} Day(s) Below ₹1,500 Minimum Buffer
            </div>
            <p className="mt-1 leading-relaxed">
              Lowest projected balance hits {formatINR(forecast.lowestProjectedBalance)}. Consider adding 1 extra peak shift or deferring optional spend until after scheduled obligations clear.
            </p>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-xs text-emerald-900">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-sm">Healthy 7-Day Cash Trajectory</div>
            <p className="mt-1 leading-relaxed">
              With {expectedWorkDays} workdays, your balance stays above ₹1,500 every day and closes the week around {formatINR(forecast.projectedEndBalance)}. {forecast.confidenceReason}
            </p>
          </div>
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Expected 7-Day Earnings</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            <AnimatedNumber value={forecast.totalExpectedEarnings} formatter={(v) => formatINR(v)} />
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Expected Outflow + Obligations</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            <AnimatedNumber value={forecast.totalExpectedOutflow} formatter={(v) => formatINR(v)} />
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Projected Day-7 Balance</div>
          <div
            className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
              forecast.projectedEndBalance < 1500 ? "text-amber-700" : "text-emerald-700"
            }`}
          >
            <AnimatedNumber value={forecast.projectedEndBalance} formatter={(v) => formatINR(v)} />
          </div>
        </div>
      </div>

      {/* Projected Balance Chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="font-display font-semibold text-base text-slate-900 mb-4">
          Projected Daily Account Balance
        </h3>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={forecast.days} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="balGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0D9488" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis dataKey="dayName" tick={{ fontSize: 12, fill: "#475569" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}`} />
            <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} />
            <ReferenceLine y={1500} stroke="#D97706" strokeDasharray="4 4" label={{ value: "Safety Floor ₹1,500", position: "insideTopRight", fill: "#B45309", fontSize: 11 }} />
            <Area
              type="monotone"
              dataKey="projectedBalance"
              name="Projected Balance"
              stroke="#0D9488"
              strokeWidth={2.5}
              fill="url(#balGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Day-by-Day Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 overflow-x-auto">
        <h3 className="font-display font-semibold text-base text-slate-900 mb-3">
          Day-by-Day Breakdown
        </h3>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] font-medium text-slate-500">
              <th className="py-2.5 pr-4">Day</th>
              <th className="py-2.5 pr-4">Shift Plan</th>
              <th className="py-2.5 pr-4 text-right">Expected Earnings</th>
              <th className="py-2.5 pr-4 text-right">Daily Burn</th>
              <th className="py-2.5 pr-4">Obligations</th>
              <th className="py-2.5 text-right">Projected Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {forecast.days.map((d) => (
              <tr key={d.date} className={d.shortfallRisk ? "bg-amber-50/60" : ""}>
                <td className="py-3 pr-4 font-medium text-slate-900 whitespace-nowrap">
                  {d.dayName} <span className="text-slate-400 font-mono">· {d.date.slice(5)}</span>
                </td>
                <td className="py-3 pr-4 text-slate-600 whitespace-nowrap">
                  {d.isWorkDay ? "Active Shift" : "Rest Day"}
                </td>
                <td className="py-3 pr-4 text-right font-mono text-emerald-700 tabular-nums">
                  +{formatINR(d.expectedEarnings)}
                </td>
                <td className="py-3 pr-4 text-right font-mono text-slate-700 tabular-nums">
                  -{formatINR(d.expectedExpenses)}
                </td>
                <td className="py-3 pr-4 text-slate-600 whitespace-nowrap tabular-nums">
                  {d.scheduledObligation > 0
                    ? `${d.obligationLabel} (-${formatINR(d.scheduledObligation)})`
                    : "—"}
                </td>
                <td
                  className={`py-3 text-right font-mono font-semibold tabular-nums ${
                    d.shortfallRisk ? "text-amber-700" : "text-slate-900"
                  }`}
                >
                  {formatINR(d.projectedBalance)}
                  {d.shortfallRisk ? " (Tight)" : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};
