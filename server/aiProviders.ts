import { GoogleGenAI } from "@google/genai";

export type AiProviderId = "auto" | "gemini" | "openai" | "groq" | "openrouter";

export interface ProviderConfig {
  id: Exclude<AiProviderId, "auto">;
  label: string;
  available: boolean;
  defaultModel: string;
  models: string[];
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export function getProviderCatalog(): ProviderConfig[] {
  return [
    {
      id: "gemini",
      label: "Google Gemini",
      available: Boolean(process.env.GEMINI_API_KEY?.trim()),
      defaultModel: "gemini-4-hydrogen",
      models: ["gemini-4-hydrogen", "gemini-3.5-flash-lite"],
    },
    {
      id: "openai",
      label: "OpenAI",
      available: Boolean(process.env.OPENAI_API_KEY?.trim()),
      defaultModel: "gpt-4o-mini",
      models: ["gpt-4o-mini", "gpt-4.1-mini"],
    },
    {
      id: "groq",
      label: "Groq",
      available: Boolean(process.env.GROQ_API_KEY?.trim()),
      defaultModel: "llama-3.3-70b-versatile",
      models: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"],
    },
    {
      id: "openrouter",
      label: "OpenRouter",
      available: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
      defaultModel: "openai/gpt-4o-mini",
      models: ["openai/gpt-4o-mini", "meta-llama/llama-3.3-70b-instruct"],
    },
  ];
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function resolveProviderOrder(
  requested: AiProviderId,
  enableFallback: boolean
): Array<Exclude<AiProviderId, "auto">> {
  const catalog = getProviderCatalog();
  const availableIds = catalog.filter((p) => p.available).map((p) => p.id);

  if (requested !== "auto") {
    if (!enableFallback) {
      return [requested];
    }
    const others = availableIds.filter((id) => id !== requested);
    return [requested, ...others];
  }

  return availableIds;
}

async function callOpenAICompatible(params: {
  url: string;
  apiKey: string;
  model: string;
  systemInstruction: string;
  messages: ChatTurn[];
  extraHeaders?: Record<string, string>;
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

    const res = await fetch(params.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.apiKey}`,
        ...(params.extraHeaders ?? {}),
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Provider HTTP ${res.status}: ${errText.slice(0, 240)}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new Error("Empty response from AI provider.");
    }
    return content;
  } finally {
    clearTimeout(timer);
  }
}

async function callGeminiText(params: {
  model: string;
  systemInstruction: string;
  messages: ChatTurn[];
  jsonSchema?: Record<string, unknown>;
}): Promise<string> {
  const ai = getGeminiClient();

  const input =
    params.messages.length === 1
      ? params.messages[0].content
      : params.messages.map((m) => ({
          type: m.role === "user" ? ("user_input" as const) : ("model_output" as const),
          content: [{ type: "text" as const, text: m.content }],
        }));

  const interaction = await ai.interactions.create({
    model: params.model || "gemini-4-hydrogen",
    input: typeof input === "string" ? input : params.messages.map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`).join("\n\n"),
    system_instruction: params.systemInstruction,
    store: false,
    ...(params.jsonSchema
      ? {
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: params.jsonSchema,
          },
        }
      : {}),
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error("Empty response returned from Gemini.");
  }
  return text;
}

export async function generateAiText(params: {
  provider: AiProviderId;
  model?: string;
  enableFallback: boolean;
  systemInstruction: string;
  messages: ChatTurn[];
  jsonSchema?: Record<string, unknown>;
}): Promise<{ text: string; providerUsed: string; modelUsed: string }> {
  const order = resolveProviderOrder(params.provider, params.enableFallback);
  if (order.length === 0) {
    throw new Error(
      "No AI provider API key is configured. Add GEMINI_API_KEY, OPENAI_API_KEY, GROQ_API_KEY, or OPENROUTER_API_KEY in Secrets."
    );
  }

  const catalog = getProviderCatalog();
  const errors: string[] = [];

  for (const providerId of order) {
    const config = catalog.find((c) => c.id === providerId);
    if (!config?.available) {
      errors.push(`${providerId}: API key not configured`);
      continue;
    }

    const chosenModel =
      params.provider === providerId && params.model ? params.model : config.defaultModel;

    try {
      if (providerId === "gemini") {
        const text = await callGeminiText({
          model: chosenModel,
          systemInstruction: params.systemInstruction,
          messages: params.messages,
          jsonSchema: params.jsonSchema,
        });
        return { text, providerUsed: providerId, modelUsed: chosenModel };
      }

      if (providerId === "openai") {
        const text = await callOpenAICompatible({
          url: "https://api.openai.com/v1/chat/completions",
          apiKey: process.env.OPENAI_API_KEY!.trim(),
          model: chosenModel,
          systemInstruction: params.systemInstruction,
          messages: params.messages,
          jsonMode: Boolean(params.jsonSchema),
        });
        return { text, providerUsed: providerId, modelUsed: chosenModel };
      }

      if (providerId === "groq") {
        const text = await callOpenAICompatible({
          url: "https://api.groq.com/openai/v1/chat/completions",
          apiKey: process.env.GROQ_API_KEY!.trim(),
          model: chosenModel,
          systemInstruction: params.systemInstruction,
          messages: params.messages,
          jsonMode: Boolean(params.jsonSchema),
        });
        return { text, providerUsed: providerId, modelUsed: chosenModel };
      }

      if (providerId === "openrouter") {
        const text = await callOpenAICompatible({
          url: "https://openrouter.ai/api/v1/chat/completions",
          apiKey: process.env.OPENROUTER_API_KEY!.trim(),
          model: chosenModel,
          systemInstruction: params.systemInstruction,
          messages: params.messages,
          extraHeaders: {
            "HTTP-Referer": process.env.APP_URL || "https://kaamsaathi.app",
            "X-Title": "Paytm KaamSaathi",
          },
          jsonMode: Boolean(params.jsonSchema),
        });
        return { text, providerUsed: providerId, modelUsed: chosenModel };
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${providerId}: ${msg}`);
    }
  }

  throw new Error(`All attempted AI providers failed: ${errors.join(" | ")}`);
}

export async function streamGeminiChat(params: {
  model: string;
  systemInstruction: string;
  messages: ChatTurn[];
  onDelta: (chunk: string) => void;
}): Promise<void> {
  const ai = getGeminiClient();
  const promptText = params.messages
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
    .join("\n\n");

  const stream = await ai.interactions.create({
    model: params.model || "gemini-4-hydrogen",
    input: promptText,
    system_instruction: params.systemInstruction,
    stream: true,
    store: false,
  });

  for await (const event of stream) {
    if (event.event_type === "step.delta" && event.delta.type === "text" && event.delta.text) {
      params.onDelta(event.delta.text);
    }
  }
}

export async function extractPdfWithGemini(params: {
  base64Pdf: string;
  fileName: string;
}): Promise<{
  transactions: Array<{
    date: string;
    amount: number;
    type: "credit" | "debit";
    platform: string;
    category: string;
    description: string;
    confidence: number;
  }>;
  summary: string;
}> {
  const ai = getGeminiClient();
  const schema = {
    type: "object",
    properties: {
      summary: { type: "string" },
      transactions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            date: { type: "string", description: "YYYY-MM-DD format" },
            amount: { type: "number", description: "Positive amount in INR" },
            type: { type: "string", enum: ["credit", "debit"] },
            platform: { type: "string", description: "Platform or merchant e.g. Zomato, Swiggy, Uber, Ola, IndianOil, Bank" },
            category: {
              type: "string",
              enum: [
                "gig_payout",
                "tip_bonus",
                "fuel_charging",
                "vehicle_maintenance",
                "food_tea",
                "rent_utilities",
                "emi_debt",
                "savings_transfer",
                "mobile_data",
                "medical_emergency",
                "other",
              ],
            },
            description: { type: "string" },
            confidence: { type: "integer", description: "0 to 100 confidence score" },
          },
          required: ["date", "amount", "type", "platform", "category", "description", "confidence"],
        },
      },
    },
    required: ["summary", "transactions"],
  };

  const interaction = await ai.interactions.create({
    model: "gemini-4-hydrogen",
    input: [
      {
        type: "document",
        mime_type: "application/pdf",
        data: params.base64Pdf,
      },
      {
        type: "text",
        text: `Extract all payout, earnings, and expense transactions from this gig worker statement (${params.fileName}). Normalize dates to YYYY-MM-DD, ensure amounts are positive numbers in INR, classify credit vs debit accurately, identify the gig platform or merchant, assign the most accurate category, and rate extraction confidence 0-100.`,
      },
    ],
    store: false,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema,
    },
  });

  const raw = interaction.output_text?.trim() || "{}";
  return JSON.parse(raw);
}
