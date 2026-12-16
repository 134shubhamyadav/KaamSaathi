export type AiProviderId = "auto" | "groq";

export interface ProviderConfig {
  id: "groq";
  label: string;
  available: boolean;
  defaultModel: string;
  models: string[];
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODELS_URL = "https://api.groq.com/openai/v1/models";

const FALLBACK_GROQ_MODELS = [
  "llama-3.1-8b-instant",
  "llama-3.3-70b-versatile",
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "openai/gpt-oss-20b",
  "openai/gpt-oss-120b",
  "qwen/qwen3-32b",
];

const PREFERRED_MODEL_ORDER = [
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant",
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "meta-llama/llama-4-maverick-17b-16e-instruct",
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "qwen/qwen3-32b",
  "gemma2-9b-it",
];

let cachedModels: { keyHash: string; models: string[]; fetchedAt: number } | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000;

function getGroqApiKey(): string {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not configured on the server. Add GROQ_API_KEY in Secrets.");
  }
  return apiKey;
}

function keyFingerprint(apiKey: string): string {
  return `${apiKey.slice(0, 6)}:${apiKey.slice(-4)}:${apiKey.length}`;
}

function isChatCapableGroqModel(modelId: string): boolean {
  const lower = modelId.toLowerCase();
  if (
    lower.includes("whisper") ||
    lower.includes("tts") ||
    lower.includes("orpheus") ||
    lower.includes("guard") ||
    lower.includes("safeguard") ||
    lower.includes("embed") ||
    lower.includes("moderation")
  ) {
    return false;
  }
  return true;
}

function sortGroqModels(ids: string[]): string[] {
  const unique = Array.from(new Set(ids.filter((id) => id && isChatCapableGroqModel(id))));
  return unique.sort((a, b) => {
    const idxA = PREFERRED_MODEL_ORDER.indexOf(a);
    const idxB = PREFERRED_MODEL_ORDER.indexOf(b);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.localeCompare(b);
  });
}

export async function discoverGroqModels(forceRefresh = false): Promise<string[]> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    return FALLBACK_GROQ_MODELS;
  }

  const fp = keyFingerprint(apiKey);
  if (
    !forceRefresh &&
    cachedModels &&
    cachedModels.keyHash === fp &&
    Date.now() - cachedModels.fetchedAt < CACHE_TTL_MS
  ) {
    return cachedModels.models;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(GROQ_MODELS_URL, {
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        signal: controller.signal,
      });

      if (res.ok) {
        const data = (await res.json()) as {
          data?: Array<{ id?: string; active?: boolean }>;
        };
        const ids = (data.data ?? [])
          .filter((m) => m && typeof m.id === "string" && m.active !== false)
          .map((m) => m.id as string);
        const sorted = sortGroqModels(ids);
        if (sorted.length > 0) {
          cachedModels = { keyHash: fp, models: sorted, fetchedAt: Date.now() };
          return sorted;
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Fall back to known model list if model discovery fails
  }

  return FALLBACK_GROQ_MODELS;
}

export function getProviderCatalog(): ProviderConfig[] {
  const models = cachedModels?.models?.length ? cachedModels.models : FALLBACK_GROQ_MODELS;
  return [
    {
      id: "groq",
      label: "Groq",
      available: Boolean(process.env.GROQ_API_KEY?.trim()),
      defaultModel: models[0],
      models,
    },
  ];
}

export async function getProviderCatalogAsync(): Promise<ProviderConfig[]> {
  const available = Boolean(process.env.GROQ_API_KEY?.trim());
  const models = available ? await discoverGroqModels() : FALLBACK_GROQ_MODELS;
  return [
    {
      id: "groq",
      label: "Groq",
      available,
      defaultModel: models[0],
      models,
    },
  ];
}

function isModelNotFoundError(status: number, bodyText: string): boolean {
  if (status === 404) return true;
  const lower = bodyText.toLowerCase();
  return (
    lower.includes("model_not_found") ||
    lower.includes("model_decommissioned") ||
    lower.includes("does not exist or you do not have access")
  );
}

function buildCandidateModels(requestedModel: string | undefined, discoveredModels: string[]): string[] {
  const list: string[] = [];
  if (requestedModel && requestedModel.trim()) {
    list.push(requestedModel.trim());
  }
  for (const m of discoveredModels) {
    if (!list.includes(m)) list.push(m);
  }
  for (const m of FALLBACK_GROQ_MODELS) {
    if (!list.includes(m)) list.push(m);
  }
  return list;
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    return fenced[1].trim();
  }
  return trimmed;
}

async function callGroqChatCompletions(params: {
  apiKey: string;
  model: string;
  systemInstruction: string;
  messages: ChatTurn[];
  timeoutMs?: number;
  jsonMode?: boolean;
}): Promise<{ ok: true; text: string } | { ok: false; status: number; errText: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs ?? 20000);

  try {
    const body: Record<string, unknown> = {
      model: params.model,
      messages: [
        { role: "system", content: params.systemInstruction },
        ...params.messages.map((m) => ({ role: m.role, content: m.content })),
      ],
      temperature: 0.3,
    };

    if (params.jsonMode) {
      body.response_format = { type: "json_object" };
    }

    const res = await fetch(GROQ_CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return { ok: false, status: res.status, errText };
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) {
      return { ok: false, status: 502, errText: "Empty response returned from Groq." };
    }
    return { ok: true, text: params.jsonMode ? stripJsonFences(content) : content };
  } finally {
    clearTimeout(timer);
  }
}

export async function generateAiText(params: {
  provider?: AiProviderId;
  model?: string;
  enableFallback?: boolean;
  systemInstruction: string;
  messages: ChatTurn[];
  jsonSchema?: Record<string, unknown>;
}): Promise<{ text: string; providerUsed: string; modelUsed: string }> {
  const apiKey = getGroqApiKey();
  const discovered = await discoverGroqModels();
  const candidates = buildCandidateModels(params.model, discovered);
  const wantJson = Boolean(params.jsonSchema);

  let lastErr = "Groq request failed.";

  for (const candidate of candidates) {
    let attempt = await callGroqChatCompletions({
      apiKey,
      model: candidate,
      systemInstruction: params.systemInstruction,
      messages: params.messages,
      jsonMode: wantJson,
    });

    // Some models reject response_format: json_object with HTTP 400; retry same model without json_object
    if (!attempt.ok && wantJson && attempt.status === 400 && !isModelNotFoundError(attempt.status, attempt.errText)) {
      attempt = await callGroqChatCompletions({
        apiKey,
        model: candidate,
        systemInstruction: `${params.systemInstruction}\nReturn ONLY raw valid JSON with no markdown code fences.`,
        messages: params.messages,
        jsonMode: false,
      });
      if (attempt.ok) {
        return { text: stripJsonFences(attempt.text), providerUsed: "groq", modelUsed: candidate };
      }
    }

    if (attempt.ok) {
      return { text: attempt.text, providerUsed: "groq", modelUsed: candidate };
    }

    lastErr = `Groq HTTP ${attempt.status}: ${attempt.errText.slice(0, 240)}`;
    if (isModelNotFoundError(attempt.status, attempt.errText)) {
      cachedModels = null;
      continue;
    }

    throw new Error(lastErr);
  }

  throw new Error(lastErr);
}

export async function streamGroqChat(params: {
  model?: string;
  systemInstruction: string;
  messages: ChatTurn[];
  onMeta?: (meta: { providerUsed: string; modelUsed: string }) => void;
  onDelta: (chunk: string) => void;
}): Promise<void> {
  const apiKey = getGroqApiKey();
  const discovered = await discoverGroqModels();
  const candidates = buildCandidateModels(params.model, discovered);

  let activeRes: Response | null = null;
  let activeModel = candidates[0];
  let lastErr = "Groq streaming request failed.";

  for (const candidate of candidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);

    try {
      const res = await fetch(GROQ_CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: candidate,
          messages: [
            { role: "system", content: params.systemInstruction },
            ...params.messages.map((m) => ({ role: m.role, content: m.content })),
          ],
          temperature: 0.3,
          stream: true,
        }),
        signal: controller.signal,
      });

      if (res.ok && res.body) {
        clearTimeout(timer);
        activeRes = res;
        activeModel = candidate;
        break;
      }

      const errText = await res.text().catch(() => "");
      clearTimeout(timer);
      lastErr = `Groq HTTP ${res.status}: ${errText.slice(0, 240)}`;

      if (isModelNotFoundError(res.status, errText)) {
        cachedModels = null;
        continue;
      }
      throw new Error(lastErr);
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof Error && err.message.startsWith("Groq HTTP")) {
        throw err;
      }
      lastErr = err instanceof Error ? err.message : "Network error connecting to Groq.";
      throw new Error(lastErr);
    }
  }

  if (!activeRes || !activeRes.body) {
    throw new Error(lastErr);
  }

  params.onMeta?.({ providerUsed: "groq", modelUsed: activeModel });

  const reader = activeRes.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const parsed = JSON.parse(payload) as {
          choices?: Array<{ delta?: { content?: string } }>;
        };
        const delta = parsed.choices?.[0]?.delta?.content;
        if (delta) {
          params.onDelta(delta);
        }
      } catch {
        // Skip malformed SSE keepalive frames
      }
    }
  }
}
