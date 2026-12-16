import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { createDemoBundles, type DemoBundle } from "../data/demoProfiles";
import type {
  ActiveRoute,
  AiProviderOption,
  ChatMessage,
  Language,
  SavingsGoal,
  Transaction,
  WorkerProfile,
} from "../types/finance";

const STORAGE_KEY = "kaamsaathi_workspace_v1";

export type AiProviderSelection = "groq";

interface PersistedWorkspace {
  bundles: Record<string, DemoBundle>;
  activeProfileId: string;
  language: Language;
  aiProvider: AiProviderSelection;
  aiModel: string;
  enableFallback: boolean;
  chatByProfile: Record<string, ChatMessage[]>;
}

interface WorkspaceContextValue {
  bundles: Record<string, DemoBundle>;
  activeBundle: DemoBundle;
  activeProfile: WorkerProfile;
  transactions: Transaction[];
  goals: SavingsGoal[];
  activeProfileId: string;
  viewMode: "landing" | "app";
  enterWorkspace: (profileId?: string, route?: ActiveRoute) => void;
  exitToLanding: () => void;
  activeRoute: ActiveRoute;
  setActiveRoute: (route: ActiveRoute) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  switchProfile: (profileId: string) => void;
  createWorkerProfile: (profile: WorkerProfile, initialTransactions?: Transaction[], initialGoals?: SavingsGoal[]) => void;
  updateActiveProfile: (patch: Partial<WorkerProfile>) => void;
  addTransactions: (newTxns: Transaction[]) => { addedCount: number; skippedDuplicates: number };
  addSavingsGoal: (goal: SavingsGoal) => void;
  contributeToGoal: (goalId: string, amount: number) => void;
  deleteSavingsGoal: (goalId: string) => void;
  chatMessages: ChatMessage[];
  setChatMessagesForActive: (updater: (prev: ChatMessage[]) => ChatMessage[]) => void;
  clearChatForActive: () => void;
  aiProvider: AiProviderSelection;
  setAiProvider: (p: AiProviderSelection) => void;
  aiModel: string;
  setAiModel: (m: string) => void;
  enableFallback: boolean;
  setEnableFallback: (v: boolean) => void;
  availableProviders: AiProviderOption[];
  resetAllDemoData: () => void;
  isHydrated: boolean;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function buildDefaultWorkspace(): PersistedWorkspace {
  return {
    bundles: createDemoBundles(),
    activeProfileId: "rahul",
    language: "en",
    aiProvider: "groq",
    aiModel: "",
    enableFallback: false,
    chatByProfile: {},
  };
}

function sanitizePersistedAi(parsed: Partial<PersistedWorkspace>): Pick<PersistedWorkspace, "aiProvider" | "aiModel" | "enableFallback"> {
  const rawModel = typeof parsed.aiModel === "string" ? parsed.aiModel.trim() : "";
  const isLegacyNonGroq =
    !rawModel ||
    rawModel.startsWith("gemini") ||
    rawModel.startsWith("gpt-4o") ||
    rawModel.startsWith("gpt-4.1") ||
    rawModel === "openai/gpt-4o-mini" ||
    rawModel === "meta-llama/llama-3.3-70b-instruct";
  return {
    aiProvider: "groq",
    aiModel: isLegacyNonGroq ? "" : rawModel,
    enableFallback: false,
  };
}

export function buildTxnFingerprint(t: Pick<Transaction, "date" | "amount" | "type" | "description">): string {
  const norm = t.description.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 32);
  return `${t.date}|${Math.round(t.amount * 100)}|${t.type}|${norm}`;
}

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [workspace, setWorkspace] = useState<PersistedWorkspace>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<PersistedWorkspace>;
        if (parsed.bundles && parsed.activeProfileId && parsed.bundles[parsed.activeProfileId]) {
          return {
            ...buildDefaultWorkspace(),
            ...parsed,
            ...sanitizePersistedAi(parsed),
          };
        }
      }
    } catch {
      // Ignore corrupt localStorage
    }
    return buildDefaultWorkspace();
  });

  const [viewMode, setViewMode] = useState<"landing" | "app">(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("demo") === "1" || params.get("app") === "1") return "app";
    } catch {
      // ignore
    }
    return "landing";
  });
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>("dashboard");
  const [availableProviders, setAvailableProviders] = useState<AiProviderOption[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  // Fetch server-configured AI providers & optional server state
  useEffect(() => {
    let mounted = true;
    fetch("/api/ai/providers")
      .then((r) => r.json())
      .then((data) => {
        if (mounted && Array.isArray(data?.providers)) {
          setAvailableProviders(data.providers);
          const groq = data.providers.find((p: AiProviderOption) => p.id === "groq");
          if (groq?.models?.length) {
            setWorkspace((prev) =>
              prev.aiModel && !groq.models.includes(prev.aiModel)
                ? { ...prev, aiModel: "" }
                : prev
            );
          }
        }
      })
      .catch(() => {});

    fetch("/api/state")
      .then((r) => r.json())
      .then((data) => {
        if (!mounted) return;
        const serverState = data?.state as Partial<PersistedWorkspace> | null;
        // Only hydrate from server if localStorage had no custom entries yet
        const hasLocal = Boolean(localStorage.getItem(STORAGE_KEY));
        if (!hasLocal && serverState?.bundles && serverState?.activeProfileId) {
          setWorkspace((prev) => ({
            ...prev,
            ...serverState,
            ...sanitizePersistedAi(serverState),
          }));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setIsHydrated(true);
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Persist to localStorage + backend store
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    } catch {
      // Ignore quota errors
    }
    const timer = setTimeout(() => {
      fetch("/api/state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workspace),
      }).catch(() => {});
    }, 500);
    return () => clearTimeout(timer);
  }, [workspace]);

  const activeBundle = useMemo(() => {
    return (
      workspace.bundles[workspace.activeProfileId] ??
      Object.values(workspace.bundles)[0]
    );
  }, [workspace.bundles, workspace.activeProfileId]);

  const switchProfile = (profileId: string) => {
    setWorkspace((prev) => {
      const target = prev.bundles[profileId];
      if (!target) return prev;
      return {
        ...prev,
        activeProfileId: profileId,
        language: target.profile.language,
      };
    });
  };

  const enterWorkspace = (profileId?: string, route: ActiveRoute = "dashboard") => {
    if (profileId) {
      switchProfile(profileId);
    }
    setActiveRoute(route);
    setViewMode("app");
  };

  const exitToLanding = () => {
    setViewMode("landing");
  };

  const setLanguage = (lang: Language) => {
    setWorkspace((prev) => {
      const current = prev.bundles[prev.activeProfileId];
      if (!current) return { ...prev, language: lang };
      return {
        ...prev,
        language: lang,
        bundles: {
          ...prev.bundles,
          [prev.activeProfileId]: {
            ...current,
            profile: {
              ...current.profile,
              language: lang,
            },
          },
        },
      };
    });
  };

  const createWorkerProfile = (
    profile: WorkerProfile,
    initialTransactions: Transaction[] = [],
    initialGoals: SavingsGoal[] = []
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      activeProfileId: profile.id,
      language: profile.language,
      bundles: {
        ...prev.bundles,
        [profile.id]: {
          profile,
          transactions: initialTransactions,
          goals: initialGoals,
        },
      },
    }));
  };

  const updateActiveProfile = (patch: Partial<WorkerProfile>) => {
    setWorkspace((prev) => {
      const current = prev.bundles[prev.activeProfileId];
      if (!current) return prev;
      return {
        ...prev,
        bundles: {
          ...prev.bundles,
          [prev.activeProfileId]: {
            ...current,
            profile: { ...current.profile, ...patch },
          },
        },
      };
    });
  };

  const addTransactions = (newTxns: Transaction[]) => {
    let addedCount = 0;
    let skippedDuplicates = 0;

    setWorkspace((prev) => {
      const current = prev.bundles[prev.activeProfileId];
      if (!current) return prev;

      const existingFps = new Set(
        current.transactions.map((t) => t.fingerprint || buildTxnFingerprint(t))
      );

      const accepted: Transaction[] = [];
      let balanceDelta = 0;

      for (const tx of newTxns) {
        const fp = tx.fingerprint || buildTxnFingerprint(tx);
        if (existingFps.has(fp)) {
          skippedDuplicates += 1;
          continue;
        }
        existingFps.add(fp);
        accepted.push({ ...tx, fingerprint: fp });
        balanceDelta += tx.type === "credit" ? tx.amount : -tx.amount;
        addedCount += 1;
      }

      if (accepted.length === 0) return prev;

      const merged = [...accepted, ...current.transactions].sort((a, b) =>
        a.date < b.date ? 1 : a.date > b.date ? -1 : 0
      );

      return {
        ...prev,
        bundles: {
          ...prev.bundles,
          [prev.activeProfileId]: {
            ...current,
            profile: {
              ...current.profile,
              currentBalance: Math.max(0, Math.round(current.profile.currentBalance + balanceDelta)),
            },
            transactions: merged,
          },
        },
      };
    });

    return { addedCount, skippedDuplicates };
  };

  const addSavingsGoal = (goal: SavingsGoal) => {
    setWorkspace((prev) => {
      const current = prev.bundles[prev.activeProfileId];
      if (!current) return prev;
      return {
        ...prev,
        bundles: {
          ...prev.bundles,
          [prev.activeProfileId]: {
            ...current,
            goals: [goal, ...current.goals],
          },
        },
      };
    });
  };

  const contributeToGoal = (goalId: string, amount: number) => {
    if (amount <= 0) return;
    setWorkspace((prev) => {
      const current = prev.bundles[prev.activeProfileId];
      if (!current) return prev;

      const targetGoal = current.goals.find((g) => g.id === goalId);
      if (!targetGoal) return prev;

      const todayIso = new Date().toISOString().slice(0, 10);
      const tx: Transaction = {
        id: `sav_${Date.now()}`,
        date: todayIso,
        amount: Math.round(amount),
        type: "debit",
        category: "savings_transfer",
        platform: "KaamSaathi Vault",
        description: `Contribution to ${targetGoal.name}`,
        source: "manual",
      };

      return {
        ...prev,
        bundles: {
          ...prev.bundles,
          [prev.activeProfileId]: {
            ...current,
            profile: {
              ...current.profile,
              currentBalance: Math.max(0, current.profile.currentBalance - Math.round(amount)),
              emergencySavings:
                targetGoal.category === "emergency"
                  ? current.profile.emergencySavings + Math.round(amount)
                  : current.profile.emergencySavings,
            },
            transactions: [tx, ...current.transactions],
            goals: current.goals.map((g) =>
              g.id === goalId ? { ...g, currentAmount: g.currentAmount + Math.round(amount) } : g
            ),
          },
        },
      };
    });
  };

  const deleteSavingsGoal = (goalId: string) => {
    setWorkspace((prev) => {
      const current = prev.bundles[prev.activeProfileId];
      if (!current) return prev;
      return {
        ...prev,
        bundles: {
          ...prev.bundles,
          [prev.activeProfileId]: {
            ...current,
            goals: current.goals.filter((g) => g.id !== goalId),
          },
        },
      };
    });
  };

  const chatMessages = workspace.chatByProfile[workspace.activeProfileId] ?? [];

  const setChatMessagesForActive = (updater: (prev: ChatMessage[]) => ChatMessage[]) => {
    setWorkspace((prev) => {
      const existing = prev.chatByProfile[prev.activeProfileId] ?? [];
      return {
        ...prev,
        chatByProfile: {
          ...prev.chatByProfile,
          [prev.activeProfileId]: updater(existing),
        },
      };
    });
  };

  const clearChatForActive = () => {
    setWorkspace((prev) => ({
      ...prev,
      chatByProfile: {
        ...prev.chatByProfile,
        [prev.activeProfileId]: [],
      },
    }));
  };

  const setAiProvider = (aiProvider: AiProviderSelection) => {
    setWorkspace((prev) => ({ ...prev, aiProvider, aiModel: "" }));
  };

  const setAiModel = (aiModel: string) => {
    setWorkspace((prev) => ({ ...prev, aiModel }));
  };

  const setEnableFallback = (enableFallback: boolean) => {
    setWorkspace((prev) => ({ ...prev, enableFallback }));
  };

  const resetAllDemoData = () => {
    const fresh = buildDefaultWorkspace();
    localStorage.removeItem(STORAGE_KEY);
    setWorkspace(fresh);
  };

  return (
    <WorkspaceContext.Provider
      value={{
        bundles: workspace.bundles,
        activeBundle,
        activeProfile: activeBundle.profile,
        transactions: activeBundle.transactions,
        goals: activeBundle.goals,
        activeProfileId: workspace.activeProfileId,
        viewMode,
        enterWorkspace,
        exitToLanding,
        activeRoute,
        setActiveRoute,
        language: workspace.language,
        setLanguage,
        switchProfile,
        createWorkerProfile,
        updateActiveProfile,
        addTransactions,
        addSavingsGoal,
        contributeToGoal,
        deleteSavingsGoal,
        chatMessages,
        setChatMessagesForActive,
        clearChatForActive,
        aiProvider: workspace.aiProvider,
        setAiProvider,
        aiModel: workspace.aiModel,
        setAiModel,
        enableFallback: workspace.enableFallback,
        setEnableFallback,
        availableProviders,
        resetAllDemoData,
        isHydrated,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return ctx;
}
