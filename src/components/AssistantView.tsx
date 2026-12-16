import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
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
      setVoiceNotice("Text-to-speech is not supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    if (msgId && speakingMsgId === msgId) {
      setSpeakingMsgId(null);
      return;
    }

    const clean = text.replace(/[*#_`]/g, "");
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang =
      language === "hi" ? "hi-IN" : language === "mr" ? "mr-IN" : "en-IN";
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
        "Voice recognition is unavailable in this browser. Type your question in English, Hindi, or Marathi below."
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
            "Microphone permission was denied. Enable microphone access in your browser settings or type below."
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
      setVoiceNotice("Could not start microphone capture. Please type your message.");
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
      // Remove empty assistant placeholder if nothing streamed
      setChatMessagesForActive((prev) =>
        prev.filter((m) => !(m.id === assistantId && !m.content))
      );
    } finally {
      setStreaming(false);
    }
  };

  const selectedProviderMeta = availableProviders.find((p) => p.id === aiProvider);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="flex flex-col h-[calc(100vh-11rem)] lg:h-[calc(100vh-9.5rem)] bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Top Assistant Toolbar */}
      <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#002E6E] text-white flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4 text-[#00BAF2]" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-semibold text-sm text-slate-900 truncate">
              {copy.assistant.title}
            </h2>
            <p className="text-[11px] text-slate-500 truncate">{copy.assistant.subtitle}</p>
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
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 ${
              autoSpeak
                ? "bg-[#00BAF2]/15 border-[#00BAF2] text-[#002E6E]"
                : "bg-white border-slate-200 text-slate-600"
            }`}
            title="Auto-read AI replies"
          >
            {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Auto Voice</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 flex items-center gap-1.5 hover:bg-slate-50"
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Provider</span>
          </button>

          {chatMessages.length > 0 && (
            <button
              type="button"
              onClick={clearChatForActive}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-rose-600"
              title={copy.assistant.clear}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Configurable AI Provider Drawer */}
      <AnimatePresence initial={false}>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
            className="px-4 py-3 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"
          >
            <div>
              <label className="block font-medium text-slate-600 mb-1">AI Provider</label>
              <select
                value={aiProvider}
                onChange={(e) => setAiProvider(e.target.value as AiProviderSelection)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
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
              <label className="block font-medium text-slate-600 mb-1">Model</label>
              <select
                value={aiModel || selectedProviderMeta?.defaultModel || ""}
                onChange={(e) => setAiModel(e.target.value)}
                disabled={aiProvider === "auto"}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-60"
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
              <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                <input
                  type="checkbox"
                  checked={enableFallback}
                  onChange={(e) => setEnableFallback(e.target.checked)}
                />
                <span>Auto-fallback if primary provider fails</span>
              </label>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Message Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {chatMessages.length === 0 && (
          <div className="max-w-xl mx-auto py-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#002E6E]/10 text-[#002E6E] flex items-center justify-center mx-auto">
              <Bot className="w-6 h-6 text-[#00BAF2]" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-base text-slate-900">
                Hello {activeProfile.name.split(" ")[0]}, ready to check your numbers
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Answers are grounded in your verified ₹{activeProfile.currentBalance.toLocaleString("en-IN")} balance, KaamScore ({kaamScore.totalScore}/1000), and 7-day forecast.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
              {copy.assistant.suggestedPrompts.map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="p-3 rounded-xl border border-slate-200 hover:border-[#00BAF2] hover:bg-slate-50 text-xs text-slate-700 transition-colors text-left"
                >
                  {prompt}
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
              className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-[#002E6E] text-white"
                  : "bg-slate-100 text-slate-900 border border-slate-200"
              }`}
            >
              <div className="whitespace-pre-wrap">
                {msg.content || (streaming ? "Thinking..." : "")}
              </div>
              {msg.role === "assistant" && msg.content && (
                <div className="mt-2 pt-2 border-t border-slate-200/80 flex items-center justify-between gap-3 text-[11px] text-slate-500">
                  <span>
                    {msg.providerUsed ? `${msg.providerUsed} · ${msg.modelUsed}` : "KaamSaathi AI"}
                  </span>
                  {ttsSupported && (
                    <button
                      type="button"
                      onClick={() => speakText(msg.content, msg.id)}
                      className="flex items-center gap-1 text-[#002E6E] font-medium hover:underline"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{speakingMsgId === msg.id ? "Stop" : copy.assistant.speak}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        ))}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">AI Request Error</div>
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
            className="px-4 py-2.5 bg-[#061329] text-white text-xs flex items-center justify-between gap-4"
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
                  ? voiceTranscript || `Listening in ${language === "hi" ? "Hindi" : language === "mr" ? "Marathi" : "English"}...`
                  : speakingMsgId !== null
                  ? "Reading response aloud..."
                  : voiceNotice}
              </span>
            </div>
            {isListening && (
              <button
                type="button"
                onClick={toggleVoiceInput}
                className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-xs font-medium shrink-0"
              >
                Done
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
        className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
      >
        <button
          type="button"
          onClick={toggleVoiceInput}
          className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors shrink-0 ${
            isListening
              ? "bg-rose-600 text-white"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
          title={isListening ? copy.assistant.stopListen : copy.assistant.listen}
          aria-label={isListening ? copy.assistant.stopListen : copy.assistant.listen}
        >
          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={copy.assistant.placeholder}
          className="flex-1 min-h-[44px] px-3.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00BAF2]/40"
        />

        <button
          type="submit"
          disabled={!input.trim() || streaming}
          className="min-h-[44px] px-4 rounded-xl bg-[#002E6E] text-white text-xs font-semibold hover:bg-[#0B1F42] disabled:opacity-50 flex items-center gap-1.5 shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{copy.assistant.send}</span>
        </button>
      </form>
    </motion.div>
  );
};
