import type { Language, Occupation, TransactionCategory } from "../types/finance";

export const CATEGORY_LABELS_BY_LANG: Record<Language, Record<TransactionCategory, string>> = {
  en: {
    gig_payout: "Platform Payout",
    tip_bonus: "Tips & Incentives",
    fuel_charging: "Fuel / EV Charging",
    vehicle_maintenance: "Vehicle Service & Repairs",
    food_tea: "Meals & Chai",
    rent_utilities: "Rent & Utilities",
    emi_debt: "EMI / Loan Repayment",
    savings_transfer: "Savings Transfer",
    mobile_data: "Mobile & Data Plan",
    medical_emergency: "Medical & Health",
    other: "Other Expense",
  },
  hi: {
    gig_payout: "प्लेटफ़ॉर्म कमाई",
    tip_bonus: "टिप और बोनस",
    fuel_charging: "ईंधन / EV चार्जिंग",
    vehicle_maintenance: "वाहन सर्विस और मरम्मत",
    food_tea: "खाना और चाय",
    rent_utilities: "किराया और बिल",
    emi_debt: "EMI / लोन किस्त",
    savings_transfer: "बचत ट्रांसफ़र",
    mobile_data: "मोबाइल और डेटा",
    medical_emergency: "दवा और स्वास्थ्य",
    other: "अन्य खर्च",
  },
  mr: {
    gig_payout: "प्लॅटफॉर्म पेआउट",
    tip_bonus: "टिप आणि बोनस",
    fuel_charging: "इंधन / EV चार्जिंग",
    vehicle_maintenance: "वाहन सर्व्हिस व दुरुस्ती",
    food_tea: "जेवण आणि चहा",
    rent_utilities: "भाडे आणि बिले",
    emi_debt: "EMI / कर्ज हप्ता",
    savings_transfer: "बचत ट्रान्सफर",
    mobile_data: "मोबाईल आणि डेटा",
    medical_emergency: "वैद्यकीय आणि आरोग्य",
    other: "इतर खर्च",
  },
};

export const CATEGORY_LABELS: Record<TransactionCategory, string> = CATEGORY_LABELS_BY_LANG.en;

export function getCategoryLabel(category: TransactionCategory, language: Language): string {
  return CATEGORY_LABELS_BY_LANG[language]?.[category] ?? CATEGORY_LABELS_BY_LANG.en[category];
}

export const CATEGORY_COLORS: Record<TransactionCategory, string> = {
  gig_payout: "#00BAF2",
  tip_bonus: "#0D9488",
  fuel_charging: "#F59E0B",
  vehicle_maintenance: "#EF4444",
  food_tea: "#FB7185",
  rent_utilities: "#6366F1",
  emi_debt: "#DC2626",
  savings_transfer: "#10B981",
  mobile_data: "#3B82F6",
  medical_emergency: "#E11D48",
  other: "#64748B",
};

const OCCUPATION_MAP: Record<Language, Record<Occupation, string>> = {
  en: {
    "Delivery Partner": "Delivery Partner",
    "Cab Driver": "Cab Driver",
    "Logistics Worker": "Logistics Worker",
    Freelancer: "Freelancer",
  },
  hi: {
    "Delivery Partner": "डिलीवरी पार्टनर",
    "Cab Driver": "कैब ड्राइवर",
    "Logistics Worker": "लॉजिस्टिक्स वर्कर",
    Freelancer: "फ्रीलांसर",
  },
  mr: {
    "Delivery Partner": "डिलिव्हरी पार्टनर",
    "Cab Driver": "कॅब ड्रायव्हर",
    "Logistics Worker": "लॉजिस्टिक्स कामगार",
    Freelancer: "फ्रीलान्सर",
  },
};

export function getOccupationLabel(occupation: Occupation, language: Language): string {
  return OCCUPATION_MAP[language]?.[occupation] ?? occupation;
}

const TIER_MAP: Record<Language, Record<string, string>> = {
  en: {
    Resilient: "Resilient",
    Steady: "Steady",
    Growing: "Growing",
    "Needs Attention": "Needs Attention",
    "Insufficient Data": "Insufficient Data",
  },
  hi: {
    Resilient: "मज़बूत स्थिति",
    Steady: "संतुलित स्थिति",
    Growing: "प्रगतिशील",
    "Needs Attention": "सुधार की ज़रूरत",
    "Insufficient Data": "डेटा अपर्याप्त",
  },
  mr: {
    Resilient: "भक्कम स्थिती",
    Steady: "स्थिर स्थिती",
    Growing: "वाढता स्कोर",
    "Needs Attention": "सुधारणेची गरज",
    "Insufficient Data": "डेटा अपुरा",
  },
};

export function getTierLabel(tier: string, language: Language): string {
  return TIER_MAP[language]?.[tier] ?? tier;
}

const SCORE_COMPONENT_MAP: Record<Language, Record<string, string>> = {
  en: {
    consistency: "Income Consistency",
    expense: "Expense Management",
    savings: "Savings Behaviour",
    emergency: "Emergency Preparedness",
    debt: "Debt Affordability",
  },
  hi: {
    consistency: "कमाई की नियमितता",
    expense: "खर्च प्रबंधन",
    savings: "बचत की आदत",
    emergency: "आपातकालीन तैयारी",
    debt: "लोन किस्त क्षमता",
  },
  mr: {
    consistency: "उत्पन्नातील सातत्य",
    expense: "खर्च व्यवस्थापन",
    savings: "बचतीची सवय",
    emergency: "आपत्कालीन तयारी",
    debt: "कर्ज हप्ता क्षमता",
  },
};

export function getScoreComponentLabel(key: string, fallback: string, language: Language): string {
  return SCORE_COMPONENT_MAP[language]?.[key] ?? fallback;
}

const CONFIDENCE_MAP: Record<Language, Record<string, string>> = {
  en: { High: "High", Medium: "Medium", Low: "Low" },
  hi: { High: "उच्च", Medium: "मध्यम", Low: "कम" },
  mr: { High: "उच्च", Medium: "मध्यम", Low: "कमी" },
};

export function getConfidenceLabel(confidence: string, language: Language): string {
  return CONFIDENCE_MAP[language]?.[confidence] ?? confidence;
}

export interface UiStrings {
  tagline: string;
  heroHud: {
    scoreLabel: string;
    scoreStatus: string;
    runwayLabel: string;
    runwayValue: string;
    runwaySub: string;
    safeLabel: string;
    safeUnit: string;
    bottomCaption: string;
    inspectHint: string;
    engineBadge: string;
  };
  nav: {
    dashboard: string;
    statements: string;
    kaamscore: string;
    analytics: string;
    forecast: string;
    assistant: string;
    savings: string;
    loans: string;
    insurance: string;
    emergency: string;
    onboarding: string;
    mobileHome: string;
    mobileUpload: string;
    mobileScore: string;
    mobileForecast: string;
    mobileChat: string;
  };
  shell: {
    coreGroup: string;
    safetyGroup: string;
    home: string;
    reset: string;
    resetToast: string;
    switchToastPrefix: string;
    liveAlertsTitle: string;
    switchWorkerTitle: string;
    activeBadge: string;
    onboardNewWorker: string;
    backToLanding: string;
    returnLanding: string;
    resetDemoState: string;
    helpTitle: string;
    helpSubtitle: string;
    helpSafeTitle: string;
    helpSafeDesc: string;
    helpScoreTitle: string;
    helpScoreDesc: string;
    helpSimTitle: string;
    helpSimDesc: string;
    footerSynthetic: string;
    footerCustom: string;
    footerDisclaimer: string;
  };
  dashboard: {
    welcomePrefix: string;
    shortfallSummary: string;
    steadySummaryPrefix: string;
    steadySummaryMid: string;
    steadySummarySuffix: string;
    askVoiceAi: string;
    uploadPayouts: string;
    simulateNextWeek: string;
    earnings: string;
    expenses: string;
    surplus: string;
    safeToSpend: string;
    emergencyFund: string;
    kaamScore: string;
    recentTransactions: string;
    aiInsights: string;
    syntheticBadge: string;
    protectedLabel: string;
    wellnessTrajectory: string;
    voiceCoachTitle: string;
    voiceCoachSubtitle: string;
    shiftsSuffix: string;
    daySuffix: string;
    payoutPctSuffix: string;
    liquidBalanceLabel: string;
    runwayTopUp: string;
    next7Radar: string;
    tightDays: string;
    healthyRunway: string;
    confidenceLabel: string;
    expectedEarnings: string;
    projectedDay7: string;
    adjustWorkdays: string;
    chartTitle: string;
    chartSubtitlePrefix: string;
    chartSubtitleMid: string;
    deepAnalytics: string;
    noTxnsTitle: string;
    noTxnsDesc: string;
    priorityBadge: string;
    strengthBadge: string;
    actionBadge: string;
    deterministicLead: string;
    safeCapTitle: string;
    kaamScoreLeverTitle: string;
    cashCushionTitle: string;
    askAiBtn: string;
    quickSavingsTitle: string;
    quickSavingsDesc: string;
    quickLoansTitle: string;
    quickLoansDesc: string;
    quickEmergencyTitle: string;
    quickEmergencyDesc: string;
    searchPlaceholder: string;
    filterAll: string;
    filterCredit: string;
    filterDebit: string;
    colDate: string;
    colDesc: string;
    colPlatform: string;
    colCategory: string;
    colAmount: string;
    noMatchTxns: string;
  };
  landing: {
    navProduct: string;
    navCapabilities: string;
    navIntelligence: string;
    navHowItWorks: string;
    signIn: string;
    launchDemo: string;
    signInMobile: string;
    heroKicker: string;
    heroHeadline: string;
    heroCopy: string;
    heroPrimaryCta: string;
    heroSecondaryCta: string;
    stat1Label: string;
    stat2Value: string;
    stat2Label: string;
    stat3Label: string;
    probKicker: string;
    probTitle: string;
    probCopy: string;
    problems: Array<{ stat: string; title: string; desc: string }>;
    solKicker: string;
    solTitle: string;
    solutions: Array<{ title: string; desc: string; route: "statements" | "forecast" | "savings" | "emergency" }>;
    openModule: string;
    sandboxKicker: string;
    sandboxTitle: string;
    openWorkspacePrefix: string;
    openWorkspaceSuffix: string;
    synthetic90Tag: string;
    metricsLabels: [string, string, string, string, string, string];
    daysSuffix: string;
    kaamScoreMethodNote: string;
    kaamScoreHeading: string;
    fivePillarsLabel: string;
    savingsKicker: string;
    slowWeekday: string;
    weekendSurge: string;
    savingsTitle: string;
    safetyVaultLabel: string;
    recommendedShiftSave: string;
    perShift: string;
    loanKicker: string;
    estEmiMo: string;
    gigDtiLabel: string;
    verdictLabel: string;
    verdictComfortable: string;
    verdictCaution: string;
    verdictStretch: string;
    aiKicker: string;
    aiTitle: string;
    aiDemoQuestion: string;
    aiDemoAnswerPrefix: string;
    aiDemoAnswerSuffix: string;
    protectionKicker: string;
    protectionPoints: string[];
    howKicker: string;
    howTitle: string;
    steps: Array<{ step: string; title: string; desc: string }>;
    trustItems: Array<{ title: string; desc: string }>;
    faqKicker: string;
    faqTitle: string;
    faqs: Array<{ q: string; a: string }>;
    ctaKicker: string;
    ctaTitle: string;
    ctaCopy: string;
    ctaPrimary: string;
    ctaSecondary: string;
    footerDesc: string;
    footerPlatform: string;
    footerTransparency: string;
    footerNotice: string;
    footerLangLabel: string;
    footerEngineBadge: string;
    modalTitle: string;
    modalSubtitle: string;
    modalCreateBtn: string;
  };
  modules: {
    kaamscoreTitle: string;
    kaamscoreSub: string;
    kaamscoreUploadBtn: string;
    insufficientTitle: string;
    outOf1000: string;
    formulaTitle: string;
    strengthsTitle: string;
    improveTitle: string;
    analyticsTitle: string;
    analyticsSub: string;
    daily: string;
    weekly: string;
    monthly: string;
    incomeVsExpenses: string;
    platformWise: string;
    expenseBreakdown: string;
    savingsProgression: string;
    forecastTitle: string;
    forecastSub: string;
    scenarioTitle: string;
    plannedWorkDays: string;
    demandCondition: string;
    demandSlow: string;
    demandNormal: string;
    demandSurge: string;
    extraExpense: string;
    expected7dEarnings: string;
    expectedOutflow: string;
    projectedDay7: string;
    dailyBalanceChart: string;
    statementsTitle: string;
    statementsSub: string;
    sampleCsvBtn: string;
    dropzoneTitle: string;
    dropzoneSub: string;
    chooseFileBtn: string;
    manualEntryTitle: string;
    addTxnBtn: string;
    reviewTitle: string;
    confirmImportBtn: string;
    savingsTitle: string;
    savingsSub: string;
    newGoalBtn: string;
    surplus30Label: string;
    safeCapacityLabel: string;
    recommendedShiftLabel: string;
    saveGoalBtn: string;
    cancelBtn: string;
    depositBtn: string;
    goalDoneBtn: string;
    loansTitle: string;
    loansSub: string;
    loanParamsTitle: string;
    loanAmountLabel: string;
    interestRateLabel: string;
    tenureLabel: string;
    proposedEmiLabel: string;
    totalInterestLabel: string;
    totalRepayLabel: string;
    stressTableTitle: string;
    insuranceTitle: string;
    insuranceSub: string;
    illustrativeTag: string;
    benefitsTitle: string;
    waitingLabel: string;
    exclusionsTitle: string;
    walkthroughTitle: string;
    emergencyTitle: string;
    emergencySub: string;
    scenarioLabel: string;
    daysOffLabel: string;
    recoveryDropLabel: string;
    medicalExpLabel: string;
    repairExpLabel: string;
    lostIncomeLabel: string;
    deficitLabel: string;
    shockAbsorbedTitle: string;
    onboardingTitle: string;
    onboardingSub: string;
    demoPersonasTitle: string;
    customSetupTitle: string;
    nextStep: string;
    backStep: string;
    createWorkspaceBtn: string;
  };
  assistant: {
    title: string;
    subtitle: string;
    placeholder: string;
    send: string;
    listen: string;
    stopListen: string;
    speak: string;
    stopSpeak: string;
    clear: string;
    autoVoice: string;
    providerBtn: string;
    emptyGreetingPrefix: string;
    suggestedPrompts: string[];
  };
}

export const UI_COPY: Record<Language, UiStrings> = {
  en: {
    tagline: "Your Work. Your Money. Your Safety Net.",
    heroHud: {
      scoreLabel: "KaamScore",
      scoreStatus: "Steady",
      runwayLabel: "Safety Runway",
      runwayValue: "46 Days Shield",
      runwaySub: "Auto-saving ₹140/shift",
      safeLabel: "Safe-to-Spend",
      safeUnit: "/ day",
      bottomCaption: "Interactive Financial Intelligence Core",
      inspectHint: "Move pointer to inspect",
      engineBadge: "Live Cash-Flow Engine",
    },
    nav: {
      dashboard: "Overview",
      statements: "Upload Payouts",
      kaamscore: "KaamScore",
      analytics: "Analytics",
      forecast: "7-Day Forecast",
      assistant: "KaamSaathi AI",
      savings: "Adaptive Savings",
      loans: "Loan Check",
      insurance: "Protection",
      emergency: "Emergency Sim",
      onboarding: "Worker Setup",
      mobileHome: "Home",
      mobileUpload: "Upload",
      mobileScore: "Score",
      mobileForecast: "7-Day",
      mobileChat: "AI Chat",
    },
    shell: {
      coreGroup: "Core Intelligence",
      safetyGroup: "Safety Net & Planning",
      home: "Home",
      reset: "Reset",
      resetToast: "Demo data restored to default 90-day state.",
      switchToastPrefix: "Switched workspace to",
      liveAlertsTitle: "Live Worker Alerts",
      switchWorkerTitle: "Switch Worker Profile",
      activeBadge: "Active",
      onboardNewWorker: "Onboard New Worker",
      backToLanding: "Back to Public Landing",
      returnLanding: "Return to Landing Page",
      resetDemoState: "Reset Demo State",
      helpTitle: "KaamSaathi Methodology & Disclosures",
      helpSubtitle: "Transparent financial intelligence for gig workers",
      helpSafeTitle: "Safe-to-Spend Formula",
      helpSafeDesc:
        "Liquid balance minus your upcoming 7-day rent/EMI obligations and a 10% working safety buffer—ensuring daily spending never touches upcoming dues.",
      helpScoreTitle: "KaamScore vs. Credit Bureaus",
      helpScoreDesc:
        "KaamScore (0–1000) is a deterministic wellness score based on consistency, expenses, savings, emergency runway, and debt load. It is not a CIBIL credit score.",
      helpSimTitle: "Prototype & Simulation Notice",
      helpSimDesc:
        "Rahul, Amit, and Priya use synthetic 90-day datasets. Loan EMI stress-tests and insurance plans are illustrative educational tools, not live financial offers.",
      footerSynthetic: "Synthetic 90-Day Worker Dataset Active",
      footerCustom: "Custom Worker Profile",
      footerDisclaimer:
        "KaamScore is a financial wellness metric, not a CIBIL score. Loan and insurance figures are illustrative simulations.",
    },
    dashboard: {
      welcomePrefix: "Welcome back,",
      shortfallSummary:
        "tight cash-flow day(s) projected next week. Keep daily discretionary spend inside your Safe-to-Spend boundary.",
      steadySummaryPrefix: "Your 7-day cash flow looks steady—projected to close near",
      steadySummaryMid: "with",
      steadySummarySuffix: "active shifts logged this window.",
      askVoiceAi: "Ask Voice AI",
      uploadPayouts: "Upload Payouts",
      simulateNextWeek: "Simulate Next Week →",
      earnings: "Total Earnings",
      expenses: "Total Expenses",
      surplus: "Net Surplus",
      safeToSpend: "Safe-to-Spend",
      emergencyFund: "Emergency Buffer",
      kaamScore: "KaamScore",
      recentTransactions: "Recent Ledger",
      aiInsights: "KaamSaathi Financial Insights",
      syntheticBadge: "Synthetic Demo Profile",
      protectedLabel: "Protected for upcoming rent & EMI:",
      wellnessTrajectory: "Wellness Trajectory",
      voiceCoachTitle: "KaamSaathi Voice Coach",
      voiceCoachSubtitle: "Tap to ask in English, हिंदी, or मराठी",
      shiftsSuffix: "shifts",
      daySuffix: "/day",
      payoutPctSuffix: "% of payouts",
      liquidBalanceLabel: "Liquid balance:",
      runwayTopUp: "d runway · Top up →",
      next7Radar: "Next 7-Day Cash Radar",
      tightDays: "tight day(s)",
      healthyRunway: "Healthy runway",
      confidenceLabel: "Confidence:",
      expectedEarnings: "Expected earnings",
      projectedDay7: "Projected Day-7 balance",
      adjustWorkdays: "Adjust workdays & scenarios",
      chartTitle: "Daily Earnings vs Expenses",
      chartSubtitlePrefix: "Last",
      chartSubtitleMid: "days cash-flow rhythm across",
      deepAnalytics: "Deep analytics →",
      noTxnsTitle: "No transactions in this period",
      noTxnsDesc: "Upload a payout statement or switch date window.",
      priorityBadge: "Priority",
      strengthBadge: "Strength",
      actionBadge: "Action",
      deterministicLead: "Deterministic intelligence computed directly from your active worker ledger:",
      safeCapTitle: "Safe Daily Spending Cap",
      kaamScoreLeverTitle: "KaamScore Lever",
      cashCushionTitle: "7-Day Cash Cushion",
      askAiBtn: "Ask KaamSaathi AI in EN / हिंदी / मराठी",
      quickSavingsTitle: "Adaptive Savings",
      quickSavingsDesc: "Track goals & peak-day saves",
      quickLoansTitle: "Loan Affordability",
      quickLoansDesc: "EMI safety check on gig income",
      quickEmergencyTitle: "Emergency Simulator",
      quickEmergencyDesc: "Test downtime & repair shocks",
      searchPlaceholder: "Search platform or note...",
      filterAll: "All",
      filterCredit: "Credit",
      filterDebit: "Debit",
      colDate: "Date",
      colDesc: "Description",
      colPlatform: "Platform",
      colCategory: "Category",
      colAmount: "Amount",
      noMatchTxns: "No matching transactions found for this filter.",
    },
    landing: {
      navProduct: "Product",
      navCapabilities: "Capabilities",
      navIntelligence: "Intelligence",
      navHowItWorks: "How it works",
      signIn: "Sign in",
      launchDemo: "Launch demo",
      signInMobile: "Sign in / Switch Worker",
      heroKicker: "Built for India's Delivery, Cab & Logistics Workforce",
      heroHeadline: "Your hard work deserves a stronger financial future.",
      heroCopy:
        "One intelligent financial companion to understand your earnings, build savings, manage uncertainty and protect what matters.",
      heroPrimaryCta: "Explore Demo",
      heroSecondaryCta: "Discover KaamSaathi",
      stat1Label: "Explainable KaamScore",
      stat2Value: "7-Day",
      stat2Label: "Cash-Flow Radar",
      stat3Label: "Voice & Chat AI",
      probKicker: "The Real Problem",
      probTitle: "Traditional finance assumes a fixed monthly salary. Gig work never runs like that.",
      probCopy:
        "When payouts swing between weekend surges and monsoon slowdowns, a single fuel spike or missed shift can silently derail rent or EMI deadlines.",
      problems: [
        {
          stat: "±38% weekly swing",
          title: "Volatile Daily Payouts",
          desc: "Monsoon weeks, algorithm shifts, or festive fatigue create 35–45% earnings swings that fixed budgets ignore.",
        },
        {
          stat: "Up to 42% fuel & upkeep",
          title: "Invisible Operating Leakage",
          desc: "Petrol, EV charging, roadside meals, and tyre repairs quietly absorb up to 42% of gross platform earnings.",
        },
        {
          stat: "Zero salary slips",
          title: "Salaried Scoring Blindspots",
          desc: "Consistent delivery and cab partners still struggle to prove cash-flow resilience without traditional payslips.",
        },
        {
          stat: "1 shock = debt spiral",
          title: "Fragile Emergency Runway",
          desc: "A 5-day fever or bike breakdown triggers high-interest instant borrowing when no flexible buffer exists.",
        },
      ],
      solKicker: "Designed Around Shift Reality",
      solTitle: "One operating system built for irregular cash flow.",
      solutions: [
        {
          title: "Payout Statement Parser",
          desc: "Drop CSV, XLSX, or PDF statements. Auto-categorises platform payouts, fuel, EMIs, and blocks duplicates.",
          route: "statements",
        },
        {
          title: "7-Day Cash-Flow Radar",
          desc: "Simulates active workdays, demand dips, and upcoming rent or EMI reserves before a shortfall hits.",
          route: "forecast",
        },
        {
          title: "Adaptive Savings Vaults",
          desc: "Auto-adjusts savings between slow weekdays and high-earning weekend peaks without hurting daily cash.",
          route: "savings",
        },
        {
          title: "Disruption Simulator",
          desc: "Stress-test 3 to 15 days off the road or sudden repairs and get an actionable daily recovery plan.",
          route: "emergency",
        },
      ],
      openModule: "Open module",
      sandboxKicker: "Live Worker Intelligence",
      sandboxTitle: "Switch between three gig worker profiles in real time.",
      openWorkspacePrefix: "Open",
      openWorkspaceSuffix: "'s Workspace",
      synthetic90Tag: "Synthetic 90-day profile",
      metricsLabels: [
        "30d Earnings",
        "30d Expenses",
        "Net Surplus",
        "Safe-to-Spend",
        "Emergency Buffer",
        "KaamScore",
      ],
      daysSuffix: "days",
      kaamScoreMethodNote:
        "100% deterministic financial wellness indicator—NOT a CIBIL credit bureau score.",
      kaamScoreHeading: "Explainable KaamScore Breakdown",
      fivePillarsLabel: "5 weighted pillars",
      savingsKicker: "Adaptive Savings Vault",
      slowWeekday: "Slow Weekday",
      weekendSurge: "Weekend Surge",
      savingsTitle: "Save more on peak days, breathe easy on quiet ones.",
      safetyVaultLabel: "Emergency Safety Vault",
      recommendedShiftSave: "Recommended Shift Save",
      perShift: "/ shift",
      loanKicker: "Responsible Loan Stress-Test",
      estEmiMo: "Est. EMI / mo",
      gigDtiLabel: "82% Gig DTI",
      verdictLabel: "Verdict",
      verdictComfortable: "Comfortable",
      verdictCaution: "Caution",
      verdictStretch: "Stretch",
      aiKicker: "Multilingual Voice & Chat AI",
      aiTitle: "Ask financial questions in the language you think in.",
      aiDemoQuestion: "How much can I spend today without affecting my upcoming EMI?",
      aiDemoAnswerPrefix: "After keeping aside your upcoming 7-day EMI and rent reserve, your Safe-to-Spend limit today is",
      aiDemoAnswerSuffix: ".",
      protectionKicker: "On-Road Insurance Check",
      protectionPoints: [
        "Daily income-loss hospicash comparison",
        "On-shift accident cover guidance",
        "Transparent exclusions & waiting periods",
        "Affordability tied to real surplus",
      ],
      howKicker: "Three-Minute Setup",
      howTitle: "From scattered payouts to a weekly safety net.",
      steps: [
        {
          step: "01. Choose or onboard",
          title: "Pick a demo worker or enter your details",
          desc: "Start with Rahul, Amit, or Priya—or enter your city, gig work type, active platforms, fixed bills, and language in 60 seconds.",
        },
        {
          step: "02. Upload payouts",
          title: "Import CSV, XLSX, or PDF statements",
          desc: "Extract shift payouts, fuel costs, and EMIs with automatic duplicate protection and inline row correction.",
        },
        {
          step: "03. Act with confidence",
          title: "Protect rent, build savings & track score",
          desc: "Check Safe-to-Spend daily, simulate next week's shifts, raise KaamScore, and chat in English, Hindi, or Marathi.",
        },
      ],
      trustItems: [
        {
          title: "Deterministic, Inspectable Math",
          desc: "KaamScore weights, safe-to-spend reserves, EMI ratios, and forecasts use explicit formulas you can trace directly to transactions.",
        },
        {
          title: "Honest Regulatory Distinction",
          desc: "KaamScore is a personal financial wellness metric, not a credit bureau score. Loan and insurance checks are illustrative simulations.",
        },
        {
          title: "Full Session Control",
          desc: "Uploaded statements remain in your workspace session with duplicate fingerprinting and one-click demo data reset anytime.",
        },
      ],
      faqKicker: "Questions & Clarity",
      faqTitle: "Frequently asked questions",
      faqs: [
        {
          q: "Is KaamScore a CIBIL or credit bureau score?",
          a: "No. KaamScore (0–1000) is an explainable cash-flow wellness score calculated deterministically from five factors: income consistency, expense management, savings behaviour, emergency buffer, and debt affordability.",
        },
        {
          q: "Which payout statements can I upload?",
          a: "You can upload CSV, XLSX, and PDF payout or bank statements from delivery, ride-hailing, and logistics apps. KaamSaathi extracts dates, amounts, credits, debits, and prevents duplicate entries.",
        },
        {
          q: "Which languages does the AI assistant support?",
          a: "KaamSaathi supports English, Hindi (हिंदी), and Marathi (मराठी) across the entire interface, AI financial insights, conversational Q&A, voice input, and read-aloud audio guidance.",
        },
        {
          q: "Are the demo worker profiles real people?",
          a: "No. Rahul Verma (Mumbai), Amit Kulkarni (Pune), and Priya Nair (Bengaluru) are synthetic 90-day demo datasets crafted for testing irregular gig earnings.",
        },
        {
          q: "Is KaamSaathi an officially launched Paytm banking or insurance product?",
          a: "No. KaamSaathi is an independent fintech prototype demonstrating AI-assisted cash-flow intelligence, savings planning, and protection workflows. All loan and insurance figures are illustrative simulations.",
        },
      ],
      ctaKicker: "Start Exploring",
      ctaTitle: "See how predictable irregular income can feel.",
      ctaCopy:
        "Launch the live interactive demo with 90-day gig datasets or build a custom worker profile in under a minute.",
      ctaPrimary: "Explore Live Dashboard",
      ctaSecondary: "Create Worker Profile",
      footerDesc:
        "An AI-powered financial companion designed for India's delivery partners, cab drivers, logistics workers, and independent freelancers.",
      footerPlatform: "Platform",
      footerTransparency: "Transparency Notice",
      footerNotice:
        "Demo profiles contain synthetic 90-day datasets. KaamScore is a non-bureau wellness metric. Loan affordability and insurance plan figures are illustrative educational simulations and do not represent live financial underwriting or an officially launched Paytm financial product.",
      footerLangLabel: "Language:",
      footerEngineBadge: "Deterministic Cash-Flow Engine",
      modalTitle: "Sign in to Worker Workspace",
      modalSubtitle: "Choose a synthetic gig worker profile or create your own profile.",
      modalCreateBtn: "Create Custom Worker Profile",
    },
    modules: {
      kaamscoreTitle: "KaamScore Financial Wellness Index",
      kaamscoreSub:
        "Deterministic 0–1000 wellness measure designed for irregular gig earnings—not a credit bureau score.",
      kaamscoreUploadBtn: "Upload More Payouts",
      insufficientTitle: "Insufficient History for Reliable KaamScore",
      outOf1000: "out of 1000",
      formulaTitle: "Score Formula Breakdown (100% Deterministic)",
      strengthsTitle: "Key Strengths",
      improveTitle: "How to Improve Your Score",
      analyticsTitle: "Financial Analytics",
      analyticsSub: "Platform split, expense leakage, and savings momentum across your gig shifts.",
      daily: "Daily",
      weekly: "Weekly",
      monthly: "Monthly",
      incomeVsExpenses: "Income vs Expenses",
      platformWise: "Platform-wise Earnings",
      expenseBreakdown: "Expense Category Breakdown",
      savingsProgression: "Cumulative Savings Progression",
      forecastTitle: "Seven-Day Cash Flow Forecast",
      forecastSub:
        "Deterministic projection built from your day-of-week shift earnings, fuel burn, and scheduled EMI/rent reserves.",
      scenarioTitle: "Interactive Next-Week Scenario Adjustments",
      plannedWorkDays: "Planned Work Days",
      demandCondition: "Demand Condition",
      demandSlow: "Slow (-20%)",
      demandNormal: "Normal",
      demandSurge: "Surge (+20%)",
      extraExpense: "Extra Planned Expense (₹)",
      expected7dEarnings: "Expected 7-Day Earnings",
      expectedOutflow: "Expected Outflow + Obligations",
      projectedDay7: "Projected Day-7 Balance",
      dailyBalanceChart: "Projected Daily Account Balance",
      statementsTitle: "Payout Statement Upload & Manual Entry",
      statementsSub:
        "Upload CSV, XLSX, or PDF statements. Review extracted transactions, fix categories, prevent duplicates, and update your dashboard.",
      sampleCsvBtn: "Download Sample CSV",
      dropzoneTitle: "Drag & drop CSV, XLSX, or PDF payout statement",
      dropzoneSub: "Supports platform payout exports, UPI statements, and bank passbook extracts",
      chooseFileBtn: "Choose File to Parse",
      manualEntryTitle: "Quick Manual Entry Fallback",
      addTxnBtn: "Add to Ledger",
      reviewTitle: "Review Extracted Transactions",
      confirmImportBtn: "Confirm & Update Dashboard",
      savingsTitle: "Adaptive Savings Goals",
      savingsSub:
        "Dynamic daily and weekly savings targets calibrated to your real gig surplus—save more on surge days, pause on slow days.",
      newGoalBtn: "New Savings Goal",
      surplus30Label: "30-Day Net Surplus",
      safeCapacityLabel: "Safe Monthly Savings Capacity",
      recommendedShiftLabel: "Recommended Shift Save",
      saveGoalBtn: "Save Goal",
      cancelBtn: "Cancel",
      depositBtn: "Deposit to Goal",
      goalDoneBtn: "Goal Completed",
      loansTitle: "Loan Affordability Simulator",
      loansSub:
        "Stress-test a two-wheeler, EV, phone, or working-capital loan against conservative gig cash flows before borrowing.",
      loanParamsTitle: "Loan Parameters",
      loanAmountLabel: "Loan Amount",
      interestRateLabel: "Annual Interest Rate",
      tenureLabel: "Repayment Tenure",
      proposedEmiLabel: "Monthly Proposed EMI",
      totalInterestLabel: "Total Interest Cost",
      totalRepayLabel: "Total Repayment",
      stressTableTitle: "Gig Cash-Flow Stress Test (82% Conservative Income Floor)",
      insuranceTitle: "Gig Worker Protection & Insurance Discovery",
      insuranceSub:
        "Explore illustrative accident, health, and income-protection structures—including waiting periods, exclusions, and a simulated claim walkthrough.",
      illustrativeTag: "Illustrative",
      benefitsTitle: "Key Benefits",
      waitingLabel: "Waiting Period:",
      exclusionsTitle: "Important Exclusions (Always Read Before Buying)",
      walkthroughTitle: "Interactive Claims Walkthrough (Simulated)",
      emergencyTitle: "Emergency Income Disruption Simulator",
      emergencySub:
        "Test how your emergency buffer and liquid balance hold up during illness, monsoon downtime, or vehicle repairs.",
      scenarioLabel: "Disruption Scenario",
      daysOffLabel: "Days Completely Without Work",
      recoveryDropLabel: "Post-Recovery Demand / Earnings Drop (Next 14 Days)",
      medicalExpLabel: "Unexpected Medical Expense",
      repairExpLabel: "Vehicle / Phone Repair Cost",
      lostIncomeLabel: "Lost Gig Income",
      deficitLabel: "Projected Cash Deficit",
      shockAbsorbedTitle: "Safety Net Absorbed Shock — ₹0 Deficit",
      onboardingTitle: "Worker Profiles & Custom Onboarding",
      onboardingSub:
        "Switch between Rahul, Amit, and Priya instantly—or create a custom gig worker profile tailored to your city and platforms.",
      demoPersonasTitle: "Pre-loaded Synthetic Demo Profiles",
      customSetupTitle: "Create Custom Gig Worker Profile",
      nextStep: "Next",
      backStep: "Back",
      createWorkspaceBtn: "Create Worker Workspace",
    },
    assistant: {
      title: "KaamSaathi Multilingual AI",
      subtitle: "Ask in English, Hindi, or Marathi using text or voice.",
      placeholder: "Ask about your earnings, safe-to-spend, KaamScore, or next week...",
      send: "Send",
      listen: "Voice Input",
      stopListen: "Stop Listening",
      speak: "Read Aloud",
      stopSpeak: "Stop",
      clear: "Clear Chat",
      autoVoice: "Auto Voice",
      providerBtn: "Provider",
      emptyGreetingPrefix: "Hello",
      suggestedPrompts: [
        "How much can I safely spend today without hurting my EMI?",
        "Why is my KaamScore at this level and how do I improve it by 50 points?",
        "If I take 3 days off next week, will I face a cash shortfall?",
        "How much should I save daily for my emergency buffer?",
      ],
    },
  },
  hi: {
    tagline: "आपका काम। आपका पैसा। आपका सुरक्षा कवच।",
    heroHud: {
      scoreLabel: "कामस्कोर",
      scoreStatus: "संतुलित",
      runwayLabel: "सुरक्षा कवच",
      runwayValue: "46 दिन का बैकअप",
      runwaySub: "स्वतः बचत ₹140/शिफ्ट",
      safeLabel: "आज खर्च योग्य",
      safeUnit: "/ दिन",
      bottomCaption: "इंटरैक्टिव वित्तीय इंटेलिजेंस कोर",
      inspectHint: "जांचने के लिए पॉइंटर घुमाएँ",
      engineBadge: "लाइव कैश-फ़्लो इंजन",
    },
    nav: {
      dashboard: "मुख्य डैशबोर्ड",
      statements: "स्टेटमेंट अपलोड",
      kaamscore: "कामस्कोर",
      analytics: "विश्लेषण",
      forecast: "7-दिन का अनुमान",
      assistant: "कामसाथी AI",
      savings: "बचत लक्ष्य",
      loans: "लोन क्षमता जांच",
      insurance: "सुरक्षा और बीमा",
      emergency: "आपातकालीन सिम्युलेटर",
      onboarding: "प्रोफ़ाइल सेटअप",
      mobileHome: "होम",
      mobileUpload: "अपलोड",
      mobileScore: "स्कोर",
      mobileForecast: "7-दिन",
      mobileChat: "AI चैट",
    },
    shell: {
      coreGroup: "मुख्य इंटेलिजेंस",
      safetyGroup: "सुरक्षा कवच और योजना",
      home: "होम",
      reset: "रीसेट",
      resetToast: "डेमो डेटा डिफ़ॉल्ट 90-दिन की स्थिति में रीसेट हो गया।",
      switchToastPrefix: "वर्कस्पेस बदला गया:",
      liveAlertsTitle: "लाइव वर्कर अलर्ट",
      switchWorkerTitle: "वर्कर प्रोफ़ाइल बदलें",
      activeBadge: "सक्रिय",
      onboardNewWorker: "नया वर्कर जोड़ें",
      backToLanding: "मुख्य पेज पर वापस जाएं",
      returnLanding: "होम पेज पर जाएं",
      resetDemoState: "डेमो डेटा रीसेट करें",
      helpTitle: "कामसाथी गणना और पारदर्शिता",
      helpSubtitle: "गिग वर्कर्स के लिए पारदर्शी वित्तीय जानकारी",
      helpSafeTitle: "आज खर्च योग्य राशि का सूत्र",
      helpSafeDesc:
        "मौजूदा बैलेंस में से अगले 7 दिनों के किराये/EMI और 10% वर्किंग बफ़र को घटाकर गणना की जाती है—ताकि रोज़मर्रा का खर्च ज़रूरी किस्तों पर असर न डाले।",
      helpScoreTitle: "कामस्कोर बनाम क्रेडिट ब्यूरो",
      helpScoreDesc:
        "कामस्कोर (0–1000) कमाई की नियमितता, खर्च, बचत, आपातकालीन फंड और कर्ज भार पर आधारित एक वेलनेस स्कोर है। यह CIBIL क्रेडिट स्कोर नहीं है।",
      helpSimTitle: "प्रोटोटाइप और सिमुलेशन सूचना",
      helpSimDesc:
        "राहुल, अमित और प्रिया के खाते सिंथेटिक 90-दिन के डेमो डेटा पर आधारित हैं। लोन और बीमा के आंकड़े केवल शैक्षणिक सिमुलेशन हैं।",
      footerSynthetic: "सिंथेटिक 90-दिन का वर्कर डेटा सक्रिय",
      footerCustom: "कस्टम वर्कर प्रोफ़ाइल",
      footerDisclaimer:
        "कामस्कोर एक वित्तीय वेलनेस स्कोर है, CIBIL स्कोर नहीं। लोन और बीमा आंकड़े केवल उदाहरण के लिए हैं।",
    },
    dashboard: {
      welcomePrefix: "वापसी पर स्वागत है,",
      shortfallSummary:
        "अगले हफ्ते पैसों के दबाव वाले दिन दिख रहे हैं। रोज़ाना खर्च अपनी सुरक्षित सीमा के भीतर रखें।",
      steadySummaryPrefix: "अगले 7 दिनों का कैश फ़्लो संतुलित दिख रहा है—अनुमानित अंतिम बैलेंस",
      steadySummaryMid: "और इस अवधि में",
      steadySummarySuffix: "सक्रिय शिफ्ट दर्ज हुई हैं।",
      askVoiceAi: "वॉइस AI से पूछें",
      uploadPayouts: "स्टेटमेंट अपलोड करें",
      simulateNextWeek: "अगला हफ्ता जांचें →",
      earnings: "कुल कमाई",
      expenses: "कुल खर्च",
      surplus: "शुद्ध बचत",
      safeToSpend: "आज खर्च योग्य राशि",
      emergencyFund: "आपातकालीन फंड",
      kaamScore: "कामस्कोर",
      recentTransactions: "हाल के लेन-देन",
      aiInsights: "कामसाथी वित्तीय सलाह",
      syntheticBadge: "डेमो प्रोफ़ाइल",
      protectedLabel: "आगामी किराये और EMI हेतु सुरक्षित:",
      wellnessTrajectory: "वित्तीय सेहत स्तर",
      voiceCoachTitle: "कामसाथी वॉइस कोच",
      voiceCoachSubtitle: "हिंदी, मराठी या अंग्रेज़ी में बोलकर पूछें",
      shiftsSuffix: "शिफ्ट",
      daySuffix: "/दिन",
      payoutPctSuffix: "% कमाई का",
      liquidBalanceLabel: "नकद बैलेंस:",
      runwayTopUp: "दिन का बैकअप · बचत जोड़ें →",
      next7Radar: "अगले 7 दिनों का कैश रडार",
      tightDays: "दबाव वाले दिन",
      healthyRunway: "संतुलित स्थिति",
      confidenceLabel: "विश्वसनीयता:",
      expectedEarnings: "अनुमानित कमाई",
      projectedDay7: "7वें दिन संभावित बैलेंस",
      adjustWorkdays: "शिफ्ट और परिदृश्य बदलें",
      chartTitle: "दैनिक कमाई बनाम खर्च",
      chartSubtitlePrefix: "पिछले",
      chartSubtitleMid: "दिनों का नकदी प्रवाह —",
      deepAnalytics: "गहन विश्लेषण →",
      noTxnsTitle: "इस अवधि में कोई लेन-देन नहीं",
      noTxnsDesc: "कृपया स्टेटमेंट अपलोड करें या तारीख की अवधि बदलें।",
      priorityBadge: "प्राथमिकता",
      strengthBadge: "मज़बूत पक्ष",
      actionBadge: "सुझाव",
      deterministicLead: "आपके सक्रिय खाते के आधार पर सीधी गणना की गई वित्तीय सलाह:",
      safeCapTitle: "दैनिक सुरक्षित खर्च सीमा",
      kaamScoreLeverTitle: "कामस्कोर सुधार का उपाय",
      cashCushionTitle: "7-दिन का नकदी बैकअप",
      askAiBtn: "कामसाथी AI से EN / हिंदी / मराठी में पूछें",
      quickSavingsTitle: "स्मार्ट बचत",
      quickSavingsDesc: "लक्ष्य और पीक-डे बचत ट्रैक करें",
      quickLoansTitle: "लोन क्षमता जांच",
      quickLoansDesc: "गिग कमाई पर EMI सुरक्षा जांच",
      quickEmergencyTitle: "आपातकालीन सिम्युलेटर",
      quickEmergencyDesc: "छुट्टी या मरम्मत का असर जांचें",
      searchPlaceholder: "प्लेटफ़ॉर्म या विवरण खोजें...",
      filterAll: "सभी",
      filterCredit: "कमाई",
      filterDebit: "खर्च",
      colDate: "तारीख",
      colDesc: "विवरण",
      colPlatform: "प्लेटफ़ॉर्म",
      colCategory: "श्रेणी",
      colAmount: "राशि",
      noMatchTxns: "इस फ़िल्टर के लिए कोई लेन-देन नहीं मिला।",
    },
    landing: {
      navProduct: "उत्पाद",
      navCapabilities: "सुविधाएँ",
      navIntelligence: "इंटेलिजेंस",
      navHowItWorks: "कैसे काम करता है",
      signIn: "साइन इन",
      launchDemo: "डेमो देखें",
      signInMobile: "साइन इन / वर्कर बदलें",
      heroKicker: "भारत के डिलीवरी, कैब और लॉजिस्टिक्स साथियों के लिए निर्मित",
      heroHeadline: "आपकी मेहनत एक मज़बूत वित्तीय भविष्य की हक़दार है।",
      heroCopy:
        "आपकी कमाई को समझने, बचत बढ़ाने, अनिश्चित दिनों को संभालने और आपके परिवार की सुरक्षा के लिए एक स्मार्ट वित्तीय साथी।",
      heroPrimaryCta: "डेमो देखें",
      heroSecondaryCta: "कामसाथी को जानें",
      stat1Label: "पारदर्शी कामस्कोर",
      stat2Value: "7-दिन",
      stat2Label: "कैश-फ़्लो रडार",
      stat3Label: "आवाज़ और चैट AI",
      probKicker: "असली चुनौती",
      probTitle: "पारंपरिक फाइनेंस तय मासिक वेतन मानता है। गिग काम ऐसे नहीं चलता।",
      probCopy:
        "जब कमाई वीकेंड सर्ज और मानसून की सुस्ती के बीच ऊपर-नीचे होती है, तो ईंधन का बढ़ा खर्च या एक छुट्टी भी किराये और EMI का गणित बिगाड़ सकती है।",
      problems: [
        {
          stat: "±38% साप्ताहिक उतार-चढ़ाव",
          title: "अस्थिर दैनिक कमाई",
          desc: "मानसून, कम डिमांड या थकान से कमाई में 35–45% का बदलाव आता है जिसे आम बजट नहीं समझते।",
        },
        {
          stat: "42% तक ईंधन और रखरखाव",
          title: "छिपा हुआ कामकाजी खर्च",
          desc: "पेट्रोल, EV चार्जिंग, चाय-नाश्ता और टायर-सर्विसिंग कमाई का बड़ा हिस्सा चुपचाप खर्च कर देते हैं।",
        },
        {
          stat: "कोई सैलरी स्लिप नहीं",
          title: "लोन और स्कोरिंग में बाधा",
          desc: "नियमित काम करने के बाद भी सैलरी स्लिप न होने से डिलीवरी और कैब साथियों को भरोसा साबित करने में दिक्कत होती है।",
        },
        {
          stat: "1 झटका = कर्ज का दबाव",
          title: "कमज़ोर आपातकालीन फंड",
          desc: "5 दिन की बीमारी या बाइक खराब होने पर बिना बैकअप के महंगे ब्याज वाला कर्ज लेना पड़ जाता है।",
        },
      ],
      solKicker: "शिफ्ट की हकीकत पर आधारित",
      solTitle: "अनिश्चित कमाई के लिए बनाया गया एक स्मार्ट सिस्टम।",
      solutions: [
        {
          title: "पेआउट स्टेटमेंट पार्सर",
          desc: "CSV, XLSX या PDF स्टेटमेंट अपलोड करें। कमाई, ईंधन व EMI अपने आप छँटते हैं और डुप्लीकेट रुकते हैं।",
          route: "statements",
        },
        {
          title: "7-दिन कैश-फ़्लो रडार",
          desc: "काम के दिनों, डिमांड में गिरावट और आगामी किराये/EMI का पहले से सटीक अनुमान लगाता है।",
          route: "forecast",
        },
        {
          title: "स्मार्ट बचत वॉल्ट",
          desc: "सुस्त दिनों में दबाव डाले बिना वीकेंड की ज़्यादा कमाई से अपने आप थोड़ी ज़्यादा बचत जोड़ता है।",
          route: "savings",
        },
        {
          title: "आपातकालीन सिम्युलेटर",
          desc: "3 से 15 दिन काम बंद रहने या वाहन मरम्मत का असर जांचें और तुरंत रिकवरी प्लान पाएँ।",
          route: "emergency",
        },
      ],
      openModule: "खोलें",
      sandboxKicker: "लाइव वर्कर इंटेलिजेंस",
      sandboxTitle: "तीन गिग वर्कर प्रोफ़ाइल्स को रियल टाइम में बदलकर देखें।",
      openWorkspacePrefix: "",
      openWorkspaceSuffix: " का डैशबोर्ड खोलें",
      synthetic90Tag: "90-दिन सिंथेटिक प्रोफ़ाइल",
      metricsLabels: [
        "30 दिन कमाई",
        "30 दिन खर्च",
        "शुद्ध बचत",
        "आज खर्च योग्य",
        "आपातकालीन बैकअप",
        "कामस्कोर",
      ],
      daysSuffix: "दिन",
      kaamScoreMethodNote:
        "100% स्पष्ट फॉर्मूले पर आधारित वेलनेस इंडिकेटर—यह CIBIL क्रेडिट स्कोर नहीं है।",
      kaamScoreHeading: "कामस्कोर का पारदर्शी विश्लेषण",
      fivePillarsLabel: "5 मुख्य आधार",
      savingsKicker: "स्मार्ट बचत वॉल्ट",
      slowWeekday: "सुस्त दिन",
      weekendSurge: "वीकेंड पीक",
      savingsTitle: "अच्छी कमाई वाले दिन ज़्यादा बचाएँ, सुस्त दिन हल्के रहें।",
      safetyVaultLabel: "आपातकालीन सुरक्षा वॉल्ट",
      recommendedShiftSave: "सुझाई गई शिफ्ट बचत",
      perShift: "/ शिफ्ट",
      loanKicker: "जिम्मेदार लोन स्ट्रेस-टेस्ट",
      estEmiMo: "अनुमानित EMI / माह",
      gigDtiLabel: "82% सुरक्षित आय भार",
      verdictLabel: "निष्कर्ष",
      verdictComfortable: "सुरक्षित",
      verdictCaution: "सावधानी",
      verdictStretch: "अधिक भार",
      aiKicker: "बहुभाषी आवाज़ और चैट AI",
      aiTitle: "अपनी मातृभाषा में वित्तीय सवाल पूछें।",
      aiDemoQuestion: "मेरी EMI पर असर डाले बिना आज मैं कितना खर्च कर सकता हूँ?",
      aiDemoAnswerPrefix: "आने वाले 7 दिनों की EMI और किराये की राशि अलग रखने के बाद, आज आपकी सुरक्षित खर्च सीमा",
      aiDemoAnswerSuffix: " है।",
      protectionKicker: "ऑन-रोड सुरक्षा और बीमा जांच",
      protectionPoints: [
        "अस्पताल भर्ती पर दैनिक आय सुरक्षा तुलना",
        "ऑन-शिफ्ट दुर्घटना सुरक्षा जानकारी",
        "साफ़ शर्तें और वेटिंग पीरियड विवरण",
        "आपकी वास्तविक मासिक बचत के अनुसार सुझाव",
      ],
      howKicker: "तीन मिनट में शुरुआत",
      howTitle: "बिखरे पेआउट से साप्ताहिक सुरक्षा कवच तक।",
      steps: [
        {
          step: "01. चुनें या जुड़ें",
          title: "डेमो प्रोफ़ाइल चुनें या अपनी जानकारी भरें",
          desc: "राहुल, अमित या प्रिया से शुरू करें—या 60 सेकंड में अपना शहर, काम, प्लेटफ़ॉर्म और भाषा दर्ज करें।",
        },
        {
          step: "02. पेआउट अपलोड",
          title: "CSV, XLSX या PDF स्टेटमेंट डालें",
          desc: "डुप्लीकेट जांच और आसान सुधार विकल्प के साथ शिफ्ट कमाई, ईंधन और EMI अपने आप दर्ज करें।",
        },
        {
          step: "03. सुरक्षित निर्णय",
          title: "किराया बचाएँ, बचत बढ़ाएँ और स्कोर सुधारें",
          desc: "रोज़ाना खर्च सीमा देखें, अगले हफ्ते का अनुमान लगाएँ और हिंदी, मराठी या अंग्रेज़ी में सलाह लें।",
        },
      ],
      trustItems: [
        {
          title: "स्पष्ट और पारदर्शी गणित",
          desc: "कामस्कोर के अंक, सुरक्षित खर्च सीमा और EMI अनुपात स्पष्ट सूत्रों से निकाले जाते हैं जिन्हें आप जांच सकते हैं।",
        },
        {
          title: "स्पष्ट नियामक अंतर",
          desc: "कामस्कोर व्यक्तिगत वित्तीय सेहत का पैमाना है, क्रेडिट ब्यूरो स्कोर नहीं। लोन और बीमा के आंकड़े केवल अभ्यास हेतु हैं।",
        },
        {
          title: "डेटा पर पूरा नियंत्रण",
          desc: "अपलोड स्टेटमेंट आपके सेशन में सुरक्षित रहते हैं और आप एक क्लिक में डेमो डेटा रीसेट कर सकते हैं।",
        },
      ],
      faqKicker: "सवाल और स्पष्टता",
      faqTitle: "अक्सर पूछे जाने वाले सवाल",
      faqs: [
        {
          q: "क्या कामस्कोर कोई CIBIL या क्रेडिट ब्यूरो स्कोर है?",
          a: "नहीं। कामस्कोर (0–1000) कमाई की नियमितता, खर्च प्रबंधन, बचत की आदत, आपातकालीन फंड और कर्ज भार पर आधारित एक पारदर्शी वेलनेस स्कोर है।",
        },
        {
          q: "मैं कौन-कौन से स्टेटमेंट अपलोड कर सकता हूँ?",
          a: "आप डिलीवरी, कैब या लॉजिस्टिक्स ऐप्स से CSV, XLSX और PDF स्टेटमेंट अपलोड कर सकते हैं। यह तारीख, राशि व श्रेणी निकालकर डुप्लीकेट रोकता है।",
        },
        {
          q: "AI सहायक किन भाषाओं में उपलब्ध है?",
          a: "कामसाथी पूरी तरह से अंग्रेज़ी, हिंदी और मराठी में उपलब्ध है—जिसमें डैशबोर्ड, वॉइस इनपुट और बोलकर सुनने की सुविधा शामिल है।",
        },
        {
          q: "क्या डेमो प्रोफ़ाइल असली लोगों के हैं?",
          a: "नहीं। राहुल वर्मा (मुंबई), अमित कुलकर्णी (पुणे) और प्रिया नायर (बेंगलुरु) 90 दिनों के सिंथेटिक डेमो डेटासेट हैं।",
        },
        {
          q: "क्या कामसाथी कोई आधिकारिक Paytm बैंकिंग या बीमा उत्पाद है?",
          a: "नहीं। यह गिग वर्कर्स के लिए बनाया गया एक स्वतंत्र फिनटेक प्रोटोटाइप है। सभी लोन और बीमा आंकड़े केवल उदाहरण सिमुलेशन हैं।",
        },
      ],
      ctaKicker: "अभी शुरू करें",
      ctaTitle: "देखें कि अनिश्चित कमाई को संभालना कितना आसान हो सकता है।",
      ctaCopy:
        "90-दिन के गिग डेटा के साथ लाइव डेमो आज़माएँ या एक मिनट से कम समय में अपनी प्रोफ़ाइल बनाएँ।",
      ctaPrimary: "लाइव डैशबोर्ड खोलें",
      ctaSecondary: "नई वर्कर प्रोफ़ाइल बनाएँ",
      footerDesc:
        "भारत के डिलीवरी पार्टनर्स, कैब ड्राइवरों, लॉजिस्टिक्स साथियों और फ्रीलांसरों के लिए बनाया गया AI वित्तीय साथी।",
      footerPlatform: "प्लेटफ़ॉर्म",
      footerTransparency: "पारदर्शिता सूचना",
      footerNotice:
        "डेमो प्रोफ़ाइल्स में सिंथेटिक 90-दिन का डेटा है। कामस्कोर नॉन-ब्यूरो वेलनेस इंडिकेटर है। लोन और बीमा आंकड़े केवल शैक्षणिक सिमुलेशन हैं और किसी आधिकारिक Paytm वित्तीय उत्पाद का प्रतिनिधित्व नहीं करते।",
      footerLangLabel: "भाषा:",
      footerEngineBadge: "पारदर्शी कैश-फ़्लो इंजन",
      modalTitle: "वर्कर वर्कस्पेस में साइन इन करें",
      modalSubtitle: "कोई डेमो वर्कर प्रोफ़ाइल चुनें या अपनी नई प्रोफ़ाइल बनाएँ।",
      modalCreateBtn: "अपनी नई प्रोफ़ाइल बनाएँ",
    },
    modules: {
      kaamscoreTitle: "कामस्कोर वित्तीय सेहत सूचकांक",
      kaamscoreSub:
        "अनिश्चित गिग कमाई के लिए 0–1000 का पारदर्शी वेलनेस स्कोर—यह क्रेडिट ब्यूरो स्कोर नहीं है।",
      kaamscoreUploadBtn: "और स्टेटमेंट अपलोड करें",
      insufficientTitle: "सटीक कामस्कोर के लिए पर्याप्त इतिहास नहीं",
      outOf1000: "1000 में से",
      formulaTitle: "स्कोर फॉर्मूला विवरण (100% पारदर्शी)",
      strengthsTitle: "आपके मज़बूत पक्ष",
      improveTitle: "स्कोर बढ़ाने के सुझाव",
      analyticsTitle: "वित्तीय विश्लेषण",
      analyticsSub: "आपकी शिफ्ट्स में प्लेटफ़ॉर्म हिस्सा, खर्च वितरण और बचत की प्रगति।",
      daily: "दैनिक",
      weekly: "साप्ताहिक",
      monthly: "मासिक",
      incomeVsExpenses: "कमाई बनाम खर्च",
      platformWise: "प्लेटफ़ॉर्म के अनुसार कमाई",
      expenseBreakdown: "खर्च श्रेणियों का ब्योरा",
      savingsProgression: "कुल संचयी बचत प्रगति",
      forecastTitle: "7-दिन का कैश फ़्लो अनुमान",
      forecastSub:
        "आपके दैनिक काम पैटर्न, ईंधन खर्च और तय EMI/किराये के आधार पर सटीक अनुमान।",
      scenarioTitle: "अगले हफ्ते के लिए परिदृश्य बदलें",
      plannedWorkDays: "संभावित कार्य दिवस",
      demandCondition: "डिमांड की स्थिति",
      demandSlow: "सुस्त (-20%)",
      demandNormal: "सामान्य",
      demandSurge: "तेज़ी (+20%)",
      extraExpense: "अतिरिक्त संभावित खर्च (₹)",
      expected7dEarnings: "7 दिनों की संभावित कमाई",
      expectedOutflow: "संभावित खर्च व किस्तें",
      projectedDay7: "7वें दिन संभावित बैलेंस",
      dailyBalanceChart: "अनुमानित दैनिक खाता बैलेंस",
      statementsTitle: "पेआउट स्टेटमेंट अपलोड और मैनुअल एंट्री",
      statementsSub:
        "CSV, XLSX या PDF स्टेटमेंट अपलोड करें। श्रेणी जांचें, डुप्लीकेट रोकें और डैशबोर्ड अपडेट करें।",
      sampleCsvBtn: "सैंपल CSV डाउनलोड करें",
      dropzoneTitle: "CSV, XLSX या PDF स्टेटमेंट यहाँ ड्रॉप करें",
      dropzoneSub: "प्लेटफ़ॉर्म पेआउट, UPI स्टेटमेंट और बैंक पासबुक सपोर्टेड हैं",
      chooseFileBtn: "फ़ाइल चुनें",
      manualEntryTitle: "त्वरित मैनुअल एंट्री",
      addTxnBtn: "खाते में जोड़ें",
      reviewTitle: "निकाले गए लेन-देन की जांच करें",
      confirmImportBtn: "पुष्टि करें और डैशबोर्ड अपडेट करें",
      savingsTitle: "स्मार्ट बचत लक्ष्य",
      savingsSub:
        "आपकी वास्तविक बचत क्षमता के अनुसार दैनिक और साप्ताहिक लक्ष्य—तेज़ दिनों में ज़्यादा बचत।",
      newGoalBtn: "नया बचत लक्ष्य",
      surplus30Label: "30-दिन शुद्ध बचत",
      safeCapacityLabel: "सुरक्षित मासिक बचत क्षमता",
      recommendedShiftLabel: "सुझाई गई शिफ्ट बचत",
      saveGoalBtn: "लक्ष्य सहेजें",
      cancelBtn: "रद्द करें",
      depositBtn: "लक्ष्य में जमा करें",
      goalDoneBtn: "लक्ष्य पूरा हुआ",
      loansTitle: "लोन क्षमता सिम्युलेटर",
      loansSub:
        "बाइक, EV, फ़ोन या कार्यशील लोन लेने से पहले अपनी सुरक्षित गिग कमाई पर EMI का भार जांचें।",
      loanParamsTitle: "लोन विवरण सेट करें",
      loanAmountLabel: "लोन राशि",
      interestRateLabel: "वार्षिक ब्याज दर",
      tenureLabel: "लोन अवधि",
      proposedEmiLabel: "मासिक प्रस्तावित EMI",
      totalInterestLabel: "कुल ब्याज खर्च",
      totalRepayLabel: "कुल भुगतान राशि",
      stressTableTitle: "गिग कैश-फ़्लो स्ट्रेस टेस्ट (82% सुरक्षित आय आधार)",
      insuranceTitle: "गिग वर्कर सुरक्षा और बीमा जानकारी",
      insuranceSub:
        "दुर्घटना, स्वास्थ्य और आय-सुरक्षा योजनाओं की शर्तें, वेटिंग पीरियड और क्लेम प्रक्रिया समझें।",
      illustrativeTag: "उदाहरण योजना",
      benefitsTitle: "मुख्य लाभ",
      waitingLabel: "वेटिंग पीरियड:",
      exclusionsTitle: "महत्वपूर्ण अपवाद (लेने से पहले ज़रूर पढ़ें)",
      walkthroughTitle: "इंटरैक्टिव क्लेम प्रक्रिया (सिमुलेटेड)",
      emergencyTitle: "आपातकालीन आय बाधा सिम्युलेटर",
      emergencySub:
        "बीमारी, मानसून या वाहन मरम्मत के दौरान आपका आपातकालीन फंड कितने दिन साथ देगा, जांचें।",
      scenarioLabel: "बाधा परिदृश्य",
      daysOffLabel: "काम से पूरे बंद दिन",
      recoveryDropLabel: "वापसी के बाद कमाई में गिरावट (अगले 14 दिन)",
      medicalExpLabel: "अचानक मेडिकल खर्च",
      repairExpLabel: "वाहन / फ़ोन मरम्मत खर्च",
      lostIncomeLabel: "कमाई का नुकसान",
      deficitLabel: "संभावित नकदी की कमी",
      shockAbsorbedTitle: "सुरक्षा कवच पर्याप्त है — ₹0 की कमी",
      onboardingTitle: "वर्कर प्रोफ़ाइल और कस्टम ऑनबोर्डिंग",
      onboardingSub:
        "राहुल, अमित और प्रिया के बीच स्विच करें—या अपने शहर और प्लेटफ़ॉर्म के अनुसार नई प्रोफ़ाइल बनाएँ।",
      demoPersonasTitle: "तैयार डेमो प्रोफ़ाइल्स",
      customSetupTitle: "नई गिग वर्कर प्रोफ़ाइल बनाएँ",
      nextStep: "आगे बढ़ें",
      backStep: "पीछे",
      createWorkspaceBtn: "वर्कर वर्कस्पेस बनाएँ",
    },
    assistant: {
      title: "कामसाथी बहुभाषी AI सहायक",
      subtitle: "अंग्रेज़ी, हिंदी या मराठी में लिखकर या बोलकर पूछें।",
      placeholder: "अपनी कमाई, बचत, कामस्कोर या अगले हफ्ते के बारे में पूछें...",
      send: "भेजें",
      listen: "बोलकर पूछें",
      stopListen: "रिकॉर्डिंग रोकें",
      speak: "सुनें",
      stopSpeak: "रोकें",
      clear: "चैट साफ़ करें",
      autoVoice: "ऑटो आवाज़",
      providerBtn: "प्रदाता",
      emptyGreetingPrefix: "नमस्ते",
      suggestedPrompts: [
        "मेरी EMI पर असर डाले बिना आज मैं कितना खर्च कर सकता हूँ?",
        "मेरा कामस्कोर कैसे बेहतर हो सकता है?",
        "अगर मैं अगले हफ्ते 3 दिन काम न करूँ तो क्या पैसे कम पड़ेंगे?",
        "मुझे रोज़ाना कितनी बचत करनी चाहिए?",
      ],
    },
  },
  mr: {
    tagline: "तुमचे काम. तुमचे पैसे. तुमचे सुरक्षा कवच.",
    heroHud: {
      scoreLabel: "कामस्कोर",
      scoreStatus: "स्थिर",
      runwayLabel: "सुरक्षा कवच",
      runwayValue: "४६ दिवस संरक्षण",
      runwaySub: "स्वयं-बचत ₹140/शिफ्ट",
      safeLabel: "आज खर्च योग्य",
      safeUnit: "/ दिवस",
      bottomCaption: "इंटरअ‍ॅक्टिव्ह आर्थिक बुद्धिमत्ता केंद्र",
      inspectHint: "तपासण्यासाठी पॉइंटर फिरवा",
      engineBadge: "लाइव्ह कॅश-फ्लो इंजिन",
    },
    nav: {
      dashboard: "मुख्य डॅशबोर्ड",
      statements: "पेआउट अपलोड",
      kaamscore: "कामस्कोर",
      analytics: "आर्थिक विश्लेषण",
      forecast: "७ दिवसांचा अंदाज",
      assistant: "कामसाथी AI",
      savings: "स्मार्ट बचत",
      loans: "कर्ज क्षमता तपासणी",
      insurance: "विमा संरक्षण",
      emergency: "आपत्कालीन सिम्युलेटर",
      onboarding: "प्रोफाइल सेटअप",
      mobileHome: "होम",
      mobileUpload: "अपलोड",
      mobileScore: "स्कोर",
      mobileForecast: "७-दिवस",
      mobileChat: "AI चॅट",
    },
    shell: {
      coreGroup: "मुख्य माहिती",
      safetyGroup: "सुरक्षा कवच व नियोजन",
      home: "होम",
      reset: "रीसेट",
      resetToast: "डेमो डेटा मूळ ९० दिवसांच्या स्थितीत पूर्ववत झाला.",
      switchToastPrefix: "वर्कस्पेस बदलले:",
      liveAlertsTitle: "लाइव्ह कामगार सूचना",
      switchWorkerTitle: "प्रोफाइल बदला",
      activeBadge: "सक्रिय",
      onboardNewWorker: "नवीन कामगार जोडा",
      backToLanding: "मुख्य पृष्ठावर परत जा",
      returnLanding: "लँडिंग पृष्ठावर जा",
      resetDemoState: "डेमो डेटा रीसेट करा",
      helpTitle: "कामसाथी पद्धत आणि पारदर्शकता",
      helpSubtitle: "गिग कामगारांसाठी पारदर्शक आर्थिक माहिती",
      helpSafeTitle: "आज खर्च योग्य रकमेचे सूत्र",
      helpSafeDesc:
        "सध्याच्या शिल्लक रकमेतून पुढील ७ दिवसांचे भाडे/EMI आणि १०% सुरक्षा राखीव निधी वजा केला जातो—जेणेकरून दैनंदिन खर्चाचा हप्त्यांवर परिणाम होणार नाही.",
      helpScoreTitle: "कामस्कोर विरुद्ध क्रेडिट ब्युरो",
      helpScoreDesc:
        "कामस्कोर (0–1000) उत्पन्नातील सातत्य, खर्च, बचत, आपत्कालीन निधी आणि कर्जाचा भार यावर आधारित वेलनेस स्कोर आहे. हा CIBIL क्रेडिट स्कोर नाही.",
      helpSimTitle: "प्रोटोटाइप आणि सिम्युलेशन सूचना",
      helpSimDesc:
        "राहुल, अमित आणि प्रिया ही ९० दिवसांची सिंथेटिक डेमो खाती आहेत. कर्ज व विमा आकडेवारी केवळ शैक्षणिक मार्गदर्शनासाठी आहे.",
      footerSynthetic: "सिंथेटिक ९० दिवसांचा डेटा सक्रिय",
      footerCustom: "कस्टम प्रोफाइल",
      footerDisclaimer:
        "कामस्कोर हा आर्थिक आरोग्याचा निर्देशांक आहे, CIBIL स्कोर नाही. कर्ज व विमा आकडे केवळ उदाहरणासाठी आहेत.",
    },
    dashboard: {
      welcomePrefix: "पुन्हा स्वागत आहे,",
      shortfallSummary:
        "पुढच्या आठवड्यात रोख रकमेची चणचण दिसत आहे. दैनंदिन खर्च तुमच्या सुरक्षित मर्यादेत ठेवा.",
      steadySummaryPrefix: "पुढील ७ दिवसांचा रोख प्रवाह स्थिर दिसत आहे—अंदाजे अंतिम शिल्लक",
      steadySummaryMid: "आणि या कालावधीत",
      steadySummarySuffix: "सक्रिय शिफ्ट नोंदवल्या आहेत.",
      askVoiceAi: "व्हॉइस AI ला विचारा",
      uploadPayouts: "स्टेटमेंट अपलोड करा",
      simulateNextWeek: "पुढचा आठवडा तपासा →",
      earnings: "एकूण कमाई",
      expenses: "एकूण खर्च",
      surplus: "निव्वळ शिल्लक",
      safeToSpend: "आज खर्च योग्य रक्कम",
      emergencyFund: "आपत्कालीन निधी",
      kaamScore: "कामस्कोर",
      recentTransactions: "अलीकडील व्यवहार",
      aiInsights: "कामसाथी आर्थिक सल्ला",
      syntheticBadge: "डेमो प्रोफाइल",
      protectedLabel: "आगामी भाडे व EMI साठी सुरक्षित:",
      wellnessTrajectory: "आर्थिक आरोग्य पातळी",
      voiceCoachTitle: "कामसाथी व्हॉइस कोच",
      voiceCoachSubtitle: "मराठी, हिंदी किंवा इंग्रजीत बोलून विचारा",
      shiftsSuffix: "शिफ्ट",
      daySuffix: "/दिवस",
      payoutPctSuffix: "% कमाईपैकी",
      liquidBalanceLabel: "उपलब्ध शिल्लक:",
      runwayTopUp: "दिवसांचे कवच · बचत वाढवा →",
      next7Radar: "पुढील ७ दिवसांचा कॅश रडार",
      tightDays: "ताणाचे दिवस",
      healthyRunway: "सुरक्षित स्थिती",
      confidenceLabel: "विश्वासार्हता:",
      expectedEarnings: "अपेक्षित कमाई",
      projectedDay7: "७व्या दिवशी अंदाजे शिल्लक",
      adjustWorkdays: "कामाचे दिवस व स्थिती बदला",
      chartTitle: "दैनिक कमाई विरुद्ध खर्च",
      chartSubtitlePrefix: "मागील",
      chartSubtitleMid: "दिवसांचा रोख प्रवाह —",
      deepAnalytics: "सविस्तर विश्लेषण →",
      noTxnsTitle: "या कालावधीत व्यवहार नाहीत",
      noTxnsDesc: "कृपया पेआउट स्टेटमेंट अपलोड करा किंवा कालावधी बदला.",
      priorityBadge: "प्राधान्य",
      strengthBadge: "मजबूत बाजू",
      actionBadge: "उपाय",
      deterministicLead: "तुमच्या सक्रिय खात्यावरून थेट मोजलेला आर्थिक सल्ला:",
      safeCapTitle: "दैनंदिन सुरक्षित खर्च मर्यादा",
      kaamScoreLeverTitle: "कामस्कोर वाढवण्याचा मार्ग",
      cashCushionTitle: "७ दिवसांचे रोख कवच",
      askAiBtn: "कामसाथी AI ला EN / हिंदी / मराठीत विचारा",
      quickSavingsTitle: "स्मार्ट बचत",
      quickSavingsDesc: "ध्येये व पीक-डे बचत पहा",
      quickLoansTitle: "कर्ज क्षमता तपासणी",
      quickLoansDesc: "गिग उत्पन्नावर EMI सुरक्षितता तपासा",
      quickEmergencyTitle: "आपत्कालीन सिम्युलेटर",
      quickEmergencyDesc: "सुट्टी किंवा दुरुस्तीचा परिणाम तपासा",
      searchPlaceholder: "प्लॅटफॉर्म किंवा नोंद शोधा...",
      filterAll: "सर्व",
      filterCredit: "जमा",
      filterDebit: "खर्च",
      colDate: "तारीख",
      colDesc: "तपशील",
      colPlatform: "प्लॅटफॉर्म",
      colCategory: "प्रकार",
      colAmount: "रक्कम",
      noMatchTxns: "या फिल्टरसाठी कोणताही व्यवहार सापडला नाही.",
    },
    landing: {
      navProduct: "उत्पादन",
      navCapabilities: "वैशिष्ट्ये",
      navIntelligence: "इंटेलिजन्स",
      navHowItWorks: "कसे काम करते",
      signIn: "साइन इन",
      launchDemo: "डेमो पहा",
      signInMobile: "साइन इन / प्रोफाइल बदला",
      heroKicker: "भारतातील डिलिव्हरी, कॅब आणि लॉजिस्टिक्स कामगारांसाठी निर्मित",
      heroHeadline: "तुमच्या कष्टाचे चीज करणारे भक्कम आर्थिक भविष्य.",
      heroCopy:
        "तुमची कमाई समजून घेण्यासाठी, बचत वाढवण्यासाठी, अनिश्चित दिवस सांभाळण्यासाठी आणि कुटुंबाचे संरक्षण करण्यासाठी एक स्मार्ट आर्थिक साथीदार.",
      heroPrimaryCta: "डेमो पहा",
      heroSecondaryCta: "कामसाथी जाणून घ्या",
      stat1Label: "पारदर्शक कामस्कोर",
      stat2Value: "७-दिवस",
      stat2Label: "कॅश-फ्लो रडार",
      stat3Label: "आवाज व चॅट AI",
      probKicker: "खरी समस्या",
      probTitle: "पारंपरिक फायनान्स ठराविक पगार गृहीत धरते. गिग काम तसे चालत नाही.",
      probCopy:
        "वीकेंडची जास्त कमाई आणि पावसाळ्यातील मंदी यात मोठे चढ-उतार होतात. इंधन दरवाढ किंवा एक सुट्टीसुद्धा भाडे व EMI चे गणित बिघडवू शकते.",
      problems: [
        {
          stat: "±३८% साप्ताहिक चढ-उतार",
          title: "अस्थिर दैनिक कमाई",
          desc: "पावसाळा, कमी ऑर्डर्स किंवा थकव्यामुळे कमाईत ३५–४५% फरक पडतो, जो साधे बजेट समजत नाही.",
        },
        {
          stat: "४२% पर्यंत इंधन व देखभाल",
          title: "अदृश्य कामकाज खर्च",
          desc: "पेट्रोल, EV चार्जिंग, चहा-नाश्ता आणि टायर दुरुस्तीत कमाईचा मोठा भाग खर्च होतो.",
        },
        {
          stat: "पगार स्लिप नाही",
          title: "कर्ज व स्कोरिंगमधील अडथळे",
          desc: "सातत्यपूर्ण काम करूनही पगार पावती नसल्याने विश्वासार्हता सिद्ध करणे कठीण जाते.",
        },
        {
          stat: "१ संकट = कर्जाचा डोंगर",
          title: "तोकडे आपत्कालीन कवच",
          desc: "५ दिवसांचा आजार किंवा गाडी बिघडल्यास बचत नसल्याने महागडे कर्ज घ्यावे लागते.",
        },
      ],
      solKicker: "शिफ्टच्या वास्तवावर आधारित",
      solTitle: "अनिश्चित उत्पन्नासाठी बनवलेली एक स्मार्ट प्रणाली.",
      solutions: [
        {
          title: "पेआउट स्टेटमेंट पार्सर",
          desc: "CSV, XLSX किंवा PDF स्टेटमेंट अपलोड करा. कमाई, इंधन व EMI आपोआप वेगळे होतात आणि डुप्लिकेट टळतात.",
          route: "statements",
        },
        {
          title: "७-दिवस कॅश-फ्लो रडार",
          desc: "कामाचे दिवस, मागणीतील घट आणि आगामी भाडे/EMI चा आधीच अचूक अंदाज देते.",
          route: "forecast",
        },
        {
          title: "स्मार्ट बचत व्हॉल्ट",
          desc: "कमी कमाईच्या दिवसांत ताण न देता वीकेंडच्या जास्त कमाईतून आपोआप थोडी जास्त बचत करते.",
          route: "savings",
        },
        {
          title: "आपत्कालीन सिम्युलेटर",
          desc: "३ ते १५ दिवस काम बंद राहिल्यास किंवा गाडी दुरुस्तीचा परिणाम तपासून पुनर्प्राप्ती योजना मिळवा.",
          route: "emergency",
        },
      ],
      openModule: "उघडा",
      sandboxKicker: "लाइव्ह कामगार माहिती",
      sandboxTitle: "तीन गिग कामगारांची खाती थेट बदलून पहा.",
      openWorkspacePrefix: "",
      openWorkspaceSuffix: " चे वर्कस्पेस उघडा",
      synthetic90Tag: "९० दिवसांचे सिंथेटिक प्रोफाइल",
      metricsLabels: [
        "३० दिवस कमाई",
        "३० दिवस खर्च",
        "निव्वळ शिल्लक",
        "आज खर्च योग्य",
        "आपत्कालीन कवच",
        "कामस्कोर",
      ],
      daysSuffix: "दिवस",
      kaamScoreMethodNote:
        "१००% स्पष्ट सूत्रावर आधारित आर्थिक आरोग्य निर्देशांक—हा CIBIL क्रेडिट स्कोर नाही.",
      kaamScoreHeading: "कामस्कोरचे पारदर्शक विश्लेषण",
      fivePillarsLabel: "५ मुख्य घटक",
      savingsKicker: "स्मार्ट बचत व्हॉल्ट",
      slowWeekday: "मंद दिवस",
      weekendSurge: "वीकेंड तेजी",
      savingsTitle: "जास्त कमाईच्या दिवशी अधिक बचत, मंद दिवशी सहज श्वास.",
      safetyVaultLabel: "आपत्कालीन सुरक्षा निधी",
      recommendedShiftSave: "सुचवलेली शिफ्ट बचत",
      perShift: "/ शिफ्ट",
      loanKicker: "जबाबदार कर्ज तपासणी",
      estEmiMo: "अंदाजे EMI / महिना",
      gigDtiLabel: "८२% सुरक्षित उत्पन्न भार",
      verdictLabel: "निष्कर्ष",
      verdictComfortable: "सोयीस्कर",
      verdictCaution: "सावधगिरी",
      verdictStretch: "अधिक भार",
      aiKicker: "बहुभाषिक व्हॉइस आणि चॅट AI",
      aiTitle: "तुमच्या स्वतःच्या भाषेत आर्थिक प्रश्न विचारा.",
      aiDemoQuestion: "माझ्या EMI वर परिणाम न होता आज मी किती खर्च करू शकतो?",
      aiDemoAnswerPrefix: "पुढील ७ दिवसांच्या EMI आणि भाड्याची तरतूद बाजूला ठेवल्यानंतर, आज तुमची सुरक्षित खर्च मर्यादा",
      aiDemoAnswerSuffix: " आहे.",
      protectionKicker: "ऑन-रोड विमा तपासणी",
      protectionPoints: [
        "रुग्णालय भरतीवर दैनिक उत्पन्न नुकसान तुलना",
        "ऑन-शिफ्ट अपघात विमा मार्गदर्शन",
        "स्पष्ट अटी आणि प्रतीक्षा कालावधी माहिती",
        "तुमच्या खऱ्या मासिक शिल्लकेनुसार निवड",
      ],
      howKicker: "तीन मिनिटांत सुरुवात",
      howTitle: "विखुरलेल्या पेआउटमधून साप्ताहिक सुरक्षा कवच.",
      steps: [
        {
          step: "०१. निवडा किंवा जोडा",
          title: "डेमो कामगार निवडा किंवा तुमची माहिती भरा",
          desc: "राहुल, अमित किंवा प्रियापासून सुरुवात करा—किंवा ६० सेकंदांत तुमचे शहर, काम आणि भाषा भरा.",
        },
        {
          step: "०२. पेआउट अपलोड",
          title: "CSV, XLSX किंवा PDF स्टेटमेंट टाका",
          desc: "डुप्लिकेट तपासणी आणि सोप्या दुरुस्तीसह शिफ्ट कमाई, इंधन व EMI आपोआप नोंदवा.",
        },
        {
          step: "०३. आत्मविश्वासाने नियोजन",
          title: "भाडे सुरक्षित करा, बचत व स्कोर वाढवा",
          desc: "दररोज खर्च मर्यादा पहा, पुढच्या आठवड्याचा अंदाज घ्या आणि मराठी, हिंदी किंवा इंग्रजीत विचारा.",
        },
      ],
      trustItems: [
        {
          title: "स्पष्ट आणि तपासता येण्याजोगे गणित",
          desc: "कामस्कोर, सुरक्षित खर्च मर्यादा आणि EMI प्रमाण स्पष्ट सूत्रांनी मोजले जातात.",
        },
        {
          title: "प्रामाणिक नियामक फरक",
          desc: "कामस्कोर हा वैयक्तिक आर्थिक आरोग्य निर्देशांक आहे, क्रेडिट ब्युरो स्कोर नाही. कर्ज व विमा आकडे केवळ सरावासाठी आहेत.",
        },
        {
          title: "सत्रावर पूर्ण नियंत्रण",
          desc: "अपलोड केलेली स्टेटमेंट्स तुमच्या सत्रात राहतात आणि तुम्ही एका क्लिकवर डेमो डेटा रीसेट करू शकता.",
        },
      ],
      faqKicker: "प्रश्न आणि स्पष्टता",
      faqTitle: "नेहमी विचारले जाणारे प्रश्न",
      faqs: [
        {
          q: "कामस्कोर हा CIBIL किंवा क्रेडिट ब्युरो स्कोर आहे का?",
          a: "नाही. कामस्कोर (0–1000) उत्पन्नातील सातत्य, खर्च व्यवस्थापन, बचत, आपत्कालीन निधी आणि कर्जाचा भार यावर आधारित पारदर्शक वेलनेस स्कोर आहे.",
        },
        {
          q: "मी कोणती पेआउट स्टेटमेंट्स अपलोड करू शकतो?",
          a: "तुम्ही डिलिव्हरी, कॅब किंवा लॉजिस्टिक्स अ‍ॅप्सवरून CSV, XLSX आणि PDF स्टेटमेंट अपलोड करू शकता. हे डुप्लिकेट नोंदी रोखते.",
        },
        {
          q: "AI मदतनीस कोणत्या भाषांमध्ये उपलब्ध आहे?",
          a: "कामसाथी पूर्णपणे इंग्रजी, हिंदी आणि मराठीत उपलब्ध आहे—ज्यामध्ये व्हॉइस इनपुट आणि ऐकण्याची सोय देखील आहे.",
        },
        {
          q: "डेमो कामगार प्रोफाइल्स खऱ्या व्यक्तींच्या आहेत का?",
          a: "नाही. राहुल वर्मा (मुंबई), अमित कुलकर्णी (पुणे) आणि प्रिया नायर (बेंगळुरू) ही ९० दिवसांची सिंथेटिक डेमो खाती आहेत.",
        },
        {
          q: "कामसाथी हे अधिकृत Paytm बँकिंग किंवा विमा उत्पादन आहे का?",
          a: "नाही. कामसाथी हे गिग कामगारांसाठी बनवलेले स्वतंत्र फिनटेक प्रोटोटाइप आहे. सर्व कर्ज व विमा आकडे केवळ उदाहरणासाठी आहेत.",
        },
      ],
      ctaKicker: "सुरुवात करा",
      ctaTitle: "अनिश्चित उत्पन्न किती नियोजित वाटू शकते ते पहा.",
      ctaCopy:
        "९० दिवसांच्या गिग डेटासह लाइव्ह डेमो पहा किंवा एका मिनिटापेक्षा कमी वेळेत तुमचे प्रोफाइल तयार करा.",
      ctaPrimary: "लाइव्ह डॅशबोर्ड उघडा",
      ctaSecondary: "नवीन प्रोफाइल तयार करा",
      footerDesc:
        "भारतातील डिलिव्हरी पार्टनर्स, कॅब ड्रायव्हर्स, लॉजिस्टिक्स कामगार आणि फ्रीलान्सर्ससाठी बनवलेला AI आर्थिक साथीदार.",
      footerPlatform: "प्लॅटफॉर्म",
      footerTransparency: "पारदर्शकता सूचना",
      footerNotice:
        "डेमो प्रोफाइल्समध्ये ९० दिवसांचा सिंथेटिक डेटा आहे. कामस्कोर हा नॉन-ब्युरो वेलनेस स्कोर आहे. कर्ज व विमा आकडे केवळ शैक्षणिक सिम्युलेशन आहेत आणि अधिकृत Paytm आर्थिक उत्पादनाचे प्रतिनिधित्व करत नाहीत.",
      footerLangLabel: "भाषा:",
      footerEngineBadge: "पारदर्शक कॅश-फ्लो इंजिन",
      modalTitle: "वर्कस्पेसमध्ये साइन इन करा",
      modalSubtitle: "डेमो कामगार प्रोफाइल निवडा किंवा तुमचे स्वतःचे प्रोफाइल तयार करा.",
      modalCreateBtn: "नवीन कामगार प्रोफाइल तयार करा",
    },
    modules: {
      kaamscoreTitle: "कामस्कोर आर्थिक आरोग्य निर्देशांक",
      kaamscoreSub:
        "अनिश्चित गिग उत्पन्नासाठी ०–१००० मधील पारदर्शक वेलनेस स्कोर—हा क्रेडिट ब्युरो स्कोर नाही.",
      kaamscoreUploadBtn: "अधिक पेआउट अपलोड करा",
      insufficientTitle: "विश्वसनीय कामस्कोरसाठी पुरेसा इतिहास नाही",
      outOf1000: "१००० पैकी",
      formulaTitle: "स्कोर सूत्र तपशील (१००% पारदर्शक)",
      strengthsTitle: "तुमची मजबूत बाजू",
      improveTitle: "स्कोर कसा वाढवायचा",
      analyticsTitle: "आर्थिक विश्लेषण",
      analyticsSub: "तुमच्या शिफ्ट्समधील प्लॅटफॉर्म वाटा, खर्चाचा प्रवाह आणि बचत प्रगती.",
      daily: "दैनिक",
      weekly: "साप्ताहिक",
      monthly: "मासिक",
      incomeVsExpenses: "कमाई विरुद्ध खर्च",
      platformWise: "प्लॅटफॉर्मनुसार कमाई",
      expenseBreakdown: "खर्च प्रकारानुसार विभागणी",
      savingsProgression: "एकूण संचयी बचत प्रगती",
      forecastTitle: "७ दिवसांचा रोख प्रवाह अंदाज",
      forecastSub:
        "तुमच्या दैनंदिन कामाचा वेग, इंधन खर्च आणि आगामी EMI/भाड्यावर आधारित अचूक अंदाज.",
      scenarioTitle: "पुढील आठवड्यातील परिस्थिती बदला",
      plannedWorkDays: "नियोजित कामाचे दिवस",
      demandCondition: "मागणीची स्थिती",
      demandSlow: "मंद (-२०%)",
      demandNormal: "सामान्य",
      demandSurge: "तेजी (+२०%)",
      extraExpense: "अतिरिक्त नियोजित खर्च (₹)",
      expected7dEarnings: "७ दिवसांची अपेक्षित कमाई",
      expectedOutflow: "अपेक्षित खर्च व हप्ते",
      projectedDay7: "७व्या दिवशी अंदाजे शिल्लक",
      dailyBalanceChart: "अंदाजित दैनिक खाते शिल्लक",
      statementsTitle: "पेआउट स्टेटमेंट अपलोड आणि मॅन्युअल नोंद",
      statementsSub:
        "CSV, XLSX किंवा PDF स्टेटमेंट अपलोड करा. व्यवहार तपासा, डुप्लिकेट टाळा आणि डॅशबोर्ड अपडेट करा.",
      sampleCsvBtn: "नमुना CSV डाउनलोड करा",
      dropzoneTitle: "CSV, XLSX किंवा PDF स्टेटमेंट येथे ड्रॉप करा",
      dropzoneSub: "प्लॅटफॉर्म पेआउट, UPI स्टेटमेंट आणि बँक पासबुक सपोर्टेड आहेत",
      chooseFileBtn: "फाइल निवडा",
      manualEntryTitle: "जलद मॅन्युअल नोंद",
      addTxnBtn: "खात्यात जोडा",
      reviewTitle: "काढलेल्या व्यवहारांची तपासणी करा",
      confirmImportBtn: "निश्चित करा आणि डॅशबोर्ड अपडेट करा",
      savingsTitle: "स्मार्ट बचत ध्येये",
      savingsSub:
        "तुमच्या प्रत्यक्ष शिल्लकेनुसार दैनिक व साप्ताहिक बचत उद्दिष्टे—जास्त कमाईच्या दिवशी अधिक बचत.",
      newGoalBtn: "नवीन बचत ध्येय",
      surplus30Label: "३० दिवसांची निव्वळ शिल्लक",
      safeCapacityLabel: "सुरक्षित मासिक बचत क्षमता",
      recommendedShiftLabel: "सुचवलेली शिफ्ट बचत",
      saveGoalBtn: "ध्येय जतन करा",
      cancelBtn: "रद्द करा",
      depositBtn: "ध्येयात जमा करा",
      goalDoneBtn: "ध्येय पूर्ण झाले",
      loansTitle: "कर्ज क्षमता सिम्युलेटर",
      loansSub:
        "दुचाकी, EV, फोन किंवा व्यवसायासाठी कर्ज घेण्यापूर्वी तुमच्या गिग उत्पन्नावर EMI चा भार तपासा.",
      loanParamsTitle: "कर्जाचा तपशील",
      loanAmountLabel: "कर्ज रक्कम",
      interestRateLabel: "वार्षिक व्याजदर",
      tenureLabel: "परतफेड कालावधी",
      proposedEmiLabel: "अंदाजे मासिक EMI",
      totalInterestLabel: "एकूण व्याज खर्च",
      totalRepayLabel: "एकूण परतफेड रक्कम",
      stressTableTitle: "गिग कॅश-फ्लो स्ट्रेस टेस्ट (८२% सुरक्षित उत्पन्न आधार)",
      insuranceTitle: "गिग कामगार संरक्षण व विमा माहिती",
      insuranceSub:
        "अपघात, आरोग्य आणि उत्पन्न-संरक्षण योजना, प्रतीक्षा कालावधी आणि क्लेम प्रक्रिया समजून घ्या.",
      illustrativeTag: "उदाहरण योजना",
      benefitsTitle: "मुख्य फायदे",
      waitingLabel: "प्रतीक्षा कालावधी:",
      exclusionsTitle: "महत्त्वाच्या अटी (खरेदीपूर्वी नक्की वाचा)",
      walkthroughTitle: "इंटरअ‍ॅक्टिव्ह क्लेम प्रक्रिया (सिम्युलेटेड)",
      emergencyTitle: "आपत्कालीन उत्पन्न खंड सिम्युलेटर",
      emergencySub:
        "आजारपण, पावसाळा किंवा गाडी दुरुस्तीदरम्यान तुमचा आपत्कालीन निधी किती दिवस पुरेल ते तपासा.",
      scenarioLabel: "आपत्कालीन परिस्थिती",
      daysOffLabel: "काम पूर्णपणे बंद असलेले दिवस",
      recoveryDropLabel: "पुढील १४ दिवसांत उत्पन्नातील घट",
      medicalExpLabel: "अचानक वैद्यकीय खर्च",
      repairExpLabel: "वाहन / फोन दुरुस्ती खर्च",
      lostIncomeLabel: "बुडालेले गिग उत्पन्न",
      deficitLabel: "अंदाजित रोख तूट",
      shockAbsorbedTitle: "सुरक्षा कवच पुरेसे आहे — ₹0 तूट",
      onboardingTitle: "कामगार प्रोफाइल्स आणि कस्टम सेटअप",
      onboardingSub:
        "राहुल, अमित आणि प्रिया यांच्यात त्वरित बदला—किंवा तुमच्या शहरानुसार नवीन प्रोफाइल बनवा.",
      demoPersonasTitle: "तयार डेमो प्रोफाइल्स",
      customSetupTitle: "नवीन गिग कामगार प्रोफाइल तयार करा",
      nextStep: "पुढे",
      backStep: "मागे",
      createWorkspaceBtn: "वर्कस्पेस तयार करा",
    },
    assistant: {
      title: "कामसाथी बहुभाषिक AI मदतनीस",
      subtitle: "इंग्रजी, हिंदी किंवा मराठीत टाइप करून किंवा बोलून विचारा.",
      placeholder: "तुमची कमाई, बचत, कामस्कोर किंवा पुढच्या आठवड्याबद्दल विचारा...",
      send: "पाठवा",
      listen: "बोलून विचारा",
      stopListen: "थांबवा",
      speak: "ऐका",
      stopSpeak: "थांबवा",
      clear: "चॅट साफ करा",
      autoVoice: "ऑटो आवाज",
      providerBtn: "प्रदाता",
      emptyGreetingPrefix: "नमस्कार",
      suggestedPrompts: [
        "माझ्या EMI वर परिणाम न होता आज मी किती खर्च करू शकतो?",
        "माझा कामस्कोर ५० गुणांनी कसा वाढवता येईल?",
        "मी पुढच्या आठवड्यात ३ दिवस सुट्टी घेतली तर पैशांची तूट येईल का?",
        "आपत्कालीन निधीसाठी मी दररोज किती बचत करावी?",
      ],
    },
  },
};
