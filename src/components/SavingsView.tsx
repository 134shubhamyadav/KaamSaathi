import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, PiggyBank, Plus, Trash2 } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import {
  computeDashboardMetrics,
  computeSavingsGoalProjection,
  formatINR,
} from "../lib/financeEngine";
import { UI_COPY } from "../lib/i18n";
import type { SavingsGoal } from "../types/finance";

export const SavingsView: React.FC = () => {
  const {
    activeProfile,
    transactions,
    goals,
    addSavingsGoal,
    contributeToGoal,
    deleteSavingsGoal,
    language,
  } = useWorkspace();

  const m = UI_COPY[language].modules;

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

  const goalCatLabel = (cat: SavingsGoal["category"]) => {
    const map: Record<SavingsGoal["category"], { en: string; hi: string; mr: string }> = {
      emergency: { en: "Emergency Fund", hi: "आपातकालीन फंड", mr: "आपत्कालीन निधी" },
      vehicle: { en: "Vehicle / EV", hi: "वाहन / EV", mr: "वाहन / EV" },
      health: { en: "Health & Family", hi: "स्वास्थ्य और परिवार", mr: "आरोग्य व कुटुंब" },
      family: { en: "Education / Home", hi: "शिक्षा / घर", mr: "शिक्षण / घर" },
      other: { en: "Other", hi: "अन्य", mr: "इतर" },
    };
    return map[cat]?.[language] ?? cat;
  };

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
    setFeedback(
      language === "hi"
        ? `नया लक्ष्य "${goalName.trim()}" बनाया गया।`
        : language === "mr"
        ? `नवीन उद्दिष्ट "${goalName.trim()}" तयार केले.`
        : `Created goal "${goalName.trim()}".`
    );
    setGoalName("");
    setShowNewForm(false);
  };

  const handleQuickContribute = (goal: SavingsGoal, amount: number) => {
    if (amount <= 0) return;
    contributeToGoal(goal.id, amount);
    setFeedback(
      language === "hi"
        ? `"${goal.name}" में ${formatINR(amount)} जमा किए गए। आपका बैलेंस और खाता अपडेट हो गया।`
        : language === "mr"
        ? `"${goal.name}" मध्ये ${formatINR(amount)} जमा केले. तुमचा बॅलन्स आणि खाते अपडेट झाले.`
        : `Saved ${formatINR(amount)} toward "${goal.name}". Your liquid balance and ledger were updated.`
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
          <h2 className="font-display text-2xl font-extrabold text-[#15263D] tracking-tight">
            {m.savingsTitle}
          </h2>
          <p className="text-xs text-[#607188] mt-1">{m.savingsSub}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewForm((v) => !v)}
          className="px-4 py-2.5 min-h-[40px] rounded-xl bg-[#15263D] text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-[#263E5E] self-start sm:self-auto whitespace-nowrap transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#00BAF2]" />
          <span>{m.newGoalBtn}</span>
        </button>
      </div>

      {/* Surplus Capacity Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="ks-card p-5">
          <div className="text-xs font-medium text-[#607188]">{m.surplus30Label}</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[#15263D] tabular-nums">
            {formatINR(metrics30.netSurplus)}
          </div>
        </div>
        <div className="ks-card p-5">
          <div className="text-xs font-medium text-[#607188]">{m.safeCapacityLabel}</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[#0D9488] tabular-nums">
            {formatINR(safeMonthlyCapacity)}
          </div>
        </div>
        <div className="ks-focal-panel p-5">
          <div className="text-xs font-semibold text-[#2563EB]">{m.recommendedShiftLabel}</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[#15263D] tabular-nums">
            {formatINR(safeDailyBudget)} {UI_COPY[language].landing.perShift}
          </div>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {showNewForm && (
        <form
          onSubmit={handleCreateGoal}
          className="ks-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <div>
            <label className="block text-xs font-medium text-[#15263D] mb-1">
              {language === "hi" ? "लक्ष्य का नाम" : language === "mr" ? "उद्दिष्टाचे नाव" : "Goal Name"}
            </label>
            <input
              type="text"
              required
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              placeholder={
                language === "hi"
                  ? "जैसे: मानसून बफ़र या टायर बदलना"
                  : language === "mr"
                  ? "उदा. पावसाळी बफर किंवा टायर बदलणे"
                  : "e.g., Monsoon Buffer or Tyre Replacement"
              }
              className="w-full px-3 py-2 min-h-[40px] text-xs text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#15263D] mb-1">
              {UI_COPY[language].dashboard.colCategory}
            </label>
            <select
              value={goalCategory}
              onChange={(e) => setGoalCategory(e.target.value as SavingsGoal["category"])}
              className="w-full px-3 py-2 min-h-[40px] text-xs text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
            >
              <option value="emergency">{goalCatLabel("emergency")}</option>
              <option value="vehicle">{goalCatLabel("vehicle")}</option>
              <option value="health">{goalCatLabel("health")}</option>
              <option value="family">{goalCatLabel("family")}</option>
              <option value="other">{goalCatLabel("other")}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#15263D] mb-1">
              {language === "hi" ? "लक्ष्य राशि (₹)" : language === "mr" ? "उद्दिष्ट रक्कम (₹)" : "Target Amount (₹)"}
            </label>
            <input
              type="number"
              min={1000}
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              className="w-full px-3 py-2 min-h-[40px] text-xs font-mono text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#15263D] mb-1">
              {language === "hi" ? "प्रारंभिक राशि (₹)" : language === "mr" ? "सुरुवातीची रक्कम (₹)" : "Starting Amount (₹)"}
            </label>
            <input
              type="number"
              min={0}
              value={initialAmount}
              onChange={(e) => setInitialAmount(e.target.value)}
              className="w-full px-3 py-2 min-h-[40px] text-xs font-mono text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#15263D] mb-1">
              {language === "hi" ? "लक्ष्य तारीख" : language === "mr" ? "अंतिम तारीख" : "Target Date"}
            </label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full px-3 py-2 min-h-[40px] text-xs text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#15263D] mb-1">
              {language === "hi" ? "बचत की आवृत्ति" : language === "mr" ? "बचतीचा कालावधी" : "Contribution Cadence"}
            </label>
            <select
              value={cadence}
              onChange={(e) => setCadence(e.target.value as "daily" | "weekly")}
              className="w-full px-3 py-2 min-h-[40px] text-xs text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
            >
              <option value="daily">
                {language === "hi" ? "दैनिक (हर शिफ्ट)" : language === "mr" ? "दैनिक (प्रत्येक शिफ्ट)" : "Daily (Per Shift)"}
              </option>
              <option value="weekly">
                {language === "hi" ? "साप्ताहिक (सोमवार)" : language === "mr" ? "साप्ताहिक (सोमवार)" : "Weekly (Monday Auto-Sweep)"}
              </option>
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="px-4 py-2 min-h-[40px] rounded-xl border border-[#DFE7F1] text-xs font-semibold text-[#607188] hover:text-[#15263D] cursor-pointer"
            >
              {m.cancelBtn}
            </button>
            <button
              type="submit"
              className="px-4 py-2 min-h-[40px] rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              {m.saveGoalBtn}
            </button>
          </div>
        </form>
      )}

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <div className="ks-card p-10 text-center">
          <PiggyBank className="w-10 h-10 text-[#8A99AD] mx-auto mb-2" />
          <div className="text-sm font-semibold text-[#15263D]">
            {language === "hi"
              ? "अभी कोई बचत लक्ष्य नहीं है"
              : language === "mr"
              ? "अद्याप कोणतेही बचत उद्दिष्ट नाही"
              : "No savings goals yet"}
          </div>
          <p className="text-xs text-[#607188] mt-1">
            {language === "hi"
              ? "अपनी शिफ्ट की कमाई के अनुसार स्मार्ट लक्ष्य बनाएं।"
              : language === "mr"
              ? "तुमच्या शिफ्ट उत्पन्नानुसार स्मार्ट बचत उद्दिष्ट तयार करा."
              : "Create an adaptive goal calibrated to your shift earnings."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {goals.map((goal) => {
            const proj = computeSavingsGoalProjection(goal, metrics30.netSurplus);
            const suggestedAmt =
              goal.cadence === "daily" ? proj.requiredPerDay : proj.requiredPerWeek;
            const customVal = customContrib[goal.id] ?? String(suggestedAmt);
            const unitLabel =
              goal.cadence === "daily"
                ? language === "hi"
                  ? "शिफ्ट"
                  : language === "mr"
                  ? "शिफ्ट"
                  : "shift"
                : language === "hi"
                ? "हफ्ता"
                : language === "mr"
                ? "आठवडा"
                : "week";

            return (
              <div
                key={goal.id}
                className="ks-card p-6 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs text-[#607188]">
                        {goalCatLabel(goal.category)} ·{" "}
                        {goal.cadence === "daily" ? m.daily : m.weekly} · {goal.targetDate}
                      </div>
                      <h3 className="font-display font-bold text-base text-[#15263D] mt-0.5">
                        {goal.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteSavingsGoal(goal.id)}
                      className="p-2 text-[#607188] hover:text-[#DC2626] cursor-pointer"
                      aria-label="Delete goal"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-4 flex items-baseline justify-between">
                    <span className="font-mono text-2xl font-bold text-[#15263D] tabular-nums">
                      {formatINR(goal.currentAmount)}
                    </span>
                    <span className="text-xs font-mono text-[#607188] tabular-nums">
                      / {formatINR(goal.targetAmount)} ({proj.progressPct}%)
                    </span>
                  </div>

                  <div className="mt-2 w-full h-2.5 bg-[#EEF3F8] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#14B8A6] rounded-full transition-all duration-300"
                      style={{ width: `${proj.progressPct}%` }}
                    />
                  </div>

                  <div className="mt-3 text-xs text-[#607188] space-y-1">
                    <div>
                      {language === "hi"
                        ? "ज़रूरी बचत गति:"
                        : language === "mr"
                        ? "आवश्यक बचत वेग:"
                        : "Required pace:"}{" "}
                      <span className="font-mono font-semibold text-[#15263D] tabular-nums">
                        {formatINR(suggestedAmt)}/{unitLabel}
                      </span>{" "}
                      ({proj.daysLeft}{" "}
                      {language === "hi"
                        ? "दिन बाकी"
                        : language === "mr"
                        ? "दिवस शिल्लक"
                        : "days left"}
                      )
                    </div>
                    <div className={proj.achievableOnTime ? "text-[#16A34A]" : "text-[#D97706]"}>
                      {proj.achievableOnTime
                        ? language === "hi"
                          ? "यह आपकी मौजूदा शुद्ध बचत क्षमता में आसानी से पूरा हो जाएगा।"
                          : language === "mr"
                          ? "हे उद्दिष्ट तुमच्या सध्याच्या निव्वळ शिल्लक क्षमतेत सहज पूर्ण होईल."
                          : "Fits comfortably within your current surplus capacity."
                        : language === "hi"
                        ? `यह गति सुरक्षित बचत (${formatINR(
                            goal.cadence === "daily"
                              ? proj.recommendedPerDay
                              : proj.recommendedPerWeek
                          )}/${unitLabel}) से अधिक है। तारीख आगे बढ़ाने पर विचार करें।`
                        : language === "mr"
                        ? `हा वेग सुरक्षित बचत मर्यादेपेक्षा (${formatINR(
                            goal.cadence === "daily"
                              ? proj.recommendedPerDay
                              : proj.recommendedPerWeek
                          )}/${unitLabel}) जास्त आहे. अंतिम तारीख वाढवण्याचा विचार करा.`
                        : `Pace exceeds safe surplus (${formatINR(
                            goal.cadence === "daily"
                              ? proj.recommendedPerDay
                              : proj.recommendedPerWeek
                          )}/${unitLabel}). Consider extending the target date.`}
                    </div>
                  </div>
                </div>

                {/* Contribute Controls */}
                <div className="pt-3 border-t border-[#DFE7F1] flex items-center gap-2">
                  <input
                    type="number"
                    min={10}
                    value={customVal}
                    onChange={(e) =>
                      setCustomContrib((prev) => ({ ...prev, [goal.id]: e.target.value }))
                    }
                    className="w-28 px-3 py-2 min-h-[40px] text-xs font-mono text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                  />
                  <button
                    type="button"
                    onClick={() => handleQuickContribute(goal, Number(customVal) || suggestedAmt)}
                    disabled={proj.remaining <= 0}
                    className="flex-1 py-2 px-3 min-h-[40px] rounded-xl bg-[#15263D] text-white text-xs font-semibold hover:bg-[#263E5E] disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    {proj.remaining <= 0 ? m.goalDoneBtn : m.depositBtn}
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
