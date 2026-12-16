import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Bot,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  Globe2,
  HeartPulse,
  Lock,
  Menu,
  PiggyBank,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserPlus,
  X,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BrandMark } from "./BrandMark";
import { HeroVisualFallback } from "./landing/HeroVisualFallback";
import {
  IrregularIncomeIllustration,
  KaamScoreGaugeIllustration,
} from "./landing/LandingIllustrations";
import { useWorkspace } from "../context/WorkspaceContext";
import {
  computeDashboardMetrics,
  computeKaamScore,
  computeSevenDayForecast,
  filterTransactionsByDays,
  formatINR,
} from "../lib/financeEngine";
import {
  UI_COPY,
  getOccupationLabel,
  getScoreComponentLabel,
} from "../lib/i18n";
import type { Language } from "../types/finance";
import {
  EASE_OUT_EXPO,
  POPOVER_VARIANTS,
  SECTION_REVEAL,
  VIEWPORT_ONCE,
} from "../lib/motion";

const LazyHero3D = lazy(() => import("./landing/KaamSaathiHero3D"));

const SOLUTION_META = [
  {
    icon: FileSpreadsheet,
    color: "bg-[#2563EB]/10 text-[#2563EB]",
  },
  {
    icon: CalendarClock,
    color: "bg-[#00BAF2]/12 text-[#0088B8]",
  },
  {
    icon: PiggyBank,
    color: "bg-[#14B8A6]/12 text-[#0D9488]",
  },
  {
    icon: HeartPulse,
    color: "bg-[#071B35]/10 text-[#071B35]",
  },
];

const PROBLEM_ACCENTS = [
  "text-[#2563EB]",
  "text-[#F59E0B]",
  "text-[#071B35]",
  "text-[#EF4444]",
];

export const LandingPage: React.FC = () => {
  const { bundles, language, setLanguage, enterWorkspace } = useWorkspace();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [previewProfileId, setPreviewProfileId] = useState<string>("rahul");
  const [savingsPace, setSavingsPace] = useState<"steady" | "surge">("surge");
  const [landingLoanPrincipal, setLandingLoanPrincipal] = useState(35000);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const [previewTab, setPreviewTab] = useState<"kaamscore" | "cashflow" | "forecast">("kaamscore");

  const copy = UI_COPY[language];
  const l = copy.landing;
  const locale = language === "hi" ? "hi-IN" : language === "mr" ? "mr-IN" : "en-IN";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const previewBundle = bundles[previewProfileId] ?? Object.values(bundles)[0];
  const previewMetrics = useMemo(
    () => computeDashboardMetrics(previewBundle.profile, previewBundle.transactions, 30),
    [previewBundle]
  );
  const previewScore = useMemo(
    () => computeKaamScore(previewBundle.profile, previewBundle.transactions),
    [previewBundle]
  );
  const previewForecast = useMemo(
    () =>
      computeSevenDayForecast(previewBundle.profile, previewBundle.transactions, {
        expectedWorkDays: 6,
        demandMultiplier: 1,
        extraPlannedExpense: 0,
      }),
    [previewBundle]
  );
  const previewTrendData = useMemo(() => {
    const recent = filterTransactionsByDays(previewBundle.transactions, 14);
    const byDate = new Map<string, { label: string; earnings: number; expenses: number }>();
    for (const t of recent) {
      const label = new Date(`${t.date}T00:00:00`).toLocaleDateString(locale, {
        day: "numeric",
        month: "short",
      });
      const cur = byDate.get(t.date) ?? { label, earnings: 0, expenses: 0 };
      if (t.type === "credit") cur.earnings += t.amount;
      else if (t.category !== "savings_transfer") cur.expenses += t.amount;
      byDate.set(t.date, cur);
    }
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v);
  }, [previewBundle.transactions, locale]);

  // Conservative 82% income check at 14% p.a. over 12 months
  const monthlyRate = 14 / 12 / 100;
  const previewEmi = Math.round(
    (landingLoanPrincipal * monthlyRate * Math.pow(1 + monthlyRate, 12)) /
      (Math.pow(1 + monthlyRate, 12) - 1)
  );
  const previewDti = Math.round(
    ((previewEmi + previewBundle.profile.existingMonthlyEmi) /
      Math.max(1, previewMetrics.totalEarnings * 0.82)) *
      100
  );

  const navItems = [
    { label: l.navProduct, href: "#challenges" },
    { label: l.navCapabilities, href: "#solutions" },
    { label: l.navIntelligence, href: "#sandbox" },
    { label: l.navHowItWorks, href: "#how-it-works" },
  ];

  const verdictText =
    previewDti <= 28
      ? l.verdictComfortable
      : previewDti <= 40
      ? l.verdictCaution
      : l.verdictStretch;

  return (
    <div className="min-h-screen bg-[#F5F7FB] text-[#101828] overflow-x-clip">
      {/* 1. SLEEK DARK-GLASS TOP BAR */}
      <header
        className={`sticky top-0 z-50 transition-all duration-200 ${
          scrolled
            ? "bg-[#06152B]/95 backdrop-blur-md border-b border-white/12 shadow-[0_12px_32px_-12px_rgba(3,10,22,0.55)]"
            : "bg-[#051226]/95 border-b border-white/8"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line brand mark */}
          <a href="#top" className="shrink-0 whitespace-nowrap" aria-label="KaamSaathi Home">
            <BrandMark variant="dark" />
          </a>

          {/* Zone 2: 4 concise single-line links */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Primary navigation">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Language + Sign in + Primary Explore Demo CTA */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-1 rounded-xl bg-white/6 border border-white/10 p-1">
              {(["en", "hi", "mr"] as Language[]).map((langCode) => (
                <button
                  key={langCode}
                  type="button"
                  onClick={() => setLanguage(langCode)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    language === langCode
                      ? "bg-[#00BAF2] text-[#051226]"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {langCode === "en" ? "EN" : langCode === "hi" ? "हिंदी" : "मराठी"}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSignInModalOpen(true)}
              className="hidden sm:inline-flex items-center justify-center px-3 py-2 text-sm font-semibold text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {l.signIn}
            </button>

            <button
              type="button"
              onClick={() => enterWorkspace("rahul", "dashboard")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold text-[#051226] bg-[#00BAF2] hover:bg-[#38BDF8] active:scale-[0.98] shadow-[0_8px_24px_-6px_rgba(0,186,242,0.5)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{l.launchDemo}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden min-h-[44px] min-w-[44px] rounded-xl border border-white/15 bg-white/8 text-white flex items-center justify-center cursor-pointer"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden border-t border-white/10 bg-[#071B35] px-4 py-4 space-y-2 overflow-hidden"
            >
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center min-h-[44px] px-2 text-sm font-medium text-slate-100 rounded-lg hover:bg-white/8"
                >
                  {item.label}
                </a>
              ))}
              <div className="pt-2 border-t border-white/10 space-y-2">
                <div className="flex items-center justify-between px-2 py-1">
                  <span className="text-xs font-medium text-slate-300">{l.footerLangLabel}</span>
                  <div className="flex items-center gap-1.5">
                    {(["en", "hi", "mr"] as Language[]).map((langCode) => (
                      <button
                        key={langCode}
                        type="button"
                        onClick={() => setLanguage(langCode)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                          language === langCode
                            ? "bg-[#00BAF2] text-[#051226]"
                            : "bg-white/10 text-slate-300"
                        }`}
                      >
                        {langCode === "en" ? "EN" : langCode === "hi" ? "हिंदी" : "मराठी"}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setSignInModalOpen(true);
                  }}
                  className="w-full min-h-[44px] rounded-xl border border-white/15 text-sm font-semibold text-white cursor-pointer"
                >
                  {l.signInMobile}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* 2. CINEMATIC SPATIAL 3D HERO STAGE */}
      <section
        id="top"
        className="relative pt-10 pb-16 lg:pt-16 lg:pb-24 bg-[#051226] text-white overflow-hidden"
      >
        <div className="absolute inset-0 ks-grid-pattern-dark opacity-70 pointer-events-none" />
        <div
          className="absolute -top-32 left-1/4 w-[540px] h-[540px] rounded-full opacity-25 blur-3xl pointer-events-none"
          style={{ background: "radial-gradient(circle, #2563EB 0%, transparent 70%)" }}
        />
        <div
          className="absolute -bottom-32 right-1/6 w-[480px] h-[480px] rounded-full opacity-20 blur-3xl pointer-events-none"
          style={{ background: "radial-gradient(circle, #00BAF2 0%, transparent 70%)" }}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
              className="lg:col-span-6 flex flex-col justify-center space-y-6"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#00BAF2]">
                {l.heroKicker}
              </p>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-extrabold text-white leading-[1.06] tracking-[-0.03em]">
                {l.heroHeadline}
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                {l.heroCopy}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={() => enterWorkspace("rahul", "dashboard")}
                  className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#00BAF2] hover:bg-[#38BDF8] active:scale-[0.98] text-[#051226] font-bold text-sm sm:text-base shadow-[0_14px_34px_-8px_rgba(0,186,242,0.48)] transition-all whitespace-nowrap cursor-pointer"
                >
                  <span>{l.heroPrimaryCta}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <a
                  href="#challenges"
                  className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/8 hover:bg-white/14 text-white font-semibold text-sm sm:text-base border border-white/15 transition-all whitespace-nowrap"
                >
                  <span>{l.heroSecondaryCta}</span>
                </a>
              </div>

              <div className="pt-6 border-t border-white/12 grid grid-cols-3 gap-4 max-w-lg">
                <div>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums">
                    0–1000
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">{l.stat1Label}</p>
                </div>
                <div>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-[#14B8A6] tabular-nums">
                    {l.stat2Value}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">{l.stat2Label}</p>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label={l.footerLangLabel}>
                    {(["en", "hi", "mr"] as Language[]).map((langCode) => (
                      <button
                        key={langCode}
                        type="button"
                        onClick={() => setLanguage(langCode)}
                        className={`px-2 py-0.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                          language === langCode
                            ? "bg-[#00BAF2] text-[#051226]"
                            : "bg-white/10 text-slate-300 hover:text-white"
                        }`}
                      >
                        {langCode === "en" ? "EN" : langCode === "hi" ? "हिंदी" : "मराठी"}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5">{l.stat3Label}</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.08, ease: EASE_OUT_EXPO }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <Suspense fallback={<HeroVisualFallback />}>
                <LazyHero3D />
              </Suspense>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 3. THE GIG REALITY (Editorial Hairline Grid — No Card Clutter) */}
      <motion.section
        id="challenges"
        variants={SECTION_REVEAL}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        className="py-16 lg:py-24 bg-white border-y border-[#E7ECF2]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                {l.probKicker}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#071B35] leading-tight">
                {l.probTitle}
              </h2>
              <p className="text-[#667085] text-base leading-relaxed">{l.probCopy}</p>
              <div className="pt-2">
                <IrregularIncomeIllustration language={language} />
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-8">
              {l.problems.map((item, idx) => (
                <div
                  key={item.title}
                  className="pt-5 border-t border-[#E7ECF2] space-y-2"
                >
                  <p
                    className={`font-mono text-xs font-semibold uppercase tracking-wider ${
                      PROBLEM_ACCENTS[idx] ?? "text-[#2563EB]"
                    }`}
                  >
                    {item.stat}
                  </p>
                  <h3 className="font-display text-lg font-bold text-[#071B35]">{item.title}</h3>
                  <p className="text-sm text-[#667085] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.section>

      {/* 4. CORE CAPABILITIES */}
      <motion.section
        id="solutions"
        variants={SECTION_REVEAL}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        className="py-16 lg:py-24 bg-[#F5F7FB]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#14B8A6]">
              {l.solKicker}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#071B35] mt-2">
              {l.solTitle}
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {l.solutions.map((card, idx) => {
              const meta = SOLUTION_META[idx] ?? SOLUTION_META[0];
              const Icon = meta.icon;
              return (
                <div
                  key={card.route}
                  className="ks-card p-6 flex flex-col justify-between hover:shadow-[0_12px_32px_-12px_rgba(7,27,53,0.12)] transition-shadow"
                >
                  <div>
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${meta.color}`}>
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#071B35] mt-5">
                      {card.title}
                    </h3>
                    <p className="text-sm text-[#667085] mt-2 leading-relaxed">{card.desc}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => enterWorkspace(previewProfileId, card.route)}
                    className="mt-6 min-h-[40px] inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#071B35] transition-colors whitespace-nowrap self-start cursor-pointer"
                  >
                    <span>{l.openModule}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </motion.section>

      {/* 5. INTERACTIVE WORKER SANDBOX + DASHBOARD & KAAMSCORE PREVIEW */}
      <motion.section
        id="sandbox"
        variants={SECTION_REVEAL}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        className="py-16 lg:py-24 bg-white border-y border-[#E7ECF2]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                {l.sandboxKicker}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#071B35] mt-2">
                {l.sandboxTitle}
              </h2>
            </div>

            <div className="inline-flex flex-wrap gap-1.5 bg-[#F5F7FB] p-1.5 rounded-2xl border border-[#E7ECF2]">
              {Object.values(bundles).slice(0, 3).map((b) => {
                const active = b.profile.id === previewBundle.profile.id;
                return (
                  <button
                    key={b.profile.id}
                    type="button"
                    onClick={() => setPreviewProfileId(b.profile.id)}
                    className={`min-h-[40px] flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? "bg-[#071B35] text-white shadow-xs"
                        : "text-[#667085] hover:text-[#071B35]"
                    }`}
                  >
                    <img
                      src={b.profile.avatarUrl}
                      alt={b.profile.name}
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded-full object-cover"
                    />
                    <span>
                      {b.profile.name.split(" ")[0]} · {b.profile.city}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Unified Single-Elevation Sandbox Container with Hairline Dividers */}
          <div className="ks-card-elevated overflow-hidden bg-white">
            <div className="px-6 py-5 bg-[#071B35] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <img
                  src={previewBundle.profile.avatarUrl}
                  alt={previewBundle.profile.name}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-2xl object-cover border border-white/20"
                />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display text-lg font-bold">{previewBundle.profile.name}</h3>
                    <span className="text-xs text-sky-300 font-medium">
                      · {getOccupationLabel(previewBundle.profile.occupation, language)} ·{" "}
                      {previewBundle.profile.city}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {previewBundle.profile.platforms.join(", ")} · {l.synthetic90Tag}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => enterWorkspace(previewBundle.profile.id, "dashboard")}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#00BAF2] hover:bg-[#0ea5e9] active:scale-[0.98] text-[#071B35] font-bold text-sm transition-all whitespace-nowrap cursor-pointer"
              >
                <span>
                  {l.openWorkspacePrefix ? `${l.openWorkspacePrefix} ` : ""}
                  {previewBundle.profile.name.split(" ")[0]}
                  {l.openWorkspaceSuffix}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Hairline-divided 6 metrics (no nested boxes) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-[#E7ECF2] border-b border-[#E7ECF2]">
              {[
                { label: l.metricsLabels[0], val: formatINR(previewMetrics.totalEarnings), tone: "text-[#071B35]" },
                { label: l.metricsLabels[1], val: formatINR(previewMetrics.totalExpenses), tone: "text-[#101828]" },
                { label: l.metricsLabels[2], val: formatINR(previewMetrics.netSurplus), tone: "text-[#16A34A]" },
                { label: l.metricsLabels[3], val: formatINR(previewMetrics.safeToSpendToday), tone: "text-[#2563EB]" },
                {
                  label: l.metricsLabels[4],
                  val: `${previewMetrics.emergencyRunwayDays} ${l.daysSuffix}`,
                  tone: "text-[#14B8A6]",
                },
                { label: l.metricsLabels[5], val: `${previewScore.totalScore}/1000`, tone: "text-[#071B35]" },
              ].map((m) => (
                <div key={m.label} className="p-5 sm:p-6">
                  <p className="text-xs font-medium text-[#667085]">{m.label}</p>
                  <p className={`font-mono text-lg sm:text-xl font-bold mt-1.5 tabular-nums ${m.tone}`}>
                    {m.val}
                  </p>
                </div>
              ))}
            </div>

            {/* Interactive Dashboard Preview Switcher */}
            <div className="px-6 pt-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E7ECF2] bg-[#F9FAFC]">
              <div className="flex items-center gap-1" role="tablist">
                {[
                  { id: "kaamscore" as const, label: copy.nav.kaamscore },
                  { id: "cashflow" as const, label: copy.dashboard.chartTitle },
                  { id: "forecast" as const, label: copy.nav.forecast },
                ].map((tab) => {
                  const active = previewTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setPreviewTab(tab.id)}
                      className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? "border-[#071B35] text-[#071B35]"
                          : "border-transparent text-[#667085] hover:text-[#101828]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] font-mono text-[#667085] pb-2 sm:pb-0">
                {previewBundle.transactions.length} {language === "hi" ? "रिकॉर्ड" : language === "mr" ? "नोंदी" : "records"}
              </span>
            </div>

            {previewTab === "kaamscore" && (
              <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 flex flex-col items-center text-center lg:border-r lg:border-[#E7ECF2] lg:pr-8">
                  <KaamScoreGaugeIllustration
                    score={previewScore.totalScore || 784}
                    tier={previewScore.tier}
                    language={language}
                  />
                  <p className="mt-4 text-xs text-[#667085] max-w-xs leading-relaxed">
                    {l.kaamScoreMethodNote}
                  </p>
                </div>

                <div className="lg:col-span-7 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-[#071B35]">
                      {l.kaamScoreHeading}
                    </h3>
                    <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                      {l.fivePillarsLabel}
                    </span>
                  </div>
                  {previewScore.components.map((comp) => {
                    const pct = Math.round((comp.score / comp.maxScore) * 100);
                    return (
                      <div key={comp.key} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-semibold text-[#101828]">
                            {getScoreComponentLabel(comp.key, comp.label, language)}{" "}
                            <span className="text-xs font-normal text-[#667085]">
                              ({comp.weightPct}%)
                            </span>
                          </span>
                          <span className="font-mono text-xs font-semibold text-[#071B35] tabular-nums">
                            {comp.score} / {comp.maxScore}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#E7ECF2] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              pct >= 75
                                ? "bg-[#14B8A6]"
                                : pct >= 50
                                ? "bg-[#00BAF2]"
                                : "bg-[#F59E0B]"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {previewTab === "cashflow" && (
              <div className="p-6 sm:p-8 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#071B35]">
                      {copy.dashboard.chartTitle}
                    </h3>
                    <p className="text-xs text-[#667085]">
                      {previewBundle.profile.platforms.join(" · ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#071B35]">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#00BAF2]" />
                      {copy.dashboard.earnings}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#667085]">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
                      {copy.dashboard.expenses}
                    </span>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={240}>
                  <AreaChart data={previewTrendData} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="landEarnGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00BAF2" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#00BAF2" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="landExpGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7ECF2" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#667085" }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#667085" }} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
                    <Tooltip
                      formatter={(val, name) => [
                        formatINR(Number(val ?? 0)),
                        name === "earnings" ? copy.dashboard.earnings : copy.dashboard.expenses,
                      ]}
                      contentStyle={{
                        backgroundColor: "#071B35",
                        borderRadius: "12px",
                        border: "1px solid rgba(255,255,255,0.12)",
                        color: "#F8FAFC",
                        fontSize: "12px",
                      }}
                      itemStyle={{ color: "#F8FAFC" }}
                      labelStyle={{ color: "#94A3B8" }}
                    />
                    <Area type="monotone" dataKey="earnings" stroke="#00BAF2" strokeWidth={2.2} fill="url(#landEarnGrad)" />
                    <Area type="monotone" dataKey="expenses" stroke="#F59E0B" strokeWidth={2} fill="url(#landExpGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}

            {previewTab === "forecast" && (
              <div className="p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#071B35]">
                      {copy.modules.forecastTitle}
                    </h3>
                    <p className="text-xs text-[#667085]">
                      {copy.dashboard.expectedEarnings}:{" "}
                      <span className="font-mono font-bold text-[#071B35]">
                        {formatINR(previewForecast.totalExpectedEarnings)}
                      </span>{" "}
                      · {copy.dashboard.projectedDay7}:{" "}
                      <span className="font-mono font-bold text-[#14B8A6]">
                        {formatINR(previewForecast.projectedEndBalance)}
                      </span>
                    </p>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={225}>
                  <AreaChart
                    data={previewForecast.days.map((dayItem) => ({
                      ...dayItem,
                      localDay: new Date(`${dayItem.date}T00:00:00`).toLocaleDateString(locale, {
                        weekday: "short",
                      }),
                    }))}
                    margin={{ top: 8, right: 10, left: -12, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="landForecastGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#14B8A6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#14B8A6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7ECF2" vertical={false} />
                    <XAxis dataKey="localDay" tick={{ fontSize: 11, fill: "#667085" }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#667085" }} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
                    <Tooltip
                      formatter={(val) => formatINR(Number(val ?? 0))}
                      contentStyle={{
                        backgroundColor: "#071B35",
                        borderRadius: "12px",
                        border: "1px solid rgba(255,255,255,0.12)",
                        color: "#F8FAFC",
                        fontSize: "12px",
                      }}
                      itemStyle={{ color: "#F8FAFC" }}
                      labelStyle={{ color: "#94A3B8" }}
                    />
                    <Area
                      type="monotone"
                      dataKey="projectedBalance"
                      name={copy.dashboard.projectedDay7}
                      stroke="#14B8A6"
                      strokeWidth={2.4}
                      fill="url(#landForecastGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </motion.section>

      {/* 6. INTERACTIVE SAFETY-NET TOOLKIT (Savings + Credit + Multilingual AI + Protection) */}
      <motion.section
        variants={SECTION_REVEAL}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        className="py-16 lg:py-24 bg-[#F5F7FB]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {/* Left: Adaptive Savings + EMI Safety Check */}
          <div className="ks-card-elevated p-7 sm:p-9 flex flex-col justify-between bg-white space-y-7">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#14B8A6]">
                  {l.savingsKicker}
                </span>
                <div className="inline-flex rounded-xl bg-[#F5F7FB] border border-[#E7ECF2] p-1">
                  <button
                    type="button"
                    onClick={() => setSavingsPace("steady")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      savingsPace === "steady"
                        ? "bg-white text-[#071B35] shadow-xs"
                        : "text-[#667085]"
                    }`}
                  >
                    {l.slowWeekday}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSavingsPace("surge")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      savingsPace === "surge"
                        ? "bg-[#071B35] text-white shadow-xs"
                        : "text-[#667085]"
                    }`}
                  >
                    {l.weekendSurge}
                  </button>
                </div>
              </div>

              <h3 className="font-display text-2xl font-bold text-[#071B35]">
                {l.savingsTitle}
              </h3>

              <div className="flex items-center justify-between pt-1">
                <div>
                  <p className="text-xs text-[#667085]">{l.safetyVaultLabel}</p>
                  <p className="font-mono text-xl font-bold text-[#071B35] tabular-nums mt-0.5">
                    {formatINR(previewBundle.profile.emergencySavings)} / ₹45,000
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[#667085]">{l.recommendedShiftSave}</p>
                  <p className="font-mono text-lg font-bold text-[#14B8A6] tabular-nums mt-0.5">
                    {savingsPace === "surge" ? `₹210 ${l.perShift}` : `₹75 ${l.perShift}`}
                  </p>
                </div>
              </div>
              <div className="h-2.5 rounded-full bg-[#E7ECF2] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#00BAF2] to-[#14B8A6] transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((previewBundle.profile.emergencySavings / 45000) * 100)
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div className="pt-7 border-t border-[#E7ECF2] space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                  {l.loanKicker}
                </span>
                <span className="font-mono text-sm font-bold text-[#071B35] tabular-nums">
                  {formatINR(landingLoanPrincipal)}
                </span>
              </div>
              <input
                type="range"
                min={15000}
                max={120000}
                step={5000}
                value={landingLoanPrincipal}
                onChange={(e) => setLandingLoanPrincipal(Number(e.target.value))}
                className="w-full accent-[#071B35] cursor-pointer"
                aria-label={l.loanKicker}
              />
              <div className="grid grid-cols-3 gap-4 pt-1">
                <div>
                  <p className="text-xs text-[#667085]">{l.estEmiMo}</p>
                  <p className="font-mono text-base font-bold text-[#071B35] tabular-nums">
                    {formatINR(previewEmi)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#667085]">{l.gigDtiLabel}</p>
                  <p
                    className={`font-mono text-base font-bold tabular-nums ${
                      previewDti <= 28
                        ? "text-[#16A34A]"
                        : previewDti <= 40
                        ? "text-[#F59E0B]"
                        : "text-[#EF4444]"
                    }`}
                  >
                    {previewDti}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#667085]">{l.verdictLabel}</p>
                  <p className="text-sm font-semibold text-[#071B35]">{verdictText}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Multilingual AI + On-Road Micro Protection (Dark Focal Panel) */}
          <div className="ks-dark-panel rounded-[20px] p-7 sm:p-9 flex flex-col justify-between shadow-[0_20px_48px_-16px_rgba(7,27,53,0.3)] space-y-7">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Bot className="w-5 h-5 text-[#00BAF2]" aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#00BAF2]">
                    {l.aiKicker}
                  </span>
                </div>
                <span className="font-mono text-xs text-slate-300">EN · हिंदी · मराठी</span>
              </div>

              <h3 className="font-display text-2xl font-bold text-white">{l.aiTitle}</h3>

              <div className="space-y-3 pt-2 text-sm">
                <div className="ml-auto max-w-[88%] rounded-2xl rounded-br-xs bg-white/12 text-white px-4 py-2.5">
                  {l.aiDemoQuestion}
                </div>
                <div className="mr-auto max-w-[94%] rounded-2xl rounded-bl-xs bg-white text-[#101828] px-4 py-3 leading-relaxed">
                  {l.aiDemoAnswerPrefix}{" "}
                  <span className="font-mono font-bold text-[#0D9488]">
                    {formatINR(previewMetrics.safeToSpendToday)}
                  </span>
                  {l.aiDemoAnswerSuffix}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {[
                  { lang: "en" as const, label: "English" },
                  { lang: "hi" as const, label: "हिंदी (Hindi)" },
                  { lang: "mr" as const, label: "मराठी (Marathi)" },
                ].map((item) => (
                  <button
                    key={item.lang}
                    type="button"
                    onClick={() => {
                      setLanguage(item.lang);
                      enterWorkspace(previewProfileId, "assistant");
                    }}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Globe2 className="w-3.5 h-3.5 text-[#00BAF2]" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-6 border-t border-white/12 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#14B8A6]">
                {l.protectionKicker}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-200">
                {l.protectionPoints.map((pt) => (
                  <div key={pt} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{pt}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 7. HOW IT WORKS + TRUST + FAQ */}
      <motion.section
        id="how-it-works"
        variants={SECTION_REVEAL}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        className="py-16 lg:py-24 bg-white border-t border-[#E7ECF2]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
          {/* 3 Steps */}
          <div>
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                {l.howKicker}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#071B35] mt-2">
                {l.howTitle}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {l.steps.map((item) => (
                <div key={item.step} className="pt-6 border-t-2 border-[#071B35]/15 space-y-2.5">
                  <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                    {item.step}
                  </p>
                  <h3 className="font-display text-xl font-bold text-[#071B35]">{item.title}</h3>
                  <p className="text-sm text-[#667085] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Trust & Methodology Strip */}
          <div className="pt-12 border-t border-[#E7ECF2] grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-2">
              <Lock className="w-5 h-5 text-[#071B35]" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-[#071B35]">
                {l.trustItems[0]?.title}
              </h3>
              <p className="text-sm text-[#667085] leading-relaxed">{l.trustItems[0]?.desc}</p>
            </div>
            <div className="space-y-2">
              <ShieldCheck className="w-5 h-5 text-[#14B8A6]" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-[#071B35]">
                {l.trustItems[1]?.title}
              </h3>
              <p className="text-sm text-[#667085] leading-relaxed">{l.trustItems[1]?.desc}</p>
            </div>
            <div className="space-y-2">
              <BarChart3 className="w-5 h-5 text-[#2563EB]" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-[#071B35]">
                {l.trustItems[2]?.title}
              </h3>
              <p className="text-sm text-[#667085] leading-relaxed">{l.trustItems[2]?.desc}</p>
            </div>
          </div>

          {/* FAQ */}
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-8">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                {l.faqKicker}
              </p>
              <h2 className="font-display text-3xl font-bold text-[#071B35] mt-2">
                {l.faqTitle}
              </h2>
            </div>

            <div className="divide-y divide-[#E7ECF2] border-y border-[#E7ECF2]">
              {l.faqs.map((faq, idx) => {
                const open = openFaqIdx === idx;
                return (
                  <div key={faq.q} className="py-5">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(open ? null : idx)}
                      className="w-full min-h-[44px] flex items-center justify-between gap-4 text-left cursor-pointer"
                      aria-expanded={open}
                    >
                      <span className="font-display text-base sm:text-lg font-semibold text-[#071B35]">
                        {faq.q}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#667085] shrink-0 transition-transform duration-200 ${
                          open ? "rotate-180 text-[#071B35]" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <p className="pt-2.5 text-sm text-[#667085] leading-relaxed">{faq.a}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </motion.section>

      {/* 8. FINAL CTA */}
      <section className="py-16 lg:py-20 bg-[#F5F7FB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="ks-dark-panel rounded-3xl px-6 py-12 sm:px-12 sm:py-16 text-center relative overflow-hidden">
            <div className="absolute inset-0 ks-grid-pattern-dark opacity-50 pointer-events-none" />
            <div className="relative z-10 max-w-2xl mx-auto space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#00BAF2]">
                {l.ctaKicker}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
                {l.ctaTitle}
              </h2>
              <p className="text-slate-300 text-sm sm:text-base">{l.ctaCopy}</p>
              <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => enterWorkspace("rahul", "dashboard")}
                  className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#00BAF2] hover:bg-[#0ea5e9] active:scale-[0.98] text-[#071B35] font-bold text-sm sm:text-base transition-all whitespace-nowrap cursor-pointer"
                >
                  <span>{l.ctaPrimary}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => enterWorkspace(undefined, "onboarding")}
                  className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-white font-semibold text-sm sm:text-base transition-colors whitespace-nowrap cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-[#14B8A6]" aria-hidden="true" />
                  <span>{l.ctaSecondary}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9. QUIET FOOTER */}
      <footer className="bg-[#071B35] text-slate-300 pt-14 pb-10 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/10">
            <div className="md:col-span-5 space-y-3">
              <BrandMark variant="dark" subtitle={copy.tagline} />
              <p className="text-xs text-slate-400 leading-relaxed max-w-sm pt-2">{l.footerDesc}</p>
            </div>

            <div className="md:col-span-3 space-y-2.5 text-sm">
              <p className="font-display font-semibold text-white">{l.footerPlatform}</p>
              <button
                type="button"
                onClick={() => enterWorkspace("rahul", "dashboard")}
                className="block text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                {copy.nav.dashboard}
              </button>
              <button
                type="button"
                onClick={() => enterWorkspace("rahul", "kaamscore")}
                className="block text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                {copy.nav.kaamscore}
              </button>
              <button
                type="button"
                onClick={() => enterWorkspace("rahul", "forecast")}
                className="block text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                {copy.nav.forecast}
              </button>
              <button
                type="button"
                onClick={() => enterWorkspace("rahul", "assistant")}
                className="block text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                {copy.nav.assistant}
              </button>
            </div>

            <div className="md:col-span-4 space-y-3 text-xs text-slate-400 leading-relaxed">
              <p className="font-display text-sm font-semibold text-white">
                {l.footerTransparency}
              </p>
              <p>{l.footerNotice}</p>
              <div className="flex items-center gap-2 pt-1">
                <span className="text-slate-400">{l.footerLangLabel}</span>
                {(["en", "hi", "mr"] as Language[]).map((langCode) => (
                  <button
                    key={langCode}
                    type="button"
                    onClick={() => setLanguage(langCode)}
                    className={`px-2 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                      language === langCode
                        ? "bg-[#00BAF2] text-[#071B35]"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {langCode === "en" ? "EN" : langCode === "hi" ? "हिंदी" : "मराठी"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <p>© {new Date().getFullYear()} KaamSaathi Financial Companion.</p>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#00BAF2]" aria-hidden="true" />
                <span>English · हिंदी · मराठी</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-[#14B8A6]" aria-hidden="true" />
                <span>{l.footerEngineBadge}</span>
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* SIGN IN / WORKER WORKSPACE PICKER MODAL */}
      <AnimatePresence>
        {signInModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071B35]/60 backdrop-blur-xs"
            onClick={() => setSignInModalOpen(false)}
          >
            <motion.div
              variants={POPOVER_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg ks-card-elevated bg-white p-6 sm:p-7 space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-xl font-bold text-[#071B35]">{l.modalTitle}</h3>
                  <p className="text-sm text-[#667085] mt-1">{l.modalSubtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSignInModalOpen(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#667085] hover:bg-[#F5F7FB] cursor-pointer"
                  aria-label="Close sign in dialog"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2.5">
                {Object.values(bundles).map((b) => (
                  <button
                    key={b.profile.id}
                    type="button"
                    onClick={() => {
                      setSignInModalOpen(false);
                      enterWorkspace(b.profile.id, "dashboard");
                    }}
                    className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#E7ECF2] hover:border-[#00BAF2] hover:bg-[#F5F7FB] transition-all text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={b.profile.avatarUrl}
                        alt={b.profile.name}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#071B35] truncate">
                          {b.profile.name}
                        </p>
                        <p className="text-xs text-[#667085] truncate">
                          {getOccupationLabel(b.profile.occupation, language)} · {b.profile.city} ·{" "}
                          {b.profile.platforms.join(", ")}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setSignInModalOpen(false);
                  enterWorkspace(undefined, "onboarding");
                }}
                className="w-full min-h-[44px] py-3 rounded-xl bg-[#071B35] hover:bg-[#102844] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4 text-[#00BAF2]" aria-hidden="true" />
                <span>{l.modalCreateBtn}</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
