import React, { useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Plus,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { buildSampleCsvStatement } from "../data/demoProfiles";
import { buildTxnFingerprint, useWorkspace } from "../context/WorkspaceContext";
import { formatINR } from "../lib/financeEngine";
import { CATEGORY_LABELS } from "../lib/i18n";
import type { Transaction, TransactionCategory } from "../types/finance";

interface StagedRow {
  id: string;
  date: string;
  amount: number;
  type: "credit" | "debit";
  platform: string;
  category: TransactionCategory;
  description: string;
  confidence: number;
  fingerprint: string;
  isDuplicate: boolean;
  include: boolean;
}

export const StatementUploadView: React.FC = () => {
  const { activeProfile, transactions, addTransactions, setActiveRoute } = useWorkspace();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [uploading, setUploading] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parseSummary, setParseSummary] = useState<string | null>(null);
  const [parserMethod, setParserMethod] = useState<string | null>(null);
  const [stagedRows, setStagedRows] = useState<StagedRow[]>([]);
  const [commitMessage, setCommitMessage] = useState<string | null>(null);

  // Manual Entry fallback state
  const [manualDate, setManualDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [manualType, setManualType] = useState<"credit" | "debit">("credit");
  const [manualAmount, setManualAmount] = useState("850");
  const [manualPlatform, setManualPlatform] = useState(activeProfile.platforms[0] || "Zomato");
  const [manualCategory, setManualCategory] = useState<TransactionCategory>("gig_payout");
  const [manualDesc, setManualDesc] = useState("Evening shift payout");

  const existingFingerprints = useMemo(
    () => transactions.map((t) => t.fingerprint || buildTxnFingerprint(t)),
    [transactions]
  );

  const handleFileSelected = async (file: File) => {
    setUploading(true);
    setParseError(null);
    setCommitMessage(null);
    setParseSummary(null);

    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || "");
          const base64 = result.includes(",") ? result.split(",")[1] : result;
          resolve(base64);
        };
        reader.onerror = () => reject(new Error("Could not read file."));
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/statements/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          base64Data,
          existingFingerprints,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to parse uploaded statement.");
      }

      const mapped: StagedRow[] = (data.rows || []).map(
        (r: Omit<StagedRow, "include">) => ({
          ...r,
          category: (r.category in CATEGORY_LABELS ? r.category : "other") as TransactionCategory,
          include: !r.isDuplicate,
        })
      );

      setStagedRows(mapped);
      setParseSummary(data.summary || `Extracted ${mapped.length} transactions.`);
      setParserMethod(data.parserMethod || "Parser");
    } catch (err) {
      setParseError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const updateStagedRow = (id: string, patch: Partial<StagedRow>) => {
    setStagedRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
  };

  const removeStagedRow = (id: string) => {
    setStagedRows((prev) => prev.filter((row) => row.id !== id));
  };

  const handleConfirmImport = () => {
    const toImport: Transaction[] = stagedRows
      .filter((r) => r.include && r.amount > 0)
      .map((r) => ({
        id: `imp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        date: r.date,
        amount: Math.round(r.amount),
        type: r.type,
        category: r.category,
        platform: r.platform.trim() || "UPI / Bank",
        description: r.description.trim() || "Imported statement row",
        source: "uploaded_statement",
        confidence: r.confidence,
        fingerprint: buildTxnFingerprint({
          date: r.date,
          amount: Math.round(r.amount),
          type: r.type,
          description: r.description,
        }),
      }));

    if (toImport.length === 0) {
      setParseError("No non-duplicate rows selected to import.");
      return;
    }

    const { addedCount, skippedDuplicates } = addTransactions(toImport);
    setStagedRows([]);
    setCommitMessage(
      `Imported ${addedCount} transaction(s) into ${activeProfile.name}'s ledger.${
        skippedDuplicates > 0 ? ` Skipped ${skippedDuplicates} duplicate(s).` : ""
      }`
    );
  };

  const handleDownloadSampleCsv = () => {
    const csv = buildSampleCsvStatement(activeProfile);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeProfile.id}_sample_payout_statement.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.round(Number(manualAmount));
    if (!Number.isFinite(amt) || amt <= 0) {
      setParseError("Enter a valid positive INR amount.");
      return;
    }

    const tx: Transaction = {
      id: `man_${Date.now()}`,
      date: manualDate,
      amount: amt,
      type: manualType,
      category: manualCategory,
      platform: manualPlatform.trim() || "UPI / Cash",
      description: manualDesc.trim() || "Manual ledger entry",
      source: "manual",
    };

    const { addedCount, skippedDuplicates } = addTransactions([tx]);
    setParseError(null);
    setCommitMessage(
      addedCount > 0
        ? `Added ${formatINR(amt)} (${manualType}) to ${activeProfile.name}'s ledger.`
        : `Skipped duplicate entry (${skippedDuplicates}).`
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Payout Statement Ingestion
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Upload CSV, XLSX, or PDF statements from Zomato, Swiggy, Uber, Ola, or bank UPI passbooks. Review confidence scores and edit before confirming.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadSampleCsv}
          className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-2 self-start sm:self-auto whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download Sample CSV</span>
        </button>
      </div>

      {commitMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{commitMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveRoute("dashboard")}
            className="text-xs font-semibold text-emerald-800 hover:underline self-start sm:self-auto"
          >
            View Updated Dashboard →
          </button>
        </div>
      )}

      {parseError && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2.5 text-xs text-rose-900">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{parseError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upload Dropzone */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <FileSpreadsheet className="w-4 h-4 text-[#00BAF2]" />
            <h3 className="font-display font-semibold text-base text-slate-900">
              Upload Statement File (CSV, XLSX, PDF)
            </h3>
          </div>

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleFileSelected(f);
            }}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-300 hover:border-[#00BAF2] rounded-xl p-8 text-center cursor-pointer transition-colors bg-slate-50/50"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls,.pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileSelected(f);
                e.target.value = "";
              }}
            />
            <UploadCloud className="w-9 h-9 text-[#002E6E] mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-900">
              {uploading ? "Extracting transactions..." : "Click to choose or drag & drop statement"}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Supports CSV, Excel (.xlsx/.xls), and PDF up to 10 MB. Duplicate entries are flagged automatically.
            </p>
          </div>

          {parseSummary && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 bg-slate-50 px-3.5 py-2.5 rounded-lg border border-slate-200">
              <span>{parseSummary}</span>
              {parserMethod && <span className="font-medium text-[#002E6E]">{parserMethod}</span>}
            </div>
          )}
        </div>

        {/* Manual Entry Fallback */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Plus className="w-4 h-4 text-[#0D9488]" />
            <h3 className="font-display font-semibold text-base text-slate-900">
              Manual Entry Fallback
            </h3>
          </div>
          <form onSubmit={handleManualAdd} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Date</label>
                <input
                  type="date"
                  value={manualDate}
                  onChange={(e) => setManualDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Flow</label>
                <select
                  value={manualType}
                  onChange={(e) => {
                    const val = e.target.value as "credit" | "debit";
                    setManualType(val);
                    setManualCategory(val === "credit" ? "gig_payout" : "fuel_charging");
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="credit">Credit (Income)</option>
                  <option value="debit">Debit (Expense)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  value={manualAmount}
                  onChange={(e) => setManualAmount(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Platform / Party
                </label>
                <input
                  type="text"
                  value={manualPlatform}
                  onChange={(e) => setManualPlatform(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Category</label>
              <select
                value={manualCategory}
                onChange={(e) => setManualCategory(e.target.value as TransactionCategory)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Description
              </label>
              <input
                type="text"
                value={manualDesc}
                onChange={(e) => setManualDesc(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#002E6E] text-white text-xs font-semibold hover:bg-[#0B1F42] transition-colors"
            >
              Add Transaction to Ledger
            </button>
          </form>
        </div>
      </div>

      {/* Staged Verification & Manual Correction Table */}
      {stagedRows.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div>
              <h3 className="font-display font-semibold text-base text-slate-900">
                Review & Correct Extracted Transactions ({stagedRows.length})
              </h3>
              <p className="text-xs text-slate-500">
                Edit any cell below before confirming. Duplicate rows are unchecked automatically.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStagedRows([])}
                className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                className="px-4 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]"
              >
                Confirm & Update Dashboard ({stagedRows.filter((r) => r.include).length})
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-medium text-slate-500">
                  <th className="py-2 pr-2">Import</th>
                  <th className="py-2 pr-2">Date</th>
                  <th className="py-2 pr-2">Type</th>
                  <th className="py-2 pr-2">Amount (₹)</th>
                  <th className="py-2 pr-2">Platform</th>
                  <th className="py-2 pr-2">Category</th>
                  <th className="py-2 pr-2">Description</th>
                  <th className="py-2 pr-2">Confidence</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stagedRows.map((row) => (
                  <tr key={row.id} className={row.isDuplicate ? "bg-amber-50/50" : ""}>
                    <td className="py-2 pr-2">
                      <input
                        type="checkbox"
                        checked={row.include}
                        onChange={(e) => updateStagedRow(row.id, { include: e.target.checked })}
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        type="date"
                        value={row.date}
                        onChange={(e) => updateStagedRow(row.id, { date: e.target.value })}
                        className="px-2 py-1 border border-slate-200 rounded font-mono text-xs"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <select
                        value={row.type}
                        onChange={(e) =>
                          updateStagedRow(row.id, { type: e.target.value as "credit" | "debit" })
                        }
                        className="px-2 py-1 border border-slate-200 rounded bg-white text-xs"
                      >
                        <option value="credit">Credit</option>
                        <option value="debit">Debit</option>
                      </select>
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        type="number"
                        value={row.amount}
                        onChange={(e) =>
                          updateStagedRow(row.id, { amount: Number(e.target.value) })
                        }
                        className="w-24 px-2 py-1 border border-slate-200 rounded font-mono text-xs"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        type="text"
                        value={row.platform}
                        onChange={(e) => updateStagedRow(row.id, { platform: e.target.value })}
                        className="w-28 px-2 py-1 border border-slate-200 rounded text-xs"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <select
                        value={row.category}
                        onChange={(e) =>
                          updateStagedRow(row.id, {
                            category: e.target.value as TransactionCategory,
                          })
                        }
                        className="px-2 py-1 border border-slate-200 rounded bg-white text-xs"
                      >
                        {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        type="text"
                        value={row.description}
                        onChange={(e) => updateStagedRow(row.id, { description: e.target.value })}
                        className="w-44 px-2 py-1 border border-slate-200 rounded text-xs"
                      />
                    </td>
                    <td className="py-2 pr-2 whitespace-nowrap font-mono tabular-nums">
                      <span
                        className={
                          row.isDuplicate
                            ? "text-amber-700 font-semibold"
                            : row.confidence >= 85
                            ? "text-emerald-700"
                            : "text-slate-600"
                        }
                      >
                        {row.isDuplicate ? "Duplicate" : `${row.confidence}%`}
                      </span>
                    </td>
                    <td className="py-2">
                      <button
                        type="button"
                        onClick={() => removeStagedRow(row.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600"
                        aria-label="Remove row"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </motion.div>
  );
};
