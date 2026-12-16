import type {
  ForecastDay,
  ForecastScenario,
  KaamScoreComponent,
  KaamScoreResult,
  SavingsGoal,
  SevenDayForecastResult,
  Transaction,
  WorkerProfile,
} from "../types/finance";

export function formatINR(amount: number, compact = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (compact) {
    const abs = Math.abs(safe);
    const sign = safe < 0 ? "-" : "";
    if (abs >= 100000) {
      return `${sign}₹${(abs / 100000).toFixed(2)}L`;
    }
    if (abs >= 1000) {
      return `${sign}₹${(abs / 1000).toFixed(1)}k`;
    }
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(safe));
}

export function getLatestReferenceDate(transactions: Transaction[]): Date {
  if (transactions.length === 0) return new Date();
  let maxStr = transactions[0].date;
  for (const t of transactions) {
    if (t.date > maxStr) maxStr = t.date;
  }
  const d = new Date(`${maxStr}T00:00:00`);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

export function filterTransactionsByDays(
  transactions: Transaction[],
  days: number | "all"
): Transaction[] {
  if (days === "all") return transactions;
  const ref = getLatestReferenceDate(transactions);
  const cutoff = new Date(ref);
  cutoff.setDate(cutoff.getDate() - (days - 1));
  const cutoffIso = cutoff.toISOString().slice(0, 10);
  return transactions.filter((t) => t.date >= cutoffIso);
}

export interface DashboardMetrics {
  periodDays: number;
  totalEarnings: number;
  totalExpenses: number;
  netSurplus: number;
  safeToSpendToday: number;
  dailyAverageEarnings: number;
  dailyAverageExpenses: number;
  activeWorkDays: number;
  emergencyRunwayDays: number;
  savingsTransfersInPeriod: number;
  expenseRatioPct: number;
  upcoming7DayObligations: number;
}

export function computeDashboardMetrics(
  profile: WorkerProfile,
  allTransactions: Transaction[],
  periodDays: number = 30
): DashboardMetrics {
  const periodTxns = filterTransactionsByDays(allTransactions, periodDays);
  let totalEarnings = 0;
  let totalExpenses = 0;
  let savingsTransfersInPeriod = 0;
  const activeDates = new Set<string>();

  for (const t of periodTxns) {
    if (t.type === "credit") {
      totalEarnings += t.amount;
      activeDates.add(t.date);
    } else if (t.category === "savings_transfer") {
      savingsTransfersInPeriod += t.amount;
    } else {
      totalExpenses += t.amount;
    }
  }

  const netSurplus = totalEarnings - totalExpenses;
  const dailyAverageEarnings = Math.round(totalEarnings / Math.max(1, periodDays));
  const dailyAverageExpenses = Math.round(totalExpenses / Math.max(1, periodDays));

  // Essential monthly burn = fixed obligations + fuel + food + mobile
  const monthlyObligations = Math.max(profile.monthlyFixedObligations, profile.existingMonthlyEmi);
  const weeklyObligationReserve = Math.round((monthlyObligations / 30) * 7);
  const recommended7DaySavingsBuffer = Math.max(500, Math.round(dailyAverageEarnings * 0.1));

  // Safe-to-spend balances liquid account balance against upcoming 7-day fixed obligations & working fuel
  const safeToSpendRaw =
    profile.currentBalance - weeklyObligationReserve - recommended7DaySavingsBuffer;
  const safeToSpendToday = Math.max(0, Math.round(safeToSpendRaw));

  const essentialDailyBurn = Math.max(
    350,
    Math.round((monthlyObligations + totalExpenses * (30 / Math.max(1, periodDays)) * 0.55) / 30)
  );
  const emergencyRunwayDays = Math.round(profile.emergencySavings / essentialDailyBurn);
  const expenseRatioPct =
    totalEarnings > 0 ? Math.round((totalExpenses / totalEarnings) * 100) : 0;

  return {
    periodDays,
    totalEarnings: Math.round(totalEarnings),
    totalExpenses: Math.round(totalExpenses),
    netSurplus: Math.round(netSurplus),
    safeToSpendToday,
    dailyAverageEarnings,
    dailyAverageExpenses,
    activeWorkDays: activeDates.size,
    emergencyRunwayDays,
    savingsTransfersInPeriod: Math.round(savingsTransfersInPeriod),
    expenseRatioPct,
    upcoming7DayObligations: weeklyObligationReserve,
  };
}

export function computeKaamScore(
  profile: WorkerProfile,
  allTransactions: Transaction[]
): KaamScoreResult {
  const last90 = filterTransactionsByDays(allTransactions, 90);
  const uniqueDates = new Set(last90.map((t) => t.date));
  const creditTxns = last90.filter((t) => t.type === "credit");
  const dataDaysCount = uniqueDates.size;

  const disclaimer =
    "KaamScore (0–1000) is an explainable gig-income wellness indicator computed deterministically from your cash-flow patterns. It is NOT a CIBIL or RBI-regulated credit bureau score.";

  if (dataDaysCount < 14 || creditTxns.length < 5) {
    return {
      status: "insufficient_data",
      totalScore: 0,
      tier: "Insufficient Data",
      dataDaysCount,
      payoutCount: creditTxns.length,
      components: [
        {
          key: "consistency",
          label: "Income Consistency",
          weightPct: 25,
          score: 0,
          maxScore: 250,
          explanation: `Need at least 14 days of activity (currently ${dataDaysCount} days).`,
        },
        {
          key: "expense",
          label: "Expense Management",
          weightPct: 20,
          score: 0,
          maxScore: 200,
          explanation: "Upload a payout statement or log more expenses to measure burn control.",
        },
        {
          key: "savings",
          label: "Savings Behaviour",
          weightPct: 20,
          score: 0,
          maxScore: 200,
          explanation: "Insufficient history to measure net monthly surplus and savings rhythm.",
        },
        {
          key: "emergency",
          label: "Emergency Preparedness",
          weightPct: 20,
          score: 0,
          maxScore: 200,
          explanation: `Current emergency buffer: ${formatINR(profile.emergencySavings)}.`,
        },
        {
          key: "debt",
          label: "Debt Affordability",
          weightPct: 15,
          score: 0,
          maxScore: 150,
          explanation: `Existing monthly EMI: ${formatINR(profile.existingMonthlyEmi)}.`,
        },
      ],
      strengths: ["Profile initialized cleanly—ready to ingest 14+ days of payout records."],
      recommendations: [
        `Upload at least ${Math.max(1, 14 - dataDaysCount)} more days of platform payouts (CSV, XLSX, or PDF) to unlock your full KaamScore.`,
      ],
      disclaimer,
    };
  }

  // 1. Income Consistency (25% = 250 pts)
  // Group credits into weekly buckets (13 weeks max)
  const refDate = getLatestReferenceDate(last90);
  const weeklySums: number[] = Array(12).fill(0);
  const activeWorkDays = new Set<string>();
  let total90Earnings = 0;

  for (const t of creditTxns) {
    total90Earnings += t.amount;
    activeWorkDays.add(t.date);
    const d = new Date(`${t.date}T00:00:00`);
    const diffDays = Math.floor((refDate.getTime() - d.getTime()) / 86400000);
    const weekIdx = Math.min(11, Math.max(0, Math.floor(diffDays / 7)));
    weeklySums[weekIdx] += t.amount;
  }

  const nonZeroWeeks = weeklySums.filter((w) => w > 0);
  const meanWeekly =
    nonZeroWeeks.reduce((a, b) => a + b, 0) / Math.max(1, nonZeroWeeks.length);
  const variance =
    nonZeroWeeks.reduce((acc, w) => acc + Math.pow(w - meanWeekly, 2), 0) /
    Math.max(1, nonZeroWeeks.length);
  const cv = meanWeekly > 0 ? Math.sqrt(variance) / meanWeekly : 1; // lower is better
  const activeDayRatio = Math.min(1, activeWorkDays.size / 72); // 6 days/week over 12 weeks = 72
  const cvScore = Math.max(0, Math.min(1, 1 - Math.max(0, cv - 0.1) / 0.65));
  const consistencyScore = Math.round((cvScore * 0.6 + activeDayRatio * 0.4) * 250);

  // 2. Expense Management (20% = 200 pts)
  const debitTxns = last90.filter(
    (t) => t.type === "debit" && t.category !== "savings_transfer"
  );
  const total90Expenses = debitTxns.reduce((s, t) => s + t.amount, 0);
  const expenseRatio = total90Earnings > 0 ? total90Expenses / total90Earnings : 1;
  // Ideal gig expense ratio <= 0.52 (includes fuel + rent + living), poor >= 0.95
  const expenseFactor = Math.max(0, Math.min(1, (0.98 - expenseRatio) / (0.98 - 0.48)));
  const expenseScore = Math.round(expenseFactor * 200);

  // 3. Savings Behaviour (20% = 200 pts)
  const net90Surplus = Math.max(0, total90Earnings - total90Expenses);
  const explicitSavings = last90
    .filter((t) => t.category === "savings_transfer")
    .reduce((s, t) => s + t.amount, 0);
  const effectiveSavingsRate =
    total90Earnings > 0
      ? Math.max(net90Surplus, explicitSavings) / total90Earnings
      : 0;
  // 22% savings rate => full 200 pts
  const savingsFactor = Math.max(0, Math.min(1, effectiveSavingsRate / 0.22));
  const savingsScore = Math.round(savingsFactor * 200);

  // 4. Emergency Preparedness (20% = 200 pts)
  const monthlyExpenseAvg = total90Expenses / 3;
  const essentialMonthly = Math.max(
    8000,
    monthlyExpenseAvg * 0.72,
    profile.monthlyFixedObligations
  );
  const monthsCovered = profile.emergencySavings / essentialMonthly;
  // 2.5+ months essential runway => full 200 pts
  const emergencyFactor = Math.max(0, Math.min(1, monthsCovered / 2.5));
  const emergencyScore = Math.round(emergencyFactor * 200);

  // 5. Debt Affordability (15% = 150 pts)
  const monthlyIncomeAvg = total90Earnings / 3;
  const dti = monthlyIncomeAvg > 0 ? profile.existingMonthlyEmi / monthlyIncomeAvg : 1;
  // DTI <= 0.08 => 150 pts, DTI >= 0.45 => 0 pts
  const debtFactor =
    profile.existingMonthlyEmi === 0
      ? 1
      : Math.max(0, Math.min(1, (0.45 - dti) / (0.45 - 0.08)));
  const debtScore = Math.round(debtFactor * 150);

  const totalScore = Math.min(
    1000,
    consistencyScore + expenseScore + savingsScore + emergencyScore + debtScore
  );

  let tier: KaamScoreResult["tier"] = "Building";
  if (totalScore >= 800) tier = "Resilient";
  else if (totalScore >= 680) tier = "Steady";
  else if (totalScore >= 520) tier = "Building";
  else tier = "Needs Attention";

  const components: KaamScoreComponent[] = [
    {
      key: "consistency",
      label: "Income Consistency",
      weightPct: 25,
      score: consistencyScore,
      maxScore: 250,
      explanation: `${activeWorkDays.size} active earning days over 90 days; weekly variation ${(cv * 100).toFixed(0)}%.`,
    },
    {
      key: "expense",
      label: "Expense Management",
      weightPct: 20,
      score: expenseScore,
      maxScore: 200,
      explanation: `Expenses take ${Math.round(expenseRatio * 100)}% of gross gig payouts.`,
    },
    {
      key: "savings",
      label: "Savings Behaviour",
      weightPct: 20,
      score: savingsScore,
      maxScore: 200,
      explanation: `Retaining ~${Math.round(effectiveSavingsRate * 100)}% of income into surplus & savings goals.`,
    },
    {
      key: "emergency",
      label: "Emergency Preparedness",
      weightPct: 20,
      score: emergencyScore,
      maxScore: 200,
      explanation: `Emergency buffer of ${formatINR(profile.emergencySavings)} covers ${monthsCovered.toFixed(1)} months of essentials.`,
    },
    {
      key: "debt",
      label: "Debt Affordability",
      weightPct: 15,
      score: debtScore,
      maxScore: 150,
      explanation:
        profile.existingMonthlyEmi === 0
          ? "Zero monthly EMI burden keeps cash flow flexible during slow weeks."
          : `Monthly EMI of ${formatINR(profile.existingMonthlyEmi)} is ${Math.round(dti * 100)}% of monthly earnings.`,
    },
  ];

  const sortedByPct = [...components].sort(
    (a, b) => b.score / b.maxScore - a.score / a.maxScore
  );
  const strengths = sortedByPct.slice(0, 2).map((c) => `${c.label}: ${c.explanation}`);

  const recommendations: string[] = [];
  if (emergencyScore < 150) {
    const targetFund = Math.round(essentialMonthly * 2);
    const gap = Math.max(0, targetFund - profile.emergencySavings);
    recommendations.push(
      `Grow your emergency buffer by ${formatINR(gap)} (e.g., ₹100/day auto-save on peak days) to reach 2 months of safety runway.`
    );
  }
  if (consistencyScore < 190) {
    recommendations.push(
      "Work at least 5–6 steady shifts per week including Friday–Sunday peak dinner/ride hours to smooth weekly payout dips."
    );
  }
  if (expenseScore < 150) {
    recommendations.push(
      "Trim fuel and on-road meal leakage by ~8% using shift-clustered zones to lift your Expense Management score."
    );
  }
  if (debtScore < 110) {
    recommendations.push(
      `Keep EMIs below 25% of monthly gig earnings (currently ${Math.round(dti * 100)}%). Avoid adding new credit until surplus builds.`
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      "Maintain your current savings discipline and channel weekend surge payouts into your top Adaptive Savings goal."
    );
  }

  return {
    status: "ready",
    totalScore,
    tier,
    dataDaysCount,
    payoutCount: creditTxns.length,
    components,
    strengths,
    recommendations,
    disclaimer,
  };
}

export function computeSevenDayForecast(
  profile: WorkerProfile,
  allTransactions: Transaction[],
  scenario: ForecastScenario
): SevenDayForecastResult {
  const last90 = filterTransactionsByDays(allTransactions, 90);
  const refDate = getLatestReferenceDate(last90);

  // Compute day-of-week (0=Sun..6=Sat) historical average earnings & expenses
  const dowEarnings: number[] = Array(7).fill(0);
  const dowEarnCounts: number[] = Array(7).fill(0);
  const dowExpenses: number[] = Array(7).fill(0);
  const dowExpCounts: number[] = Array(7).fill(0);

  const dayMap = new Map<string, { earn: number; exp: number }>();
  for (const t of last90) {
    const entry = dayMap.get(t.date) ?? { earn: 0, exp: 0 };
    if (t.type === "credit") entry.earn += t.amount;
    else if (t.category !== "emi_debt" && t.category !== "rent_utilities" && t.category !== "savings_transfer") {
      entry.exp += t.amount;
    }
    dayMap.set(t.date, entry);
  }

  for (const [dateStr, val] of dayMap.entries()) {
    const dow = new Date(`${dateStr}T00:00:00`).getDay();
    if (val.earn > 0) {
      dowEarnings[dow] += val.earn;
      dowEarnCounts[dow] += 1;
    }
    if (val.exp > 0) {
      dowExpenses[dow] += val.exp;
      dowExpCounts[dow] += 1;
    }
  }

  const fallbackDailyEarn = Math.round(profile.monthlyIncomeTarget / 26);
  const fallbackDailyExp = Math.round(
    Math.max(250, (profile.monthlyFixedObligations * 0.4) / 30)
  );

  const avgEarnByDow = dowEarnings.map((sum, idx) =>
    dowEarnCounts[idx] > 0 ? sum / dowEarnCounts[idx] : fallbackDailyEarn
  );
  const avgExpByDow = dowExpenses.map((sum, idx) =>
    dowExpCounts[idx] > 0 ? sum / dowExpCounts[idx] : fallbackDailyExp
  );

  // Build next 7 days and mark highest-earning days as active up to expectedWorkDays
  const rawDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(refDate);
    d.setDate(d.getDate() + i + 1);
    const dow = d.getDay();
    return {
      idx: i,
      date: d.toISOString().slice(0, 10),
      dayName: d.toLocaleDateString("en-IN", { weekday: "short" }),
      dow,
      potentialEarn: Math.round(avgEarnByDow[dow] * scenario.demandMultiplier),
      baseExp: Math.round(avgExpByDow[dow]),
    };
  });

  // Pick top N workdays by potential earnings
  const rankedIndices = [...rawDays]
    .sort((a, b) => b.potentialEarn - a.potentialEarn)
    .slice(0, Math.max(0, Math.min(7, scenario.expectedWorkDays)))
    .map((d) => d.idx);
  const workIdxSet = new Set(rankedIndices);

  let runningBalance = profile.currentBalance;
  const days: ForecastDay[] = [];
  let totalExpectedEarnings = 0;
  let totalExpectedOutflow = 0;
  let lowestProjectedBalance = runningBalance;
  let shortfallDaysCount = 0;

  for (const rd of rawDays) {
    const isWorkDay = workIdxSet.has(rd.idx);
    const expectedEarnings = isWorkDay ? rd.potentialEarn : 0;
    // Slightly lower fuel/work expenses on off days
    const operationalExpense = isWorkDay ? rd.baseExp : Math.round(rd.baseExp * 0.45);

    // Deterministic obligation simulation: Day 3 (Mid-week EMI/Rent slice) & Day 6 (Mobile/Service)
    let scheduledObligation = 0;
    let obligationLabel: string | undefined;
    if (rd.idx === 2 && profile.existingMonthlyEmi > 0) {
      scheduledObligation = Math.round(profile.existingMonthlyEmi * 0.5);
      obligationLabel = "EMI Reserve";
    } else if (rd.idx === 4) {
      scheduledObligation = Math.round(profile.monthlyFixedObligations * 0.25);
      obligationLabel = "Rent / Utility Reserve";
    }
    if (rd.idx === 1 && scenario.extraPlannedExpense > 0) {
      scheduledObligation += scenario.extraPlannedExpense;
      obligationLabel = obligationLabel
        ? `${obligationLabel} + Planned Spend`
        : "Planned Expense";
    }

    const totalDayOutflow = operationalExpense + scheduledObligation;
    const netFlow = expectedEarnings - totalDayOutflow;
    runningBalance += netFlow;

    const shortfallRisk = runningBalance < 1500;
    if (shortfallRisk) shortfallDaysCount += 1;
    if (runningBalance < lowestProjectedBalance) lowestProjectedBalance = runningBalance;

    totalExpectedEarnings += expectedEarnings;
    totalExpectedOutflow += totalDayOutflow;

    days.push({
      date: rd.date,
      dayName: rd.dayName,
      isWorkDay,
      expectedEarnings,
      expectedExpenses: operationalExpense,
      scheduledObligation,
      obligationLabel,
      netFlow,
      projectedBalance: Math.round(runningBalance),
      shortfallRisk,
    });
  }

  const historyDays = dayMap.size;
  let confidence: SevenDayForecastResult["confidence"] = "High";
  let confidenceReason = `Based on ${historyDays} days of day-of-week shift patterns.`;
  if (historyDays < 21) {
    confidence = "Low";
    confidenceReason = `Only ${historyDays} days of history available; forecast relies partly on profile targets.`;
  } else if (historyDays < 50) {
    confidence = "Medium";
    confidenceReason = `Based on ${historyDays} days of history; more payout logs tighten accuracy.`;
  }

  return {
    days,
    totalExpectedEarnings: Math.round(totalExpectedEarnings),
    totalExpectedOutflow: Math.round(totalExpectedOutflow),
    projectedEndBalance: Math.round(runningBalance),
    shortfallDaysCount,
    lowestProjectedBalance: Math.round(lowestProjectedBalance),
    confidence,
    confidenceReason,
  };
}

export interface LoanSimulationInput {
  principal: number;
  annualRatePct: number;
  tenureMonths: number;
}

export interface LoanSimulationResult {
  emi: number;
  totalInterest: number;
  totalRepayment: number;
  existingEmi: number;
  combinedMonthlyEmi: number;
  conservativeMonthlyIncome: number;
  avgMonthlySurplus: number;
  postLoanSurplus: number;
  dtiPct: number;
  verdict: "Comfortable" | "Stretch — Caution" | "High Risk — Unaffordable";
  explanation: string;
}

export function computeLoanAffordability(
  profile: WorkerProfile,
  allTransactions: Transaction[],
  input: LoanSimulationInput
): LoanSimulationResult {
  const { principal, annualRatePct, tenureMonths } = input;
  const r = annualRatePct / 12 / 100;
  const n = Math.max(1, tenureMonths);

  let emi = 0;
  if (r === 0) {
    emi = principal / n;
  } else {
    const pow = Math.pow(1 + r, n);
    emi = (principal * r * pow) / (pow - 1);
  }

  const totalRepayment = Math.round(emi * n);
  const totalInterest = Math.max(0, totalRepayment - principal);
  const roundedEmi = Math.round(emi);

  const metrics90 = computeDashboardMetrics(profile, allTransactions, 90);
  const avgMonthlyIncome = Math.round(metrics90.totalEarnings / 3) || profile.monthlyIncomeTarget;
  // Conservative gig underwriting uses 80% of average income to account for slow weeks / rain / illness
  const conservativeMonthlyIncome = Math.round(avgMonthlyIncome * 0.82);
  const avgMonthlyExpenses = Math.round(metrics90.totalExpenses / 3) || profile.monthlyFixedObligations;
  const avgMonthlySurplus = Math.max(0, avgMonthlyIncome - avgMonthlyExpenses);

  const combinedMonthlyEmi = profile.existingMonthlyEmi + roundedEmi;
  const postLoanSurplus = avgMonthlySurplus - roundedEmi;
  const dtiPct =
    conservativeMonthlyIncome > 0
      ? Math.round((combinedMonthlyEmi / conservativeMonthlyIncome) * 100)
      : 100;

  let verdict: LoanSimulationResult["verdict"] = "Comfortable";
  let explanation = `Combined EMIs (${formatINR(combinedMonthlyEmi)}/mo) remain at ${dtiPct}% of your conservative gig income (${formatINR(conservativeMonthlyIncome)}/mo), leaving ${formatINR(Math.max(0, postLoanSurplus))}/mo buffer.`;

  if (dtiPct > 40 || postLoanSurplus < 1500) {
    verdict = "High Risk — Unaffordable";
    explanation = `Combined EMIs (${formatINR(combinedMonthlyEmi)}/mo) consume ${dtiPct}% of conservative earnings and leave too little cushion for slow weeks or bike/car repairs. Lower the loan amount or extend tenure.`;
  } else if (dtiPct > 28 || postLoanSurplus < 4000) {
    verdict = "Stretch — Caution";
    explanation = `Combined EMIs (${formatINR(combinedMonthlyEmi)}/mo) take ${dtiPct}% of conservative gig income. Manageable in normal months, but a 5-day illness could strain repayments.`;
  }

  return {
    emi: roundedEmi,
    totalInterest,
    totalRepayment,
    existingEmi: profile.existingMonthlyEmi,
    combinedMonthlyEmi,
    conservativeMonthlyIncome,
    avgMonthlySurplus,
    postLoanSurplus,
    dtiPct,
    verdict,
    explanation,
  };
}

export interface EmergencySimulationInput {
  daysWithoutWork: number; // 3, 7, 15, or custom
  incomeDropPct: number; // 0, 25, 50
  medicalExpense: number;
  vehicleRepair: number;
}

export interface EmergencySimulationResult {
  lostIncome: number;
  ongoingEssentialExpenses: number;
  shockExpenses: number;
  totalCashNeeded: number;
  coveredByEmergencyFund: number;
  coveredByBalance: number;
  projectedDeficit: number;
  remainingSafetyBuffer: number;
  dailyRecoverySave: number;
  recoveryDays: number;
  recoveryPlan: string[];
}

export function computeEmergencySimulation(
  profile: WorkerProfile,
  allTransactions: Transaction[],
  input: EmergencySimulationInput
): EmergencySimulationResult {
  const metrics30 = computeDashboardMetrics(profile, allTransactions, 30);
  const dailyEarn = Math.max(550, metrics30.dailyAverageEarnings || Math.round(profile.monthlyIncomeTarget / 26));
  const dailyEssential = Math.max(
    320,
    Math.round((profile.monthlyFixedObligations + metrics30.totalExpenses * 0.4) / 30)
  );

  // Full days without work lose 100% of dailyEarn; plus 14 recovery days at incomeDropPct
  const fullStopLoss = input.daysWithoutWork * dailyEarn;
  const partialDropLoss = Math.round(14 * dailyEarn * (input.incomeDropPct / 100));
  const lostIncome = Math.round(fullStopLoss + partialDropLoss);

  const ongoingEssentialExpenses = Math.round(input.daysWithoutWork * dailyEssential);
  const shockExpenses = Math.round(input.medicalExpense + input.vehicleRepair);
  const totalCashNeeded = ongoingEssentialExpenses + shockExpenses;

  const coveredByEmergencyFund = Math.min(profile.emergencySavings, totalCashNeeded);
  const afterEmergency = totalCashNeeded - coveredByEmergencyFund;
  const coveredByBalance = Math.min(profile.currentBalance, afterEmergency);
  const projectedDeficit = Math.max(0, afterEmergency - coveredByBalance);
  const remainingSafetyBuffer = Math.max(0, profile.emergencySavings - coveredByEmergencyFund);

  const normalMonthlySurplus = Math.max(2500, metrics30.netSurplus);
  const dailyRecoverySave = Math.max(100, Math.round((normalMonthlySurplus * 0.65) / 26));
  const amountToRebuild = coveredByEmergencyFund + projectedDeficit;
  const recoveryDays = amountToRebuild > 0 ? Math.ceil(amountToRebuild / dailyRecoverySave) : 0;

  const recoveryPlan: string[] = [];
  if (projectedDeficit > 0) {
    recoveryPlan.push(
      `Immediate cash shortfall of ${formatINR(projectedDeficit)} after exhausting liquid balance & emergency fund. Prioritize essential rent/EMI deferment or low-cost family bridge instead of high-interest instant apps.`
    );
  } else {
    recoveryPlan.push(
      `Your emergency fund + liquid balance absorb the ${formatINR(totalCashNeeded)} shock without borrowing, leaving ${formatINR(remainingSafetyBuffer)} in reserve.`
    );
  }
  recoveryPlan.push(
    `Rebuild ${formatINR(amountToRebuild)} by auto-saving ${formatINR(dailyRecoverySave)}/shift over ~${recoveryDays} active workdays.`
  );
  if (input.vehicleRepair > 0 || input.medicalExpense > 0) {
    recoveryPlan.push(
      "Consider micro-accident/health cover (₹150–₹299/mo illustration) to protect against future medical or vehicle repair shocks."
    );
  }

  return {
    lostIncome,
    ongoingEssentialExpenses,
    shockExpenses,
    totalCashNeeded,
    coveredByEmergencyFund,
    coveredByBalance,
    projectedDeficit,
    remainingSafetyBuffer,
    dailyRecoverySave,
    recoveryDays,
    recoveryPlan,
  };
}

export function computeSavingsGoalProjection(
  goal: SavingsGoal,
  monthlySurplus: number
) {
  const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
  const progressPct = Math.min(
    100,
    Math.round((goal.currentAmount / Math.max(1, goal.targetAmount)) * 100)
  );
  const now = new Date();
  const target = new Date(`${goal.targetDate}T00:00:00`);
  const daysLeft = Math.max(
    7,
    Math.ceil((target.getTime() - now.getTime()) / 86400000)
  );
  const weeksLeft = Math.max(1, Math.ceil(daysLeft / 7));

  const requiredPerDay = Math.ceil(remaining / Math.max(1, Math.round(daysLeft * (24 / 30))));
  const requiredPerWeek = Math.ceil(remaining / weeksLeft);

  const safeMonthlyCapacity = Math.max(1500, Math.round(monthlySurplus * 0.55));
  const recommendedPerDay = Math.max(50, Math.round(safeMonthlyCapacity / 24));
  const recommendedPerWeek = Math.max(300, Math.round(safeMonthlyCapacity / 4));

  const achievableOnTime =
    goal.cadence === "daily"
      ? requiredPerDay <= recommendedPerDay * 1.15
      : requiredPerWeek <= recommendedPerWeek * 1.15;

  return {
    remaining,
    progressPct,
    daysLeft,
    weeksLeft,
    requiredPerDay,
    requiredPerWeek,
    recommendedPerDay,
    recommendedPerWeek,
    achievableOnTime,
  };
}
