import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { computeLoanAffordability, formatINR } from "../lib/financeEngine";
import { UI_COPY } from "../lib/i18n";
import { AnimatedNumber, SegmentedControl } from "./MotionPrimitives";

export const LoanAffordabilityView: React.FC = () => {
  const { activeProfile, transactions, language } = useWorkspace();
  const m = UI_COPY[language].modules;

  const [principal, setPrincipal] = useState(45000);
  const [annualRatePct, setAnnualRatePct] = useState(16);
  const [tenureMonths, setTenureMonths] = useState(12);

  const result = useMemo(
    () =>
      computeLoanAffordability(activeProfile, transactions, {
        principal,
        annualRatePct,
        tenureMonths,
      }),
    [activeProfile, transactions, principal, annualRatePct, tenureMonths]
  );

  const isComfortable = result.verdict === "Comfortable";
  const isStretch = result.verdict === "Stretch — Caution";

  const localizedVerdict =
    language === "hi"
      ? isComfortable
        ? "सुरक्षित और किफ़ायती"
        : isStretch
        ? "मध्यम दबाव — सावधानी रखें"
        : "अधिक जोखिम — दोबारा सोचें"
      : language === "mr"
      ? isComfortable
        ? "सोयीस्कर आणि सुरक्षित"
        : isStretch
        ? "मध्यम ताण — काळजी घ्या"
        : "उच्च धोका — पुनर्विचार करा"
      : result.verdict;

  const localizedExplanation =
    language === "hi"
      ? `अनुमानित मासिक कमाई के 82% सुरक्षित स्तर (${formatINR(result.conservativeMonthlyIncome)}) पर कुल EMI बोझ ${result.dtiPct}% रहता है और खर्च के बाद लगभग ${formatINR(result.postLoanSurplus)} बचत रह जाती है।`
      : language === "mr"
      ? `अंदाजित मासिक उत्पन्नाच्या 82% सुरक्षित पातळीवर (${formatINR(result.conservativeMonthlyIncome)}) एकूण EMI भार ${result.dtiPct}% राहतो आणि त्यानंतर सुमारे ${formatINR(result.postLoanSurplus)} शिल्लक राहते.`
      : result.explanation;

  const moUnit = language === "hi" ? "माह" : language === "mr" ? "महिने" : "months";
  const moShort = language === "hi" ? "म" : language === "mr" ? "म" : "m";

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div>
        <h2 className="font-display text-2xl font-extrabold text-[#071B35] tracking-tight">
          {m.loansTitle}
        </h2>
        <p className="text-xs text-[#667085] mt-1">{m.loansSub}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Inputs */}
        <div className="lg:col-span-5 ks-card p-6 space-y-5">
          <h3 className="font-display font-bold text-base text-[#071B35]">{m.loanParamsTitle}</h3>

          <div>
            <div className="flex justify-between text-xs font-medium text-[#101828] mb-2">
              <span>{m.loanAmountLabel}</span>
              <span className="font-mono font-bold text-[#2563EB] tabular-nums">
                {formatINR(principal)}
              </span>
            </div>
            <input
              type="range"
              min={5000}
              max={250000}
              step={5000}
              value={principal}
              onChange={(e) => setPrincipal(Number(e.target.value))}
              className="w-full accent-[#071B35] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-[#667085] mt-1">
              <span>₹5,000</span>
              <span>₹2,50,000</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium text-[#101828] mb-2">
              <span>{m.interestRateLabel}</span>
              <span className="font-mono font-bold text-[#2563EB] tabular-nums">
                {annualRatePct}% p.a.
              </span>
            </div>
            <input
              type="range"
              min={8}
              max={36}
              step={0.5}
              value={annualRatePct}
              onChange={(e) => setAnnualRatePct(Number(e.target.value))}
              className="w-full accent-[#071B35] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-[#667085] mt-1">
              <span>
                {language === "hi" ? "8% (सुरक्षित लोन)" : language === "mr" ? "8% (तारण कर्ज)" : "8% (Secured)"}
              </span>
              <span>
                {language === "hi" ? "36% (महंगा ऐप लोन)" : language === "mr" ? "36% (महागडे अ‍ॅप कर्ज)" : "36% (High-cost app loan)"}
              </span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium text-[#101828] mb-2">
              <span>{m.tenureLabel}</span>
              <span className="font-mono font-bold text-[#071B35] tabular-nums">
                {tenureMonths} {moUnit}
              </span>
            </div>
            <SegmentedControl<number>
              layoutId="loan-tenure-pill"
              value={tenureMonths}
              onChange={setTenureMonths}
              className="w-full grid grid-cols-5"
              options={[
                { value: 6, label: `6${moShort}` },
                { value: 12, label: `12${moShort}` },
                { value: 18, label: `18${moShort}` },
                { value: 24, label: `24${moShort}` },
                { value: 36, label: `36${moShort}` },
              ]}
            />
          </div>
        </div>

        {/* Right Output & Cash Flow Analysis */}
        <div className="lg:col-span-7 space-y-4">
          {/* Verdict Banner */}
          <div
            className={`rounded-2xl p-5 border flex items-start gap-3 ${
              isComfortable
                ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                : isStretch
                ? "bg-amber-50 border-amber-200 text-amber-950"
                : "bg-rose-50 border-rose-200 text-rose-950"
            }`}
          >
            {isComfortable ? (
              <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
            ) : isStretch ? (
              <AlertTriangle className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-display font-bold text-base">
                {UI_COPY[language].landing.verdictLabel}: {localizedVerdict}
              </div>
              <p className="mt-1 text-xs leading-relaxed">{localizedExplanation}</p>
            </div>
          </div>

          {/* Numeric Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="ks-dark-panel rounded-2xl p-5">
              <div className="text-xs font-medium text-[#00BAF2]">{m.proposedEmiLabel}</div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
                <AnimatedNumber value={result.emi} formatter={(v) => formatINR(v)} />
              </div>
            </div>
            <div className="ks-card p-5">
              <div className="text-xs font-medium text-[#667085]">{m.totalInterestLabel}</div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-[#F59E0B] tabular-nums">
                <AnimatedNumber value={result.totalInterest} formatter={(v) => formatINR(v)} />
              </div>
            </div>
            <div className="ks-card p-5">
              <div className="text-xs font-medium text-[#667085]">{m.totalRepayLabel}</div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-[#071B35] tabular-nums">
                <AnimatedNumber value={result.totalRepayment} formatter={(v) => formatINR(v)} />
              </div>
            </div>
          </div>

          {/* Cash Flow Stress Table */}
          <div className="ks-card p-6 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display font-bold text-sm text-[#071B35]">{m.stressTableTitle}</h4>
              <span className="font-mono font-semibold text-[#071B35] tabular-nums">
                DTI {result.dtiPct}%
              </span>
            </div>

            {/* Visual DTI Safety Threshold Bar */}
            <div>
              <div className="w-full h-2.5 rounded-full bg-[#F5F7FB] border border-[#E7ECF2] overflow-hidden relative">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isComfortable ? "bg-[#14B8A6]" : isStretch ? "bg-[#F59E0B]" : "bg-[#EF4444]"
                  }`}
                  style={{ width: `${Math.min(100, Math.round((result.dtiPct / 65) * 100))}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-[#667085] mt-1 tabular-nums">
                <span>0%</span>
                <span className="font-medium text-[#071B35]">
                  {language === "hi"
                    ? "सुरक्षित सीमा ≤ 35%"
                    : language === "mr"
                    ? "सुरक्षित मर्यादा ≤ 35%"
                    : "Safe Ceiling ≤ 35%"}
                </span>
                <span>65%+</span>
              </div>
            </div>

            <div className="divide-y divide-[#E7ECF2]">
              <div className="py-2.5 flex justify-between">
                <span className="text-[#667085]">
                  {language === "hi"
                    ? "सुरक्षित मासिक गिग कमाई (82%)"
                    : language === "mr"
                    ? "सुरक्षित मासिक गिग उत्पन्न (82%)"
                    : "Conservative Monthly Gig Income"}
                </span>
                <span className="font-mono font-semibold text-[#071B35] tabular-nums">
                  {formatINR(result.conservativeMonthlyIncome)}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-[#667085]">
                  {language === "hi"
                    ? "मौजूदा मासिक EMI"
                    : language === "mr"
                    ? "सध्याचा मासिक EMI"
                    : "Existing Monthly EMI"}
                </span>
                <span className="font-mono font-semibold text-[#071B35] tabular-nums">
                  {formatINR(result.existingEmi)}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-[#667085]">
                  {language === "hi"
                    ? "नई + पुरानी कुल मासिक EMI"
                    : language === "mr"
                    ? "एकूण मासिक EMI भार"
                    : "Combined Monthly EMI Burden"}
                </span>
                <span className="font-mono font-semibold text-[#2563EB] tabular-nums">
                  {formatINR(result.combinedMonthlyEmi)} ({result.dtiPct}%)
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-[#667085]">
                  {language === "hi"
                    ? "नई EMI के बाद मासिक शेष बचत"
                    : language === "mr"
                    ? "नवीन EMI नंतरची मासिक शिल्लक"
                    : "Estimated Monthly Surplus After New EMI"}
                </span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    result.postLoanSurplus < 2000 ? "text-[#EF4444]" : "text-[#16A34A]"
                  }`}
                >
                  {formatINR(result.postLoanSurplus)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Responsible Lending Notice */}
      <div className="bg-white border border-[#E7ECF2] rounded-2xl p-4 flex items-start gap-2.5 text-xs text-[#667085]">
        <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
        <span>
          {language === "hi"
            ? "यह केवल शैक्षणिक लोन क्षमता सिमुलेशन है। कामसाथी कोई ऋण स्वीकृति या क्रेडिट ऑफ़र जारी नहीं करता। किसी भी लोन समझौते पर हस्ताक्षर से पहले RBI-पंजीकृत ऋणदाता की वास्तविक APR व शर्तें अवश्य जांचें।"
            : language === "mr"
            ? "हे केवळ शैक्षणिक कर्ज क्षमता सिम्युलेशन आहे. कामसाथी कोणतीही कर्ज मंजुरी देत नाही. कोणत्याही कर्जावर स्वाक्षरी करण्यापूर्वी RBI-नोंदणीकृत संस्थेचे प्रत्यक्ष व्याजदर व अटी तपासा."
            : "Educational affordability simulation only. KaamSaathi does not issue loan approvals, sanction letters, or credit offers here. Always verify RBI-registered lender APRs and Key Fact Statements (KFS) before signing any loan agreement."}
        </span>
      </div>
    </motion.div>
  );
};
