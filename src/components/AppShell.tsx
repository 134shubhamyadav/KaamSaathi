import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Bell,
  Bot,
  Calculator,
  CalendarClock,
  ChevronDown,
  FileUp,
  HelpCircle,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PiggyBank,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserPlus,
  X,
} from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import {
  computeDashboardMetrics,
  computeKaamScore,
  computeSevenDayForecast,
  formatINR,
} from "../lib/financeEngine";
import {
  UI_COPY,
  getOccupationLabel,
  getTierLabel,
} from "../lib/i18n";
import { EASE_OUT_EXPO, POPOVER_VARIANTS, SPRING_SNAPPY } from "../lib/motion";
import type { ActiveRoute, Language } from "../types/finance";
import { BrandMark } from "./BrandMark";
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
        className={`${sizeClass} rounded-full bg-[#15263D] text-white font-semibold text-xs flex items-center justify-center shrink-0`}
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
      className={`${sizeClass} rounded-full object-cover border border-[#DFE7F1] shrink-0`}
    />
  );
};

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const {
    bundles,
    activeProfile,
    activeProfileId,
    transactions,
    switchProfile,
    activeRoute,
    setActiveRoute,
    exitToLanding,
    language,
    setLanguage,
    resetAllDemoData,
  } = useWorkspace();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationsRead, setNotificationsRead] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const copy = UI_COPY[language];
  const s = copy.shell;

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
  const currentGroup = primaryNav.some((n) => n.id === activeRoute)
    ? s.coreGroup
    : s.safetyGroup;

  const activeScoreSummary = useMemo(
    () => computeKaamScore(activeProfile, transactions),
    [activeProfile, transactions]
  );

  // Real deterministic notifications derived from active worker's financial data, localized to EN/HI/MR
  const notifications = useMemo(() => {
    const metrics = computeDashboardMetrics(activeProfile, transactions, 30);
    const score = computeKaamScore(activeProfile, transactions);
    const forecast = computeSevenDayForecast(activeProfile, transactions, {
      expectedWorkDays: 6,
      demandMultiplier: 1,
      extraPlannedExpense: 0,
    });

    const items: Array<{
      id: string;
      title: string;
      detail: string;
      tone: "warning" | "positive" | "info";
      route: ActiveRoute;
    }> = [];

    if (forecast.shortfallDaysCount > 0) {
      items.push({
        id: "shortfall",
        title:
          language === "hi"
            ? `आगे ${forecast.shortfallDaysCount} दबाव वाले कैश-फ़्लो दिन`
            : language === "mr"
            ? `पुढे ${forecast.shortfallDaysCount} तणावाचे कॅश-फ्लो दिवस`
            : `${forecast.shortfallDaysCount} tight cash-flow day(s) ahead`,
        detail:
          language === "hi"
            ? `अगले सप्ताह न्यूनतम अनुमानित बैलेंस ${formatINR(forecast.lowestProjectedBalance)} तक जा सकता है। शिफ्ट दिन जांचें।`
            : language === "mr"
            ? `पुढच्या आठवड्यात किमान अंदाजित बॅलन्स ${formatINR(forecast.lowestProjectedBalance)} पर्यंत येऊ शकतो. शिफ्ट दिवस तपासा.`
            : `Projected lowest balance dips to ${formatINR(forecast.lowestProjectedBalance)} next week. Review workdays.`,
        tone: "warning",
        route: "forecast",
      });
    } else {
      items.push({
        id: "ontrack",
        title:
          language === "hi"
            ? "7-दिन का कैश फ़्लो संतुलित"
            : language === "mr"
            ? "7-दिवसांचा कॅश फ्लो संतुलित"
            : "7-day cash flow on track",
        detail:
          language === "hi"
            ? `अनुमानित 7वें दिन का बैलेंस: ${formatINR(forecast.projectedEndBalance)} (${activeProfile.platforms.length} प्लेटफ़ॉर्म से)।`
            : language === "mr"
            ? `अंदाजित 7व्या दिवसाचा बॅलन्स: ${formatINR(forecast.projectedEndBalance)} (${activeProfile.platforms.length} प्लॅटफॉर्मवरून).`
            : `Projected Day-7 balance: ${formatINR(forecast.projectedEndBalance)} across ${activeProfile.platforms.length} platforms.`,
        tone: "positive",
        route: "forecast",
      });
    }

    if (metrics.emergencyRunwayDays < 30) {
      items.push({
        id: "runway",
        title:
          language === "hi"
            ? `आपातकालीन फंड ${metrics.emergencyRunwayDays} दिनों के लिए पर्याप्त`
            : language === "mr"
            ? `आपत्कालीन निधी ${metrics.emergencyRunwayDays} दिवसांसाठी पुरेसा`
            : `Emergency buffer covers ${metrics.emergencyRunwayDays} days`,
        detail:
          language === "hi"
            ? "वीकेंड सर्ज में ₹100–₹150 अलग रखने से सुरक्षा अवधि 45 दिन से आगे जा सकती है।"
            : language === "mr"
            ? "वीकेंड गर्दीच्या दिवशी ₹100–₹150 बाजूला ठेवल्यास सुरक्षा कालावधी 45 दिवसांपुढे जाईल."
            : "Auto-routing ₹100–₹150 on weekend surges can lift runway past 45 days.",
        tone: "warning",
        route: "savings",
      });
    } else {
      items.push({
        id: "runway-ok",
        title:
          language === "hi"
            ? `${metrics.emergencyRunwayDays}-दिन का सुरक्षा कवच सक्रिय`
            : language === "mr"
            ? `${metrics.emergencyRunwayDays}-दिवसांचे सुरक्षा कवच सक्रिय`
            : `${metrics.emergencyRunwayDays}-day emergency shield active`,
        detail:
          language === "hi"
            ? `बचत फंड ${formatINR(activeProfile.emergencySavings)} है। अचानक छुट्टी का असर सिम्युलेट करें।`
            : language === "mr"
            ? `बचत निधी ${formatINR(activeProfile.emergencySavings)} आहे. अनपेक्षित सुट्टीचा परिणाम तपासा.`
            : `Buffer stands at ${formatINR(activeProfile.emergencySavings)}. Stress-test unexpected downtime anytime.`,
        tone: "positive",
        route: "emergency",
      });
    }

    const localizedTier = getTierLabel(score.tier, language);
    items.push({
      id: "kaamscore",
      title:
        score.status === "ready"
          ? language === "hi"
            ? `कामस्कोर ${score.totalScore}/1000 (${localizedTier})`
            : language === "mr"
            ? `कामस्कोअर ${score.totalScore}/1000 (${localizedTier})`
            : `KaamScore ${score.totalScore}/1000 (${localizedTier})`
          : language === "hi"
          ? "कामस्कोर देखने के लिए 14+ दिन का डेटा अपलोड करें"
          : language === "mr"
          ? "कामस्कोअरसाठी 14+ दिवसांचा डेटा अपलोड करा"
          : "Upload 14+ days to unlock KaamScore",
      detail:
        score.status === "ready"
          ? language === "hi"
            ? "सभी 5 स्कोर पिलर का विवरण और सुधार के उपाय देखें।"
            : language === "mr"
            ? "सर्व 5 स्कोर घटकांचे विश्लेषण आणि सुधारणेचे उपाय पहा."
            : score.recommendations[0] ?? "Keep logging platform payouts cleanly."
          : language === "hi"
          ? "नियमित कमाई के रिकॉर्ड अपलोड करें।"
          : language === "mr"
          ? "नियमित कमाईच्या नोंदी अपलोड करा."
          : "Keep logging platform payouts cleanly.",
      tone: "info",
      route: score.status === "ready" ? "kaamscore" : "statements",
    });

    return items;
  }, [activeProfile, transactions, language]);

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
      {!sidebarCollapsed && (
        <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#8A99AD]">
          {title}
        </div>
      )}
      <div className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              title={sidebarCollapsed ? item.label : undefined}
              className={`relative w-full flex items-center ${
                sidebarCollapsed ? "justify-center px-2" : "gap-3 px-3"
              } py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap z-10 cursor-pointer ${
                active
                  ? "text-[#15263D] font-semibold"
                  : "text-[#607188] hover:text-[#15263D] hover:bg-[#F8FAFD]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active-pill"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-xl bg-[#EEF3F8] border border-[#D3DFEE] -z-10"
                />
              )}
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  active ? "text-[#2563EB]" : "text-[#607188]"
                }`}
              />
              {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F8FC] text-[#15263D]">
      {/* Desktop Light Editorial Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 bg-white text-[#15263D] border-r border-[#DFE7F1] z-30 transition-all duration-200 ${
          sidebarCollapsed ? "lg:w-20" : "lg:w-64"
        }`}
      >
        {/* Brand Block */}
        <div
          className={`h-16 flex items-center border-b border-[#DFE7F1] ${
            sidebarCollapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          <button
            type="button"
            onClick={exitToLanding}
            className="text-left cursor-pointer"
            title={s.returnLanding}
          >
            <BrandMark variant="light" compact={sidebarCollapsed} subtitle={copy.tagline} />
          </button>
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              className="p-1.5 rounded-lg text-[#607188] hover:text-[#15263D] hover:bg-[#EEF3F8] transition-colors cursor-pointer"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              className="p-2 rounded-lg text-[#607188] hover:text-[#15263D] hover:bg-[#EEF3F8] transition-colors cursor-pointer"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {renderSidebarGroup(s.coreGroup, primaryNav)}
          {renderSidebarGroup(s.safetyGroup, safetyNetNav)}
        </nav>

        {/* Sidebar Footer: Worker Card + Back to Landing + Reset */}
        <div className="p-3 border-t border-[#DFE7F1] space-y-2 bg-[#F8FAFD]/60">
          <button
            type="button"
            onClick={() => handleNavigate("onboarding")}
            title={sidebarCollapsed ? activeProfile.name : undefined}
            className={`w-full p-2 rounded-xl bg-white hover:bg-[#EEF3F8] border border-[#DFE7F1] transition-colors flex items-center ${
              sidebarCollapsed ? "justify-center" : "gap-2.5 text-left"
            } cursor-pointer`}
          >
            <WorkerAvatar
              name={activeProfile.name}
              avatarUrl={activeProfile.avatarUrl}
              sizeClass="w-8 h-8"
            />
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-semibold text-[#15263D] truncate">
                    {activeProfile.name}
                  </span>
                  {activeScoreSummary.status === "ready" && (
                    <span className="font-mono text-[10px] font-bold text-[#2563EB] tabular-nums shrink-0">
                      {activeScoreSummary.totalScore}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[#607188] truncate">
                  {activeProfile.city} · {getOccupationLabel(activeProfile.occupation, language)}
                </div>
              </div>
            )}
          </button>

          {!sidebarCollapsed && (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={exitToLanding}
                className="flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-[11px] font-medium text-[#607188] hover:text-[#15263D] hover:bg-[#EEF3F8] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                <span>{s.home}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  resetAllDemoData();
                  showToast(s.resetToast);
                }}
                className="flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-[11px] font-medium text-[#607188] hover:text-[#15263D] hover:bg-[#EEF3F8] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>{s.reset}</span>
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Column */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          sidebarCollapsed ? "lg:pl-20" : "lg:pl-64"
        }`}
      >
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 bg-white/95 backdrop-blur-md border-b border-[#DFE7F1] px-4 lg:px-8 flex items-center justify-between gap-3 no-print">
          {/* Left: Mobile Brand + Current Page Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[#15263D] active:scale-95 transition-transform"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={exitToLanding}
                  className="lg:hidden font-display font-bold text-sm text-[#15263D] whitespace-nowrap"
                >
                  KaamSaathi
                </button>
                <span className="lg:hidden text-[#8A99AD]" aria-hidden="true">
                  /
                </span>
                <span className="hidden lg:inline text-xs font-medium text-[#607188] whitespace-nowrap">
                  {currentGroup}
                </span>
                <span className="hidden lg:inline text-[#DFE7F1] text-xs" aria-hidden="true">
                  /
                </span>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.h1
                    key={currentTitle}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15, ease: EASE_OUT_EXPO }}
                    className="font-display font-bold text-sm lg:text-base text-[#15263D] truncate"
                  >
                    {currentTitle}
                  </motion.h1>
                </AnimatePresence>
              </div>
              <p className="hidden lg:block text-[11px] text-[#607188] truncate">{copy.tagline}</p>
            </div>
          </div>

          {/* Right: Language + Notifications + Help + Profile Switcher */}
          <div className="flex items-center gap-2 shrink-0">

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

            {/* Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((v) => !v);
                  setNotificationsRead(true);
                  setProfileMenuOpen(false);
                }}
                className="relative w-10 h-10 rounded-xl border border-[#DFE7F1] bg-white hover:bg-[#F8FAFD] flex items-center justify-center text-[#15263D] transition-colors cursor-pointer"
                aria-label={s.liveAlertsTitle}
                aria-expanded={notificationsOpen}
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
                {!notificationsRead && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#0099D6]" />
                )}
              </button>

              <AnimatePresence>
                {notificationsOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setNotificationsOpen(false)}
                    />
                    <motion.div
                      variants={POPOVER_VARIANTS}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="absolute right-0 mt-2 w-80 max-w-[90vw] origin-top-right bg-white border border-[#DFE7F1] rounded-2xl shadow-xl z-40 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between px-1 pb-1 border-b border-[#DFE7F1]">
                        <span className="font-display text-xs font-bold uppercase tracking-wider text-[#15263D]">
                          {s.liveAlertsTitle}
                        </span>
                        <span className="text-[11px] text-[#607188]">
                          {activeProfile.name.split(" ")[0]}
                        </span>
                      </div>

                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setNotificationsOpen(false);
                            handleNavigate(n.route);
                          }}
                          className="w-full text-left p-2.5 rounded-xl hover:bg-[#F8FAFD] transition-colors flex items-start gap-2.5 cursor-pointer"
                        >
                          {n.tone === "warning" ? (
                            <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                          ) : n.tone === "positive" ? (
                            <Sparkles className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" />
                          ) : (
                            <Activity className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#15263D]">{n.title}</p>
                            <p className="text-[11px] text-[#607188] mt-0.5 leading-relaxed">
                              {n.detail}
                            </p>
                          </div>
                        </button>
                      ))}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Help & Transparency Modal Trigger */}
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="hidden sm:flex w-10 h-10 rounded-xl border border-[#DFE7F1] bg-white hover:bg-[#F8FAFD] items-center justify-center text-[#15263D] transition-colors cursor-pointer"
              aria-label={s.helpTitle}
              title={s.helpTitle}
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {/* Active Profile Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((v) => !v);
                  setNotificationsOpen(false);
                }}
                aria-label={s.switchWorkerTitle}
                aria-expanded={profileMenuOpen}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border border-[#DFE7F1] bg-white hover:bg-[#F8FAFD] transition-colors min-h-[40px] cursor-pointer"
              >
                <WorkerAvatar
                  name={activeProfile.name}
                  avatarUrl={activeProfile.avatarUrl}
                  sizeClass="w-7 h-7"
                />
                <span className="hidden sm:inline text-xs font-semibold text-[#15263D] max-w-[110px] truncate">
                  {activeProfile.name.split(" ")[0]}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#607188] transition-transform duration-200 ${
                    profileMenuOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setProfileMenuOpen(false)}
                    />
                    <motion.div
                      variants={POPOVER_VARIANTS}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="absolute right-0 mt-2 w-72 origin-top-right bg-white border border-[#DFE7F1] rounded-2xl shadow-xl z-40 p-2"
                    >
                      <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#607188]">
                        {s.switchWorkerTitle}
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
                                setNotificationsRead(false);
                                showToast(`${s.switchToastPrefix} ${profile.name}`);
                              }}
                              className={`w-full flex items-center gap-2.5 p-2 rounded-xl text-left transition-colors cursor-pointer ${
                                selected ? "bg-[#EEF3F8] border border-[#D3DFEE]" : "hover:bg-[#F8FAFD]"
                              }`}
                            >
                              <WorkerAvatar
                                name={profile.name}
                                avatarUrl={profile.avatarUrl}
                                sizeClass="w-8 h-8"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-semibold text-[#15263D] truncate">
                                  {profile.name}
                                </div>
                                <div className="text-[11px] text-[#607188] truncate">
                                  {profile.city} · {getOccupationLabel(profile.occupation, language)}
                                </div>
                              </div>
                              {selected && (
                                <span className="text-[11px] font-semibold text-[#2563EB]">
                                  {s.activeBadge}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-2 pt-2 border-t border-[#DFE7F1] space-y-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            handleNavigate("onboarding");
                          }}
                          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-white bg-[#15263D] hover:bg-[#263E5E] transition-colors cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5 text-[#00BAF2]" />
                          <span>{s.onboardNewWorker}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            exitToLanding();
                          }}
                          className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-[#607188] hover:text-[#15263D] hover:bg-[#F8FAFD] transition-colors cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>{s.backToLanding}</span>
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
        <main className="flex-1 px-4 py-5 lg:px-8 lg:py-7 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Responsible Fintech Footer */}
        <footer className="hidden lg:flex items-center justify-between px-8 py-4 border-t border-[#DFE7F1] bg-white text-xs text-[#607188] no-print">
          <span>
            KaamSaathi · {activeProfile.isSyntheticDemo ? s.footerSynthetic : s.footerCustom}
          </span>
          <span>{s.footerDisclaimer}</span>
        </footer>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-white/95 backdrop-blur-md border-t border-[#DFE7F1] grid grid-cols-5 items-center no-print">
        {(
          [
            { id: "dashboard", label: copy.nav.mobileHome, icon: LayoutDashboard },
            { id: "statements", label: copy.nav.mobileUpload, icon: FileUp },
            { id: "kaamscore", label: copy.nav.mobileScore, icon: Activity },
            { id: "forecast", label: copy.nav.mobileForecast, icon: CalendarClock },
            { id: "assistant", label: copy.nav.mobileChat, icon: Bot },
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
                active ? "text-[#15263D] font-semibold" : "text-[#607188]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobile-bottom-indicator"
                  transition={SPRING_SNAPPY}
                  className="absolute top-0 left-3 right-3 h-0.5 bg-[#2563EB] rounded-b-full"
                />
              )}
              <Icon className={`w-5 h-5 ${active ? "text-[#2563EB]" : "text-[#607188]"}`} />
              <span className="truncate max-w-[64px]">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Full Navigation Drawer (Light Editorial) */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-[#15263D]/35 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
              className="relative w-72 max-w-[85vw] bg-white text-[#15263D] border-r border-[#DFE7F1] h-full flex flex-col z-10 shadow-xl"
            >
              <div className="px-4 h-16 flex items-center justify-between border-b border-[#DFE7F1]">
                <BrandMark variant="light" subtitle={copy.tagline} />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#607188]"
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
                      className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        active
                          ? "bg-[#EEF3F8] border border-[#D3DFEE] text-[#15263D] font-semibold"
                          : "text-[#607188] hover:bg-[#F8FAFD] hover:text-[#15263D]"
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? "text-[#2563EB]" : ""}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="p-3 border-t border-[#DFE7F1] bg-[#F8FAFD] space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    exitToLanding();
                  }}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl text-xs font-medium text-[#15263D] bg-white border border-[#DFE7F1]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{s.returnLanding}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetAllDemoData();
                    setMobileMenuOpen(false);
                    showToast(s.resetToast);
                  }}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl text-xs text-[#607188] bg-white border border-[#DFE7F1]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{s.resetDemoState}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Help & Methodology Modal */}
      <AnimatePresence>
        {helpOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#15263D]/35 backdrop-blur-xs"
            onClick={() => setHelpOpen(false)}
          >
            <motion.div
              variants={POPOVER_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg ks-card-elevated bg-white p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#15263D]">{s.helpTitle}</h3>
                  <p className="text-xs text-[#607188] mt-0.5">{s.helpSubtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  aria-label="Close methodology dialog"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#607188] hover:bg-[#F8FAFD] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs text-[#607188] leading-relaxed">
                <div className="p-3.5 rounded-xl bg-[#F8FAFD] border border-[#DFE7F1]">
                  <p className="font-semibold text-[#15263D]">{s.helpSafeTitle}</p>
                  <p className="mt-1">{s.helpSafeDesc}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8FAFD] border border-[#DFE7F1]">
                  <p className="font-semibold text-[#15263D]">{s.helpScoreTitle}</p>
                  <p className="mt-1">{s.helpScoreDesc}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8FAFD] border border-[#DFE7F1]">
                  <p className="font-semibold text-[#15263D]">{s.helpSimTitle}</p>
                  <p className="mt-1">{s.helpSimDesc}</p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Instant Feedback Toast */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
            role="status"
            aria-live="polite"
            className="fixed bottom-20 lg:bottom-6 right-4 lg:right-8 z-50 px-4 py-2.5 rounded-xl bg-[#15263D] text-white text-xs font-semibold shadow-lg border border-[#DFE7F1]/20"
          >
            {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
