import React from "react";
import { motion } from "framer-motion";
import { ShieldCheck, Sparkles, TrendingUp, Wallet } from "lucide-react";
import { useWorkspace } from "../../context/WorkspaceContext";
import { UI_COPY } from "../../lib/i18n";

interface HeroVisualFallbackProps {
  compact?: boolean;
}

export const HeroVisualFallback: React.FC<HeroVisualFallbackProps> = ({ compact = false }) => {
  const { language } = useWorkspace();
  const hud = UI_COPY[language].heroHud;

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-[#FFFFFF] via-[#F5F8FC] to-[#E6EFFA] border border-[#DFE7F1] shadow-[0_24px_64px_-20px_rgba(21,38,61,0.14)] ${
        compact ? "min-h-[340px]" : "min-h-[420px] lg:min-h-[500px]"
      }`}
    >
      <div className="absolute inset-0 ks-grid-pattern opacity-80" />
      <div
        className="absolute -top-20 -right-16 w-72 h-72 rounded-full opacity-25 blur-3xl pointer-events-none"
        style={{ background: "radial-gradient(circle, #00BAF2 0%, transparent 70%)" }}
      />
      <div
        className="absolute -bottom-24 -left-12 w-72 h-72 rounded-full opacity-20 blur-3xl pointer-events-none"
        style={{ background: "radial-gradient(circle, #14B8A6 0%, transparent 70%)" }}
      />

      <svg
        viewBox="0 0 520 420"
        className="relative z-10 w-full max-w-[490px] h-auto px-4"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={hud.bottomCaption}
      >
        <defs>
          <linearGradient id="ksStream1" x1="40" y1="300" x2="260" y2="205" gradientUnits="userSpaceOnUse">
            <stop stopColor="#0099D6" stopOpacity="0.2" />
            <stop offset="1" stopColor="#0099D6" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="ksStream2" x1="470" y1="120" x2="260" y2="205" gradientUnits="userSpaceOnUse">
            <stop stopColor="#14B8A6" stopOpacity="0.2" />
            <stop offset="1" stopColor="#14B8A6" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="ksCoreGrad" x1="210" y1="140" x2="310" y2="270" gradientUnits="userSpaceOnUse">
            <stop stopColor="#00BAF2" />
            <stop offset="0.55" stopColor="#2563EB" />
            <stop offset="1" stopColor="#14B8A6" />
          </linearGradient>
        </defs>

        <ellipse cx="260" cy="210" rx="170" ry="72" stroke="rgba(21,38,61,0.12)" strokeWidth="1.4" transform="rotate(-14 260 210)" />
        <ellipse cx="260" cy="210" rx="130" ry="52" stroke="rgba(37,99,235,0.3)" strokeWidth="1.4" strokeDasharray="5 6" transform="rotate(18 260 210)" />

        <path d="M44 295 C 110 278, 175 245, 232 214" stroke="url(#ksStream1)" strokeWidth="3" strokeLinecap="round" />
        <path d="M476 122 C 405 142, 345 170, 290 198" stroke="url(#ksStream2)" strokeWidth="3" strokeLinecap="round" />

        <polygon points="260,136 312,188 260,282 208,188" fill="url(#ksCoreGrad)" fillOpacity="0.16" stroke="#2563EB" strokeWidth="1.8" />
        <polygon points="260,154 294,190 260,256 226,190" fill="url(#ksCoreGrad)" fillOpacity="0.78" />
        <circle cx="260" cy="196" r="14" fill="#FFFFFF" fillOpacity="0.96" />
        <circle cx="260" cy="196" r="6" fill="#15263D" />

        <path
          d="M170 150 C 170 250, 210 315, 260 335 C 310 315, 350 250, 350 150"
          stroke="#14B8A6"
          strokeOpacity="0.65"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        <circle cx="115" cy="272" r="5" fill="#0099D6" />
        <circle cx="402" cy="148" r="5" fill="#14B8A6" />
        <circle cx="348" cy="266" r="4" fill="#2563EB" />
      </svg>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: [0, -5, 0] }}
        transition={{ opacity: { duration: 0.4 }, y: { duration: 4.5, repeat: Infinity, ease: "easeInOut" } }}
        className="absolute top-5 left-4 sm:left-6 z-20 rounded-2xl bg-white/95 border border-[#DFE7F1] px-3.5 py-2.5 shadow-lg"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#00BAF2]/14 flex items-center justify-center text-[#0099D6]">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#607188]">{hud.scoreLabel}</p>
            <p className="text-sm font-mono font-bold text-[#15263D] tabular-nums">784 / 1000</p>
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: [0, 5, 0] }}
        transition={{ opacity: { duration: 0.5 }, y: { duration: 5.2, repeat: Infinity, ease: "easeInOut" } }}
        className="absolute bottom-5 left-4 sm:left-6 z-20 rounded-2xl bg-white/95 border border-[#DFE7F1] px-3.5 py-2.5 shadow-lg"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#14B8A6]/15 flex items-center justify-center text-[#0D9488]">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#607188]">{hud.runwayLabel}</p>
            <p className="text-sm font-mono font-bold text-[#15263D] tabular-nums">{hud.runwayValue}</p>
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: [0, -4, 0] }}
        transition={{ opacity: { duration: 0.6 }, y: { duration: 4.8, repeat: Infinity, ease: "easeInOut" } }}
        className="hidden sm:block absolute bottom-6 right-5 z-20 rounded-2xl bg-white/95 border border-[#DFE7F1] px-3.5 py-2.5 shadow-lg"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#2563EB]/12 flex items-center justify-center text-[#2563EB]">
            <TrendingUp className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#607188]">{hud.safeLabel}</p>
            <p className="text-sm font-mono font-bold text-[#15263D] tabular-nums">
              ₹1,840 {hud.safeUnit}
            </p>
          </div>
        </div>
      </motion.div>

      <div className="hidden sm:flex absolute top-5 right-5 z-20 items-center gap-2 rounded-xl bg-white/95 border border-[#DFE7F1] px-3 py-1.5 text-[11px] font-medium text-[#15263D] shadow-xs">
        <Wallet className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
        <span>{hud.engineBadge}</span>
      </div>
    </div>
  );
};
