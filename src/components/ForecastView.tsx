import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, CheckCircle2, SlidersHorizontal } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { computeSevenDayForecast, formatINR } from "../lib/financeEngine";
import { UI_COPY, getConfidenceLabel } from "../lib/i18n";
import { AnimatedNumber, SegmentedControl } from "./MotionPrimitives";

export const ForecastView: React.FC = () => {
  const { activeProfile, transactions, language } = useWorkspace();
  const m = UI_COPY[language].modules;
  const locale = language === "hi" ? "hi-IN" : language === "mr" ? "mr-IN" : "en-IN";

  const [expectedWorkDays, setExpectedWorkDays] = useState(6);
  const [demandMultiplier, setDemandMultiplier] = useState(1);
  const [extraPlannedExpense, setExtraPlannedExpense] = useState(0);

  const forecast = useMemo(
    () =>
      computeSevenDayForecast(activeProfile, transactions, {
        expectedWorkDays,
        demandMultiplier,
        extraPlannedExpense,
      }),
    [activeProfile, transactions, expectedWorkDays, demandMultiplier, extraPlannedExpense]
  );

  const localizedDays = useMemo(
    () =>
      forecast.days.map((d) => ({
        ...d,
        localDayName: new Date(`${d.date}T00:00:00`).toLocaleDateString(locale, {
          weekday: "short",
        }),
      })),
    [forecast.days, locale]
  );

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
            {m.forecastTitle}
          </h2>
          <p className="text-xs text-[#607188] mt-1">{m.forecastSub}</p>
        </div>
        <div className="text-xs font-medium text-[#607188] bg-white border border-[#DFE7F1] rounded-xl px-4 py-2.5 self-start sm:self-auto">
          {UI_COPY[language].dashboard.confidenceLabel}{" "}
          <span className="font-semibold text-[#15263D]">
            {getConfidenceLabel(forecast.confidence, language)}
          </span>
        </div>
      </div>

      {/* Interactive Scenario Controls */}
      <div className="ks-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <SlidersHorizontal className="w-4 h-4 text-[#2563EB]" />
          <h3 className="font-display font-bold text-sm text-[#15263D]">{m.scenarioTitle}</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="flex justify-between text-xs font-medium text-[#15263D] mb-2">
              <span>{m.plannedWorkDays}</span>
              <span className="font-mono font-bold text-[#2563EB] tabular-nums">
                {expectedWorkDays} / 7 {language === "en" ? "days" : language === "hi" ? "दिन" : "दिवस"}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={7}
              value={expectedWorkDays}
              onChange={(e) => setExpectedWorkDays(Number(e.target.value))}
              className="w-full accent-[#2563EB] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-[#607188] mt-1">
              <span>
                {language === "hi" ? "1 दिन (आराम)" : language === "mr" ? "1 दिवस (विश्रांती)" : "1 day (Rest)"}
              </span>
              <span>
                {language === "hi" ? "7 दिन (पूरा हफ्ता)" : language === "mr" ? "7 दिवस (पूर्ण आठवडा)" : "7 days (Full week)"}
              </span>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#15263D] mb-2">{m.demandCondition}</div>
            <SegmentedControl<number>
              layoutId="forecast-demand-pill"
              value={demandMultiplier}
              onChange={setDemandMultiplier}
              className="w-full grid grid-cols-3"
              options={[
                { value: 0.8, label: m.demandSlow },
                { value: 1, label: m.demandNormal },
                { value: 1.2, label: m.demandSurge },
              ]}
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium text-[#15263D] mb-2">
              <span>{m.extraExpense}</span>
              <span className="font-mono font-bold text-[#15263D] tabular-nums">
                {formatINR(extraPlannedExpense)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={6000}
              step={250}
              value={extraPlannedExpense}
              onChange={(e) => setExtraPlannedExpense(Number(e.target.value))}
              className="w-full accent-[#2563EB] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-[#607188] mt-1">
              <span>₹0</span>
              <span>
                {language === "hi"
                  ? "₹6,000 (परिवार/मरम्मत)"
                  : language === "mr"
                  ? "₹6,000 (कुटुंब/दुरुस्ती)"
                  : "₹6,000 (family/repair)"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Shortfall Warning or Healthy Status */}
      {forecast.shortfallDaysCount > 0 ? (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-950">
          <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-sm">
              {language === "hi"
                ? `नकदी चेतावनी: ${forecast.shortfallDaysCount} दिन ₹1,500 सुरक्षा बफ़र से नीचे`
                : language === "mr"
                ? `कॅश इशारा: ${forecast.shortfallDaysCount} दिवस ₹1,500 सुरक्षित बफरपेक्षा कमी`
                : `Cash Cushion Alert: ${forecast.shortfallDaysCount} Day(s) Below ₹1,500 Minimum Buffer`}
            </div>
            <p className="mt-1 leading-relaxed">
              {language === "hi"
                ? `अनुमानित सबसे कम बैलेंस ${formatINR(forecast.lowestProjectedBalance)} तक गिर सकता है। 1 अतिरिक्त पीक शिफ्ट जोड़ने या तय किस्तों के बाद अतिरिक्त खर्च करने की सलाह है।`
                : language === "mr"
                ? `किमान अंदाजित बॅलन्स ${formatINR(forecast.lowestProjectedBalance)} पर्यंत खाली येऊ शकतो. 1 अतिरिक्त पीक शिफ्ट करणे किंवा नियमित बिले झाल्यावर खर्च करणे फायदेशीर ठरेल.`
                : `Lowest projected balance hits ${formatINR(forecast.lowestProjectedBalance)}. Consider adding 1 extra peak shift or deferring optional spend until after scheduled obligations clear.`}
            </p>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-xs text-emerald-950">
          <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-sm">
              {language === "hi"
                ? "7-दिन का कैश फ़्लो संतुलित और सुरक्षित"
                : language === "mr"
                ? "7-दिवसांचा कॅश फ्लो संतुलित आणि सुरक्षित"
                : "Healthy 7-Day Cash Trajectory"}
            </div>
            <p className="mt-1 leading-relaxed">
              {language === "hi"
                ? `${expectedWorkDays} कामकाजी दिनों के साथ आपका बैलेंस हर दिन ₹1,500 से ऊपर रहता है और सप्ताह के अंत में लगभग ${formatINR(forecast.projectedEndBalance)} रहेगा।`
                : language === "mr"
                ? `${expectedWorkDays} कामाच्या दिवसांसह तुमचा बॅलन्स दररोज ₹1,500 पेक्षा जास्त राहतो आणि आठवड्याच्या अखेरीस सुमारे ${formatINR(forecast.projectedEndBalance)} होईल.`
                : `With ${expectedWorkDays} workdays, your balance stays above ₹1,500 every day and closes the week around ${formatINR(forecast.projectedEndBalance)}. ${forecast.confidenceReason}`}
            </p>
          </div>
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="ks-card p-5">
          <div className="text-xs font-medium text-[#607188]">{m.expected7dEarnings}</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[#15263D] tabular-nums">
            <AnimatedNumber value={forecast.totalExpectedEarnings} formatter={(v) => formatINR(v)} />
          </div>
        </div>
        <div className="ks-card p-5">
          <div className="text-xs font-medium text-[#607188]">{m.expectedOutflow}</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[#15263D] tabular-nums">
            <AnimatedNumber value={forecast.totalExpectedOutflow} formatter={(v) => formatINR(v)} />
          </div>
        </div>
        <div className="ks-focal-panel rounded-2xl p-5">
          <div className="text-xs font-medium text-[#2563EB]">{m.projectedDay7}</div>
          <div
            className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${
              forecast.projectedEndBalance < 1500 ? "text-[#D97706]" : "text-[#0D9488]"
            }`}
          >
            <AnimatedNumber value={forecast.projectedEndBalance} formatter={(v) => formatINR(v)} />
          </div>
        </div>
      </div>

      {/* Projected Balance Chart */}
      <div className="ks-card p-6">
        <h3 className="font-display font-bold text-base text-[#15263D] mb-4">
          {m.dailyBalanceChart}
        </h3>
        <ResponsiveContainer width="100%" height={245}>
          <AreaChart data={localizedDays} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="ksBalGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#14B8A6" stopOpacity={0.26} />
                <stop offset="95%" stopColor="#14B8A6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#DFE7F1" vertical={false} />
            <XAxis
              dataKey="localDayName"
              tick={{ fontSize: 12, fill: "#607188" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "#607188" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `₹${v}`}
            />
            <Tooltip
              formatter={(val) => formatINR(Number(val ?? 0))}
              contentStyle={{
                backgroundColor: "#FFFFFF",
                borderRadius: "12px",
                border: "1px solid #DFE7F1",
                color: "#15263D",
                boxShadow: "0 12px 28px -12px rgba(21,38,61,0.18)",
                fontSize: "12px",
              }}
              itemStyle={{ color: "#15263D" }}
              labelStyle={{ color: "#607188" }}
            />
            <ReferenceLine
              y={1500}
              stroke="#D97706"
              strokeDasharray="4 4"
              label={{
                value:
                  language === "hi"
                    ? "सुरक्षा सीमा ₹1,500"
                    : language === "mr"
                    ? "सुरक्षित पातळी ₹1,500"
                    : "Safety Floor ₹1,500",
                position: "insideTopRight",
                fill: "#B45309",
                fontSize: 11,
              }}
            />
            <Area
              type="monotone"
              dataKey="projectedBalance"
              name={m.projectedDay7}
              stroke="#0D9488"
              strokeWidth={2.5}
              fill="url(#ksBalGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Day-by-Day Table */}
      <div className="ks-card p-6 overflow-x-auto">
        <h3 className="font-display font-bold text-base text-[#15263D] mb-3">
          {language === "hi"
            ? "दिन-वार अनुमान विवरण"
            : language === "mr"
            ? "दिवसनिहाय अंदाज तक्ता"
            : "Day-by-Day Breakdown"}
        </h3>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#DFE7F1] text-[11px] font-semibold uppercase tracking-wider text-[#607188]">
              <th className="py-2.5 pr-4">
                {language === "hi" ? "दिन" : language === "mr" ? "दिवस" : "Day"}
              </th>
              <th className="py-2.5 pr-4">
                {language === "hi" ? "शिफ्ट योजना" : language === "mr" ? "शिफ्ट नियोजन" : "Shift Plan"}
              </th>
              <th className="py-2.5 pr-4 text-right">{m.expected7dEarnings}</th>
              <th className="py-2.5 pr-4 text-right">
                {language === "hi" ? "दैनिक खर्च" : language === "mr" ? "दैनिक खर्च" : "Daily Burn"}
              </th>
              <th className="py-2.5 pr-4">
                {language === "hi" ? "तय किस्त / किराया" : language === "mr" ? "निश्चित देयके" : "Obligations"}
              </th>
              <th className="py-2.5 text-right">{m.projectedDay7}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DFE7F1]/70">
            {localizedDays.map((d) => (
              <tr
                key={d.date}
                className={d.shortfallRisk ? "bg-amber-50/70" : "hover:bg-[#F8FAFD]"}
              >
                <td className="py-3 pr-4 font-medium text-[#15263D] whitespace-nowrap">
                  {d.localDayName}{" "}
                  <span className="text-[#607188] font-mono">· {d.date.slice(5)}</span>
                </td>
                <td className="py-3 pr-4 text-[#607188] whitespace-nowrap">
                  {d.isWorkDay
                    ? language === "hi"
                      ? "सक्रिय शिफ्ट"
                      : language === "mr"
                      ? "सक्रिय शिफ्ट"
                      : "Active Shift"
                    : language === "hi"
                    ? "आराम का दिन"
                    : language === "mr"
                    ? "विश्रांतीचा दिवस"
                    : "Rest Day"}
                </td>
                <td className="py-3 pr-4 text-right font-mono text-[#16A34A] tabular-nums">
                  +{formatINR(d.expectedEarnings)}
                </td>
                <td className="py-3 pr-4 text-right font-mono text-[#15263D] tabular-nums">
                  -{formatINR(d.expectedExpenses)}
                </td>
                <td className="py-3 pr-4 text-[#607188] whitespace-nowrap tabular-nums">
                  {d.scheduledObligation > 0
                    ? `${d.obligationLabel} (-${formatINR(d.scheduledObligation)})`
                    : "—"}
                </td>
                <td
                  className={`py-3 text-right font-mono font-bold tabular-nums ${
                    d.shortfallRisk ? "text-[#D97706]" : "text-[#15263D]"
                  }`}
                >
                  {formatINR(d.projectedBalance)}
                  {d.shortfallRisk
                    ? language === "hi"
                      ? " (दबाव)"
                      : language === "mr"
                      ? " (तणाव)"
                      : " (Tight)"
                    : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};
