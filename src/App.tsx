import React, { useEffect } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { WorkspaceProvider, useWorkspace } from "./context/WorkspaceContext";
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
import { ROUTE_TRANSITION } from "./lib/motion";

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

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <WorkspaceProvider>
        <AppShell>
          <ActiveViewRouter />
        </AppShell>
      </WorkspaceProvider>
    </MotionConfig>
  );
}
