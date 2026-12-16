import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, Lightbulb } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { computeKaamScore } from "../lib/financeEngine";
import { EASE_OUT_EXPO, STAGGER_CONTAINER, STAGGER_ITEM } from "../lib/motion";
import { AnimatedNumber } from "./MotionPrimitives";

export const KaamScoreView: React.FC = () => {
  const { activeProfile, transactions, setActiveRoute } = useWorkspace();

  const score = useMemo(
    () => computeKaamScore(activeProfile, transactions),
    [activeProfile, transactions]
  );

  const ringPct = score.status === "ready" ? Math.round((score.totalScore / 1000) * 100) : 0;
  const circumference = 2 * Math.PI * 64;
  const dashOffset = circumference - (ringPct / 100) * circumference;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            KaamScore Financial Wellness Index
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Deterministic 0–1000 wellness measure designed for irregular gig earnings—not a credit bureau score.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveRoute("statements")}
          className="px-4 py-2 rounded-lg bg-[#002E6E] text-white text-xs font-semibold hover:bg-[#0B1F42] active:scale-[0.98] transition-all self-start sm:self-auto"
        >
          Upload More Payouts
        </button>
      </div>

      {/* Honest Insufficient Data Alert */}
      {score.status === "insufficient_data" && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-sm">Insufficient History for Reliable KaamScore</div>
            <p className="mt-1 leading-relaxed">
              We require at least 14 days of activity and 5 payout records to evaluate gig income stability honestly. Currently logged: {score.dataDaysCount} day(s) and {score.payoutCount} payout(s).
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
          className="lg:col-span-4 bg-[#061329] text-white border border-[#0B1F42] rounded-xl p-6 flex flex-col items-center justify-center text-center"
        >
          <div className="relative w-40 h-40 flex items-center justify-center">
            <svg className="w-40 h-40 -rotate-90" viewBox="0 0 160 160">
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
                stroke="#00BAF2"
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
              <span className="font-mono text-4xl font-bold tabular-nums">
                {score.status === "ready" ? (
                  <AnimatedNumber value={score.totalScore} formatter={(v) => String(Math.round(v))} />
                ) : (
                  "—"
                )}
              </span>
              <span className="text-xs text-slate-400 tabular-nums">out of 1000</span>
            </div>
          </div>

          <div className="mt-4">
            <div className="text-sm font-semibold text-[#00BAF2]">{score.tier}</div>
            <div className="text-xs text-slate-300 mt-1 tabular-nums">
              Evaluated across {score.dataDaysCount} days · {score.payoutCount} payouts
            </div>
          </div>
        </motion.div>

        {/* 5 Weighted Component Breakdown */}
        <motion.div
          variants={STAGGER_ITEM}
          className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <h3 className="font-display font-semibold text-base text-slate-900">
            Score Formula Breakdown (100% Deterministic)
          </h3>
          <div className="space-y-4">
            {score.components.map((comp, idx) => {
              const pct = Math.round((comp.score / comp.maxScore) * 100);
              return (
                <div key={comp.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="font-semibold text-slate-900">
                      {comp.label}{" "}
                      <span className="font-normal text-slate-500">({comp.weightPct}% weight)</span>
                    </div>
                    <div className="font-mono font-semibold text-slate-900 tabular-nums">
                      {comp.score} / {comp.maxScore}
                    </div>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: pct / 100 }}
                      transition={{ duration: 0.55, delay: idx * 0.06, ease: EASE_OUT_EXPO }}
                      className={`w-full h-full origin-left rounded-full ${
                        pct >= 75
                          ? "bg-[#0D9488]"
                          : pct >= 50
                          ? "bg-[#00BAF2]"
                          : "bg-amber-500"
                      }`}
                    />
                  </div>
                  <p className="text-xs text-slate-600">{comp.explanation}</p>
                </div>
              );
            })}
          </div>
        </motion.div>
      </motion.div>

      {/* Strengths & Improvement Plan */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <h3 className="font-display font-semibold text-sm text-slate-900">Key Strengths</h3>
          </div>
          <ul className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
            {score.strengths.map((s, i) => (
              <li key={i} className="pb-2 border-b border-slate-100 last:border-0 last:pb-0">
                {s}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="w-4 h-4 text-[#00BAF2]" />
            <h3 className="font-display font-semibold text-sm text-slate-900">
              How to Improve Your Score
            </h3>
          </div>
          <ul className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
            {score.recommendations.map((rec, i) => (
              <li key={i} className="pb-2 border-b border-slate-100 last:border-0 last:pb-0">
                {rec}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Regulatory Transparency Note */}
      <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 flex items-start gap-2.5 text-xs text-slate-600">
        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <span>{score.disclaimer}</span>
      </div>
    </div>
  );
};
