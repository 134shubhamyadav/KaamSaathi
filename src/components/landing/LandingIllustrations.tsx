import React from "react";
import type { Language } from "../../types/finance";
import { getTierLabel } from "../../lib/i18n";

const ILLUS_COPY: Record<
  Language,
  {
    baseline: string;
    rainCaption: string;
    wellnessHeader: string;
    scoreSubtitle: string;
    accident: string;
    income: string;
    health: string;
    vehicle: string;
  }
> = {
  en: {
    baseline: "Fixed Rent + EMI Baseline",
    rainCaption: "Rain / Low-Demand Dip Caught 5 Days Ahead",
    wellnessHeader: "KAAMSCORE WELLNESS",
    scoreSubtitle: "Top 22% Gig Discipline",
    accident: "ACCIDENT",
    income: "INCOME",
    health: "HEALTH",
    vehicle: "VEHICLE",
  },
  hi: {
    baseline: "तय किराया + EMI आधार रेखा",
    rainCaption: "बारिश / कम डिमांड की गिरावट 5 दिन पहले पकड़ में",
    wellnessHeader: "कामस्कोर वेलनेस",
    scoreSubtitle: "शीर्ष 22% गिग वित्तीय अनुशासन",
    accident: "दुर्घटना",
    income: "कमाई",
    health: "स्वास्थ्य",
    vehicle: "वाहन",
  },
  mr: {
    baseline: "निश्चित भाडे + EMI आधार रेषा",
    rainCaption: "पाऊस / कमी मागणीची घट 5 दिवस आधीच समजते",
    wellnessHeader: "कामस्कोअर वेलनेस",
    scoreSubtitle: "शीर्ष 22% गिग आर्थिक शिस्त",
    accident: "अपघात",
    income: "उत्पन्न",
    health: "आरोग्य",
    vehicle: "वाहन",
  },
};

export const IrregularIncomeIllustration: React.FC<{ language?: Language }> = ({
  language = "en",
}) => {
  const c = ILLUS_COPY[language] ?? ILLUS_COPY.en;
  return (
    <svg
      viewBox="0 0 360 190"
      className="w-full h-auto"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="8" y="8" width="344" height="174" rx="16" fill="#F8FAFD" stroke="#DFE7F1" />
      <line x1="28" y1="52" x2="332" y2="52" stroke="#E5ECF5" strokeDasharray="3 4" />
      <line x1="28" y1="95" x2="332" y2="95" stroke="#E5ECF5" strokeDasharray="3 4" />
      <line x1="28" y1="138" x2="332" y2="138" stroke="#E5ECF5" />

      {/* Fixed expense obligation line */}
      <line x1="28" y1="102" x2="332" y2="102" stroke="#D97706" strokeWidth="1.6" strokeDasharray="5 4" />
      <text x="32" y="95" fill="#B45309" fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono, Noto Sans Devanagari, monospace">
        {c.baseline}
      </text>

      {/* Volatile gig earnings curve */}
      <path
        d="M32 68 C 60 50, 78 134, 108 132 C 138 130, 152 44, 184 48 C 216 52, 232 126, 260 118 C 288 110, 304 46, 330 58"
        stroke="#2563EB"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Shortfall nodes */}
      <circle cx="108" cy="132" r="5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="260" cy="118" r="5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2" />
      {/* Peak surge nodes */}
      <circle cx="184" cy="48" r="5" fill="#14B8A6" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="326" cy="56" r="5" fill="#14B8A6" stroke="#FFFFFF" strokeWidth="2" />

      <text x="32" y="162" fill="#607188" fontSize="9.5" fontWeight="500" fontFamily="DM Sans, Noto Sans Devanagari, sans-serif">
        {c.rainCaption}
      </text>
    </svg>
  );
};

export const KaamScoreGaugeIllustration: React.FC<{
  score?: number;
  tier?: string;
  language?: Language;
}> = ({ score = 784, tier = "Steady", language = "en" }) => {
  const c = ILLUS_COPY[language] ?? ILLUS_COPY.en;
  const pct = Math.min(1, Math.max(0, score / 1000));
  const arcLen = 330;
  const dashOffset = arcLen * (1 - pct);
  const tierLabel = getTierLabel(tier, language);

  return (
    <svg
      viewBox="0 0 280 185"
      className="w-full max-w-[280px] h-auto mx-auto"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ksArcGrad" x1="35" y1="150" x2="245" y2="150" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2563EB" />
          <stop offset="0.55" stopColor="#0099D6" />
          <stop offset="1" stopColor="#14B8A6" />
        </linearGradient>
      </defs>
      <path
        d="M 35 150 A 105 105 0 1 1 245 150"
        stroke="#DFE7F1"
        strokeWidth="18"
        strokeLinecap="round"
      />
      <path
        d="M 35 150 A 105 105 0 1 1 245 150"
        stroke="url(#ksArcGrad)"
        strokeWidth="18"
        strokeLinecap="round"
        strokeDasharray={arcLen}
        strokeDashoffset={dashOffset}
      />
      <text
        x="140"
        y="106"
        textAnchor="middle"
        fill="#607188"
        fontSize="10.5"
        fontWeight="600"
        fontFamily="DM Sans, Noto Sans Devanagari, sans-serif"
      >
        {c.wellnessHeader}
      </text>
      <text
        x="140"
        y="142"
        textAnchor="middle"
        fill="#15263D"
        fontSize="38"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
      >
        {score}
      </text>
      <text
        x="140"
        y="165"
        textAnchor="middle"
        fill="#0D9488"
        fontSize="11.5"
        fontWeight="700"
        fontFamily="DM Sans, Noto Sans Devanagari, sans-serif"
      >
        {tierLabel} · {c.scoreSubtitle}
      </text>
    </svg>
  );
};

export const ProtectionShieldIllustration: React.FC<{ language?: Language }> = ({
  language = "en",
}) => {
  const c = ILLUS_COPY[language] ?? ILLUS_COPY.en;
  return (
    <svg
      viewBox="0 0 320 200"
      className="w-full h-auto"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="8" y="8" width="304" height="184" rx="16" fill="#F8FAFD" stroke="#DFE7F1" />
      <path
        d="M160 36 L214 58 V106 C214 142 190 162 160 172 C130 162 106 142 106 106 V58 L160 36 Z"
        fill="rgba(20,184,166,0.12)"
        stroke="#0D9488"
        strokeWidth="2.2"
      />
      <path
        d="M160 52 L198 68 V104 C198 130 181 146 160 154 C139 146 122 130 122 104 V68 L160 52 Z"
        fill="rgba(37,99,235,0.12)"
        stroke="#2563EB"
        strokeWidth="1.5"
      />
      <path
        d="M144 103 L155 114 L178 90"
        stroke="#15263D"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="24" y="34" width="68" height="24" rx="6" fill="#FFFFFF" stroke="#DFE7F1" />
      <text x="58" y="50" textAnchor="middle" fill="#2563EB" fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono, Noto Sans Devanagari, monospace">
        {c.accident}
      </text>
      <rect x="228" y="34" width="68" height="24" rx="6" fill="#FFFFFF" stroke="#DFE7F1" />
      <text x="262" y="50" textAnchor="middle" fill="#0D9488" fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono, Noto Sans Devanagari, monospace">
        {c.income}
      </text>
      <rect x="24" y="142" width="68" height="24" rx="6" fill="#FFFFFF" stroke="#DFE7F1" />
      <text x="58" y="158" textAnchor="middle" fill="#0099D6" fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono, Noto Sans Devanagari, monospace">
        {c.health}
      </text>
      <rect x="228" y="142" width="68" height="24" rx="6" fill="#FFFFFF" stroke="#DFE7F1" />
      <text x="262" y="158" textAnchor="middle" fill="#D97706" fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono, Noto Sans Devanagari, monospace">
        {c.vehicle}
      </text>
    </svg>
  );
};
