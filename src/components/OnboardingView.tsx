import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronRight, UserCheck, UserPlus } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { formatINR } from "../lib/financeEngine";
import { EASE_OUT_EXPO } from "../lib/motion";
import type { Language, Occupation, SavingsGoal, Transaction, WorkerProfile } from "../types/finance";
import { WorkerAvatar } from "./AppShell";
import { SegmentedControl } from "./MotionPrimitives";

const PLATFORM_OPTIONS = [
  "Zomato",
  "Swiggy",
  "Zepto",
  "Blinkit",
  "Uber",
  "Ola",
  "Rapido",
  "Porter",
  "Amazon Flex",
  "Urban Company",
  "Freelance / Direct",
];

const GOAL_TEMPLATES = [
  "Build 2-month emergency safety buffer",
  "Save for vehicle maintenance & tyres",
  "Pay off two-wheeler / cab EMI early",
  "Family medical & school reserve",
  "Upgrade to EV scooter / vehicle downpayment",
];

export const OnboardingView: React.FC = () => {
  const { bundles, activeProfileId, switchProfile, createWorkerProfile, setActiveRoute } =
    useWorkspace();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState("");
  const [age, setAge] = useState(28);
  const [city, setCity] = useState("Mumbai");
  const [occupation, setOccupation] = useState<Occupation>("Delivery Partner");
  const [language, setLanguage] = useState<Language>("en");
  const [platforms, setPlatforms] = useState<string[]>(["Zomato", "Swiggy"]);
  const [monthlyIncomeTarget, setMonthlyIncomeTarget] = useState(25000);
  const [monthlyFixedObligations, setMonthlyFixedObligations] = useState(9000);
  const [currentBalance, setCurrentBalance] = useState(5000);
  const [emergencySavings, setEmergencySavings] = useState(6000);
  const [existingMonthlyEmi, setExistingMonthlyEmi] = useState(2500);
  const [selectedGoals, setSelectedGoals] = useState<string[]>([GOAL_TEMPLATES[0]]);
  const [seedSampleHistory, setSeedSampleHistory] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const togglePlatform = (p: string) => {
    setPlatforms((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  };

  const toggleGoal = (g: string) => {
    setSelectedGoals((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  };

  const handleFinish = () => {
    if (!name.trim()) {
      setError("Please enter the worker's full name.");
      setStep(1);
      return;
    }
    if (platforms.length === 0) {
      setError("Select at least one work platform.");
      setStep(2);
      return;
    }

    const id = `worker_${Date.now()}`;
    const newProfile: WorkerProfile = {
      id,
      name: name.trim(),
      age: Math.max(18, Math.min(75, age)),
      city: city.trim() || "India",
      occupation,
      language,
      avatarUrl: "",
      platforms,
      monthlyIncomeTarget: Math.max(3000, monthlyIncomeTarget),
      monthlyFixedObligations: Math.max(0, monthlyFixedObligations),
      currentBalance: Math.max(0, currentBalance),
      emergencySavings: Math.max(0, emergencySavings),
      existingMonthlyEmi: Math.max(0, existingMonthlyEmi),
      financialGoals: selectedGoals,
      isSyntheticDemo: false,
    };

    const initialTxns: Transaction[] = [];
    if (seedSampleHistory) {
      // Seed 21 days of realistic baseline shifts from user's target so charts/KaamScore have starting points
      const dailyEarn = Math.round(newProfile.monthlyIncomeTarget / 26);
      const dailyExp = Math.round(Math.max(180, newProfile.monthlyFixedObligations / 45));
      for (let d = 20; d >= 1; d--) {
        if (d % 7 === 3) continue; // 1 rest day per week
        const dt = new Date();
        dt.setDate(dt.getDate() - d);
        const iso = dt.toISOString().slice(0, 10);
        const plat = platforms[d % platforms.length];
        initialTxns.push({
          id: `${id}_init_cr_${d}`,
          date: iso,
          amount: Math.round(dailyEarn * (d % 6 === 0 ? 1.2 : 0.95)),
          type: "credit",
          category: "gig_payout",
          platform: plat,
          description: `${plat} shift payout`,
          source: "manual",
        });
        initialTxns.push({
          id: `${id}_init_dr_${d}`,
          date: iso,
          amount: dailyExp,
          type: "debit",
          category: "fuel_charging",
          platform: "Fuel / Work Ops",
          description: "Daily shift fuel & meal",
          source: "manual",
        });
      }
    }

    const future = new Date();
    future.setDate(future.getDate() + 90);
    const initialGoals: SavingsGoal[] = [
      {
        id: `goal_${Date.now()}`,
        name: selectedGoals[0] || "Emergency Safety Buffer",
        category: "emergency",
        targetAmount: Math.max(15000, newProfile.monthlyFixedObligations * 2),
        currentAmount: newProfile.emergencySavings,
        targetDate: future.toISOString().slice(0, 10),
        cadence: "daily",
      },
    ];

    createWorkerProfile(newProfile, initialTxns, initialGoals);
    setActiveRoute("dashboard");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-8"
    >
      {/* Quick Demo Persona Selector */}
      <div>
        <div className="mb-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Instant Demo Worker Profiles
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Switch between three realistic 90-day gig worker personas—every dashboard, KaamScore, forecast, and AI conversation updates immediately.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Object.values(bundles).map(({ profile, transactions }) => {
            const isSelected = profile.id === activeProfileId;
            return (
              <div
                key={profile.id}
                className={`bg-white rounded-xl p-5 border transition-colors flex flex-col justify-between ${
                  isSelected
                    ? "border-[#00BAF2] ring-2 ring-[#00BAF2]/20"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div>
                  <div className="flex items-center gap-3">
                    <WorkerAvatar
                      name={profile.name}
                      avatarUrl={profile.avatarUrl}
                      sizeClass="w-12 h-12"
                    />
                    <div className="min-w-0">
                      <div className="font-display font-semibold text-sm text-slate-900 truncate">
                        {profile.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {profile.city} · {profile.occupation}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <div className="flex justify-between">
                      <span>Platforms</span>
                      <span className="font-medium text-slate-900">
                        {profile.platforms.slice(0, 2).join(", ")}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Emergency Fund</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {formatINR(profile.emergencySavings)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Monthly EMI</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {formatINR(profile.existingMonthlyEmi)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Ledger History</span>
                      <span className="font-mono text-slate-700 tabular-nums">
                        {transactions.length} entries
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    switchProfile(profile.id);
                    setActiveRoute("dashboard");
                  }}
                  className={`mt-4 w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                    isSelected
                      ? "bg-[#00BAF2]/15 text-[#002E6E]"
                      : "bg-[#002E6E] text-white hover:bg-[#0B1F42]"
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{isSelected ? "Active Profile — View Dashboard" : `Switch to ${profile.name.split(" ")[0]}`}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Multi-Step Custom Worker Onboarding */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-3xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-slate-200">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#00BAF2]" />
              <span>Onboard a New Gig Worker</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Set up personalized income targets, language preference, and safety-net goals.
            </p>
          </div>
          <SegmentedControl<1 | 2 | 3>
            layoutId="onboarding-step-pill"
            value={step}
            onChange={setStep}
            options={[
              { value: 1, label: "1. Profile" },
              { value: 2, label: "2. Cash Flow" },
              { value: 3, label: "3. Goals" },
            ]}
          />
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {error}
          </div>
        )}

        <AnimatePresence mode="wait" initial={false}>
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
              className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(null);
                }}
                placeholder="e.g., Vikram Patil"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00BAF2]/40"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Age</label>
              <input
                type="number"
                min={18}
                max={70}
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00BAF2]/40"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Mumbai, Pune, Bengaluru, Delhi..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00BAF2]/40"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Primary Work Type</label>
              <select
                value={occupation}
                onChange={(e) => setOccupation(e.target.value as Occupation)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#00BAF2]/40"
              >
                <option value="Delivery Partner">Delivery Partner</option>
                <option value="Cab Driver">Cab Driver</option>
                <option value="Logistics Worker">Logistics Worker</option>
                <option value="Freelancer">Freelancer</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Preferred Assistant Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#00BAF2]/40"
              >
                <option value="en">English</option>
                <option value="hi">Hindi (हिन्दी)</option>
                <option value="mr">Marathi (मराठी)</option>
              </select>
            </div>

            <div className="sm:col-span-2 flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  if (!name.trim()) {
                    setError("Enter a name to continue.");
                    return;
                  }
                  setError(null);
                  setStep(2);
                }}
                className="px-5 py-2.5 rounded-lg bg-[#002E6E] text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-[#0B1F42]"
              >
                <span>Next: Income & Expenses</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div
            key="step-2"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
            className="mt-5 space-y-5"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-2">
                Active Gig Platforms
              </label>
              <div className="flex flex-wrap gap-2">
                {PLATFORM_OPTIONS.map((p) => {
                  const selected = platforms.includes(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => togglePlatform(p)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        selected
                          ? "bg-[#002E6E] text-white border-[#002E6E]"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Target Monthly Income (₹)
                </label>
                <input
                  type="number"
                  value={monthlyIncomeTarget}
                  onChange={(e) => setMonthlyIncomeTarget(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Fixed Monthly Expenses — Rent & Bills (₹)
                </label>
                <input
                  type="number"
                  value={monthlyFixedObligations}
                  onChange={(e) => setMonthlyFixedObligations(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Current Liquid Balance (₹)
                </label>
                <input
                  type="number"
                  value={currentBalance}
                  onChange={(e) => setCurrentBalance(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Current Emergency Savings (₹)
                </label>
                <input
                  type="number"
                  value={emergencySavings}
                  onChange={(e) => setEmergencySavings(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Existing Monthly Loan / Vehicle EMI (₹)
                </label>
                <input
                  type="number"
                  value={existingMonthlyEmi}
                  onChange={(e) => setExistingMonthlyEmi(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-5 py-2.5 rounded-lg bg-[#002E6E] text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <span>Next: Goals & Finish</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div
            key="step-3"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
            className="mt-5 space-y-5"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-2">
                Select Primary Financial Goals
              </label>
              <div className="space-y-2">
                {GOAL_TEMPLATES.map((g) => {
                  const selected = selectedGoals.includes(g);
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => toggleGoal(g)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-xs font-medium text-left transition-colors ${
                        selected
                          ? "border-[#002E6E] bg-[#00BAF2]/10 text-[#002E6E]"
                          : "border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span>{g}</span>
                      {selected && <Check className="w-4 h-4" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={seedSampleHistory}
                onChange={(e) => setSeedSampleHistory(e.target.checked)}
                className="mt-0.5"
              />
              <span className="text-xs text-slate-700 leading-relaxed">
                Pre-populate 20 starter daily shifts from my income target (recommended so KaamScore and 7-day forecast are ready immediately; you can upload real statements anytime).
              </span>
            </label>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleFinish}
                className="px-5 py-2.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] transition-colors"
              >
                Create Worker Workspace
              </button>
            </div>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
