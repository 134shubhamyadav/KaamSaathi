import * as XLSX from "xlsx";
import zlib from "node:zlib";
import { extractPdfWithGemini, generateAiText } from "./aiProviders.ts";

export interface ExtractedStatementRow {
  id: string;
  date: string;
  amount: number;
  type: "credit" | "debit";
  platform: string;
  category: string;
  description: string;
  confidence: number;
  fingerprint: string;
  isDuplicate: boolean;
}

const VALID_CATEGORIES = new Set([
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
]);

function normalizeCategory(cat: string, type: "credit" | "debit", text: string): string {
  if (VALID_CATEGORIES.has(cat)) return cat;
  return inferCategory(type, text);
}

function inferPlatform(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes("zomato")) return "Zomato";
  if (lower.includes("swiggy") || lower.includes("instamart")) return "Swiggy";
  if (lower.includes("zepto")) return "Zepto";
  if (lower.includes("blinkit")) return "Blinkit";
  if (lower.includes("uber")) return "Uber";
  if (lower.includes("ola")) return "Ola";
  if (lower.includes("rapido")) return "Rapido";
  if (lower.includes("porter")) return "Porter";
  if (lower.includes("amazon")) return "Amazon Flex";
  if (lower.includes("indianoil") || lower.includes("hpcl") || lower.includes("bpcl") || lower.includes("cng") || lower.includes("petrol") || lower.includes("shell"))
    return "Fuel Station";
  if (lower.includes("jio") || lower.includes("airtel") || lower.includes("vi ")) return "Telecom";
  if (lower.includes("bajaj") || lower.includes("hdfc") || lower.includes("emi") || lower.includes("loan")) return "Lender";
  return "UPI / Bank";
}

function inferCategory(type: "credit" | "debit", text: string): string {
  const lower = text.toLowerCase();
  if (type === "credit") {
    if (lower.includes("tip") || lower.includes("bonus") || lower.includes("surge") || lower.includes("incentive")) {
      return "tip_bonus";
    }
    return "gig_payout";
  }
  if (lower.includes("petrol") || lower.includes("cng") || lower.includes("fuel") || lower.includes("ev") || lower.includes("charging") || lower.includes("indianoil") || lower.includes("hpcl") || lower.includes("bpcl")) {
    return "fuel_charging";
  }
  if (lower.includes("service") || lower.includes("repair") || lower.includes("tyre") || lower.includes("puncture") || lower.includes("oil") || lower.includes("garage")) {
    return "vehicle_maintenance";
  }
  if (lower.includes("emi") || lower.includes("loan") || lower.includes("installment") || lower.includes("repay")) {
    return "emi_debt";
  }
  if (lower.includes("rent") || lower.includes("electricity") || lower.includes("water") || lower.includes("gas") || lower.includes("bill")) {
    return "rent_utilities";
  }
  if (lower.includes("recharge") || lower.includes("jio") || lower.includes("airtel") || lower.includes("data")) {
    return "mobile_data";
  }
  if (lower.includes("saving") || lower.includes("rd ") || lower.includes("gold") || lower.includes("piggy")) {
    return "savings_transfer";
  }
  if (lower.includes("tea") || lower.includes("chai") || lower.includes("lunch") || lower.includes("dinner") || lower.includes("meal") || lower.includes("food") || lower.includes("tiffin")) {
    return "food_tea";
  }
  if (lower.includes("medical") || lower.includes("pharmacy") || lower.includes("clinic") || lower.includes("doctor")) {
    return "medical_emergency";
  }
  return "other";
}

export function normalizeDateString(raw: unknown): string | null {
  if (raw == null) return null;
  if (typeof raw === "number" && raw > 30000 && raw < 60000) {
    // Excel serial date
    const utcDays = Math.floor(raw - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString().slice(0, 10);
    }
  }
  const str = String(raw).trim();
  if (!str) return null;

  // YYYY-MM-DD
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/);
  if (dmyMatch) {
    let [, d, m, y] = dmyMatch;
    if (y.length === 2) y = `20${y}`;
    const monthNum = Number(m);
    const dayNum = Number(d);
    if (monthNum >= 1 && monthNum <= 12 && dayNum >= 1 && dayNum <= 31) {
      return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
    }
  }

  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return null;
}

function parseNumericAmount(val: unknown): number {
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  if (val == null) return 0;
  const cleaned = String(val).replace(/[₹,\sINRinr]/g, "").replace(/\((.+)\)/, "-$1");
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export function buildFingerprint(date: string, amount: number, type: string, description: string): string {
  const normDesc = description
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 32);
  return `${date}|${Math.round(amount * 100)}|${type}|${normDesc}`;
}

function parseTabularRows(
  rows: Array<Record<string, unknown>>,
  existingFingerprints: Set<string>
): ExtractedStatementRow[] {
  const results: ExtractedStatementRow[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const entries = Object.entries(row);
    if (entries.length === 0) continue;

    const findCol = (keywords: string[]) =>
      entries.find(([k]) => keywords.some((kw) => k.toLowerCase().includes(kw)))?.[1];

    const rawDate = findCol(["date", "day", "time", "txn_date", "posted"]);
    const date = normalizeDateString(rawDate);
    if (!date) continue;

    const rawCredit = findCol(["credit", "payout", "earning", "cr", "deposit"]);
    const rawDebit = findCol(["debit", "expense", "withdrawal", "dr", "deduction"]);
    const rawAmount = findCol(["amount", "amt", "net", "value", "total"]);
    const rawType = String(findCol(["type", "dr/cr", "direction", "flow"]) ?? "").toLowerCase();
    const rawDesc = String(
      findCol(["desc", "narration", "particular", "remark", "note", "details", "title"]) ?? "Gig statement entry"
    ).trim();
    const rawPlatform = String(findCol(["platform", "app", "partner", "source", "merchant"]) ?? "").trim();
    const rawCategory = String(findCol(["category", "cat", "tag"]) ?? "").trim().toLowerCase();

    let amount = 0;
    let type: "credit" | "debit" = "credit";
    let confidence = 92;

    const creditAmt = parseNumericAmount(rawCredit);
    const debitAmt = parseNumericAmount(rawDebit);
    const singleAmt = parseNumericAmount(rawAmount);

    if (creditAmt > 0) {
      amount = Math.abs(creditAmt);
      type = "credit";
    } else if (debitAmt > 0) {
      amount = Math.abs(debitAmt);
      type = "debit";
    } else if (singleAmt !== 0) {
      amount = Math.abs(singleAmt);
      if (singleAmt < 0 || rawType.includes("debit") || rawType === "dr" || rawType.includes("expense")) {
        type = "debit";
      } else if (rawType.includes("credit") || rawType === "cr" || rawType.includes("payout")) {
        type = "credit";
      } else {
        // Infer from description
        const inferredDebit = /fuel|petrol|cng|emi|rent|repair|food|tea|recharge|fee|penalty|commission/i.test(rawDesc);
        type = inferredDebit ? "debit" : "credit";
        confidence = 82;
      }
    }

    if (amount <= 0) continue;

    const platform = rawPlatform || inferPlatform(rawDesc);
    const category = normalizeCategory(rawCategory, type, `${platform} ${rawDesc}`);
    if (platform === "UPI / Bank" && category === "other") confidence -= 8;

    const fp = buildFingerprint(date, amount, type, rawDesc);

    results.push({
      id: `ext_${Date.now()}_${i}`,
      date,
      amount: Math.round(amount),
      type,
      platform,
      category,
      description: rawDesc.slice(0, 140),
      confidence: Math.max(55, Math.min(99, confidence)),
      fingerprint: fp,
      isDuplicate: existingFingerprints.has(fp),
    });
  }

  return results;
}

function extractRawTextFromPdfBuffer(buffer: Buffer): string {
  const raw = buffer.toString("latin1");
  const chunks: string[] = [];

  // Extract FlateDecode streams if present
  const streamRegex = /stream[\r\n]+([\s\S]*?)endstream/g;
  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(raw)) !== null) {
    const streamBytes = Buffer.from(match[1], "latin1");
    let decoded = match[1];
    try {
      const inflated = zlib.inflateSync(streamBytes);
      decoded = inflated.toString("latin1");
    } catch {
      // Not flate compressed or partial stream; keep raw
    }
    const textMatches = decoded.match(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g);
    if (textMatches) {
      for (const tm of textMatches) {
        const cleaned = tm.slice(1, -1).replace(/\\([()\\])/g, "$1");
        if (/[a-zA-Z0-9]/.test(cleaned)) {
          chunks.push(cleaned);
        }
      }
    }
  }

  if (chunks.length === 0) {
    // Direct parenthesized text fallback
    const directMatches = raw.match(/\(([^()\\]{2,120})\)/g);
    if (directMatches) {
      for (const dm of directMatches) {
        chunks.push(dm.slice(1, -1));
      }
    }
  }

  return chunks.join(" ").replace(/\s+/g, " ").trim();
}

function parseLinesToTransactions(
  text: string,
  existingFingerprints: Set<string>
): ExtractedStatementRow[] {
  const lines = text
    .split(/\r?\n|(?=\d{2,4}[-/]\d{1,2}[-/]\d{2,4})/)
    .map((l) => l.trim())
    .filter((l) => l.length > 8);

  const results: ExtractedStatementRow[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const dateMatch = line.match(/(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/);
    if (!dateMatch) continue;
    const date = normalizeDateString(dateMatch[1]);
    if (!date) continue;

    // Look for INR amounts
    const withoutDate = line.replace(dateMatch[0], " ");
    const amtMatches = [...withoutDate.matchAll(/(?:₹|INR|Rs\.?\s*)?(-?\d[\d,]*(?:\.\d{1,2})?)/gi)]
      .map((m) => parseNumericAmount(m[1]))
      .filter((n) => Math.abs(n) >= 10 && Math.abs(n) < 500000);

    if (amtMatches.length === 0) continue;
    const rawAmt = amtMatches[amtMatches.length - 1];
    const amount = Math.round(Math.abs(rawAmt));
    const isDebit =
      rawAmt < 0 ||
      /\b(dr|debit|fuel|petrol|cng|emi|rent|repair|food|tea|recharge|fee|deduct)/i.test(withoutDate);
    const type: "credit" | "debit" = isDebit ? "debit" : "credit";

    const desc = withoutDate
      .replace(/(?:₹|INR|Rs\.?)\s*-?\d[\d,]*(?:\.\d{1,2})?/gi, "")
      .replace(/\s+/g, " ")
      .trim() || "Extracted statement line";

    const platform = inferPlatform(desc);
    const category = inferCategory(type, `${platform} ${desc}`);
    const fp = buildFingerprint(date, amount, type, desc);

    results.push({
      id: `pdf_${Date.now()}_${i}`,
      date,
      amount,
      type,
      platform,
      category,
      description: desc.slice(0, 140),
      confidence: 76,
      fingerprint: fp,
      isDuplicate: existingFingerprints.has(fp),
    });
  }

  return results;
}

export async function parseUploadedStatement(params: {
  fileName: string;
  mimeType: string;
  base64Data: string;
  existingFingerprints: string[];
}): Promise<{
  rows: ExtractedStatementRow[];
  summary: string;
  parserMethod: string;
}> {
  const existingSet = new Set(params.existingFingerprints);
  const ext = params.fileName.split(".").pop()?.toLowerCase() ?? "";
  const buffer = Buffer.from(params.base64Data, "base64");

  if (buffer.length > 10 * 1024 * 1024) {
    throw new Error("File exceeds the 10 MB upload limit.");
  }

  if (ext === "csv" || ext === "xlsx" || ext === "xls" || params.mimeType.includes("csv") || params.mimeType.includes("spreadsheet") || params.mimeType.includes("excel")) {
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error("The uploaded spreadsheet does not contain any readable sheets.");
    }
    const sheet = workbook.Sheets[firstSheetName];
    const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
    const rows = parseTabularRows(jsonRows, existingSet);

    return {
      rows,
      summary: `Parsed ${rows.length} transactions from ${params.fileName} (${firstSheetName}).`,
      parserMethod: ext === "csv" ? "Deterministic CSV Parser" : "Deterministic XLSX Parser",
    };
  }

  if (ext === "pdf" || params.mimeType === "application/pdf") {
    // Try Gemini multimodal PDF extraction first if GEMINI_API_KEY is available
    if (process.env.GEMINI_API_KEY?.trim()) {
      try {
        const aiResult = await extractPdfWithGemini({
          base64Pdf: params.base64Data,
          fileName: params.fileName,
        });
        const rows: ExtractedStatementRow[] = (aiResult.transactions || [])
          .filter((t) => t.amount > 0 && normalizeDateString(t.date))
          .map((t, idx) => {
            const normDate = normalizeDateString(t.date)!;
            const type: "credit" | "debit" = t.type === "debit" ? "debit" : "credit";
            const fp = buildFingerprint(normDate, t.amount, type, t.description);
            return {
              id: `ai_pdf_${Date.now()}_${idx}`,
              date: normDate,
              amount: Math.round(Math.abs(t.amount)),
              type,
              platform: t.platform || inferPlatform(t.description),
              category: normalizeCategory(t.category, type, t.description),
              description: (t.description || "PDF entry").slice(0, 140),
              confidence: Math.max(50, Math.min(99, Math.round(t.confidence || 85))),
              fingerprint: fp,
              isDuplicate: existingSet.has(fp),
            };
          });

        if (rows.length > 0) {
          return {
            rows,
            summary: aiResult.summary || `Extracted ${rows.length} transactions from PDF.`,
            parserMethod: "Multimodal AI PDF Extraction",
          };
        }
      } catch {
        // Fall through to deterministic PDF stream extraction
      }
    }

    const rawText = extractRawTextFromPdfBuffer(buffer);
    if (rawText.length > 20) {
      // Try configured text AI provider if available, else regex line parser
      if (process.env.OPENAI_API_KEY || process.env.GROQ_API_KEY || process.env.OPENROUTER_API_KEY) {
        try {
          const aiJson = await generateAiText({
            provider: "auto",
            enableFallback: true,
            systemInstruction:
              "Extract gig payout and expense transactions from PDF text. Return valid JSON: {\"summary\": string, \"transactions\": [{\"date\":\"YYYY-MM-DD\",\"amount\":number,\"type\":\"credit\"|\"debit\",\"platform\":string,\"category\":string,\"description\":string,\"confidence\":number}]}.",
            messages: [{ role: "user", content: rawText.slice(0, 12000) }],
            jsonSchema: { type: "object" },
          });
          const parsed = JSON.parse(aiJson.text);
          const rows: ExtractedStatementRow[] = (parsed.transactions || [])
            .filter((t: { amount: number; date: string }) => t.amount > 0 && normalizeDateString(t.date))
            .map((t: { date: string; amount: number; type: string; platform: string; category: string; description: string; confidence: number }, idx: number) => {
              const normDate = normalizeDateString(t.date)!;
              const type: "credit" | "debit" = t.type === "debit" ? "debit" : "credit";
              const fp = buildFingerprint(normDate, t.amount, type, t.description || "PDF row");
              return {
                id: `pdf_llm_${Date.now()}_${idx}`,
                date: normDate,
                amount: Math.round(Math.abs(t.amount)),
                type,
                platform: t.platform || inferPlatform(t.description || ""),
                category: normalizeCategory(t.category || "", type, t.description || ""),
                description: (t.description || "PDF entry").slice(0, 140),
                confidence: Math.max(50, Math.min(98, Math.round(t.confidence || 80))),
                fingerprint: fp,
                isDuplicate: existingSet.has(fp),
              };
            });
          if (rows.length > 0) {
            return {
              rows,
              summary: parsed.summary || `Extracted ${rows.length} rows via ${aiJson.providerUsed}.`,
              parserMethod: `PDF Text + ${aiJson.providerUsed}`,
            };
          }
        } catch {
          // Fall through to deterministic line parser
        }
      }

      const deterministicRows = parseLinesToTransactions(rawText, existingSet);
      return {
        rows: deterministicRows,
        summary:
          deterministicRows.length > 0
            ? `Extracted ${deterministicRows.length} transactions from PDF text.`
            : "PDF read, but no tabular transaction rows were detected. Use manual entry or check statement format.",
        parserMethod: "Deterministic PDF Text Parser",
      };
    }

    return {
      rows: [],
      summary:
        "This PDF appears to be scanned or image-only without an active multimodal AI key. Add transactions using Manual Entry or upload a CSV/XLSX payout sheet.",
      parserMethod: "PDF Inspection",
    };
  }

  throw new Error("Unsupported file format. Please upload a CSV, XLSX, XLS, or PDF statement.");
}
