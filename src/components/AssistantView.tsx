import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  Mic,
  MicOff,
  Send,
  Settings2,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useWorkspace, type AiProviderSelection } from "../context/WorkspaceContext";
import {
  computeDashboardMetrics,
  computeKaamScore,
  computeSevenDayForecast,
  formatINR,
} from "../lib/financeEngine";
import { UI_COPY } from "../lib/i18n";
import { EASE_OUT_EXPO } from "../lib/motion";
import type { ChatMessage, Language } from "../types/finance";
import { SegmentedControl, VoiceWaveform } from "./MotionPrimitives";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function renderInlineBold(line: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#071B35]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part.replace(/\*/g, "")}</React.Fragment>;
  });
}

function renderFormattedAssistantText(text: string): React.ReactNode {
  const lines = text.split(/\r?\n/);
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }
        const cleanedHeading = trimmed.replace(/^#{1,4}\s+/, "");
        const bulletMatch = cleanedHeading.match(/^[-•*]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-0.5">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#00BAF2] shrink-0" />
              <span className="flex-1">{renderInlineBold(bulletMatch[1])}</span>
            </div>
          );
        }
        if (/^#{1,4}\s+/.test(trimmed)) {
          return (
            <div key={idx} className="font-display font-bold text-[#071B35] pt-1">
              {renderInlineBold(cleanedHeading)}
            </div>
          );
        }
        return <p key={idx}>{renderInlineBold(cleanedHeading)}</p>;
      })}
    </div>
  );
}

export const AssistantView: React.FC = () => {
  const {
    activeProfile,
    transactions,
    goals,
    language,
    setLanguage,
    chatMessages,
    setChatMessagesForActive,
    clearChatForActive,
    aiProvider,
    setAiProvider,
    aiModel,
    setAiModel,
    enableFallback,
    setEnableFallback,
    availableProviders,
  } = useWorkspace();

  const copy = UI_COPY[language];
  const a = copy.assistant;

  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  // Voice Speech-to-Text & Text-to-Speech state
  const [isListening, setIsListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const metrics30 = useMemo(
    () => computeDashboardMetrics(activeProfile, transactions, 30),
    [activeProfile, transactions]
  );
  const kaamScore = useMemo(
    () => computeKaamScore(activeProfile, transactions),
    [activeProfile, transactions]
  );
  const forecast = useMemo(
    () =>
      computeSevenDayForecast(activeProfile, transactions, {
        expectedWorkDays: 6,
        demandMultiplier: 1,
        extraPlannedExpense: 0,
      }),
    [activeProfile, transactions]
  );

  const speechSupported =
    typeof window !== "undefined" &&
    Boolean(
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition
    );

  const ttsSupported = typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, streaming]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (ttsSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [ttsSupported]);

  const speakText = (text: string, msgId?: string) => {
    if (!ttsSupported) {
      setVoiceNotice(
        language === "hi"
          ? "इस ब्राउज़र में टेक्स्ट-टू-स्पीच समर्थित नहीं है।"
          : language === "mr"
          ? "या ब्राउझरमध्ये टेक्स्ट-टू-स्पीच उपलब्ध नाही."
          : "Text-to-speech is not supported in this browser."
      );
      return;
    }
    window.speechSynthesis.cancel();
    if (msgId && speakingMsgId === msgId) {
      setSpeakingMsgId(null);
      return;
    }

    const clean = text.replace(/[*#_`]/g, "");
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = language === "hi" ? "hi-IN" : language === "mr" ? "mr-IN" : "en-IN";
    utterance.rate = 0.98;
    utterance.onend = () => setSpeakingMsgId(null);
    utterance.onerror = () => setSpeakingMsgId(null);
    if (msgId) setSpeakingMsgId(msgId);
    window.speechSynthesis.speak(utterance);
  };

  const toggleVoiceInput = () => {
    setVoiceNotice(null);
    if (!speechSupported) {
      setVoiceNotice(
        language === "hi"
          ? "इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है। नीचे अंग्रेज़ी, हिंदी या मराठी में टाइप करें।"
          : language === "mr"
          ? "या ब्राउझरमध्ये व्हॉईस इनपुट उपलब्ध नाही. खाली इंग्रजी, हिंदी किंवा मराठीत टाइप करा."
          : "Voice recognition is unavailable in this browser. Type your question in English, Hindi, or Marathi below."
      );
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    try {
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionInstance;
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
      };
      const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (!Ctor) return;

      const rec = new Ctor();
      rec.lang = language === "hi" ? "hi-IN" : language === "mr" ? "mr-IN" : "en-IN";
      rec.interimResults = true;
      rec.continuous = false;

      rec.onresult = (event) => {
        let combined = "";
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript;
        }
        setVoiceTranscript(combined);
        setInput(combined);
      };

      rec.onerror = (ev) => {
        setIsListening(false);
        if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
          setVoiceNotice(
            language === "hi"
              ? "माइक्रोफ़ोन की अनुमति अस्वीकृत है। कृपया ब्राउज़र सेटिंग में अनुमति दें या नीचे टाइप करें।"
              : language === "mr"
              ? "मायक्रोफोनची परवानगी नाकारली आहे. ब्राउझर सेटिंग्जमध्ये परवानगी द्या किंवा खाली टाइप करा."
              : "Microphone permission was denied. Enable microphone access in your browser settings or type below."
          );
        } else {
          setVoiceNotice(`Voice input stopped (${ev.error}). You can type or retry.`);
        }
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      setVoiceTranscript("");
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceNotice(
        language === "hi"
          ? "माइक्रोफ़ोन शुरू नहीं हो सका। कृपया अपना सवाल टाइप करें।"
          : language === "mr"
          ? "मायक्रोफोन सुरू करता आला नाही. कृपया तुमचा प्रश्न टाइप करा."
          : "Could not start microphone capture. Please type your message."
      );
    }
  };

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || streaming) return;

    setErrorMsg(null);
    setVoiceTranscript("");
    setInput("");

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      content: query,
      timestamp: new Date().toISOString(),
      language,
    };

    const assistantId = `a_${Date.now() + 1}`;
    const placeholderAssistant: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      timestamp: new Date().toISOString(),
      language,
    };

    const historyToSend = [...chatMessages, userMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setChatMessagesForActive((prev) => [...prev, userMsg, placeholderAssistant]);
    setStreaming(true);

    const financialContext = {
      worker: {
        name: activeProfile.name,
        city: activeProfile.city,
        occupation: activeProfile.occupation,
        platforms: activeProfile.platforms,
        currentBalanceINR: activeProfile.currentBalance,
        emergencySavingsINR: activeProfile.emergencySavings,
        existingMonthlyEmiINR: activeProfile.existingMonthlyEmi,
        monthlyFixedObligationsINR: activeProfile.monthlyFixedObligations,
      },
      last30Days: {
        totalEarningsINR: metrics30.totalEarnings,
        totalExpensesINR: metrics30.totalExpenses,
        netSurplusINR: metrics30.netSurplus,
        safeToSpendTodayINR: metrics30.safeToSpendToday,
        activeWorkDays: metrics30.activeWorkDays,
        emergencyRunwayDays: metrics30.emergencyRunwayDays,
      },
      kaamScore: {
        score: kaamScore.totalScore,
        tier: kaamScore.tier,
        components: kaamScore.components.map((c) => ({
          label: c.label,
          score: `${c.score}/${c.maxScore}`,
        })),
        topRecommendation: kaamScore.recommendations[0],
      },
      sevenDayForecast: {
        expectedEarningsINR: forecast.totalExpectedEarnings,
        expectedOutflowINR: forecast.totalExpectedOutflow,
        projectedEndBalanceINR: forecast.projectedEndBalance,
        shortfallDaysCount: forecast.shortfallDaysCount,
      },
      savingsGoals: goals.map((g) => ({
        name: g.name,
        progress: `${g.currentAmount}/${g.targetAmount}`,
        cadence: g.cadence,
      })),
    };

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: aiProvider,
          model: aiModel || undefined,
          enableFallback,
          language,
          messages: historyToSend,
          financialContext,
          stream: true,
        }),
      });

      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("text/event-stream") && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let accumulated = "";
        let metaProvider = "gemini";
        let metaModel = "gemini-4-hydrogen";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const jsonStr = line.slice(6).trim();
            if (!jsonStr) continue;
            const evt = JSON.parse(jsonStr) as {
              type: string;
              text?: string;
              providerUsed?: string;
              modelUsed?: string;
              error?: string;
            };
            if (evt.type === "meta") {
              metaProvider = evt.providerUsed || metaProvider;
              metaModel = evt.modelUsed || metaModel;
            } else if (evt.type === "delta" && evt.text) {
              accumulated += evt.text;
              setChatMessagesForActive((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        content: accumulated,
                        providerUsed: metaProvider,
                        modelUsed: metaModel,
                      }
                    : m
                )
              );
            } else if (evt.type === "error") {
              throw new Error(evt.error || "Streaming error");
            }
          }
        }

        if (autoSpeak && accumulated) {
          speakText(accumulated, assistantId);
        }
      } else {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "AI assistant request failed.");
        }
        const replyText = String(data.reply || "");
        setChatMessagesForActive((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: replyText,
                  providerUsed: data.providerUsed,
                  modelUsed: data.modelUsed,
                }
              : m
          )
        );
        if (autoSpeak && replyText) {
          speakText(replyText, assistantId);
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not reach AI provider.";
      setErrorMsg(msg);
      setChatMessagesForActive((prev) =>
        prev.filter((m) => !(m.id === assistantId && !m.content))
      );
    } finally {
      setStreaming(false);
    }
  };

  const selectedProviderMeta = availableProviders.find((p) => p.id === aiProvider);
  const maxProjectedBal = Math.max(
    1,
    ...forecast.days.map((d) => Math.max(0, d.projectedBalance))
  );

  const shouldShowSnapshot = (msg: ChatMessage) => {
    if (msg.role !== "assistant" || !msg.content || msg.content.length < 70 || streaming) {
      return false;
    }
    return /₹|score|forecast|emi|save|बचत|कमाई|अनुमान|कर्ज|कामस्कोर|बचत|अंदाज|कामस्कोअर/i.test(
      msg.content
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="flex flex-col h-[calc(100vh-11rem)] lg:h-[calc(100vh-9.5rem)] ks-card-elevated bg-white overflow-hidden"
    >
      {/* Top Assistant Toolbar */}
      <div className="px-5 py-3.5 border-b border-[#E7ECF2] flex flex-wrap items-center justify-between gap-3 bg-[#F9FAFC]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#071B35] text-white flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4 text-[#00BAF2]" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-bold text-sm text-[#071B35] truncate">{a.title}</h2>
            <p className="text-[11px] text-[#667085] truncate">{a.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl<Language>
            layoutId="assistant-lang-pill"
            value={language}
            onChange={setLanguage}
            options={[
              { value: "en", label: "English" },
              { value: "hi", label: "हिन्दी" },
              { value: "mr", label: "मराठी" },
            ]}
          />

          <button
            type="button"
            onClick={() => setAutoSpeak((v) => !v)}
            aria-label={a.autoVoice}
            aria-pressed={autoSpeak}
            className={`min-h-[36px] px-2.5 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
              autoSpeak
                ? "bg-[#00BAF2]/15 border-[#00BAF2] text-[#071B35]"
                : "bg-white border-[#E7ECF2] text-[#667085]"
            }`}
            title={a.autoVoice}
          >
            {autoSpeak ? (
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{a.autoVoice}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            aria-label={a.providerBtn}
            aria-expanded={showSettings}
            className="min-h-[36px] px-2.5 py-1.5 rounded-xl border border-[#E7ECF2] bg-white text-xs font-medium text-[#071B35] flex items-center gap-1.5 hover:bg-[#F5F7FB] cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{a.providerBtn}</span>
          </button>

          {chatMessages.length > 0 && (
            <button
              type="button"
              onClick={clearChatForActive}
              aria-label={a.clear}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl border border-[#E7ECF2] bg-white text-[#667085] hover:text-[#EF4444] cursor-pointer"
              title={a.clear}
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Live Worker Context Strip */}
      <div className="px-5 py-2 border-b border-[#E7ECF2] bg-white flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5 text-[11px]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#667085]">
          <span>
            {language === "hi" ? "आज सुरक्षित खर्च" : language === "mr" ? "आज सुरक्षित खर्च" : "Safe-to-Spend"}:{" "}
            <strong className="font-mono text-[#071B35] tabular-nums">
              {formatINR(metrics30.safeToSpendToday)}
            </strong>
          </span>
          <span className="text-[#CBD5E1]">·</span>
          <span>
            {copy.nav.kaamscore}:{" "}
            <strong className="font-mono text-[#14B8A6] tabular-nums">
              {kaamScore.totalScore}/1000
            </strong>
          </span>
          <span className="text-[#CBD5E1]">·</span>
          <span>
            {language === "hi" ? "7-दिन अंत" : language === "mr" ? "7-दिवस अखेर" : "Day-7 Outlook"}:{" "}
            <strong className="font-mono text-[#2563EB] tabular-nums">
              {formatINR(forecast.projectedEndBalance)}
            </strong>
          </span>
          <span className="text-[#CBD5E1] hidden sm:inline">·</span>
          <span className="hidden sm:inline">
            {language === "hi" ? "आपातकालीन बफ़र" : language === "mr" ? "आपत्कालीन बफर" : "Runway"}:{" "}
            <strong className="font-mono text-[#071B35] tabular-nums">
              {metrics30.emergencyRunwayDays}{" "}
              {language === "hi" ? "दिन" : language === "mr" ? "दिवस" : "d"}
            </strong>
          </span>
        </div>
        <span className="text-[#667085] font-medium hidden md:inline">
          {activeProfile.name} · {activeProfile.city}
        </span>
      </div>

      {/* Configurable AI Provider Drawer */}
      <AnimatePresence initial={false}>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
            className="px-5 py-3 bg-[#F5F7FB] border-b border-[#E7ECF2] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"
          >
            <div>
              <label className="block font-medium text-[#667085] mb-1">AI Provider</label>
              <select
                value={aiProvider}
                onChange={(e) => setAiProvider(e.target.value as AiProviderSelection)}
                className="w-full px-2.5 py-1.5 rounded-xl border border-[#E7ECF2] bg-white"
              >
                <option value="auto">Auto (Best Available)</option>
                {availableProviders.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} {p.available ? "(Configured)" : "(Key not set)"}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-[#667085] mb-1">Model</label>
              <select
                value={aiModel || selectedProviderMeta?.defaultModel || ""}
                onChange={(e) => setAiModel(e.target.value)}
                disabled={aiProvider === "auto"}
                className="w-full px-2.5 py-1.5 rounded-xl border border-[#E7ECF2] bg-white disabled:opacity-60"
              >
                {aiProvider === "auto" ? (
                  <option value="">Auto-selected per provider</option>
                ) : (
                  selectedProviderMeta?.models.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div className="flex items-end pb-1">
              <label className="flex items-center gap-2 cursor-pointer text-[#101828]">
                <input
                  type="checkbox"
                  checked={enableFallback}
                  onChange={(e) => setEnableFallback(e.target.checked)}
                />
                <span>Auto-fallback</span>
              </label>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Message Feed */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {chatMessages.length === 0 && (
          <div className="max-w-2xl mx-auto py-6 text-center space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-[#071B35] text-[#00BAF2] flex items-center justify-center mx-auto">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display font-bold text-lg text-[#071B35]">
                {a.emptyGreetingPrefix} {activeProfile.name.split(" ")[0]}
              </h3>
              <p className="text-xs text-[#667085] mt-1 max-w-md mx-auto leading-relaxed">
                {language === "hi"
                  ? `आपके ₹${activeProfile.currentBalance.toLocaleString("en-IN")} बैलेंस, कामस्कोर (${kaamScore.totalScore}/1000) और 7-दिन के अनुमान पर आधारित सटीक उत्तर।`
                  : language === "mr"
                  ? `तुमच्या ₹${activeProfile.currentBalance.toLocaleString("en-IN")} बॅलन्स, कामस्कोअर (${kaamScore.totalScore}/1000) आणि 7-दिवसांच्या अंदाजावर आधारित अचूक उत्तरे.`
                  : `Answers are grounded in your verified ₹${activeProfile.currentBalance.toLocaleString("en-IN")} balance, KaamScore (${kaamScore.totalScore}/1000), and 7-day forecast.`}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              {a.suggestedPrompts.map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="group p-3.5 rounded-xl border border-[#E7ECF2] hover:border-[#00BAF2] hover:bg-[#F5F7FB] text-xs text-[#101828] transition-colors text-left cursor-pointer flex items-start justify-between gap-2"
                >
                  <span className="leading-relaxed">{prompt}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#667085] group-hover:text-[#071B35] shrink-0 mt-0.5" />
                </button>
              ))}
            </div>
          </div>
        )}

        {chatMessages.map((msg) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[90%] sm:max-w-[78%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-[#071B35] text-white"
                  : "bg-[#F5F7FB] text-[#101828] border border-[#E7ECF2]"
              }`}
            >
              {msg.role === "user" ? (
                <div className="whitespace-pre-wrap">{msg.content}</div>
              ) : msg.content ? (
                renderFormattedAssistantText(msg.content)
              ) : (
                <span className="text-[#667085] text-xs">
                  {streaming
                    ? language === "hi"
                      ? "सोच रहा हूँ..."
                      : language === "mr"
                      ? "विचार करत आहे..."
                      : "Thinking..."
                    : ""}
                </span>
              )}

              {/* Contextual Grounded Snapshot Bar inside substantive assistant replies */}
              {shouldShowSnapshot(msg) && (
                <div className="mt-3 p-3 rounded-xl bg-white border border-[#E7ECF2] space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#071B35]">
                    <span>
                      {language === "hi"
                        ? "लाइव वित्तीय संदर्भ"
                        : language === "mr"
                        ? "लाइव्ह आर्थिक संदर्भ"
                        : "Grounded Live Snapshot"}
                    </span>
                    <span className="font-mono text-[#14B8A6] tabular-nums">
                      {copy.nav.kaamscore}: {kaamScore.totalScore}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px]">
                    <div>
                      <div className="text-[#667085]">
                        {language === "hi"
                          ? "आज सुरक्षित"
                          : language === "mr"
                          ? "आज सुरक्षित"
                          : "Safe / day"}
                      </div>
                      <div className="font-mono font-bold text-[#071B35] tabular-nums">
                        {formatINR(metrics30.safeToSpendToday)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#667085]">
                        {language === "hi" ? "मासिक बचत" : language === "mr" ? "मासिक शिल्लक" : "30d Surplus"}
                      </div>
                      <div className="font-mono font-bold text-[#16A34A] tabular-nums">
                        {formatINR(metrics30.netSurplus)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#667085]">
                        {language === "hi" ? "7-दिन अनुमान" : language === "mr" ? "7-दिवस अंदाज" : "Day-7 Bal"}
                      </div>
                      <div className="font-mono font-bold text-[#2563EB] tabular-nums">
                        {formatINR(forecast.projectedEndBalance)}
                      </div>
                    </div>
                  </div>
                  {/* Compact 7-day cash trajectory bars */}
                  <div className="pt-1 flex items-end gap-1.5 h-8" aria-hidden="true">
                    {forecast.days.map((d) => {
                      const pct = Math.max(
                        18,
                        Math.round((Math.max(0, d.projectedBalance) / maxProjectedBal) * 100)
                      );
                      return (
                        <div
                          key={d.date}
                          className="flex-1 h-full flex items-end"
                          title={`${d.date}: ${formatINR(d.projectedBalance)}`}
                        >
                          <div
                            className={`w-full rounded-t ${
                              d.shortfallRisk ? "bg-[#F59E0B]" : "bg-[#14B8A6]/80"
                            }`}
                            style={{ height: `${pct}%` }}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {msg.role === "assistant" && msg.content && (
                <div className="mt-2.5 pt-2 border-t border-[#E7ECF2] flex items-center justify-between gap-3 text-[11px] text-[#667085]">
                  <span>
                    {msg.providerUsed ? `${msg.providerUsed} · ${msg.modelUsed}` : "KaamSaathi AI"}
                  </span>
                  {ttsSupported && (
                    <button
                      type="button"
                      onClick={() => speakText(msg.content, msg.id)}
                      className="flex items-center gap-1 text-[#2563EB] font-semibold hover:underline cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{speakingMsgId === msg.id ? a.stopSpeak : a.speak}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        ))}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">AI</div>
              <div className="mt-0.5">{errorMsg}</div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Voice Listening / Speaking Waveform & Transcript Preview */}
      <AnimatePresence>
        {(isListening || speakingMsgId !== null || voiceNotice) && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
            className="px-4 py-2.5 bg-[#071B35] text-white text-xs flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              {(isListening || speakingMsgId !== null) && (
                <VoiceWaveform
                  active={true}
                  mode={isListening ? "listening" : "speaking"}
                  barCount={14}
                />
              )}
              <span className="truncate">
                {isListening
                  ? voiceTranscript ||
                    (language === "hi"
                      ? "हिंदी में सुन रहे हैं..."
                      : language === "mr"
                      ? "मराठीत ऐकत आहोत..."
                      : "Listening in English...")
                  : speakingMsgId !== null
                  ? language === "hi"
                    ? "जवाब पढ़कर सुनाया जा रहा है..."
                    : language === "mr"
                    ? "उत्तर वाचून दाखवले जात आहे..."
                    : "Reading response aloud..."
                  : voiceNotice}
              </span>
            </div>
            {isListening && (
              <button
                type="button"
                onClick={toggleVoiceInput}
                className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-xs font-medium shrink-0"
              >
                {language === "hi" ? "पूर्ण" : language === "mr" ? "पूर्ण" : "Done"}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="p-3.5 border-t border-[#E7ECF2] bg-white flex items-center gap-2"
      >
        <button
          type="button"
          onClick={toggleVoiceInput}
          className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
            isListening
              ? "bg-[#EF4444] text-white"
              : "bg-[#F5F7FB] text-[#071B35] hover:bg-[#E7ECF2]"
          }`}
          title={isListening ? a.stopListen : a.listen}
          aria-label={isListening ? a.stopListen : a.listen}
        >
          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={a.placeholder}
          aria-label={a.placeholder}
          className="flex-1 min-h-[44px] px-3.5 text-sm border border-[#E7ECF2] rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00BAF2]/60"
        />

        <button
          type="submit"
          disabled={!input.trim() || streaming}
          className="min-h-[44px] px-4 rounded-xl bg-[#071B35] text-white text-xs font-semibold hover:bg-[#102844] disabled:opacity-50 flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
        >
          <Send className="w-3.5 h-3.5 text-[#00BAF2]" />
          <span className="hidden sm:inline">{a.send}</span>
        </button>
      </form>
    </motion.div>
  );
};
