import React, { useState } from "react";
import { motion } from "framer-motion";
import { Check, CheckCircle2, FileText, Info, ShieldCheck } from "lucide-react";
import { formatINR } from "../lib/financeEngine";

interface InsuranceProduct {
  id: string;
  name: string;
  category: "Accident Cover" | "Health Shield" | "Income Protection";
  illustrativeMonthlyPremium: number;
  sumInsuredLabel: string;
  waitingPeriod: string;
  highlights: string[];
  exclusions: string[];
  claimDocs: string[];
}

const ILLUSTRATIVE_PRODUCTS: InsuranceProduct[] = [
  {
    id: "acc_shield",
    name: "Gig Rider Personal Accident Cover",
    category: "Accident Cover",
    illustrativeMonthlyPremium: 79,
    sumInsuredLabel: "₹5,00,000 Accidental Cover + ₹50,000 OPD/Fracture",
    waitingPeriod: "Zero waiting period for on-road accidents after policy issuance",
    highlights: [
      "Covers 24x7 road accidents—even outside active platform shift hours",
      "Weekly temporary disability payout of ₹2,500/week (up to 6 weeks)",
      "Cashless hospitalization network across major Indian cities",
    ],
    exclusions: [
      "Pre-existing non-accidental illnesses",
      "Driving without a valid driving licence or under intoxication",
      "Self-inflicted injury or racing stunts",
    ],
    claimDocs: [
      "Policy e-card / URN number",
      "Hospital admission & discharge summary",
      "Traffic police FIR or MLC report (for road accidents)",
      "Cancelled cheque / UPI-linked bank passbook for payout",
    ],
  },
  {
    id: "health_micro",
    name: "Family Micro-Health Hospitalization Plan",
    category: "Health Shield",
    illustrativeMonthlyPremium: 249,
    sumInsuredLabel: "₹3,00,000 Family Floater + ₹1,000/day Hospital Cash",
    waitingPeriod: "30 days initial waiting period (24 months for listed pre-existing conditions)",
    highlights: [
      "Daily hospital cash helps offset lost shift income during recovery",
      "Covers dengue, typhoid, viral fever, and emergency surgeries",
      "No-claim bonus increases cover on renewal",
    ],
    exclusions: [
      "Routine dental/vision spectacles unless accident-related",
      "OPD pharmacy bills below 24-hour hospitalization threshold",
      "Treatments during the initial 30-day waiting window (except accidents)",
    ],
    claimDocs: [
      "Government ID (Aadhaar / PAN) matching policy holder",
      "Doctor prescription & diagnostic lab reports",
      "Itemized hospital bill & payment receipts",
      "Discharge summary signed by attending physician",
    ],
  },
  {
    id: "income_protect",
    name: "Weather & Medical Income-Loss Parametric Illustration",
    category: "Income Protection",
    illustrativeMonthlyPremium: 149,
    sumInsuredLabel: "Up to ₹800/day income bridge (max 10 days/quarter)",
    waitingPeriod: "15 days cooling-off period after activation",
    highlights: [
      "Parametric trigger during extreme city rainfall (>65mm/day IMD alert)",
      "Medical rest-day income bridge on doctor-certified 3+ day bed rest",
      "Direct UPI settlement illustration without heavy paperwork",
    ],
    exclusions: [
      "Voluntary days off without medical certificate or weather alert",
      "Platform account suspension or policy violation",
      "Strikes or non-weather operational downtime",
    ],
    claimDocs: [
      "Active platform partner ID screenshot (last 14 days active)",
      "Doctor fitness/rest certificate (for medical rest trigger)",
      "IMD weather alert reference (auto-verified for rain trigger)",
    ],
  },
];

export const InsuranceView: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>(ILLUSTRATIVE_PRODUCTS[0].id);
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});
  const [claimStep, setClaimStep] = useState<0 | 1 | 2 | 3>(0);

  const product =
    ILLUSTRATIVE_PRODUCTS.find((p) => p.id === selectedId) ?? ILLUSTRATIVE_PRODUCTS[0];

  const allDocsChecked = product.claimDocs.every((doc) => checkedDocs[`${product.id}:${doc}`]);

  const toggleDoc = (doc: string) => {
    const key = `${product.id}:${doc}`;
    setCheckedDocs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const resetClaimWalkthrough = (newId: string) => {
    setSelectedId(newId);
    setClaimStep(0);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900">
          Gig Worker Protection & Insurance Discovery
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Explore illustrative accident, health, and income-protection structures—including waiting periods, exclusions, and a simulated claim walkthrough.
        </p>
      </div>

      {/* Product Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {ILLUSTRATIVE_PRODUCTS.map((item) => {
          const active = item.id === product.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => resetClaimWalkthrough(item.id)}
              className={`text-left bg-white rounded-xl p-5 border transition-colors flex flex-col justify-between ${
                active
                  ? "border-[#00BAF2] ring-2 ring-[#00BAF2]/20"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div>
                <div className="text-xs font-medium text-[#0D9488]">{item.category}</div>
                <h3 className="font-display font-bold text-sm text-slate-900 mt-1">{item.name}</h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{item.sumInsuredLabel}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-baseline justify-between">
                <span className="font-mono text-lg font-bold text-[#002E6E] tabular-nums">
                  ~{formatINR(item.illustrativeMonthlyPremium)}/mo
                </span>
                <span className="text-[11px] text-slate-500">Illustrative</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Product Details + Exclusions + Claims Walkthrough */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#0D9488]">
              <ShieldCheck className="w-4 h-4" />
              <span>{product.category} · Illustrative Policy Structure</span>
            </div>
            <h3 className="font-display font-bold text-lg text-slate-900 mt-1">{product.name}</h3>
            <p className="text-xs text-slate-600 mt-1">{product.sumInsuredLabel}</p>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-900 mb-2">Key Benefits</h4>
            <ul className="space-y-1.5 text-xs text-slate-700">
              {product.highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
            <span className="font-semibold text-slate-900">Waiting Period: </span>
            <span className="text-slate-700">{product.waitingPeriod}</span>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-rose-800 mb-2">
              Important Exclusions (Always Read Before Buying)
            </h4>
            <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
              {product.exclusions.map((ex, i) => (
                <li key={i}>{ex}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Interactive Claims Walkthrough & Document Checklist */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#00BAF2]" />
              <h3 className="font-display font-semibold text-base text-slate-900">
                Interactive Claims Walkthrough (Simulated)
              </h3>
            </div>
            <span className="text-[11px] font-medium text-amber-700">Simulated Sandbox</span>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-800 mb-2">
              1. Verify Required Claim Documents
            </div>
            <div className="space-y-2">
              {product.claimDocs.map((doc) => {
                const checked = Boolean(checkedDocs[`${product.id}:${doc}`]);
                return (
                  <label
                    key={doc}
                    className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                      checked
                        ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                        : "bg-white border-slate-200 text-slate-700"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDoc(doc)}
                    />
                    <span>{doc}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-3">
            <div className="text-xs font-semibold text-slate-800">
              2. Step Through Simulated Claim Filing
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
              {[
                { s: 1, label: "1. Intimation Filed" },
                { s: 2, label: "2. Docs Verified" },
                { s: 3, label: "3. Simulated Settlement" },
              ].map((st) => (
                <div
                  key={st.s}
                  className={`p-2 rounded-lg border font-medium ${
                    claimStep >= st.s
                      ? "bg-[#002E6E] text-white border-[#002E6E]"
                      : "bg-slate-50 text-slate-500 border-slate-200"
                  }`}
                >
                  {st.label}
                </div>
              ))}
            </div>

            {claimStep === 3 && (
              <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Simulated Claim Status: Ready for Payout</div>
                  <div className="mt-0.5">
                    This walkthrough demonstrates how complete documents speed up real IRDAI-regulated insurer settlement. No actual policy or claim was submitted.
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!allDocsChecked || claimStep >= 3}
                onClick={() => setClaimStep((prev) => Math.min(3, prev + 1) as 0 | 1 | 2 | 3)}
                className="flex-1 py-2.5 px-4 rounded-lg bg-[#002E6E] text-white text-xs font-semibold hover:bg-[#0B1F42] disabled:opacity-50"
              >
                {!allDocsChecked
                  ? "Check all documents above to simulate claim"
                  : claimStep === 0
                  ? "Start Simulated Claim Filing"
                  : claimStep < 3
                  ? "Advance Simulated Claim Stage"
                  : "Walkthrough Completed"}
              </button>
              {claimStep > 0 && (
                <button
                  type="button"
                  onClick={() => setClaimStep(0)}
                  className="px-3 py-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* IRDAI Transparency Notice */}
      <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 flex items-start gap-2.5 text-xs text-slate-600">
        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <span>
          Illustrative product comparison only. Actual insurance policies in India are underwritten by IRDAI-licensed insurers and subject to final policy wordings, KYC, and underwriting terms.
        </span>
      </div>
    </motion.div>
  );
};
