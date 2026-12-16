import React from "react";

interface BrandMarkProps {
  variant?: "light" | "dark";
  compact?: boolean;
  subtitle?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  variant = "light",
  compact = false,
  subtitle,
}) => {
  const isDark = variant === "dark";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`relative flex items-center justify-center w-9 h-9 rounded-xl shrink-0 ${
          isDark
            ? "bg-white/10 border border-white/15"
            : "bg-[#15263D] border border-[#15263D]/15 shadow-xs"
        }`}
      >
        <svg
          viewBox="0 0 36 36"
          className="w-6 h-6"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M8.5 23.5L14.5 13L19.5 19.5L26.5 11"
            stroke="#00BAF2"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M22.2 11H26.5V15.3"
            stroke="#14B8A6"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M8 27.5C14.5 29 21.5 29 28 27.5"
            stroke={isDark ? "rgba(255,255,255,0.45)" : "rgba(0,186,242,0.5)"}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="flex items-baseline gap-1">
            <span
              className={`font-display text-[17px] font-bold tracking-tight ${
                isDark ? "text-white" : "text-[#15263D]"
              }`}
            >
              Kaam<span className="text-[#0099D6]">Saathi</span>
            </span>
          </div>
          {subtitle && (
            <p
              className={`text-[10.5px] font-medium tracking-wide uppercase ${
                isDark ? "text-slate-300/80" : "text-[#607188]"
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
