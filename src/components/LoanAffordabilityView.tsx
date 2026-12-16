import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { computeLoanAffordability, formatINR } from "../lib/financeEngine";
import { AnimatedNumber, SegmentedControl } from "./MotionPrimitives";

export const LoanAffordabilityView: React.FC = () => {
  const { activeProfile, transactions } = useWorkspace();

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

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900">
          Loan Affordability Simulator
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Stress-test a two-wheeler, EV, phone, or working-capital loan against conservative gig cash flows before borrowing.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Inputs */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h3 className="font-display font-semibold text-base text-slate-900">Loan Parameters</h3>

          <div>
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-2">
              <span>Loan Amount</span>
              <span className="font-mono font-semibold text-[#002E6E] tabular-nums">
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
              className="w-full accent-[#002E6E]"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1">
              <span>₹5,000</span>
              <span>₹2,50,000</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-2">
              <span>Annual Interest Rate</span>
              <span className="font-mono font-semibold text-[#002E6E] tabular-nums">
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
              className="w-full accent-[#002E6E]"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1">
              <span>8% (Secured)</span>
              <span>36% (High-cost app loan)</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-2">
              <span>Repayment Tenure</span>
              <span className="font-mono font-semibold text-[#002E6E] tabular-nums">
                {tenureMonths} months
              </span>
            </div>
            <SegmentedControl<number>
              layoutId="loan-tenure-pill"
              value={tenureMonths}
              onChange={setTenureMonths}
              className="w-full grid grid-cols-5"
              options={[
                { value: 6, label: "6m" },
                { value: 12, label: "12m" },
                { value: 18, label: "18m" },
                { value: 24, label: "24m" },
                { value: 36, label: "36m" },
              ]}
            />
          </div>
        </div>

        {/* Right Output & Cash Flow Analysis */}
        <div className="lg:col-span-7 space-y-4">
          {/* Verdict Banner */}
          <div
            className={`rounded-xl p-5 border flex items-start gap-3 ${
              isComfortable
                ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                : isStretch
                ? "bg-amber-50 border-amber-200 text-amber-950"
                : "bg-rose-50 border-rose-200 text-rose-950"
            }`}
          >
            {isComfortable ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : isStretch ? (
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-display font-bold text-base">Verdict: {result.verdict}</div>
              <p className="mt-1 text-xs leading-relaxed">{result.explanation}</p>
            </div>
          </div>

          {/* Numeric Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Monthly Proposed EMI</div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                <AnimatedNumber value={result.emi} formatter={(v) => formatINR(v)} />
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Total Interest Cost</div>
              <div className="mt-1 font-mono text-2xl font-bold text-amber-700 tabular-nums">
                <AnimatedNumber value={result.totalInterest} formatter={(v) => formatINR(v)} />
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Total Repayment</div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                <AnimatedNumber value={result.totalRepayment} formatter={(v) => formatINR(v)} />
              </div>
            </div>
          </div>

          {/* Cash Flow Stress Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
            <h4 className="font-display font-semibold text-sm text-slate-900">
              Gig Cash-Flow Stress Test (82% Conservative Income Floor)
            </h4>
            <div className="divide-y divide-slate-100">
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600">Conservative Monthly Gig Income</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatINR(result.conservativeMonthlyIncome)}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600">Existing Monthly EMI</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatINR(result.existingEmi)}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600">Combined Monthly EMI Burden</span>
                <span className="font-mono font-semibold text-[#002E6E] tabular-nums">
                  {formatINR(result.combinedMonthlyEmi)} ({result.dtiPct}% of conservative income)
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600">Estimated Monthly Surplus After New EMI</span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    result.postLoanSurplus < 2000 ? "text-rose-700" : "text-emerald-700"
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
      <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 flex items-start gap-2.5 text-xs text-slate-600">
        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <span>
          Educational affordability simulation only. Paytm KaamSaathi does not issue loan approvals, sanction letters, or credit offers here. Always verify RBI-registered lender APRs and Key Fact Statements (KFS) before signing any loan agreement.
        </span>
      </div>
    </motion.div>
  );
};
