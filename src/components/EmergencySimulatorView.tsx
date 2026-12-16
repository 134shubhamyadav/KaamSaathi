import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, ShieldAlert, Wrench } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { computeEmergencySimulation, formatINR } from "../lib/financeEngine";
import { UI_COPY } from "../lib/i18n";
import { AnimatedNumber, SegmentedControl } from "./MotionPrimitives";

export const EmergencySimulatorView: React.FC = () => {
  const { activeProfile, transactions, language } = useWorkspace();
  const m = UI_COPY[language].modules;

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

  const dayUnit = language === "hi" ? "दिन" : language === "mr" ? "दिवस" : "Days";

  const localizedRecoveryPlan =
    language === "en"
      ? sim.recoveryPlan
      : language === "hi"
      ? [
          `काम पर लौटने के बाद कम से कम ${sim.recoveryDays} शिफ्ट तक ${formatINR(sim.dailyRecoverySave)}/शिफ्ट अलग रखें ताकि आपका आपातकालीन फंड फिर से भर सके।`,
          `अतिरिक्त खर्च (${formatINR(sim.shockExpenses)}) को संभालने के लिए गैर-जरूरी खर्च अस्थायी रूप से कम करें।`,
          "आगामी किराये व EMI की राशि को दैनिक खर्च से अलग सुरक्षित रखें।",
        ]
      : [
          `कामावर परतल्यावर किमान ${sim.recoveryDays} शिफ्टसाठी ${formatINR(sim.dailyRecoverySave)}/शिफ्ट बाजूला ठेवा जेणेकरून आपत्कालीन निधी पुन्हा भरेल.`,
          `अचानक आलेला खर्च (${formatINR(sim.shockExpenses)}) भरून काढण्यासाठी अनावश्यक खर्च काही दिवस टाळा.`,
          "पुढील भाडे आणि EMI ची रक्कम दैनंदिन खर्चापासून वेगळी सुरक्षित ठेवा.",
        ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div>
        <h2 className="font-display text-2xl font-extrabold text-[#071B35] tracking-tight">
          {m.emergencyTitle}
        </h2>
        <p className="text-xs text-[#667085] mt-1">{m.emergencySub}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls */}
        <div className="lg:col-span-5 ks-card p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-[#00BAF2]" />
            <h3 className="font-display font-bold text-base text-[#071B35]">{m.scenarioLabel}</h3>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#101828] mb-2">
              {m.daysOffLabel}
            </label>
            <SegmentedControl<number>
              layoutId="emergency-days-pill"
              value={daysWithoutWork}
              onChange={setDaysWithoutWork}
              className="w-full grid grid-cols-3"
              options={[
                { value: 3, label: `3 ${dayUnit}` },
                { value: 7, label: `7 ${dayUnit}` },
                { value: 15, label: `15 ${dayUnit}` },
              ]}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#101828] mb-2">
              {m.recoveryDropLabel}
            </label>
            <SegmentedControl<number>
              layoutId="emergency-drop-pill"
              value={incomeDropPct}
              onChange={setIncomeDropPct}
              className="w-full grid grid-cols-3"
              options={[
                {
                  value: 0,
                  label:
                    language === "hi"
                      ? "सामान्य (0%)"
                      : language === "mr"
                      ? "सामान्य (0%)"
                      : "Normal (0%)",
                },
                {
                  value: 25,
                  label:
                    language === "hi" ? "-25% कमी" : language === "mr" ? "-25% घट" : "-25% Drop",
                },
                {
                  value: 50,
                  label:
                    language === "hi" ? "-50% कमी" : language === "mr" ? "-50% घट" : "-50% Drop",
                },
              ]}
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium text-[#101828] mb-2">
              <span>{m.medicalExpLabel}</span>
              <span className="font-mono font-bold text-[#071B35] tabular-nums">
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
              className="w-full accent-[#071B35] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium text-[#101828] mb-2">
              <span>{m.repairExpLabel}</span>
              <span className="font-mono font-bold text-[#071B35] tabular-nums">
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
              className="w-full accent-[#071B35] cursor-pointer"
            />
          </div>
        </div>

        {/* Simulation Outcome */}
        <div className="lg:col-span-7 space-y-4">
          {sim.projectedDeficit > 0 ? (
            <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-950">
              <ShieldAlert className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
              <div>
                <div className="font-display font-bold text-base">
                  {m.deficitLabel}: {formatINR(sim.projectedDeficit)}
                </div>
                <p className="text-xs mt-1 leading-relaxed">
                  {language === "hi"
                    ? `आपात स्थिति में कुल नकदी की ज़रूरत (${formatINR(sim.totalCashNeeded)}) आपके मौजूदा आपातकालीन फंड व बैलेंस से अधिक है।`
                    : language === "mr"
                    ? `आपत्कालीन परिस्थितीत लागणारी एकूण रक्कम (${formatINR(sim.totalCashNeeded)}) तुमच्या सध्याच्या आपत्कालीन निधी व बॅलन्सपेक्षा जास्त आहे.`
                    : `Total emergency cash needed (${formatINR(sim.totalCashNeeded)}) exceeds your current emergency buffer and liquid account balance.`}
                </p>
              </div>
            </div>
          ) : (
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-emerald-950">
              <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
              <div>
                <div className="font-display font-bold text-base">{m.shockAbsorbedTitle}</div>
                <p className="text-xs mt-1 leading-relaxed">
                  {language === "hi"
                    ? `आपकी बचत और बैलेंस ने इस संकट को संभाल लिया है और ${formatINR(sim.remainingSafetyBuffer)} अभी भी सुरक्षित बचे हैं।`
                    : language === "mr"
                    ? `तुमची बचत आणि बॅलन्सने हा धक्का सहन केला असून अजूनही ${formatINR(sim.remainingSafetyBuffer)} सुरक्षित शिल्लक आहेत.`
                    : `Your emergency savings and balance cover this disruption with ${formatINR(sim.remainingSafetyBuffer)} still remaining in reserve.`}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="ks-card p-5">
              <div className="text-xs font-medium text-[#667085]">{m.lostIncomeLabel}</div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-[#F59E0B] tabular-nums">
                <AnimatedNumber value={sim.lostIncome} formatter={(v) => formatINR(v)} />
              </div>
              <div className="text-[11px] text-[#667085] mt-1">
                {daysWithoutWork} {dayUnit} + {incomeDropPct}%
              </div>
            </div>

            <div className="ks-card p-5">
              <div className="text-xs font-medium text-[#667085]">
                {language === "hi"
                  ? "कुल तत्काल नकदी की ज़रूरत"
                  : language === "mr"
                  ? "एकूण तातडीची रोख गरज"
                  : "Total Immediate Cash Needed"}
              </div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-[#071B35] tabular-nums">
                <AnimatedNumber value={sim.totalCashNeeded} formatter={(v) => formatINR(v)} />
              </div>
              <div className="text-[11px] text-[#667085] mt-1 tabular-nums">
                {formatINR(sim.ongoingEssentialExpenses)} + {formatINR(sim.shockExpenses)}
              </div>
            </div>

            <div className="ks-card p-5">
              <div className="text-xs font-medium text-[#667085]">
                {language === "hi"
                  ? "आपातकालीन फंड से कवर"
                  : language === "mr"
                  ? "आपत्कालीन निधीतून भरपाई"
                  : "Covered by Emergency Buffer"}
              </div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-[#14B8A6] tabular-nums">
                <AnimatedNumber
                  value={sim.coveredByEmergencyFund}
                  formatter={(v) => formatINR(v)}
                />
              </div>
              <div className="text-[11px] text-[#667085] mt-1 tabular-nums">
                {UI_COPY[language].dashboard.liquidBalanceLabel} {formatINR(sim.coveredByBalance)}
              </div>
            </div>

            <div className="ks-dark-panel rounded-2xl p-5">
              <div className="text-xs font-medium text-[#00BAF2]">
                {language === "hi"
                  ? "रिकवरी बचत लक्ष्य"
                  : language === "mr"
                  ? "रिकव्हरी बचत लक्ष्य"
                  : "Recovery Pace Target"}
              </div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
                <AnimatedNumber value={sim.dailyRecoverySave} formatter={(v) => formatINR(v)} />
                {UI_COPY[language].landing.perShift}
              </div>
              <div className="text-[11px] text-slate-300 mt-1 tabular-nums">
                {language === "hi"
                  ? `लगभग ${sim.recoveryDays} शिफ्ट में फंड फिर से पूरा होगा`
                  : language === "mr"
                  ? `सुमारे ${sim.recoveryDays} शिफ्टमध्ये निधी पुन्हा पूर्ण होईल`
                  : `Restores buffer in ~${sim.recoveryDays} workdays`}
              </div>
            </div>
          </div>

          {/* Visual Shock Coverage Composition */}
          {sim.totalCashNeeded > 0 && (
            <div className="ks-card p-5 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-display font-bold text-[#071B35]">
                  {language === "hi"
                    ? "आपातकालीन नकदी कवरेज संरचना"
                    : language === "mr"
                    ? "आपत्कालीन रोख कव्हरेज रचना"
                    : "Shock Coverage Breakdown"}
                </span>
                <span className="font-mono font-semibold text-[#071B35] tabular-nums">
                  {formatINR(sim.totalCashNeeded)}
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-[#F5F7FB] overflow-hidden flex">
                {sim.coveredByEmergencyFund > 0 && (
                  <div
                    className="h-full bg-[#14B8A6]"
                    style={{
                      width: `${Math.round((sim.coveredByEmergencyFund / sim.totalCashNeeded) * 100)}%`,
                    }}
                  />
                )}
                {sim.coveredByBalance > 0 && (
                  <div
                    className="h-full bg-[#00BAF2]"
                    style={{
                      width: `${Math.round((sim.coveredByBalance / sim.totalCashNeeded) * 100)}%`,
                    }}
                  />
                )}
                {sim.projectedDeficit > 0 && (
                  <div
                    className="h-full bg-[#EF4444]"
                    style={{
                      width: `${Math.round((sim.projectedDeficit / sim.totalCashNeeded) * 100)}%`,
                    }}
                  />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#667085] tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#14B8A6]" />
                  {UI_COPY[language].dashboard.emergencyFund}: {formatINR(sim.coveredByEmergencyFund)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#00BAF2]" />
                  {UI_COPY[language].dashboard.liquidBalanceLabel} {formatINR(sim.coveredByBalance)}
                </span>
                {sim.projectedDeficit > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-[#EF4444] font-medium">
                    <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
                    {m.deficitLabel}: {formatINR(sim.projectedDeficit)}
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="ks-card p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#071B35]">
              <AlertTriangle className="w-4 h-4 text-[#00BAF2]" />
              <span>
                {language === "hi"
                  ? "सुधारित रिकवरी योजना"
                  : language === "mr"
                  ? "नियोजित रिकव्हरी आराखडा"
                  : "Deterministic Recovery Plan"}
              </span>
            </div>
            <ul className="space-y-2 text-xs text-[#101828] leading-relaxed">
              {localizedRecoveryPlan.map((step, i) => (
                <li key={i} className="pb-2.5 border-b border-[#E7ECF2] last:border-0 last:pb-0">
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
