import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronRight, UserCheck, UserPlus } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { formatINR } from "../lib/financeEngine";
import { UI_COPY, getOccupationLabel } from "../lib/i18n";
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

const SUGGESTED_GOALS_BY_LANG: Record<Language, string[]> = {
  en: [
    "Build 2-month emergency safety buffer",
    "Save for vehicle maintenance & tyres",
    "Pay off two-wheeler / cab EMI early",
    "Family medical & school reserve",
    "Upgrade to EV scooter / vehicle downpayment",
  ],
  hi: [
    "2 महीने का आपातकालीन सुरक्षा बफ़र बनाना",
    "वाहन सर्विस और टायर के लिए बचत",
    "बाइक / कैब की EMI समय से पहले चुकाना",
    "परिवार के स्वास्थ्य और स्कूल के लिए फंड",
    "EV स्कूटर / नए वाहन के डाउनपेमेंट की बचत",
  ],
  mr: [
    "2 महिन्यांचा आपत्कालीन सुरक्षा बफर तयार करणे",
    "वाहन सर्व्हिस आणि टायरसाठी बचत",
    "दुचाकी / कॅबचे कर्ज लवकर फेडणे",
    "कुटुंबाच्या आरोग्य व शिक्षणासाठी निधी",
    "EV स्कूटर / नवीन वाहनाच्या डाऊनपेमेंटसाठी बचत",
  ],
};

export const OnboardingView: React.FC = () => {
  const {
    bundles,
    activeProfileId,
    switchProfile,
    createWorkerProfile,
    setActiveRoute,
    language: uiLang,
  } = useWorkspace();

  const m = UI_COPY[uiLang].modules;
  const suggestedGoals = SUGGESTED_GOALS_BY_LANG[uiLang] ?? SUGGESTED_GOALS_BY_LANG.en;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState("");
  const [age, setAge] = useState(28);
  const [city, setCity] = useState("Mumbai");
  const [occupation, setOccupation] = useState<Occupation>("Delivery Partner");
  const [preferredLang, setPreferredLang] = useState<Language>(uiLang);
  const [platforms, setPlatforms] = useState<string[]>(["Zomato", "Swiggy"]);
  const [monthlyIncomeTarget, setMonthlyIncomeTarget] = useState(25000);
  const [monthlyFixedObligations, setMonthlyFixedObligations] = useState(9000);
  const [currentBalance, setCurrentBalance] = useState(5000);
  const [emergencySavings, setEmergencySavings] = useState(6000);
  const [existingMonthlyEmi, setExistingMonthlyEmi] = useState(2500);
  const [selectedGoals, setSelectedGoals] = useState<string[]>([suggestedGoals[0]]);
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
      setError(
        uiLang === "hi"
          ? "कृपया वर्कर का पूरा नाम दर्ज करें।"
          : uiLang === "mr"
          ? "कृपया कामगाराचे पूर्ण नाव टाका."
          : "Please enter the worker's full name."
      );
      setStep(1);
      return;
    }
    if (platforms.length === 0) {
      setError(
        uiLang === "hi"
          ? "कृपया कम से कम एक काम का प्लेटफ़ॉर्म चुनें।"
          : uiLang === "mr"
          ? "कृपया किमान एक कामाचे प्लॅटफॉर्म निवडा."
          : "Select at least one work platform."
      );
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
      language: preferredLang,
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
      const dailyEarn = Math.round(newProfile.monthlyIncomeTarget / 26);
      const dailyExp = Math.round(Math.max(180, newProfile.monthlyFixedObligations / 45));
      for (let d = 20; d >= 1; d--) {
        if (d % 7 === 3) continue;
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
          <h2 className="font-display text-2xl font-extrabold text-[#15263D] tracking-tight">
            {m.onboardingTitle}
          </h2>
          <p className="text-xs text-[#607188] mt-1">{m.onboardingSub}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Object.values(bundles).map(({ profile, transactions }) => {
            const isSelected = profile.id === activeProfileId;
            return (
              <div
                key={profile.id}
                className={`ks-card p-5 transition-all flex flex-col justify-between ${
                  isSelected
                    ? "border-[#2563EB] ring-2 ring-[#2563EB]/20 bg-[#F8FAFD]"
                    : "hover:border-[#CBD5E1]"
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
                      <div className="font-display font-bold text-sm text-[#15263D] truncate">
                        {profile.name}
                      </div>
                      <div className="text-xs text-[#607188]">
                        {profile.city} · {getOccupationLabel(profile.occupation, uiLang)}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 space-y-1.5 text-xs text-[#607188]">
                    <div className="flex justify-between">
                      <span>{UI_COPY[uiLang].dashboard.colPlatform}</span>
                      <span className="font-medium text-[#15263D]">
                        {profile.platforms.slice(0, 2).join(", ")}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>{UI_COPY[uiLang].dashboard.emergencyFund}</span>
                      <span className="font-mono font-semibold text-[#15263D] tabular-nums">
                        {formatINR(profile.emergencySavings)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>
                        {uiLang === "hi"
                          ? "मासिक EMI"
                          : uiLang === "mr"
                          ? "मासिक EMI"
                          : "Monthly EMI"}
                      </span>
                      <span className="font-mono font-semibold text-[#15263D] tabular-nums">
                        {formatINR(profile.existingMonthlyEmi)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>
                        {uiLang === "hi"
                          ? "लेन-देन इतिहास"
                          : uiLang === "mr"
                          ? "व्यवहार नोंदी"
                          : "Ledger History"}
                      </span>
                      <span className="font-mono text-[#15263D] tabular-nums">
                        {transactions.length}{" "}
                        {uiLang === "hi"
                          ? "प्रविष्टियाँ"
                          : uiLang === "mr"
                          ? "नोंदी"
                          : "entries"}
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
                  className={`mt-4 w-full py-2.5 px-3 min-h-[40px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#EEF3F8] border border-[#DFE7F1] text-[#15263D] hover:bg-[#E4ECF5]"
                      : "bg-[#15263D] text-white hover:bg-[#263E5E]"
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>
                    {isSelected
                      ? uiLang === "hi"
                        ? "सक्रिय प्रोफ़ाइल — डैशबोर्ड देखें"
                        : uiLang === "mr"
                        ? "सक्रिय प्रोफाइल — डॅशबोर्ड पहा"
                        : "Active Profile — View Dashboard"
                      : uiLang === "hi"
                      ? `${profile.name.split(" ")[0]} पर स्विच करें`
                      : uiLang === "mr"
                      ? `${profile.name.split(" ")[0]} वर स्विच करा`
                      : `Switch to ${profile.name.split(" ")[0]}`}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Multi-Step Custom Worker Onboarding */}
      <div className="ks-card-elevated p-6 sm:p-7 max-w-3xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-[#DFE7F1]">
          <div>
            <h3 className="font-display text-lg font-bold text-[#15263D] flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#2563EB]" />
              <span>{m.customSetupTitle}</span>
            </h3>
            <p className="text-xs text-[#607188] mt-0.5">
              {uiLang === "hi"
                ? "अपनी आय का लक्ष्य, भाषा और सुरक्षा लक्ष्य चुनें।"
                : uiLang === "mr"
                ? "तुमचे उत्पन्न लक्ष्य, भाषा आणि सुरक्षा उद्दिष्टे निवडा."
                : "Set up personalized income targets, language preference, and safety-net goals."}
            </p>
          </div>
          <SegmentedControl<1 | 2 | 3>
            layoutId="onboarding-step-pill"
            value={step}
            onChange={setStep}
            options={[
              {
                value: 1,
                label:
                  uiLang === "hi" ? "1. प्रोफ़ाइल" : uiLang === "mr" ? "1. प्रोफाइल" : "1. Profile",
              },
              {
                value: 2,
                label:
                  uiLang === "hi" ? "2. कैश फ़्लो" : uiLang === "mr" ? "2. कॅश फ्लो" : "2. Cash Flow",
              },
              {
                value: 3,
                label: uiLang === "hi" ? "3. लक्ष्य" : uiLang === "mr" ? "3. उद्दिष्टे" : "3. Goals",
              },
            ]}
          />
        </div>

        {/* 3-step visual progress track */}
        <div className="mt-4 w-full h-1.5 bg-[#EEF3F8] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#2563EB] rounded-full transition-all duration-300"
            style={{ width: `${Math.round((step / 3) * 100)}%` }}
          />
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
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
                <label className="block text-xs font-medium text-[#15263D] mb-1">
                  {uiLang === "hi" ? "पूरा नाम" : uiLang === "mr" ? "पूर्ण नाव" : "Full Name"}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setError(null);
                  }}
                  placeholder={
                    uiLang === "hi"
                      ? "जैसे: विक्रम पाटिल"
                      : uiLang === "mr"
                      ? "उदा. विक्रम पाटील"
                      : "e.g., Vikram Patil"
                  }
                  className="w-full px-3.5 py-2.5 text-sm text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#15263D] mb-1">
                  {uiLang === "hi" ? "उम्र" : uiLang === "mr" ? "वय" : "Age"}
                </label>
                <input
                  type="number"
                  min={18}
                  max={70}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#15263D] mb-1">
                  {uiLang === "hi" ? "शहर" : uiLang === "mr" ? "शहर" : "City"}
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Mumbai, Pune, Bengaluru, Delhi..."
                  className="w-full px-3.5 py-2.5 text-sm text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#15263D] mb-1">
                  {uiLang === "hi"
                    ? "मुख्य काम का प्रकार"
                    : uiLang === "mr"
                    ? "मुख्य कामाचा प्रकार"
                    : "Primary Work Type"}
                </label>
                <select
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value as Occupation)}
                  className="w-full px-3.5 py-2.5 text-sm text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                >
                  <option value="Delivery Partner">
                    {getOccupationLabel("Delivery Partner", uiLang)}
                  </option>
                  <option value="Cab Driver">{getOccupationLabel("Cab Driver", uiLang)}</option>
                  <option value="Logistics Worker">
                    {getOccupationLabel("Logistics Worker", uiLang)}
                  </option>
                  <option value="Freelancer">{getOccupationLabel("Freelancer", uiLang)}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#15263D] mb-1">
                  {uiLang === "hi"
                    ? "पसंदीदा भाषा"
                    : uiLang === "mr"
                    ? "आवडती भाषा"
                    : "Preferred Assistant Language"}
                </label>
                <select
                  value={preferredLang}
                  onChange={(e) => setPreferredLang(e.target.value as Language)}
                  className="w-full px-3.5 py-2.5 text-sm text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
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
                      setError(
                        uiLang === "hi"
                          ? "आगे बढ़ने के लिए नाम लिखें।"
                          : uiLang === "mr"
                          ? "पुढे जाण्यासाठी नाव टाका."
                          : "Enter a name to continue."
                      );
                      return;
                    }
                    setError(null);
                    setStep(2);
                  }}
                  className="px-5 py-2.5 min-h-[40px] rounded-xl bg-[#15263D] text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-[#263E5E] cursor-pointer transition-colors"
                >
                  <span>{m.nextStep}</span>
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
                <label className="block text-xs font-medium text-[#15263D] mb-2">
                  {uiLang === "hi"
                    ? "सक्रिय गिग प्लेटफ़ॉर्म चुनें"
                    : uiLang === "mr"
                    ? "सक्रिय गिग प्लॅटफॉर्म निवडा"
                    : "Active Gig Platforms"}
                </label>
                <div className="flex flex-wrap gap-2">
                  {PLATFORM_OPTIONS.map((p) => {
                    const selected = platforms.includes(p);
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => togglePlatform(p)}
                        className={`px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                          selected
                            ? "bg-[#15263D] text-white border-[#15263D]"
                            : "bg-white text-[#15263D] border-[#DFE7F1] hover:bg-[#F8FAFD]"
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
                  <label className="block text-xs font-medium text-[#15263D] mb-1">
                    {uiLang === "hi"
                      ? "मासिक कमाई लक्ष्य (₹)"
                      : uiLang === "mr"
                      ? "मासिक उत्पन्न लक्ष्य (₹)"
                      : "Target Monthly Income (₹)"}
                  </label>
                  <input
                    type="number"
                    value={monthlyIncomeTarget}
                    onChange={(e) => setMonthlyIncomeTarget(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#15263D] mb-1">
                    {uiLang === "hi"
                      ? "तय मासिक खर्च — किराया व बिल (₹)"
                      : uiLang === "mr"
                      ? "निश्चित मासिक खर्च — भाडे व बिले (₹)"
                      : "Fixed Monthly Expenses — Rent & Bills (₹)"}
                  </label>
                  <input
                    type="number"
                    value={monthlyFixedObligations}
                    onChange={(e) => setMonthlyFixedObligations(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#15263D] mb-1">
                    {uiLang === "hi"
                      ? "मौजूदा नकद बैलेंस (₹)"
                      : uiLang === "mr"
                      ? "सध्याचा रोख बॅलन्स (₹)"
                      : "Current Liquid Balance (₹)"}
                  </label>
                  <input
                    type="number"
                    value={currentBalance}
                    onChange={(e) => setCurrentBalance(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#15263D] mb-1">
                    {uiLang === "hi"
                      ? "मौजूदा आपातकालीन बचत (₹)"
                      : uiLang === "mr"
                      ? "सध्याची आपत्कालीन बचत (₹)"
                      : "Current Emergency Savings (₹)"}
                  </label>
                  <input
                    type="number"
                    value={emergencySavings}
                    onChange={(e) => setEmergencySavings(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#15263D] mb-1">
                    {uiLang === "hi"
                      ? "मौजूदा मासिक लोन / वाहन EMI (₹)"
                      : uiLang === "mr"
                      ? "सध्याचा मासिक कर्ज / वाहन EMI (₹)"
                      : "Existing Monthly Loan / Vehicle EMI (₹)"}
                  </label>
                  <input
                    type="number"
                    value={existingMonthlyEmi}
                    onChange={(e) => setExistingMonthlyEmi(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 min-h-[40px] rounded-xl border border-[#DFE7F1] text-xs font-semibold text-[#607188] hover:text-[#15263D] cursor-pointer"
                >
                  {m.backStep}
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-5 py-2.5 min-h-[40px] rounded-xl bg-[#15263D] text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-[#263E5E] cursor-pointer transition-colors"
                >
                  <span>{m.nextStep}</span>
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
                <label className="block text-xs font-medium text-[#15263D] mb-2">
                  {uiLang === "hi"
                    ? "मुख्य वित्तीय लक्ष्य चुनें"
                    : uiLang === "mr"
                    ? "मुख्य आर्थिक उद्दिष्टे निवडा"
                    : "Select Primary Financial Goals"}
                </label>
                <div className="space-y-2">
                  {suggestedGoals.map((g) => {
                    const selected = selectedGoals.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => toggleGoal(g)}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 min-h-[40px] rounded-xl border text-xs font-medium text-left transition-colors cursor-pointer ${
                          selected
                            ? "border-[#2563EB] bg-[#2563EB]/8 text-[#15263D]"
                            : "border-[#DFE7F1] text-[#15263D] hover:bg-[#F8FAFD]"
                        }`}
                      >
                        <span>{g}</span>
                        {selected && <Check className="w-4 h-4 text-[#2563EB]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#F8FAFD] border border-[#DFE7F1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={seedSampleHistory}
                  onChange={(e) => setSeedSampleHistory(e.target.checked)}
                  className="mt-0.5"
                />
                <span className="text-xs text-[#15263D] leading-relaxed">
                  {uiLang === "hi"
                    ? "मेरी कमाई लक्ष्य के अनुसार 20 शुरुआती दैनिक शिफ्ट जोड़ें (अनुशंसित, ताकि कामस्कोर व 7-दिन का अनुमान तुरंत तैयार हो)।"
                    : uiLang === "mr"
                    ? "माझ्या उत्पन्न लक्ष्यानुसार 20 सुरुवातीच्या दैनिक शिफ्ट जोडा (शिफारस केलेले, जेणेकरून कामस्कोअर आणि 7-दिवसांचा अंदाज लगेच दिसेल)."
                    : "Pre-populate 20 starter daily shifts from my income target (recommended so KaamScore and 7-day forecast are ready immediately; you can upload real statements anytime)."}
                </span>
              </label>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2 min-h-[40px] rounded-xl border border-[#DFE7F1] text-xs font-semibold text-[#607188] hover:text-[#15263D] cursor-pointer"
                >
                  {m.backStep}
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  className="px-5 py-2.5 min-h-[40px] rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] transition-colors cursor-pointer"
                >
                  {m.createWorkspaceBtn}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
