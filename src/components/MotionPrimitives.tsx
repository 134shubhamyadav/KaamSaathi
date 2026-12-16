import React, { useEffect, useRef, useState } from "react";
import { motion, useSpring } from "framer-motion";
import { SPRING_SNAPPY } from "../lib/motion";

interface AnimatedNumberProps {
  value: number;
  formatter?: (val: number) => string;
  className?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  formatter = (v) => Math.round(v).toLocaleString("en-IN"),
  className = "",
}) => {
  const spring = useSpring(value, { stiffness: 180, damping: 24, mass: 0.6 });
  const [display, setDisplay] = useState(() => formatter(value));
  const latestFormatter = useRef(formatter);
  latestFormatter.current = formatter;

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  useEffect(() => {
    const unsub = spring.on("change", (latest) => {
      setDisplay(latestFormatter.current(latest));
    });
    return unsub;
  }, [spring]);

  return <span className={`tabular-nums ${className}`}>{display}</span>;
};

interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string | number> {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (val: T) => void;
  layoutId: string;
  className?: string;
  buttonClassName?: string;
}

export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  layoutId,
  className = "",
  buttonClassName = "",
}: SegmentedControlProps<T>) {
  return (
    <div
      className={`inline-flex items-center bg-[#EEF3F8] p-1 rounded-xl border border-[#DFE7F1] ${className}`}
      role="group"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`relative px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 z-10 cursor-pointer ${
              active ? "text-[#15263D]" : "text-[#607188] hover:text-[#15263D]"
            } ${buttonClassName}`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={SPRING_SNAPPY}
                className="absolute inset-0 bg-white rounded-lg border border-[#DFE7F1]/70 shadow-xs -z-10"
              />
            )}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

interface VoiceWaveformProps {
  active: boolean;
  mode: "listening" | "speaking" | "idle";
  barCount?: number;
}

export const VoiceWaveform: React.FC<VoiceWaveformProps> = ({
  active,
  mode,
  barCount = 18,
}) => {
  const colorClass =
    mode === "listening"
      ? "bg-[#00BAF2]"
      : mode === "speaking"
      ? "bg-[#14B8A6]"
      : "bg-slate-400/50";

  return (
    <div
      className="flex items-center justify-center gap-1 h-7"
      aria-hidden="true"
    >
      {Array.from({ length: barCount }, (_, i) => {
        const centerDist = Math.abs(i - (barCount - 1) / 2) / (barCount / 2);
        const peakScale = Math.max(0.35, 1 - centerDist * 0.55);
        return (
          <motion.span
            key={i}
            className={`w-1 h-6 rounded-full origin-center ${colorClass}`}
            animate={
              active
                ? {
                    scaleY: [0.22, peakScale, 0.3, peakScale * 0.85, 0.22],
                  }
                : { scaleY: 0.18 }
            }
            transition={
              active
                ? {
                    duration: mode === "listening" ? 0.9 : 0.75,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: (i % 5) * 0.08,
                  }
                : { duration: 0.2 }
            }
          />
        );
      })}
    </div>
  );
};
