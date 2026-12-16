import React, { useState } from "react";
import { motion } from "framer-motion";
import { Check, CheckCircle2, FileText, Info, ShieldCheck } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { formatINR } from "../lib/financeEngine";
import { UI_COPY } from "../lib/i18n";
import type { Language } from "../types/finance";

interface InsuranceProduct {
  id: string;
  name: string;
  category: string;
  illustrativeMonthlyPremium: number;
  sumInsuredLabel: string;
  waitingPeriod: string;
  highlights: string[];
  exclusions: string[];
  claimDocs: string[];
}

const PRODUCTS_BY_LANG: Record<Language, InsuranceProduct[]> = {
  en: [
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
  ],
  hi: [
    {
      id: "acc_shield",
      name: "गिग राइडर पर्सनल एक्सीडेंट कवर",
      category: "दुर्घटना सुरक्षा",
      illustrativeMonthlyPremium: 79,
      sumInsuredLabel: "₹5,00,000 दुर्घटना बीमा + ₹50,000 OPD/फ्रैक्चर सहायता",
      waitingPeriod: "पॉलिसी जारी होने के बाद सड़क दुर्घटना के लिए कोई प्रतीक्षा अवधि नहीं",
      highlights: [
        "24x7 सड़क दुर्घटना कवरेज—शिफ्ट के बाहर होने पर भी लागू",
        "अस्थायी चोट पर ₹2,500/हफ्ता सहायता (अधिकतम 6 हफ्ते तक)",
        "भारत के प्रमुख शहरों में कैशलेस अस्पताल नेटवर्क",
      ],
      exclusions: [
        "पहले से मौजूद गैर-दुर्घटना बीमारियाँ",
        "बिना वैध ड्राइविंग लाइसेंस या नशे में वाहन चलाना",
        "स्वयं की चोट या स्टंट रेसिंग",
      ],
      claimDocs: [
        "पॉलिसी ई-कार्ड / URN नंबर",
        "अस्पताल में भर्ती व डिस्चार्ज सारांश",
        "सड़क दुर्घटना हेतु पुलिस FIR या MLC रिपोर्ट",
        "UPI-लिंक्ड बैंक पासबुक या कैंसल्ड चेक",
      ],
    },
    {
      id: "health_micro",
      name: "परिवार माइक्रो-हेल्थ अस्पताल सुरक्षा",
      category: "स्वास्थ्य कवच",
      illustrativeMonthlyPremium: 249,
      sumInsuredLabel: "₹3,00,000 फैमिली कवर + ₹1,000/दिन हॉस्पिटल कैश",
      waitingPeriod: "30 दिन की प्रारंभिक प्रतीक्षा अवधि (पुरानी बीमारियों पर 24 माह)",
      highlights: [
        "भर्ती रहने पर दैनिक हॉस्पिटल कैश से शिफ्ट नुकसान की भरपाई",
        "डेंगू, टाइफाइड, वायरल बुखार और आपातकालीन सर्जरी कवर",
        "नो-क्लेम बोनस से रिन्यूअल पर कवर बढ़ता है",
      ],
      exclusions: [
        "सामान्य चश्मा या दांतों का इलाज (दुर्घटना छोड़कर)",
        "24 घंटे भर्ती के बिना सामान्य OPD दवा बिल",
        "शुरुआती 30 दिन की प्रतीक्षा अवधि में सामान्य इलाज",
      ],
      claimDocs: [
        "पॉलिसी धारक का सरकारी पहचान पत्र (आधार / पैन)",
        "डॉक्टर का पर्चा व जांच रिपोर्ट",
        "अस्पताल का विस्तृत बिल और भुगतान रसीदें",
        "डॉक्टर द्वारा हस्ताक्षरित डिस्चार्ज कार्ड",
      ],
    },
    {
      id: "income_protect",
      name: "बारिश व बीमारी कमाई-नुकसान सुरक्षा (उदाहरण)",
      category: "कमाई सुरक्षा",
      illustrativeMonthlyPremium: 149,
      sumInsuredLabel: "₹800/दिन तक कमाई सहायता (तिमाही अधिकतम 10 दिन)",
      waitingPeriod: "एक्टिवेशन के बाद 15 दिन का कूलिंग-ऑफ़ समय",
      highlights: [
        "शहर में भारी बारिश (>65mm/दिन IMD अलर्ट) पर स्वतः ट्रिगर",
        "डॉक्टर द्वारा प्रमाणित 3+ दिन आराम पर दैनिक कमाई सहायता",
        "कम कागज़ी कार्रवाई के साथ सीधा UPI भुगतान उदाहरण",
      ],
      exclusions: [
        "मेडिकल सर्टिफिकेट या मौसम अलर्ट के बिना ली गई छुट्टी",
        "प्लेटफ़ॉर्म अकाउंट सस्पेंशन या नियम उल्लंघन",
        "हड़ताल या अन्य गैर-मौसम रुकावट",
      ],
      claimDocs: [
        "सक्रिय प्लेटफ़ॉर्म पार्टनर ID स्क्रीनशॉट (पिछले 14 दिन सक्रिय)",
        "डॉक्टर का मेडिकल रेस्ट प्रमाणपत्र",
        "IMD मौसम अलर्ट संदर्भ (बारिश ट्रिगर के लिए स्वतः सत्यापित)",
      ],
    },
  ],
  mr: [
    {
      id: "acc_shield",
      name: "गिग रायडर वैयक्तिक अपघात कवच",
      category: "अपघात संरक्षण",
      illustrativeMonthlyPremium: 79,
      sumInsuredLabel: "₹5,00,000 अपघात संरक्षण + ₹50,000 OPD/फ्रॅक्चर मदत",
      waitingPeriod: "पॉलिसी सुरू झाल्यानंतर रस्ते अपघातासाठी कोणताही प्रतीक्षा कालावधी नाही",
      highlights: [
        "24x7 रस्ते अपघात संरक्षण—शिफ्ट वेळेबाहेरही लागू",
        "तात्पुरत्या दुखापतीवर ₹2,500/आठवडा भरपाई (6 आठवड्यांपर्यंत)",
        "भारतातील प्रमुख शहरांत कॅशलेस रुग्णालय नेटवर्क",
      ],
      exclusions: [
        "आधीपासून असलेले अपघातेतर आजार",
        "वैध ड्रायव्हिंग लायसन्सशिवाय किंवा नशेत वाहन चालवणे",
        "स्वतः केलेली दुखापत किंवा स्टंट रेसिंग",
      ],
      claimDocs: [
        "पॉलिसी ई-कार्ड / URN क्रमांक",
        "रुग्णालय प्रवेश व डिस्चार्ज सारांश",
        "रस्ते अपघातासाठी पोलीस FIR किंवा MLC अहवाल",
        "UPI-लिंक्ड बँक पासबुक किंवा कॅन्सल्ड चेक",
      ],
    },
    {
      id: "health_micro",
      name: "कुटुंब मायक्रो-हेल्थ रुग्णालय योजना",
      category: "आरोग्य कवच",
      illustrativeMonthlyPremium: 249,
      sumInsuredLabel: "₹3,00,000 कौटुंबिक कव्हर + ₹1,000/दिवस हॉस्पिटल कॅश",
      waitingPeriod: "30 दिवसांचा सुरुवातीचा प्रतीक्षा कालावधी (जुने आजार: 24 महिने)",
      highlights: [
        "रुग्णालयात दाखल असताना दैनिक कॅशमुळे शिफ्ट नुकसानीस आधार",
        "डेंग्यू, टायफॉइड, ताप आणि तातडीच्या शस्त्रक्रिया समाविष्ट",
        "क्लेम न केल्यास नूतनीकरणावर बोनस वाढ",
      ],
      exclusions: [
        "अपघात वगळता सामान्य चष्मा किंवा दातांचे उपचार",
        "24 तास दाखल नसलेली सामान्य OPD औषध बिले",
        "सुरुवातीच्या 30 दिवसांतील सामान्य आजारांचे उपचार",
      ],
      claimDocs: [
        "पॉलिसीधारकाचे सरकारी ओळखपत्र (आधार / पॅन)",
        "डॉक्टरांचे प्रिस्क्रिप्शन आणि चाचणी अहवाल",
        "रुग्णालयाचे सविस्तर बिल व पेमेंट पावत्या",
        "डॉक्टरांची स्वाक्षरी असलेले डिस्चार्ज कार्ड",
      ],
    },
    {
      id: "income_protect",
      name: "पाऊस व आजारपण उत्पन्न-नुकसान संरक्षण (नमुना)",
      category: "उत्पन्न संरक्षण",
      illustrativeMonthlyPremium: 149,
      sumInsuredLabel: "₹800/दिवस उत्पन्न आधार (तिमाही कमाल 10 दिवस)",
      waitingPeriod: "सक्रिय झाल्यानंतर 15 दिवसांचा प्रतीक्षा कालावधी",
      highlights: [
        "शहरात अतिवृष्टी (>65mm/दिवस IMD इशारा) असल्यास थेट लागू",
        "डॉक्टरांच्या सल्ल्याने 3+ दिवस विश्रांतीवर दैनिक उत्पन्न आधार",
        "किमान कागदपत्रांसह थेट UPI सेटलमेंट नमुना",
      ],
      exclusions: [
        "वैद्यकीय प्रमाणपत्र किंवा हवामान इशाऱ्याशिवाय घेतलेली सुट्टी",
        "प्लॅटफॉर्म खाते निलंबन किंवा नियम उल्लंघन",
        "संप किंवा हवामानाशी संबंधित नसलेले कामबंद",
      ],
      claimDocs: [
        "सक्रिय प्लॅटफॉर्म पार्टनर ID स्क्रीनशॉट (मागील 14 दिवस सक्रिय)",
        "डॉक्टरांचे विश्रांती प्रमाणपत्र",
        "IMD हवामान इशारा संदर्भ (पावसासाठी स्वयंचलित पडताळणी)",
      ],
    },
  ],
};

export const InsuranceView: React.FC = () => {
  const { language } = useWorkspace();
  const m = UI_COPY[language].modules;
  const products = PRODUCTS_BY_LANG[language] ?? PRODUCTS_BY_LANG.en;

  const [selectedId, setSelectedId] = useState<string>(products[0].id);
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});
  const [claimStep, setClaimStep] = useState<0 | 1 | 2 | 3>(0);

  const product = products.find((p) => p.id === selectedId) ?? products[0];
  const allDocsChecked = product.claimDocs.every((_, idx) => checkedDocs[`${product.id}:${idx}`]);

  const toggleDoc = (idx: number) => {
    const key = `${product.id}:${idx}`;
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
        <h2 className="font-display text-2xl font-extrabold text-[#15263D] tracking-tight">
          {m.insuranceTitle}
        </h2>
        <p className="text-xs text-[#607188] mt-1">{m.insuranceSub}</p>
      </div>

      {/* Product Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {products.map((item) => {
          const active = item.id === product.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => resetClaimWalkthrough(item.id)}
              className={`text-left ks-card p-5 transition-all flex flex-col justify-between cursor-pointer ${
                active
                  ? "border-[#2563EB] ring-2 ring-[#2563EB]/20 bg-[#F8FAFD]"
                  : "hover:border-[#CBD5E1]"
              }`}
            >
              <div>
                <div className="text-xs font-semibold text-[#0D9488]">{item.category}</div>
                <h3 className="font-display font-bold text-sm text-[#15263D] mt-1">{item.name}</h3>
                <p className="text-xs text-[#607188] mt-2 leading-relaxed">
                  {item.sumInsuredLabel}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[#DFE7F1] flex items-baseline justify-between">
                <span className="font-mono text-lg font-bold text-[#15263D] tabular-nums">
                  ~{formatINR(item.illustrativeMonthlyPremium)}/
                  {language === "hi" ? "माह" : language === "mr" ? "म" : "mo"}
                </span>
                <span className="text-[11px] text-[#607188]">{m.illustrativeTag}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Product Details + Exclusions + Claims Walkthrough */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 ks-card p-6 space-y-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0D9488]">
              <ShieldCheck className="w-4 h-4" />
              <span>
                {product.category} · {m.illustrativeTag}
              </span>
            </div>
            <h3 className="font-display font-bold text-lg text-[#15263D] mt-1">{product.name}</h3>
            <p className="text-xs text-[#607188] mt-1">{product.sumInsuredLabel}</p>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-[#15263D] mb-2">{m.benefitsTitle}</h4>
            <ul className="space-y-1.5 text-xs text-[#15263D]">
              {product.highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F8FAFD] border border-[#DFE7F1] text-xs">
            <span className="font-semibold text-[#15263D]">{m.waitingLabel} </span>
            <span className="text-[#607188]">{product.waitingPeriod}</span>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-[#DC2626] mb-2">{m.exclusionsTitle}</h4>
            <ul className="space-y-1.5 text-xs text-[#607188] list-disc pl-4">
              {product.exclusions.map((ex, i) => (
                <li key={i}>{ex}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Interactive Claims Walkthrough & Document Checklist */}
        <div className="lg:col-span-6 ks-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#2563EB]" />
              <h3 className="font-display font-bold text-base text-[#15263D]">
                {m.walkthroughTitle}
              </h3>
            </div>
            <span className="text-[11px] font-semibold text-[#D97706]">{m.illustrativeTag}</span>
          </div>

          <div>
            <div className="text-xs font-semibold text-[#15263D] mb-2">
              {language === "hi"
                ? "1. आवश्यक क्लेम दस्तावेज़ जांचें"
                : language === "mr"
                ? "1. आवश्यक क्लेम कागदपत्रे तपासा"
                : "1. Verify Required Claim Documents"}
            </div>
            <div className="space-y-2">
              {product.claimDocs.map((doc, idx) => {
                const checked = Boolean(checkedDocs[`${product.id}:${idx}`]);
                return (
                  <label
                    key={idx}
                    className={`flex items-center gap-2.5 p-2.5 min-h-[40px] rounded-xl border text-xs cursor-pointer transition-colors ${
                      checked
                        ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                        : "bg-white border-[#DFE7F1] text-[#15263D]"
                    }`}
                  >
                    <input type="checkbox" checked={checked} onChange={() => toggleDoc(idx)} />
                    <span>{doc}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-[#DFE7F1] space-y-3">
            <div className="text-xs font-semibold text-[#15263D]">
              {language === "hi"
                ? "2. सिम्युलेटेड क्लेम चरण देखें"
                : language === "mr"
                ? "2. नमुना क्लेम टप्पे पहा"
                : "2. Step Through Simulated Claim Filing"}
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
              {[
                {
                  s: 1,
                  label:
                    language === "hi"
                      ? "1. सूचना दर्ज"
                      : language === "mr"
                      ? "1. क्लेम नोंदणी"
                      : "1. Intimation Filed",
                },
                {
                  s: 2,
                  label:
                    language === "hi"
                      ? "2. दस्तावेज़ जांच"
                      : language === "mr"
                      ? "2. कागदपत्र पडताळणी"
                      : "2. Docs Verified",
                },
                {
                  s: 3,
                  label:
                    language === "hi"
                      ? "3. नकली भुगतान"
                      : language === "mr"
                      ? "3. नमुना सेटलमेंट"
                      : "3. Simulated Settlement",
                },
              ].map((st) => (
                <div
                  key={st.s}
                  className={`p-2 rounded-xl border font-semibold ${
                    claimStep >= st.s
                      ? "bg-[#15263D] text-white border-[#15263D]"
                      : "bg-[#F8FAFD] text-[#607188] border-[#DFE7F1]"
                  }`}
                >
                  {st.label}
                </div>
              ))}
            </div>

            {claimStep === 3 && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">
                    {language === "hi"
                      ? "सिम्युलेटेड स्थिति: भुगतान के लिए तैयार"
                      : language === "mr"
                      ? "नमुना स्थिती: पेआउटसाठी तयार"
                      : "Simulated Claim Status: Ready for Payout"}
                  </div>
                  <div className="mt-0.5">
                    {language === "hi"
                      ? "यह केवल यह दिखाने के लिए है कि पूरे दस्तावेज़ होने पर वास्तविक IRDAI बीमाकर्ता से क्लेम जल्दी कैसे निपटता है।"
                      : language === "mr"
                      ? "संपूर्ण कागदपत्रे असल्यास वास्तविक IRDAI विमा कंपनीकडून क्लेम लवकर कसा निकाली निघतो हे दाखवण्यासाठी हा नमुना आहे."
                      : "This walkthrough demonstrates how complete documents speed up real IRDAI-regulated insurer settlement. No actual policy or claim was submitted."}
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!allDocsChecked || claimStep >= 3}
                onClick={() => setClaimStep((prev) => Math.min(3, prev + 1) as 0 | 1 | 2 | 3)}
                className="flex-1 py-2.5 px-4 min-h-[40px] rounded-xl bg-[#15263D] text-white text-xs font-semibold hover:bg-[#263E5E] disabled:opacity-50 cursor-pointer transition-colors"
              >
                {!allDocsChecked
                  ? language === "hi"
                    ? "ऊपर दिए सभी दस्तावेज़ चेक करें"
                    : language === "mr"
                    ? "वरील सर्व कागदपत्रे तपासून टिक करा"
                    : "Check all documents above to simulate claim"
                  : claimStep === 0
                  ? language === "hi"
                    ? "सिम्युलेटेड क्लेम शुरू करें"
                    : language === "mr"
                    ? "नमुना क्लेम प्रक्रिया सुरू करा"
                    : "Start Simulated Claim Filing"
                  : claimStep < 3
                  ? language === "hi"
                    ? "अगले चरण पर जाएं"
                    : language === "mr"
                    ? "पुढील टप्प्यावर जा"
                    : "Advance Simulated Claim Stage"
                  : language === "hi"
                  ? "प्रक्रिया पूरी हुई"
                  : language === "mr"
                  ? "प्रक्रिया पूर्ण झाली"
                  : "Walkthrough Completed"}
              </button>
              {claimStep > 0 && (
                <button
                  type="button"
                  onClick={() => setClaimStep(0)}
                  className="px-3 py-2.5 min-h-[40px] rounded-xl border border-[#DFE7F1] text-xs font-semibold text-[#607188] hover:text-[#15263D] cursor-pointer"
                >
                  {UI_COPY[language].shell.reset}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* IRDAI Transparency Notice */}
      <div className="bg-[#F8FAFD] border border-[#DFE7F1] rounded-2xl p-4 flex items-start gap-2.5 text-xs text-[#607188]">
        <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
        <span>
          {language === "hi"
            ? "यह केवल उदाहरण तुलना है। भारत में वास्तविक बीमा पॉलिसियाँ IRDAI-लाइसेंस प्राप्त बीमा कंपनियों द्वारा ही जारी की जाती हैं।"
            : language === "mr"
            ? "ही केवळ उदाहरणासाठी तुलना आहे. भारतातील प्रत्यक्ष विमा पॉलिसी IRDAI-परवानाधारक कंपन्यांकडूनच दिल्या जातात."
            : "Illustrative product comparison only. Actual insurance policies in India are underwritten by IRDAI-licensed insurers and subject to final policy wordings, KYC, and underwriting terms."}
        </span>
      </div>
    </motion.div>
  );
};
