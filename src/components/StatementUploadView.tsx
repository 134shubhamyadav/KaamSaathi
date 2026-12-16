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
import { CATEGORY_LABELS, CATEGORY_LABELS_BY_LANG, UI_COPY } from "../lib/i18n";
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
  const { activeProfile, transactions, addTransactions, setActiveRoute, language } = useWorkspace();
  const copy = UI_COPY[language];
  const m = copy.modules;
  const d = copy.dashboard;
  const catMap = CATEGORY_LABELS_BY_LANG[language];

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

      const mapped: StagedRow[] = (data.rows || []).map((r: Omit<StagedRow, "include">) => ({
        ...r,
        category: (r.category in CATEGORY_LABELS ? r.category : "other") as TransactionCategory,
        include: !r.isDuplicate,
      }));

      setStagedRows(mapped);
      setParseSummary(
        language === "hi"
          ? `${mapped.length} लेन-देन निकाले गए।`
          : language === "mr"
          ? `${mapped.length} व्यवहार काढण्यात आले.`
          : data.summary || `Extracted ${mapped.length} transactions.`
      );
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
      setParseError(
        language === "hi"
          ? "इंपोर्ट करने के लिए कोई मान्य पंक्ति चयनित नहीं है।"
          : language === "mr"
          ? "इम्पोर्ट करण्यासाठी कोणतीही वैध नोंद निवडलेली नाही."
          : "No non-duplicate rows selected to import."
      );
      return;
    }

    const { addedCount, skippedDuplicates } = addTransactions(toImport);
    setStagedRows([]);
    setCommitMessage(
      language === "hi"
        ? `${activeProfile.name} के खाते में ${addedCount} लेन-देन जोड़े गए।${
            skippedDuplicates > 0 ? ` ${skippedDuplicates} डुप्लीकेट हटाए गए।` : ""
          }`
        : language === "mr"
        ? `${activeProfile.name} यांच्या खात्यात ${addedCount} नोंदी जोडल्या.${
            skippedDuplicates > 0 ? ` ${skippedDuplicates} डुप्लिकेट वगळल्या.` : ""
          }`
        : `Imported ${addedCount} transaction(s) into ${activeProfile.name}'s ledger.${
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
      setParseError(
        language === "hi"
          ? "कृपया सही धनात्मक राशि (₹) दर्ज करें।"
          : language === "mr"
          ? "कृपया वैध रक्कम (₹) टाका."
          : "Enter a valid positive INR amount."
      );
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
        ? language === "hi"
          ? `${activeProfile.name} के खाते में ${formatINR(amt)} जोड़ा गया।`
          : language === "mr"
          ? `${activeProfile.name} यांच्या खात्यात ${formatINR(amt)} नोंदवले.`
          : `Added ${formatINR(amt)} (${manualType}) to ${activeProfile.name}'s ledger.`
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
          <h2 className="font-display text-2xl font-extrabold text-[#15263D] tracking-tight">
            {m.statementsTitle}
          </h2>
          <p className="text-xs text-[#607188] mt-1">{m.statementsSub}</p>
        </div>
        <button
          type="button"
          onClick={handleDownloadSampleCsv}
          className="px-4 py-2.5 min-h-[40px] rounded-xl border border-[#DFE7F1] bg-white hover:bg-[#F8FAFD] text-xs font-semibold text-[#15263D] flex items-center gap-2 self-start sm:self-auto whitespace-nowrap cursor-pointer transition-colors"
        >
          <Download className="w-3.5 h-3.5 text-[#2563EB]" />
          <span>{m.sampleCsvBtn}</span>
        </button>
      </div>

      {commitMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
            <span>{commitMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveRoute("dashboard")}
            className="text-xs font-semibold text-emerald-800 hover:underline self-start sm:self-auto cursor-pointer"
          >
            {language === "hi"
              ? "अपडेटेड डैशबोर्ड देखें →"
              : language === "mr"
              ? "अपडेटेड डॅशबोर्ड पहा →"
              : "View Updated Dashboard →"}
          </button>
        </div>
      )}

      {parseError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-2.5 text-xs text-rose-900">
          <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
          <span>{parseError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upload Dropzone */}
        <div className="lg:col-span-7 ks-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <FileSpreadsheet className="w-4 h-4 text-[#2563EB]" />
            <h3 className="font-display font-bold text-base text-[#15263D]">
              {m.dropzoneTitle}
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
            className="border-2 border-dashed border-[#DFE7F1] hover:border-[#2563EB] rounded-2xl p-10 text-center cursor-pointer transition-colors bg-[#F8FAFD]"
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
            <div className="w-12 h-12 rounded-2xl bg-[#EEF3F8] border border-[#DFE7F1] text-[#2563EB] flex items-center justify-center mx-auto mb-3 shadow-xs">
              <UploadCloud className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-[#15263D]">
              {uploading
                ? language === "hi"
                  ? "लेन-देन निकाले जा रहे हैं..."
                  : language === "mr"
                  ? "व्यवहार काढले जात आहेत..."
                  : "Extracting transactions..."
                : m.chooseFileBtn}
            </p>
            <p className="text-xs text-[#607188] mt-1">{m.dropzoneSub}</p>
          </div>

          {parseSummary && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#607188] bg-[#F8FAFD] px-4 py-3 rounded-xl border border-[#DFE7F1]">
              <span>{parseSummary}</span>
              {parserMethod && <span className="font-semibold text-[#15263D]">{parserMethod}</span>}
            </div>
          )}
        </div>

        {/* Manual Entry Fallback */}
        <div className="lg:col-span-5 ks-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Plus className="w-4 h-4 text-[#0D9488]" />
            <h3 className="font-display font-bold text-base text-[#15263D]">
              {m.manualEntryTitle}
            </h3>
          </div>
          <form onSubmit={handleManualAdd} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#607188] mb-1">
                  {d.colDate}
                </label>
                <input
                  type="date"
                  value={manualDate}
                  onChange={(e) => setManualDate(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] text-xs text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#607188] mb-1">
                  {language === "hi" ? "प्रकार" : language === "mr" ? "प्रकार" : "Flow"}
                </label>
                <select
                  value={manualType}
                  onChange={(e) => {
                    const val = e.target.value as "credit" | "debit";
                    setManualType(val);
                    setManualCategory(val === "credit" ? "gig_payout" : "fuel_charging");
                  }}
                  className="w-full px-3 py-2 min-h-[40px] text-xs text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white"
                >
                  <option value="credit">{d.filterCredit}</option>
                  <option value="debit">{d.filterDebit}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#607188] mb-1">
                  {d.colAmount} (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  value={manualAmount}
                  onChange={(e) => setManualAmount(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] text-xs font-mono text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#607188] mb-1">
                  {d.colPlatform}
                </label>
                <input
                  type="text"
                  value={manualPlatform}
                  onChange={(e) => setManualPlatform(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] text-xs text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#607188] mb-1">
                {d.colCategory}
              </label>
              <select
                value={manualCategory}
                onChange={(e) => setManualCategory(e.target.value as TransactionCategory)}
                className="w-full px-3 py-2 min-h-[40px] text-xs text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white"
              >
                {Object.entries(catMap).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#607188] mb-1">
                {d.colDesc}
              </label>
              <input
                type="text"
                value={manualDesc}
                onChange={(e) => setManualDesc(e.target.value)}
                className="w-full px-3 py-2 min-h-[40px] text-xs text-[#15263D] border border-[#DFE7F1] rounded-xl bg-white"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 min-h-[40px] rounded-xl bg-[#15263D] text-white text-xs font-semibold hover:bg-[#263E5E] transition-colors cursor-pointer"
            >
              {m.addTxnBtn}
            </button>
          </form>
        </div>
      </div>

      {/* Staged Verification & Manual Correction Table */}
      {stagedRows.length > 0 && (
        <div className="ks-card p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div>
              <h3 className="font-display font-bold text-base text-[#15263D]">
                {m.reviewTitle} ({stagedRows.length})
              </h3>
              <p className="text-xs text-[#607188]">
                {language === "hi"
                  ? "पुष्टि करने से पहले किसी भी पंक्ति को संपादित करें। डुप्लीकेट पंक्तियाँ स्वतः अनचेक रहती हैं।"
                  : language === "mr"
                  ? "निश्चित करण्यापूर्वी कोणतीही नोंद संपादित करा. डुप्लिकेट नोंदी आपोआप वगळल्या जातात."
                  : "Edit any cell below before confirming. Duplicate rows are unchecked automatically."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStagedRows([])}
                className="px-3.5 py-2 min-h-[40px] rounded-xl border border-[#DFE7F1] text-xs font-semibold text-[#607188] hover:text-[#15263D] cursor-pointer"
              >
                {m.cancelBtn}
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                className="px-4 py-2 min-h-[40px] rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] cursor-pointer"
              >
                {m.confirmImportBtn} ({stagedRows.filter((r) => r.include).length})
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#DFE7F1] text-[11px] font-semibold uppercase tracking-wider text-[#607188]">
                  <th className="py-2.5 pr-2">
                    {language === "hi" ? "जोड़ें" : language === "mr" ? "जोडा" : "Import"}
                  </th>
                  <th className="py-2.5 pr-2">{d.colDate}</th>
                  <th className="py-2.5 pr-2">
                    {language === "hi" ? "प्रकार" : language === "mr" ? "प्रकार" : "Type"}
                  </th>
                  <th className="py-2.5 pr-2">{d.colAmount} (₹)</th>
                  <th className="py-2.5 pr-2">{d.colPlatform}</th>
                  <th className="py-2.5 pr-2">{d.colCategory}</th>
                  <th className="py-2.5 pr-2">{d.colDesc}</th>
                  <th className="py-2.5 pr-2">
                    {language === "hi" ? "विश्वसनीयता" : language === "mr" ? "अचूकता" : "Confidence"}
                  </th>
                  <th className="py-2.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFE7F1]/70">
                {stagedRows.map((row) => (
                  <tr key={row.id} className={row.isDuplicate ? "bg-amber-50/50" : "hover:bg-[#F8FAFD]"}>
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
                        className="px-2 py-1 border border-[#DFE7F1] rounded-lg font-mono text-xs text-[#15263D]"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <select
                        value={row.type}
                        onChange={(e) =>
                          updateStagedRow(row.id, { type: e.target.value as "credit" | "debit" })
                        }
                        className="px-2 py-1 border border-[#DFE7F1] rounded-lg bg-white text-xs text-[#15263D]"
                      >
                        <option value="credit">{d.filterCredit}</option>
                        <option value="debit">{d.filterDebit}</option>
                      </select>
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        type="number"
                        value={row.amount}
                        onChange={(e) =>
                          updateStagedRow(row.id, { amount: Number(e.target.value) })
                        }
                        className="w-24 px-2 py-1 border border-[#DFE7F1] rounded-lg font-mono text-xs text-[#15263D]"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        type="text"
                        value={row.platform}
                        onChange={(e) => updateStagedRow(row.id, { platform: e.target.value })}
                        className="w-28 px-2 py-1 border border-[#DFE7F1] rounded-lg text-xs text-[#15263D]"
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
                        className="px-2 py-1 border border-[#DFE7F1] rounded-lg bg-white text-xs text-[#15263D]"
                      >
                        {Object.entries(catMap).map(([k, label]) => (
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
                        className="w-44 px-2 py-1 border border-[#DFE7F1] rounded-lg text-xs text-[#15263D]"
                      />
                    </td>
                    <td className="py-2 pr-2 whitespace-nowrap font-mono tabular-nums">
                      <span
                        className={
                          row.isDuplicate
                            ? "text-[#D97706] font-semibold"
                            : row.confidence >= 85
                            ? "text-[#16A34A]"
                            : "text-[#607188]"
                        }
                      >
                        {row.isDuplicate
                          ? language === "hi"
                            ? "डुप्लीकेट"
                            : language === "mr"
                            ? "डुप्लिकेट"
                            : "Duplicate"
                          : `${row.confidence}%`}
                      </span>
                    </td>
                    <td className="py-2">
                      <button
                        type="button"
                        onClick={() => removeStagedRow(row.id)}
                        className="p-1.5 text-[#607188] hover:text-[#DC2626] cursor-pointer"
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
