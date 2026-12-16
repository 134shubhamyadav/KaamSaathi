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

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODELS = ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"];
const DEFAULT_GROQ_MODEL = "llama-3.3-70b-versatile";

export function getProviderCatalog(): ProviderConfig[] {
  return [
    {
      id: "groq",
      label: "Groq",
      available: Boolean(process.env.GROQ_API_KEY?.trim()),
      defaultModel: DEFAULT_GROQ_MODEL,
      models: GROQ_MODELS,
    },
  ];
}

function getGroqApiKey(): string {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not configured on the server. Add GROQ_API_KEY in Secrets.");
  }
  return apiKey;
}

function resolveGroqModel(model?: string): string {
  if (model && GROQ_MODELS.includes(model)) {
    return model;
  }
  return DEFAULT_GROQ_MODEL;
}

async function callGroqChatCompletions(params: {
  apiKey: string;
  model: string;
  systemInstruction: string;
  messages: ChatTurn[];
  timeoutMs?: number;
  jsonMode?: boolean;
}): Promise<string> {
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

    const res = await fetch(GROQ_API_URL, {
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
      throw new Error(`Groq HTTP ${res.status}: ${errText.slice(0, 240)}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new Error("Empty response returned from Groq.");
    }
    return content;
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
  const chosenModel = resolveGroqModel(params.model);

  const text = await callGroqChatCompletions({
    apiKey,
    model: chosenModel,
    systemInstruction: params.systemInstruction,
    messages: params.messages,
    jsonMode: Boolean(params.jsonSchema),
  });

  return { text, providerUsed: "groq", modelUsed: chosenModel };
}

export async function streamGroqChat(params: {
  model?: string;
  systemInstruction: string;
  messages: ChatTurn[];
  onDelta: (chunk: string) => void;
}): Promise<void> {
  const apiKey = getGroqApiKey();
  const chosenModel = resolveGroqModel(params.model);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: chosenModel,
        messages: [
          { role: "system", content: params.systemInstruction },
          ...params.messages.map((m) => ({ role: m.role, content: m.content })),
        ],
        temperature: 0.3,
        stream: true,
      }),
      signal: controller.signal,
    });

    if (!res.ok || !res.body) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Groq HTTP ${res.status}: ${errText.slice(0, 240)}`);
    }

    const reader = res.body.getReader();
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
  } finally {
    clearTimeout(timer);
  }
}
