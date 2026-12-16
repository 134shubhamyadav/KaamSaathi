export type Language = "en" | "hi" | "mr";

export type Occupation =
  | "Delivery Partner"
  | "Cab Driver"
  | "Logistics Worker"
  | "Freelancer";

export type TransactionCategory =
  | "gig_payout"
  | "tip_bonus"
  | "fuel_charging"
  | "vehicle_maintenance"
  | "food_tea"
  | "rent_utilities"
  | "emi_debt"
  | "savings_transfer"
  | "mobile_data"
  | "medical_emergency"
  | "other";

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number; // positive INR
  type: "credit" | "debit";
  category: TransactionCategory;
  platform: string;
  description: string;
  source: "synthetic_90d" | "uploaded_statement" | "manual";
  confidence?: number;
  fingerprint?: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  category: "emergency" | "vehicle" | "family" | "health" | "other";
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD
  cadence: "daily" | "weekly";
}

export interface WorkerProfile {
  id: string;
  name: string;
  age: number;
  city: string;
  occupation: Occupation;
  language: Language;
  avatarUrl: string;
  platforms: string[];
  monthlyIncomeTarget: number;
  monthlyFixedObligations: number;
  currentBalance: number;
  emergencySavings: number;
  existingMonthlyEmi: number;
  financialGoals: string[];
  isSyntheticDemo: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  language: Language;
  providerUsed?: string;
  modelUsed?: string;
}

export interface KaamScoreComponent {
  key: "consistency" | "expense" | "savings" | "emergency" | "debt";
  label: string;
  weightPct: number;
  score: number;
  maxScore: number;
  explanation: string;
}

export interface KaamScoreResult {
  status: "ready" | "insufficient_data";
  totalScore: number;
  tier: "Resilient" | "Steady" | "Building" | "Needs Attention" | "Insufficient Data";
  dataDaysCount: number;
  payoutCount: number;
  components: KaamScoreComponent[];
  strengths: string[];
  recommendations: string[];
  disclaimer: string;
}

export interface ForecastScenario {
  expectedWorkDays: number; // 1 to 7
  demandMultiplier: number; // 0.75 to 1.25
  extraPlannedExpense: number;
}

export interface ForecastDay {
  date: string;
  dayName: string;
  isWorkDay: boolean;
  expectedEarnings: number;
  expectedExpenses: number;
  scheduledObligation: number;
  obligationLabel?: string;
  netFlow: number;
  projectedBalance: number;
  shortfallRisk: boolean;
}

export interface SevenDayForecastResult {
  days: ForecastDay[];
  totalExpectedEarnings: number;
  totalExpectedOutflow: number;
  projectedEndBalance: number;
  shortfallDaysCount: number;
  lowestProjectedBalance: number;
  confidence: "High" | "Medium" | "Low";
  confidenceReason: string;
}

export interface AiProviderOption {
  id: "gemini" | "openai" | "groq" | "openrouter";
  label: string;
  available: boolean;
  defaultModel: string;
  models: string[];
}

export type ActiveRoute =
  | "dashboard"
  | "statements"
  | "kaamscore"
  | "analytics"
  | "forecast"
  | "assistant"
  | "savings"
  | "loans"
  | "insurance"
  | "emergency"
  | "onboarding";
