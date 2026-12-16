import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { createServer as createViteServer } from "vite";
import {
  generateAiText,
  getProviderCatalog,
  streamGeminiChat,
  type AiProviderId,
  type ChatTurn,
} from "./server/aiProviders.ts";
import { parseUploadedStatement } from "./server/statementParser.ts";

const app = express();
const PORT = 3000;
const STORE_PATH = path.resolve("/tmp", "kaamsaathi-workspace-state.json");

app.use(express.json({ limit: "15mb" }));

function readPersistedState(): Record<string, unknown> | null {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf-8");
      return JSON.parse(raw) as Record<string, unknown>;
    }
  } catch {
    return null;
  }
  return null;
}

function writePersistedState(state: Record<string, unknown>): void {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(state), "utf-8");
  } catch {
    // Non-fatal in ephemeral containers
  }
}

// Health & available AI providers (never exposes keys)
app.get("/api/ai/providers", (_req, res) => {
  res.json({
    providers: getProviderCatalog(),
  });
});

// Persisted workspace state endpoints
app.get("/api/state", (_req, res) => {
  const data = readPersistedState();
  res.json({ state: data });
});

app.put("/api/state", (req, res) => {
  const body = req.body;
  if (!body || typeof body !== "object") {
    res.status(400).json({ error: "Invalid state payload" });
    return;
  }
  writePersistedState(body as Record<string, unknown>);
  res.json({ ok: true });
});

// Statement Upload & Parsing (PDF, CSV, XLSX)
app.post("/api/statements/parse", async (req, res) => {
  try {
    const { fileName, mimeType, base64Data, existingFingerprints } = req.body as {
      fileName?: string;
      mimeType?: string;
      base64Data?: string;
      existingFingerprints?: string[];
    };

    if (!fileName || !base64Data || typeof fileName !== "string" || typeof base64Data !== "string") {
      res.status(400).json({ error: "Missing fileName or base64Data." });
      return;
    }

    const result = await parseUploadedStatement({
      fileName: fileName.slice(0, 180),
      mimeType: typeof mimeType === "string" ? mimeType : "",
      base64Data,
      existingFingerprints: Array.isArray(existingFingerprints) ? existingFingerprints : [],
    });

    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to parse statement.";
    res.status(400).json({ error: message });
  }
});

// AI Financial Insights
app.post("/api/ai/insights", async (req, res) => {
  try {
    const {
      provider = "auto",
      model,
      enableFallback = true,
      language = "en",
      financialContext,
    } = req.body as {
      provider?: AiProviderId;
      model?: string;
      enableFallback?: boolean;
      language?: "en" | "hi" | "mr";
      financialContext?: Record<string, unknown>;
    };

    if (!financialContext || typeof financialContext !== "object") {
      res.status(400).json({ error: "financialContext is required." });
      return;
    }

    const langName = language === "hi" ? "Hindi (Devanagari script)" : language === "mr" ? "Marathi (Devanagari script)" : "English";

    const systemInstruction = `You are KaamSaathi Financial Intelligence, an empathetic and sharp financial advisor built specifically for India's gig workers (delivery riders, cab drivers, logistics partners).
Respond strictly in ${langName}.
Use ONLY the deterministic figures provided in financialContext—never invent or recalculate numbers differently. Format amounts in ₹ (INR).
Return valid JSON matching:
{
  "headline": "short 1-sentence summary",
  "insights": [
    { "title": "short title", "detail": "2 crisp actionable sentences grounded in exact numbers", "priority": "high" | "medium" | "positive" }
  ]
}
Provide exactly 3 insights.`;

    const result = await generateAiText({
      provider,
      model,
      enableFallback,
      systemInstruction,
      messages: [
        {
          role: "user",
          content: `Analyze this worker's verified financial metrics and return 3 concise, practical insights:\n${JSON.stringify(financialContext)}`,
        },
      ],
      jsonSchema: {
        type: "object",
        properties: {
          headline: { type: "string" },
          insights: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                detail: { type: "string" },
                priority: { type: "string", enum: ["high", "medium", "positive"] },
              },
              required: ["title", "detail", "priority"],
            },
          },
        },
        required: ["headline", "insights"],
      },
    });

    const parsed = JSON.parse(result.text);
    res.json({
      ...parsed,
      providerUsed: result.providerUsed,
      modelUsed: result.modelUsed,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI insights request failed.";
    res.status(502).json({
      error: message,
      providers: getProviderCatalog(),
    });
  }
});

// Multilingual AI Chat (Supports SSE streaming when Gemini is active, or JSON response across providers)
app.post("/api/ai/chat", async (req, res) => {
  const {
    provider = "auto",
    model,
    enableFallback = true,
    language = "en",
    messages,
    financialContext,
    stream = true,
  } = req.body as {
    provider?: AiProviderId;
    model?: string;
    enableFallback?: boolean;
    language?: "en" | "hi" | "mr";
    messages?: ChatTurn[];
    financialContext?: Record<string, unknown>;
    stream?: boolean;
  };

  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: "messages array is required." });
    return;
  }

  const sanitizedMessages = messages
    .slice(-12)
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));

  const langLabel =
    language === "hi"
      ? "Hindi (natural conversational Hindi in Devanagari script, with common Indian gig terms like EMI, UPI, KaamScore kept clear)"
      : language === "mr"
      ? "Marathi (natural conversational Marathi in Devanagari script, clear for Pune/Mumbai gig workers)"
      : "English (simple, respectful, clear Indian English)";

  const systemInstruction = `You are KaamSaathi AI, a supportive, practical financial companion for India's gig workers.
Language requirement: Respond entirely in ${langLabel}.
Strict rules:
1. Base all numbers, earnings, expenses, KaamScore, 7-day forecast, and EMI figures strictly on the worker's verified financial context below. Never invent numbers or promise guaranteed loan/insurance approvals.
2. Keep answers concise, structured, and easy to read on a phone screen (short paragraphs or bullet points).
3. Explain clearly why something affects their cash flow and suggest 1-2 realistic next steps.
4. Clearly remind the user if discussing simulated loans/insurance that estimates are illustrative.

Worker Verified Context:
${JSON.stringify(financialContext ?? {}, null, 2)}`;

  const catalog = getProviderCatalog();
  const canStreamGemini =
    stream &&
    (provider === "gemini" || (provider === "auto" && catalog.find((p) => p.id === "gemini")?.available));

  if (canStreamGemini && catalog.find((p) => p.id === "gemini")?.available) {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const chosenModel =
      model && provider === "gemini" ? model : catalog.find((p) => p.id === "gemini")!.defaultModel;

    try {
      res.write(`data: ${JSON.stringify({ type: "meta", providerUsed: "gemini", modelUsed: chosenModel })}\n\n`);
      await streamGeminiChat({
        model: chosenModel,
        systemInstruction,
        messages: sanitizedMessages,
        onDelta: (chunk) => {
          res.write(`data: ${JSON.stringify({ type: "delta", text: chunk })}\n\n`);
        },
      });
      res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
      res.end();
      return;
    } catch (err) {
      if (!enableFallback) {
        const msg = err instanceof Error ? err.message : "Streaming error";
        res.write(`data: ${JSON.stringify({ type: "error", error: msg })}\n\n`);
        res.end();
        return;
      }
      // Fall back to non-streaming provider if Gemini stream fails and fallback is enabled
      try {
        const fallbackResult = await generateAiText({
          provider: "auto",
          enableFallback: true,
          systemInstruction,
          messages: sanitizedMessages,
        });
        res.write(`data: ${JSON.stringify({ type: "meta", providerUsed: fallbackResult.providerUsed, modelUsed: fallbackResult.modelUsed })}\n\n`);
        res.write(`data: ${JSON.stringify({ type: "delta", text: fallbackResult.text })}\n\n`);
        res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
        res.end();
        return;
      } catch (fallbackErr) {
        const msg = fallbackErr instanceof Error ? fallbackErr.message : "AI service unavailable";
        res.write(`data: ${JSON.stringify({ type: "error", error: msg })}\n\n`);
        res.end();
        return;
      }
    }
  }

  try {
    const result = await generateAiText({
      provider,
      model,
      enableFallback,
      systemInstruction,
      messages: sanitizedMessages,
    });
    res.json({
      reply: result.text,
      providerUsed: result.providerUsed,
      modelUsed: result.modelUsed,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI chat request failed.";
    res.status(502).json({
      error: message,
      providers: getProviderCatalog(),
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Paytm KaamSaathi server listening on http://localhost:${PORT}`);
  });
}

startServer();
