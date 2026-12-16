import React, { useEffect } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { WorkspaceProvider, useWorkspace } from "./context/WorkspaceContext";
import { LandingPage } from "./components/LandingPage";
import { AppShell } from "./components/AppShell";
import { DashboardView } from "./components/DashboardView";
import { OnboardingView } from "./components/OnboardingView";
import { StatementUploadView } from "./components/StatementUploadView";
import { KaamScoreView } from "./components/KaamScoreView";
import { AnalyticsView } from "./components/AnalyticsView";
import { ForecastView } from "./components/ForecastView";
import { AssistantView } from "./components/AssistantView";
import { SavingsView } from "./components/SavingsView";
import { LoanAffordabilityView } from "./components/LoanAffordabilityView";
import { InsuranceView } from "./components/InsuranceView";
import { EmergencySimulatorView } from "./components/EmergencySimulatorView";
import { EASE_OUT_EXPO, ROUTE_TRANSITION } from "./lib/motion";

const ActiveViewRouter: React.FC = () => {
  const { activeRoute, activeProfileId } = useWorkspace();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [activeRoute, activeProfileId]);

  const renderRoute = () => {
    switch (activeRoute) {
      case "dashboard":
        return <DashboardView />;
      case "onboarding":
        return <OnboardingView />;
      case "statements":
        return <StatementUploadView />;
      case "kaamscore":
        return <KaamScoreView />;
      case "analytics":
        return <AnalyticsView />;
      case "forecast":
        return <ForecastView />;
      case "assistant":
        return <AssistantView />;
      case "savings":
        return <SavingsView />;
      case "loans":
        return <LoanAffordabilityView />;
      case "insurance":
        return <InsuranceView />;
      case "emergency":
        return <EmergencySimulatorView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={`${activeRoute}:${activeProfileId}`}
        variants={ROUTE_TRANSITION}
        initial="initial"
        animate="animate"
        exit="exit"
      >
        {renderRoute()}
      </motion.div>
    </AnimatePresence>
  );
};

const RootExperience: React.FC = () => {
  const { viewMode } = useWorkspace();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [viewMode]);

  return (
    <AnimatePresence mode="wait" initial={false}>
      {viewMode === "landing" ? (
        <motion.div
          key="landing"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
        >
          <LandingPage />
        </motion.div>
      ) : (
        <motion.div
          key="workspace"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.26, ease: EASE_OUT_EXPO }}
        >
          <AppShell>
            <ActiveViewRouter />
          </AppShell>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <WorkspaceProvider>
        <RootExperience />
      </WorkspaceProvider>
    </MotionConfig>
  );
}
