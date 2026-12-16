import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  Bot,
  Calculator,
  CalendarClock,
  ChevronDown,
  FileUp,
  LayoutDashboard,
  Menu,
  PiggyBank,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { UI_COPY } from "../lib/i18n";
import { EASE_OUT_EXPO, POPOVER_VARIANTS, SPRING_SNAPPY } from "../lib/motion";
import type { ActiveRoute, Language } from "../types/finance";
import { SegmentedControl } from "./MotionPrimitives";

interface AppShellProps {
  children: React.ReactNode;
}

export const WorkerAvatar: React.FC<{
  name: string;
  avatarUrl?: string;
  sizeClass?: string;
}> = ({ name, avatarUrl, sizeClass = "w-9 h-9" }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (!avatarUrl || imgFailed) {
    return (
      <div
        className={`${sizeClass} rounded-full bg-[#002E6E] text-white font-semibold text-xs flex items-center justify-center shrink-0`}
        aria-label={name}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={avatarUrl}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`${sizeClass} rounded-full object-cover border border-slate-200 shrink-0`}
    />
  );
};

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const {
    bundles,
    activeProfile,
    activeProfileId,
    switchProfile,
    activeRoute,
    setActiveRoute,
    language,
    setLanguage,
    resetAllDemoData,
  } = useWorkspace();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const copy = UI_COPY[language];

  const primaryNav: Array<{
    id: ActiveRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "dashboard", label: copy.nav.dashboard, icon: LayoutDashboard },
    { id: "statements", label: copy.nav.statements, icon: FileUp },
    { id: "kaamscore", label: copy.nav.kaamscore, icon: Activity },
    { id: "analytics", label: copy.nav.analytics, icon: BarChart3 },
    { id: "forecast", label: copy.nav.forecast, icon: CalendarClock },
    { id: "assistant", label: copy.nav.assistant, icon: Bot },
  ];

  const safetyNetNav: Array<{
    id: ActiveRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "savings", label: copy.nav.savings, icon: PiggyBank },
    { id: "loans", label: copy.nav.loans, icon: Calculator },
    { id: "insurance", label: copy.nav.insurance, icon: ShieldCheck },
    { id: "emergency", label: copy.nav.emergency, icon: ShieldAlert },
    { id: "onboarding", label: copy.nav.onboarding, icon: UserPlus },
  ];

  const allNav = [...primaryNav, ...safetyNetNav];
  const currentTitle = allNav.find((n) => n.id === activeRoute)?.label ?? copy.nav.dashboard;

  const handleNavigate = (route: ActiveRoute) => {
    setActiveRoute(route);
    setMobileMenuOpen(false);
  };

  const renderSidebarGroup = (
    title: string,
    items: Array<{
      id: ActiveRoute;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
    }>
  ) => (
    <div>
      <div className="px-3 mb-2 text-[11px] font-medium text-slate-400 tracking-wide">
        {title}
      </div>
      <div className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap z-10 ${
                active ? "text-[#00BAF2]" : "text-slate-300 hover:text-white"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active-pill"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-lg bg-[#00BAF2]/15 border border-[#00BAF2]/25 -z-10"
                />
              )}
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#061329] text-slate-100 border-r border-slate-800/80 z-30">
        {/* Brand Block */}
        <div className="px-5 h-16 flex items-center gap-3 border-b border-white/10">
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            className="w-8 h-8 rounded-lg bg-[#00BAF2] flex items-center justify-center shrink-0"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
              <path
                d="M5 16L10.5 7.5L14.5 13L19 7.5"
                stroke="#061329"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </motion.div>
          <div className="min-w-0">
            <div className="font-display font-bold text-base tracking-tight text-white truncate">
              Paytm KaamSaathi
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {renderSidebarGroup("Core Intelligence", primaryNav)}
          {renderSidebarGroup("Safety Net & Planning", safetyNetNav)}
        </nav>

        {/* Sidebar Footer: Active Worker Card & Reset */}
        <div className="p-3 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={() => handleNavigate("onboarding")}
            className="w-full p-2.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors flex items-center gap-2.5 text-left"
          >
            <WorkerAvatar
              name={activeProfile.name}
              avatarUrl={activeProfile.avatarUrl}
              sizeClass="w-9 h-9"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">{activeProfile.name}</div>
              <div className="text-[11px] text-slate-400 truncate">
                {activeProfile.city} · {activeProfile.occupation}
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={resetAllDemoData}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-white/5 transition-colors active:scale-[0.98]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo State</span>
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-4 no-print">
          {/* Left: Mobile Brand + Current View */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-slate-700 hover:text-slate-900 active:scale-95 transition-transform"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="lg:hidden font-display font-bold text-sm text-[#002E6E] whitespace-nowrap">
                  KaamSaathi
                </span>
                <span className="lg:hidden text-slate-300" aria-hidden="true">
                  /
                </span>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.h1
                    key={currentTitle}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15, ease: EASE_OUT_EXPO }}
                    className="font-display font-semibold text-sm lg:text-base text-slate-900 truncate"
                  >
                    {currentTitle}
                  </motion.h1>
                </AnimatePresence>
              </div>
              <p className="hidden lg:block text-xs text-slate-500 truncate">{copy.tagline}</p>
            </div>
          </div>

          {/* Right: Language Switcher + Worker Switcher */}
          <div className="flex items-center gap-2.5 shrink-0">
            <SegmentedControl<Language>
              layoutId="header-lang-pill"
              value={language}
              onChange={setLanguage}
              buttonClassName="px-2.5 py-1 min-h-[30px]"
              options={[
                { value: "en", label: "EN" },
                { value: "hi", label: "हिं" },
                { value: "mr", label: "मर" },
              ]}
            />

            {/* Active Profile Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors min-h-[40px] active:scale-[0.98]"
              >
                <WorkerAvatar
                  name={activeProfile.name}
                  avatarUrl={activeProfile.avatarUrl}
                  sizeClass="w-7 h-7"
                />
                <span className="hidden sm:inline text-xs font-medium text-slate-800 max-w-[110px] truncate">
                  {activeProfile.name.split(" ")[0]}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${
                    profileMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <>
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.12 }}
                      className="fixed inset-0 z-30"
                      onClick={() => setProfileMenuOpen(false)}
                    />
                    <motion.div
                      variants={POPOVER_VARIANTS}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="absolute right-0 mt-2 w-72 origin-top-right bg-white border border-slate-200 rounded-xl shadow-lg z-40 p-2"
                    >
                      <div className="px-2.5 py-1.5 text-[11px] font-medium text-slate-500">
                        Switch Worker Profile
                      </div>
                      <div className="space-y-1">
                        {Object.values(bundles).map(({ profile }) => {
                          const selected = profile.id === activeProfileId;
                          return (
                            <button
                              key={profile.id}
                              type="button"
                              onClick={() => {
                                switchProfile(profile.id);
                                setProfileMenuOpen(false);
                              }}
                              className={`w-full flex items-center gap-2.5 p-2 rounded-lg text-left transition-colors ${
                                selected ? "bg-[#00BAF2]/10" : "hover:bg-slate-50"
                              }`}
                            >
                              <WorkerAvatar
                                name={profile.name}
                                avatarUrl={profile.avatarUrl}
                                sizeClass="w-8 h-8"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-semibold text-slate-900 truncate">
                                  {profile.name}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate">
                                  {profile.city} · {profile.occupation}
                                </div>
                              </div>
                              {selected && (
                                <span className="text-[11px] font-semibold text-[#002E6E]">
                                  Active
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            handleNavigate("onboarding");
                          }}
                          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-white bg-[#002E6E] hover:bg-[#0B1F42] transition-colors active:scale-[0.98]"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Onboard New Worker</span>
                        </button>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 py-5 lg:px-8 lg:py-6 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Responsible Fintech Footer */}
        <footer className="hidden lg:flex items-center justify-between px-8 py-4 border-t border-slate-200 bg-white text-xs text-slate-500 no-print">
          <span>
            Paytm KaamSaathi · Hackathon Concept ·{" "}
            {activeProfile.isSyntheticDemo ? "Synthetic 90-Day Worker Dataset Active" : "Custom Worker Profile"}
          </span>
          <span>
            KaamScore is an internal wellness metric, not a CIBIL credit score. Simulations are illustrative, not financial offers.
          </span>
        </footer>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 items-center no-print">
        {(
          [
            { id: "dashboard", label: "Home", icon: LayoutDashboard },
            { id: "statements", label: "Upload", icon: FileUp },
            { id: "kaamscore", label: "Score", icon: Activity },
            { id: "forecast", label: "7-Day", icon: CalendarClock },
            { id: "assistant", label: "AI Chat", icon: Bot },
          ] as Array<{
            id: ActiveRoute;
            label: string;
            icon: React.ComponentType<{ className?: string }>;
          }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeRoute === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavigate(tab.id)}
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active ? "text-[#002E6E]" : "text-slate-500"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobile-bottom-indicator"
                  transition={SPRING_SNAPPY}
                  className="absolute top-0 left-3 right-3 h-0.5 bg-[#00BAF2] rounded-b-full"
                />
              )}
              <Icon className={`w-5 h-5 ${active ? "text-[#00BAF2]" : "text-slate-500"}`} />
              <span className="truncate max-w-[64px]">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Full Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
              className="relative w-72 max-w-[85vw] bg-[#061329] text-white h-full flex flex-col z-10"
            >
              <div className="px-4 h-14 flex items-center justify-between border-b border-white/10">
                <span className="font-display font-bold text-base">Paytm KaamSaathi</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-300"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-1">
                {allNav.map((item) => {
                  const Icon = item.icon;
                  const active = activeRoute === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        active ? "bg-[#00BAF2]/15 text-[#00BAF2]" : "text-slate-200 hover:bg-white/5"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="p-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    resetAllDemoData();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-lg text-xs text-slate-300 bg-white/5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Demo State</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
