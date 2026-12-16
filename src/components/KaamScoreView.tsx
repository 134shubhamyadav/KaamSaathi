import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, Lightbulb } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { computeKaamScore } from "../lib/financeEngine";
import { UI_COPY, getScoreComponentLabel, getTierLabel } from "../lib/i18n";
import { EASE_OUT_EXPO, STAGGER_CONTAINER, STAGGER_ITEM } from "../lib/motion";
import { AnimatedNumber } from "./MotionPrimitives";

export const KaamScoreView: React.FC = () => {
  const { activeProfile, transactions, setActiveRoute, language } = useWorkspace();
  const m = UI_COPY[language].modules;

  const score = useMemo(
    () => computeKaamScore(activeProfile, transactions),
    [activeProfile, transactions]
  );

  const ringPct = score.status === "ready" ? Math.round((score.totalScore / 1000) * 100) : 0;
  const circumference = 2 * Math.PI * 64;
  const dashOffset = circumference - (ringPct / 100) * circumference;

  const localizedStrengths =
    language === "en"
      ? score.strengths
      : score.components
          .filter((c) => c.score / c.maxScore >= 0.7)
          .map((c) => {
            const name = getScoreComponentLabel(c.key, c.label, language);
            return language === "hi"
              ? `${name}: मजबूत प्रदर्शन (${c.score}/${c.maxScore})`
              : `${name}: भक्कम कामगिरी (${c.score}/${c.maxScore})`;
          });

  const displayStrengths =
    localizedStrengths.length > 0
      ? localizedStrengths
      : [
          language === "hi"
            ? `${score.payoutCount} प्लेटफॉर्म पेआउट रिकॉर्ड उपलब्ध हैं।`
            : language === "mr"
            ? `${score.payoutCount} प्लॅटफॉर्म पेआउट नोंदी उपलब्ध आहेत.`
            : score.strengths[0] ?? "Steady logging active.",
        ];

  const localizedRecommendations =
    language === "en"
      ? score.recommendations
      : score.components
          .slice()
          .sort((a, b) => a.score / a.maxScore - b.score / b.maxScore)
          .slice(0, 3)
          .map((c) => {
            const name = getScoreComponentLabel(c.key, c.label, language);
            return language === "hi"
              ? `${name} (${c.score}/${c.maxScore}) बढ़ाने के लिए नियमित शिफ्ट व लक्षित बचत पर ध्यान दें।`
              : `${name} (${c.score}/${c.maxScore}) वाढवण्यासाठी नियमित शिफ्ट व नियोजित बचतीवर लक्ष केंद्रित करा.`;
          });

  const localizedDisclaimer =
    language === "hi"
      ? "कामस्कोर (0–1000) गिग वर्कर्स की नकदी स्थिति को समझने का एक पारदर्शी वेलनेस स्कोर है। यह CIBIL या RBI-पंजीकृत क्रेडिट ब्यूरो स्कोर नहीं है।"
      : language === "mr"
      ? "कामस्कोअर (0–1000) हा गिग कामगारांच्या रोख प्रवाहाची स्थिती मोजणारा पारदर्शक वेलनेस स्कोर आहे. हा CIBIL किंवा क्रेडिट ब्युरो स्कोर नाही."
      : score.disclaimer;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[#071B35] tracking-tight">
            {m.kaamscoreTitle}
          </h2>
          <p className="text-xs text-[#667085] mt-1">{m.kaamscoreSub}</p>
        </div>
        <button
          type="button"
          onClick={() => setActiveRoute("statements")}
          className="px-4 py-2.5 rounded-xl bg-[#071B35] text-white text-xs font-semibold hover:bg-[#102844] active:scale-[0.98] transition-all self-start sm:self-auto cursor-pointer"
        >
          {m.kaamscoreUploadBtn}
        </button>
      </div>

      {/* Honest Insufficient Data Alert */}
      {score.status === "insufficient_data" && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-900">
          <AlertTriangle className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-sm">{m.insufficientTitle}</div>
            <p className="mt-1 leading-relaxed">
              {language === "hi"
                ? `सही स्कोर के लिए कम से कम 14 दिन और 5 पेआउट रिकॉर्ड ज़रूरी हैं। अभी दर्ज: ${score.dataDaysCount} दिन और ${score.payoutCount} पेआउट।`
                : language === "mr"
                ? `अचूक स्कोरसाठी किमान 14 दिवस आणि 5 पेआउट नोंदी आवश्यक आहेत. सध्या: ${score.dataDaysCount} दिवस आणि ${score.payoutCount} पेआउट.`
                : `We require at least 14 days of activity and 5 payout records to evaluate gig income stability honestly. Currently logged: ${score.dataDaysCount} day(s) and ${score.payoutCount} payout(s).`}
            </p>
          </div>
        </div>
      )}

      {/* Hero Score Card + 5 Weighted Pillars */}
      <motion.div
        variants={STAGGER_CONTAINER}
        initial="initial"
        animate="animate"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
      >
        <motion.div
          variants={STAGGER_ITEM}
          className="lg:col-span-4 ks-dark-panel rounded-2xl p-7 flex flex-col items-center justify-center text-center shadow-[0_20px_48px_-18px_rgba(7,27,53,0.4)]"
        >
          <div className="relative w-44 h-44 flex items-center justify-center">
            <svg className="w-44 h-44 -rotate-90" viewBox="0 0 160 160">
              <defs>
                <linearGradient id="ksScoreStroke" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#2563EB" />
                  <stop offset="55%" stopColor="#00BAF2" />
                  <stop offset="100%" stopColor="#14B8A6" />
                </linearGradient>
              </defs>
              <circle
                cx="80"
                cy="80"
                r="64"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="12"
                fill="none"
              />
              <motion.circle
                cx="80"
                cy="80"
                r="64"
                stroke="url(#ksScoreStroke)"
                strokeWidth="12"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-4xl font-bold tabular-nums text-white">
                {score.status === "ready" ? (
                  <AnimatedNumber
                    value={score.totalScore}
                    formatter={(v) => String(Math.round(v))}
                  />
                ) : (
                  "—"
                )}
              </span>
              <span className="text-xs text-slate-400 tabular-nums">{m.outOf1000}</span>
            </div>
          </div>

          <div className="mt-4">
            <div className="text-sm font-bold text-[#14B8A6]">
              {getTierLabel(score.tier, language)}
            </div>
            <div className="text-xs text-slate-300 mt-1 tabular-nums">
              {language === "hi"
                ? `${score.dataDaysCount} दिन · ${score.payoutCount} पेआउट के आधार पर`
                : language === "mr"
                ? `${score.dataDaysCount} दिवस · ${score.payoutCount} पेआउटवरून मोजलेले`
                : `Evaluated across ${score.dataDaysCount} days · ${score.payoutCount} payouts`}
            </div>
          </div>
        </motion.div>

        {/* 5 Weighted Component Breakdown */}
        <motion.div
          variants={STAGGER_ITEM}
          className="lg:col-span-8 ks-card p-6 sm:p-7 space-y-5"
        >
          <h3 className="font-display font-bold text-base text-[#071B35]">{m.formulaTitle}</h3>
          <div className="space-y-4">
            {score.components.map((comp, idx) => {
              const pct = Math.round((comp.score / comp.maxScore) * 100);
              return (
                <div key={comp.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="font-semibold text-[#071B35]">
                      {getScoreComponentLabel(comp.key, comp.label, language)}{" "}
                      <span className="font-normal text-[#667085]">
                        (
                        {language === "hi"
                          ? `${comp.weightPct}% हिस्सा`
                          : language === "mr"
                          ? `${comp.weightPct}% वजन`
                          : `${comp.weightPct}% weight`}
                        )
                      </span>
                    </div>
                    <div className="font-mono font-bold text-[#071B35] tabular-nums">
                      {comp.score} / {comp.maxScore}
                    </div>
                  </div>
                  <div className="w-full h-2.5 bg-[#F5F7FB] border border-[#E7ECF2] rounded-full overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: pct / 100 }}
                      transition={{ duration: 0.55, delay: idx * 0.06, ease: EASE_OUT_EXPO }}
                      className={`w-full h-full origin-left rounded-full ${
                        pct >= 75
                          ? "bg-[#14B8A6]"
                          : pct >= 50
                          ? "bg-[#00BAF2]"
                          : "bg-[#F59E0B]"
                      }`}
                    />
                  </div>
                  <p className="text-xs text-[#667085]">
                    {language === "en"
                      ? comp.explanation
                      : language === "hi"
                      ? `वर्तमान स्कोर: ${pct}% (${comp.score} में से ${comp.maxScore} अंक)`
                      : `सध्याचा टप्पा: ${pct}% (${comp.maxScore} पैकी ${comp.score} गुण)`}
                  </p>
                </div>
              );
            })}
          </div>
        </motion.div>
      </motion.div>

      {/* Strengths & Improvement Plan */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="ks-card p-6">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            <h3 className="font-display font-bold text-sm text-[#071B35]">{m.strengthsTitle}</h3>
          </div>
          <ul className="space-y-2.5 text-xs text-[#101828] leading-relaxed">
            {displayStrengths.map((s, i) => (
              <li key={i} className="pb-2.5 border-b border-[#E7ECF2] last:border-0 last:pb-0">
                {s}
              </li>
            ))}
          </ul>
        </div>

        <div className="ks-card p-6">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="w-4 h-4 text-[#00BAF2]" />
            <h3 className="font-display font-bold text-sm text-[#071B35]">{m.improveTitle}</h3>
          </div>
          <ul className="space-y-2.5 text-xs text-[#101828] leading-relaxed">
            {localizedRecommendations.map((rec, i) => (
              <li key={i} className="pb-2.5 border-b border-[#E7ECF2] last:border-0 last:pb-0">
                {rec}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Regulatory Transparency Note */}
      <div className="bg-white border border-[#E7ECF2] rounded-2xl p-4 flex items-start gap-2.5 text-xs text-[#667085]">
        <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
        <span>{localizedDisclaimer}</span>
      </div>
    </div>
  );
};
