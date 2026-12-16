import type { SavingsGoal, Transaction, WorkerProfile } from "../types/finance";

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function isoDateDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

interface GeneratorConfig {
  seed: number;
  profileId: string;
  platforms: string[];
  baseDailyPayout: number;
  weekendBoost: number;
  offDayProbability: number;
  fuelPerWorkDay: number;
  foodPerWorkDay: number;
  rentAmount: number;
  emiAmount: number;
  emiLabel: string;
  mobileRecharge: number;
  savingsTransferAmount: number;
  maintenanceEventAmount: number;
}

function generate90DayTransactions(cfg: GeneratorConfig): Transaction[] {
  const rand = seededRandom(cfg.seed);
  const txns: Transaction[] = [];
  let idx = 0;

  for (let daysAgo = 89; daysAgo >= 0; daysAgo--) {
    const date = isoDateDaysAgo(daysAgo);
    const d = new Date(`${date}T00:00:00`);
    const dow = d.getDay(); // 0=Sun, 5=Fri, 6=Sat
    const dayOfMonth = d.getDate();
    const isWeekendPeak = dow === 0 || dow === 5 || dow === 6;

    // Decide if off-day (less likely on weekends)
    const offProb = isWeekendPeak ? cfg.offDayProbability * 0.45 : cfg.offDayProbability;
    const isWorkDay = rand() > offProb;

    if (isWorkDay) {
      const variance = 0.82 + rand() * 0.36;
      const peakMult = isWeekendPeak ? cfg.weekendBoost : 1;
      const primaryPlatform = cfg.platforms[Math.floor(rand() * cfg.platforms.length)];
      const payoutAmount = Math.round((cfg.baseDailyPayout * peakMult * variance) / 10) * 10;

      txns.push({
        id: `${cfg.profileId}_tx_${idx++}`,
        date,
        amount: payoutAmount,
        type: "credit",
        category: "gig_payout",
        platform: primaryPlatform,
        description: `${primaryPlatform} daily shift settlement`,
        source: "synthetic_90d",
      });

      // Occasional tip / surge bonus
      if (isWeekendPeak || rand() > 0.62) {
        const bonusAmt = Math.round((60 + rand() * 140) / 10) * 10;
        txns.push({
          id: `${cfg.profileId}_tx_${idx++}`,
          date,
          amount: bonusAmt,
          type: "credit",
          category: "tip_bonus",
          platform: primaryPlatform,
          description: `${primaryPlatform} peak-hour incentive & tips`,
          source: "synthetic_90d",
        });
      }

      // Fuel / CNG / Charging every 2nd workday or daily
      if (daysAgo % 2 === 0 || rand() > 0.55) {
        const fuelAmt = Math.round((cfg.fuelPerWorkDay * (0.85 + rand() * 0.3)) / 5) * 5;
        txns.push({
          id: `${cfg.profileId}_tx_${idx++}`,
          date,
          amount: fuelAmt,
          type: "debit",
          category: "fuel_charging",
          platform: "Fuel Station",
          description: cfg.profileId === "amit" ? "CNG / Petrol refill" : "Fuel / Battery swap",
          source: "synthetic_90d",
        });
      }

      // On-road meals & chai
      const foodAmt = Math.round((cfg.foodPerWorkDay * (0.75 + rand() * 0.5)) / 5) * 5;
      txns.push({
        id: `${cfg.profileId}_tx_${idx++}`,
        date,
        amount: foodAmt,
        type: "debit",
        category: "food_tea",
        platform: "UPI / Local",
        description: "On-shift lunch & tea",
        source: "synthetic_90d",
      });
    }

    // Monthly Rent / Utilities on 5th
    if (dayOfMonth === 5) {
      txns.push({
        id: `${cfg.profileId}_tx_${idx++}`,
        date,
        amount: cfg.rentAmount,
        type: "debit",
        category: "rent_utilities",
        platform: "UPI / Landlord",
        description: "Monthly house rent & electricity",
        source: "synthetic_90d",
      });
    }

    // Monthly EMI on 10th
    if (dayOfMonth === 10 && cfg.emiAmount > 0) {
      txns.push({
        id: `${cfg.profileId}_tx_${idx++}`,
        date,
        amount: cfg.emiAmount,
        type: "debit",
        category: "emi_debt",
        platform: "Lender AutoPay",
        description: cfg.emiLabel,
        source: "synthetic_90d",
      });
    }

    // Mobile recharge on 14th
    if (dayOfMonth === 14) {
      txns.push({
        id: `${cfg.profileId}_tx_${idx++}`,
        date,
        amount: cfg.mobileRecharge,
        type: "debit",
        category: "mobile_data",
        platform: "Telecom",
        description: "Unlimited 5G work data pack",
        source: "synthetic_90d",
      });
    }

    // Weekly savings transfer on Mondays
    if (dow === 1 && cfg.savingsTransferAmount > 0) {
      txns.push({
        id: `${cfg.profileId}_tx_${idx++}`,
        date,
        amount: cfg.savingsTransferAmount,
        type: "debit",
        category: "savings_transfer",
        platform: "KaamSaathi Vault",
        description: "Weekly emergency buffer transfer",
        source: "synthetic_90d",
      });
    }

    // Occasional vehicle service
    if (daysAgo === 24 || daysAgo === 61) {
      txns.push({
        id: `${cfg.profileId}_tx_${idx++}`,
        date,
        amount: cfg.maintenanceEventAmount,
        type: "debit",
        category: "vehicle_maintenance",
        platform: "Service Center",
        description: "Engine oil, brake pad & tyre check",
        source: "synthetic_90d",
      });
    }
  }

  return txns.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export interface DemoBundle {
  profile: WorkerProfile;
  transactions: Transaction[];
  goals: SavingsGoal[];
}

export function createDemoBundles(): Record<string, DemoBundle> {
  const rahulProfile: WorkerProfile = {
    id: "rahul",
    name: "Rahul Verma",
    age: 27,
    city: "Mumbai",
    occupation: "Delivery Partner",
    language: "en",
    avatarUrl: "/src/assets/images/avatar_rahul_1797410909167.jpg",
    platforms: ["Zomato", "Swiggy", "Zepto"],
    monthlyIncomeTarget: 26000,
    monthlyFixedObligations: 9700,
    currentBalance: 8450,
    emergencySavings: 18500,
    existingMonthlyEmi: 3200,
    financialGoals: [
      "Build ₹30,000 monsoon safety buffer",
      "Pay off two-wheeler loan 4 months early",
    ],
    isSyntheticDemo: true,
  };

  const amitProfile: WorkerProfile = {
    id: "amit",
    name: "Amit Kulkarni",
    age: 34,
    city: "Pune",
    occupation: "Cab Driver",
    language: "mr",
    avatarUrl: "/src/assets/images/avatar_amit_1797410907845.jpg",
    platforms: ["Uber", "Ola", "Rapido Cab"],
    monthlyIncomeTarget: 38000,
    monthlyFixedObligations: 18500,
    currentBalance: 6120,
    emergencySavings: 14000,
    existingMonthlyEmi: 9500,
    financialGoals: [
      "Keep ₹10,000 reserved before monthly car EMI",
      "Build ₹40,000 repair & health emergency fund",
    ],
    isSyntheticDemo: true,
  };

  const priyaProfile: WorkerProfile = {
    id: "priya",
    name: "Priya Nair",
    age: 25,
    city: "Bengaluru",
    occupation: "Delivery Partner",
    language: "en",
    avatarUrl: "/src/assets/images/avatar_priya_1797410909112.jpg",
    platforms: ["Zepto", "Swiggy Instamart", "Blinkit"],
    monthlyIncomeTarget: 28500,
    monthlyFixedObligations: 8800,
    currentBalance: 12900,
    emergencySavings: 32000,
    existingMonthlyEmi: 0,
    financialGoals: [
      "Own an EV scooter outright without high-interest debt",
      "Grow family medical reserve to ₹45,000",
    ],
    isSyntheticDemo: true,
  };

  const futureDate = (daysAhead: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return d.toISOString().slice(0, 10);
  };

  return {
    rahul: {
      profile: rahulProfile,
      transactions: generate90DayTransactions({
        seed: 104729,
        profileId: "rahul",
        platforms: ["Zomato", "Swiggy", "Zepto"],
        baseDailyPayout: 960,
        weekendBoost: 1.24,
        offDayProbability: 0.14,
        fuelPerWorkDay: 220,
        foodPerWorkDay: 115,
        rentAmount: 6500,
        emiAmount: 3200,
        emiLabel: "Two-wheeler EMI (Bike Loan)",
        mobileRecharge: 349,
        savingsTransferAmount: 600,
        maintenanceEventAmount: 850,
      }),
      goals: [
        {
          id: "g_rahul_1",
          name: "Monsoon & Sick-Day Buffer",
          category: "emergency",
          targetAmount: 30000,
          currentAmount: 18500,
          targetDate: futureDate(95),
          cadence: "daily",
        },
        {
          id: "g_rahul_2",
          name: "Bike Insurance & Tyre Fund",
          category: "vehicle",
          targetAmount: 8000,
          currentAmount: 3400,
          targetDate: futureDate(60),
          cadence: "weekly",
        },
      ],
    },
    amit: {
      profile: amitProfile,
      transactions: generate90DayTransactions({
        seed: 209441,
        profileId: "amit",
        platforms: ["Uber", "Ola", "Rapido Cab"],
        baseDailyPayout: 1450,
        weekendBoost: 1.28,
        offDayProbability: 0.18,
        fuelPerWorkDay: 520,
        foodPerWorkDay: 150,
        rentAmount: 9000,
        emiAmount: 9500,
        emiLabel: "Commercial Cab EMI",
        mobileRecharge: 499,
        savingsTransferAmount: 450,
        maintenanceEventAmount: 2400,
      }),
      goals: [
        {
          id: "g_amit_1",
          name: "Cab Repair & Tyres Safety Pool",
          category: "vehicle",
          targetAmount: 25000,
          currentAmount: 14000,
          targetDate: futureDate(110),
          cadence: "weekly",
        },
        {
          id: "g_amit_2",
          name: "Family School Fees Reserve",
          category: "family",
          targetAmount: 18000,
          currentAmount: 6200,
          targetDate: futureDate(120),
          cadence: "weekly",
        },
      ],
    },
    priya: {
      profile: priyaProfile,
      transactions: generate90DayTransactions({
        seed: 318773,
        profileId: "priya",
        platforms: ["Zepto", "Swiggy Instamart", "Blinkit"],
        baseDailyPayout: 1080,
        weekendBoost: 1.22,
        offDayProbability: 0.11,
        fuelPerWorkDay: 130, // EV battery swap
        foodPerWorkDay: 100,
        rentAmount: 7500,
        emiAmount: 0,
        emiLabel: "",
        mobileRecharge: 299,
        savingsTransferAmount: 900,
        maintenanceEventAmount: 550,
      }),
      goals: [
        {
          id: "g_priya_1",
          name: "EV Scooter Downpayment",
          category: "vehicle",
          targetAmount: 45000,
          currentAmount: 24500,
          targetDate: futureDate(140),
          cadence: "daily",
        },
        {
          id: "g_priya_2",
          name: "Family Medical Emergency Vault",
          category: "health",
          targetAmount: 40000,
          currentAmount: 32000,
          targetDate: futureDate(75),
          cadence: "weekly",
        },
      ],
    },
  };
}

export function buildSampleCsvStatement(profile: WorkerProfile): string {
  const today = new Date();
  const fmt = (offset: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() - offset);
    return d.toISOString().slice(0, 10);
  };
  const p1 = profile.platforms[0] || "Zomato";
  const p2 = profile.platforms[1] || "Swiggy";
  return [
    "Date,Platform,Description,Type,Amount,Category",
    `${fmt(1)},${p1},${p1} Evening Peak Payout,credit,1180,gig_payout`,
    `${fmt(1)},${p1},${p1} Rain Surge Tip Bonus,credit,160,tip_bonus`,
    `${fmt(1)},Fuel Station,Petrol Refill UPI,debit,240,fuel_charging`,
    `${fmt(2)},${p2},${p2} Morning & Lunch Batch,credit,940,gig_payout`,
    `${fmt(2)},UPI / Local,Lunch and Chai,debit,110,food_tea`,
    `${fmt(3)},Service Center,Brake Shoe Replacement,debit,480,vehicle_maintenance`,
  ].join("\n");
}
