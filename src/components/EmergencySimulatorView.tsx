import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, ShieldAlert, Wrench } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { computeEmergencySimulation, formatINR } from "../lib/financeEngine";
import { AnimatedNumber, SegmentedControl } from "./MotionPrimitives";

export const EmergencySimulatorView: React.FC = () => {
  const { activeProfile, transactions } = useWorkspace();

  const [daysWithoutWork, setDaysWithoutWork] = useState<number>(7);
  const [incomeDropPct, setIncomeDropPct] = useState<number>(25);
  const [medicalExpense, setMedicalExpense] = useState<number>(3500);
  const [vehicleRepair, setVehicleRepair] = useState<number>(2000);

  const sim = useMemo(
    () =>
      computeEmergencySimulation(activeProfile, transactions, {
        daysWithoutWork,
        incomeDropPct,
        medicalExpense,
        vehicleRepair,
      }),
    [activeProfile, transactions, daysWithoutWork, incomeDropPct, medicalExpense, vehicleRepair]
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900">
          Emergency Income Disruption Simulator
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Test how {activeProfile.name}&apos;s emergency buffer ({formatINR(activeProfile.emergencySavings)}) and balance ({formatINR(activeProfile.currentBalance)}) hold up during illness, monsoon downtime, or vehicle repairs.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-[#00BAF2]" />
            <h3 className="font-display font-semibold text-base text-slate-900">
              Disruption Scenario
            </h3>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              Days Completely Without Work
            </label>
            <SegmentedControl<number>
              layoutId="emergency-days-pill"
              value={daysWithoutWork}
              onChange={setDaysWithoutWork}
              className="w-full grid grid-cols-3"
              options={[
                { value: 3, label: "3 Days" },
                { value: 7, label: "7 Days" },
                { value: 15, label: "15 Days" },
              ]}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              Post-Recovery Demand / Earnings Drop (Next 14 Days)
            </label>
            <SegmentedControl<number>
              layoutId="emergency-drop-pill"
              value={incomeDropPct}
              onChange={setIncomeDropPct}
              className="w-full grid grid-cols-3"
              options={[
                { value: 0, label: "Normal (0%)" },
                { value: 25, label: "-25% Drop" },
                { value: 50, label: "-50% Drop" },
              ]}
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-2">
              <span>Unexpected Medical Expense</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatINR(medicalExpense)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={25000}
              step={500}
              value={medicalExpense}
              onChange={(e) => setMedicalExpense(Number(e.target.value))}
              className="w-full accent-[#002E6E]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-2">
              <span>Vehicle / Phone Repair Cost</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatINR(vehicleRepair)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={20000}
              step={500}
              value={vehicleRepair}
              onChange={(e) => setVehicleRepair(Number(e.target.value))}
              className="w-full accent-[#002E6E]"
            />
          </div>
        </div>

        {/* Simulation Outcome */}
        <div className="lg:col-span-7 space-y-4">
          {sim.projectedDeficit > 0 ? (
            <div className="p-5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-950">
              <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-display font-bold text-base">
                  Projected Cash Deficit: {formatINR(sim.projectedDeficit)}
                </div>
                <p className="text-xs mt-1 leading-relaxed">
                  Total emergency cash needed ({formatINR(sim.totalCashNeeded)}) exceeds your current emergency buffer and liquid account balance.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-emerald-950">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-display font-bold text-base">
                  Safety Net Absorbed Shock — ₹0 Deficit
                </div>
                <p className="text-xs mt-1 leading-relaxed">
                  Your emergency savings and balance cover this disruption with {formatINR(sim.remainingSafetyBuffer)} still remaining in reserve.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Lost Gig Income</div>
              <div className="mt-1 font-mono text-2xl font-bold text-amber-700 tabular-nums">
                <AnimatedNumber value={sim.lostIncome} formatter={(v) => formatINR(v)} />
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {daysWithoutWork} off-days + {incomeDropPct}% recovery dip
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Total Immediate Cash Needed</div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                <AnimatedNumber value={sim.totalCashNeeded} formatter={(v) => formatINR(v)} />
              </div>
              <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                Essentials {formatINR(sim.ongoingEssentialExpenses)} + Shocks{" "}
                {formatINR(sim.shockExpenses)}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Covered by Emergency Buffer</div>
              <div className="mt-1 font-mono text-2xl font-bold text-[#0D9488] tabular-nums">
                <AnimatedNumber value={sim.coveredByEmergencyFund} formatter={(v) => formatINR(v)} />
              </div>
              <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                From balance: {formatINR(sim.coveredByBalance)}
              </div>
            </div>

            <div className="bg-[#061329] text-white rounded-xl p-4">
              <div className="text-xs text-[#00BAF2]">Recovery Pace Target</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums">
                <AnimatedNumber value={sim.dailyRecoverySave} formatter={(v) => formatINR(v)} />/shift
              </div>
              <div className="text-[11px] text-slate-300 mt-1 tabular-nums">
                Restores buffer in ~{sim.recoveryDays} workdays
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <AlertTriangle className="w-4 h-4 text-[#00BAF2]" />
              <span>Deterministic Recovery Plan</span>
            </div>
            <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
              {sim.recoveryPlan.map((step, i) => (
                <li key={i} className="pb-2 border-b border-slate-100 last:border-0 last:pb-0">
                  {step}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
