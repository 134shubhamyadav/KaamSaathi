import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, PiggyBank, Plus, Trash2 } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import {
  computeDashboardMetrics,
  computeSavingsGoalProjection,
  formatINR,
} from "../lib/financeEngine";
import type { SavingsGoal } from "../types/finance";

export const SavingsView: React.FC = () => {
  const {
    activeProfile,
    transactions,
    goals,
    addSavingsGoal,
    contributeToGoal,
    deleteSavingsGoal,
  } = useWorkspace();

  const metrics30 = useMemo(
    () => computeDashboardMetrics(activeProfile, transactions, 30),
    [activeProfile, transactions]
  );

  const [showNewForm, setShowNewForm] = useState(false);
  const [goalName, setGoalName] = useState("");
  const [goalCategory, setGoalCategory] = useState<SavingsGoal["category"]>("emergency");
  const [targetAmount, setTargetAmount] = useState("20000");
  const [initialAmount, setInitialAmount] = useState("2000");
  const [targetDate, setTargetDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 90);
    return d.toISOString().slice(0, 10);
  });
  const [cadence, setCadence] = useState<"daily" | "weekly">("daily");
  const [customContrib, setCustomContrib] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const safeMonthlyCapacity = Math.max(1500, Math.round(metrics30.netSurplus * 0.55));
  const safeDailyBudget = Math.max(50, Math.round(safeMonthlyCapacity / 24));

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalName.trim()) return;
    const tgt = Math.max(1000, Math.round(Number(targetAmount) || 10000));
    const cur = Math.max(0, Math.round(Number(initialAmount) || 0));

    addSavingsGoal({
      id: `goal_${Date.now()}`,
      name: goalName.trim(),
      category: goalCategory,
      targetAmount: tgt,
      currentAmount: Math.min(tgt, cur),
      targetDate,
      cadence,
    });
    setGoalName("");
    setShowNewForm(false);
    setFeedback(`Created goal "${goalName.trim()}".`);
  };

  const handleQuickContribute = (goal: SavingsGoal, amount: number) => {
    if (amount <= 0) return;
    contributeToGoal(goal.id, amount);
    setFeedback(
      `Saved ${formatINR(amount)} toward "${goal.name}". Your liquid balance and ledger were updated.`
    );
  };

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
            Adaptive Savings Goals
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Dynamic daily and weekly savings targets calibrated to your real gig surplus—save more on surge days, pause on slow days.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewForm((v) => !v)}
          className="px-4 py-2 rounded-lg bg-[#002E6E] text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-[#0B1F42] self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Savings Goal</span>
        </button>
      </div>

      {/* Surplus Capacity Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">30-Day Net Surplus</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatINR(metrics30.netSurplus)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Safe Monthly Savings Capacity</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#0D9488] tabular-nums">
            {formatINR(safeMonthlyCapacity)}
          </div>
        </div>
        <div className="bg-[#061329] text-white rounded-xl p-4">
          <div className="text-xs text-[#00BAF2]">Recommended Shift Save</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums">
            {formatINR(safeDailyBudget)} / shift
          </div>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {showNewForm && (
        <form
          onSubmit={handleCreateGoal}
          className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Goal Name</label>
            <input
              type="text"
              required
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              placeholder="e.g., Monsoon Buffer or Tyre Replacement"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
            <select
              value={goalCategory}
              onChange={(e) => setGoalCategory(e.target.value as SavingsGoal["category"])}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="emergency">Emergency Fund</option>
              <option value="vehicle">Vehicle / EV</option>
              <option value="health">Health & Family</option>
              <option value="family">Education / Home</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Target Amount (₹)
            </label>
            <input
              type="number"
              min={1000}
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Starting Amount (₹)
            </label>
            <input
              type="number"
              min={0}
              value={initialAmount}
              onChange={(e) => setInitialAmount(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Target Date</label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Contribution Cadence
            </label>
            <select
              value={cadence}
              onChange={(e) => setCadence(e.target.value as "daily" | "weekly")}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="daily">Daily (Per Shift)</option>
              <option value="weekly">Weekly (Monday Auto-Sweep)</option>
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold"
            >
              Save Goal
            </button>
          </div>
        </form>
      )}

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <PiggyBank className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <div className="text-sm font-semibold text-slate-800">No savings goals yet</div>
          <p className="text-xs text-slate-500 mt-1">
            Create an adaptive goal calibrated to your shift earnings.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {goals.map((goal) => {
            const proj = computeSavingsGoalProjection(goal, metrics30.netSurplus);
            const suggestedAmt =
              goal.cadence === "daily" ? proj.requiredPerDay : proj.requiredPerWeek;
            const customVal = customContrib[goal.id] ?? String(suggestedAmt);

            return (
              <div
                key={goal.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs text-slate-500 capitalize">
                        {goal.category} · {goal.cadence} cadence · Due {goal.targetDate}
                      </div>
                      <h3 className="font-display font-bold text-base text-slate-900 mt-0.5">
                        {goal.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteSavingsGoal(goal.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600"
                      aria-label="Delete goal"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-4 flex items-baseline justify-between">
                    <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                      {formatINR(goal.currentAmount)}
                    </span>
                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                      of {formatINR(goal.targetAmount)} ({proj.progressPct}%)
                    </span>
                  </div>

                  <div className="mt-2 w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0D9488] rounded-full transition-all duration-300"
                      style={{ width: `${proj.progressPct}%` }}
                    />
                  </div>

                  <div className="mt-3 text-xs text-slate-600 space-y-1">
                    <div>
                      Required pace:{" "}
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {formatINR(suggestedAmt)}/{goal.cadence === "daily" ? "shift" : "week"}
                      </span>{" "}
                      ({proj.daysLeft} days left)
                    </div>
                    <div className={proj.achievableOnTime ? "text-emerald-700" : "text-amber-700"}>
                      {proj.achievableOnTime
                        ? "Fits comfortably within your current surplus capacity."
                        : `Pace exceeds safe surplus (${formatINR(
                            goal.cadence === "daily" ? proj.recommendedPerDay : proj.recommendedPerWeek
                          )}/${goal.cadence === "daily" ? "shift" : "week"}). Consider extending the target date.`}
                    </div>
                  </div>
                </div>

                {/* Contribute Controls */}
                <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                  <input
                    type="number"
                    min={10}
                    value={customVal}
                    onChange={(e) =>
                      setCustomContrib((prev) => ({ ...prev, [goal.id]: e.target.value }))
                    }
                    className="w-28 px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => handleQuickContribute(goal, Number(customVal) || suggestedAmt)}
                    disabled={proj.remaining <= 0}
                    className="flex-1 py-2 px-3 rounded-lg bg-[#002E6E] text-white text-xs font-semibold hover:bg-[#0B1F42] disabled:opacity-50"
                  >
                    {proj.remaining <= 0 ? "Goal Completed" : "Deposit to Goal"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
};
