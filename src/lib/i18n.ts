import type { Language, TransactionCategory } from "../types/finance";

export const CATEGORY_LABELS: Record<TransactionCategory, string> = {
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
};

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

interface UiStrings {
  tagline: string;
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
  };
  dashboard: {
    earnings: string;
    expenses: string;
    surplus: string;
    safeToSpend: string;
    emergencyFund: string;
    kaamScore: string;
    recentTransactions: string;
    aiInsights: string;
    syntheticBadge: string;
  };
  assistant: {
    title: string;
    subtitle: string;
    placeholder: string;
    send: string;
    listen: string;
    stopListen: string;
    speak: string;
    clear: string;
    suggestedPrompts: string[];
  };
}

export const UI_COPY: Record<Language, UiStrings> = {
  en: {
    tagline: "Your Work. Your Money. Your Safety Net.",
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
    },
    dashboard: {
      earnings: "Total Earnings",
      expenses: "Total Expenses",
      surplus: "Net Surplus",
      safeToSpend: "Safe-to-Spend",
      emergencyFund: "Emergency Buffer",
      kaamScore: "KaamScore",
      recentTransactions: "Recent Ledger",
      aiInsights: "KaamSaathi Financial Insights",
      syntheticBadge: "Synthetic Demo Profile",
    },
    assistant: {
      title: "KaamSaathi Multilingual AI",
      subtitle: "Ask in English, Hindi, or Marathi using text or voice.",
      placeholder: "Ask about your earnings, safe-to-spend, KaamScore, or next week...",
      send: "Send",
      listen: "Voice Input",
      stopListen: "Stop Listening",
      speak: "Read Aloud",
      clear: "Clear Chat",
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
    nav: {
      dashboard: "मुख्य डैशबोर्ड",
      statements: "स्टेटमेंट अपलोड",
      kaamscore: "कामस्कोर (KaamScore)",
      analytics: "विश्लेषण",
      forecast: "7-दिन का अनुमान",
      assistant: "कामसाथी AI",
      savings: "बचत लक्ष्य",
      loans: "लोन क्षमता जांच",
      insurance: "सुरक्षा और बीमा",
      emergency: "आपातकालीन सिम्युलेटर",
      onboarding: "प्रोफ़ाइल सेटअप",
    },
    dashboard: {
      earnings: "कुल कमाई",
      expenses: "कुल खर्च",
      surplus: "शुद्ध बचत",
      safeToSpend: "आज खर्च योग्य राशि",
      emergencyFund: "आपातकालीन फंड",
      kaamScore: "कामस्कोर",
      recentTransactions: "हाल के लेन-देन",
      aiInsights: "कामसाथी वित्तीय सलाह",
      syntheticBadge: "डेमो प्रोफ़ाइल (सिंथेटिक डेटा)",
    },
    assistant: {
      title: "कामसाथी बहुभाषी AI सहायक",
      subtitle: "अंग्रेज़ी, हिंदी या मराठी में लिखकर या बोलकर पूछें।",
      placeholder: "अपनी कमाई, बचत, कामस्कोर या अगले हफ्ते के बारे में पूछें...",
      send: "भेजें",
      listen: "बोलकर पूछें",
      stopListen: "रिकॉर्डिंग रोकें",
      speak: "सुनें",
      clear: "चैट साफ़ करें",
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
    nav: {
      dashboard: "मुख्य डॅशबोर्ड",
      statements: "पेआउट अपलोड",
      kaamscore: "कामस्कोर (KaamScore)",
      analytics: "आर्थिक विश्लेषण",
      forecast: "७ दिवसांचा अंदाज",
      assistant: "कामसाथी AI",
      savings: "स्मार्ट बचत",
      loans: "कर्ज क्षमता तपासणी",
      insurance: "विमा संरक्षण",
      emergency: "आपत्कालीन सिम्युलेटर",
      onboarding: "प्रोफाइल सेटअप",
    },
    dashboard: {
      earnings: "एकूण कमाई",
      expenses: "एकूण खर्च",
      surplus: "निव्वळ शिल्लक",
      safeToSpend: "आज खर्च करण्यायोग्य रक्कम",
      emergencyFund: "आपत्कालीन निधी",
      kaamScore: "कामस्कोर",
      recentTransactions: "अलीकडील व्यवहार",
      aiInsights: "कामसाथी आर्थिक सल्ला",
      syntheticBadge: "डेमो प्रोफाइल (सिंथेटिक डेटा)",
    },
    assistant: {
      title: "कामसाथी बहुभाषिक AI मदतनीस",
      subtitle: "इंग्रजी, हिंदी किंवा मराठीत टाइप करून किंवा बोलून विचारा.",
      placeholder: "तुमची कमाई, बचत, कामस्कोर किंवा पुढच्या आठवड्याबद्दल विचारा...",
      send: "पाठवा",
      listen: "बोलून विचारा",
      stopListen: "थांबवा",
      speak: "ऐका",
      clear: "चॅट साफ करा",
      suggestedPrompts: [
        "माझ्या EMI वर परिणाम न होता आज मी किती खर्च करू शकतो?",
        "माझा कामस्कोर ५० गुणांनी कसा वाढवता येईल?",
        "मी पुढच्या आठवड्यात ३ दिवस सुट्टी घेतली तर पैशांची तूट येईल का?",
        "आपत्कालीन निधीसाठी मी दररोज किती बचत करावी?",
      ],
    },
  },
};
