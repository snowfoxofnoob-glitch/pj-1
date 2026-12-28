export type ActivityLevel = "low" | "moderate" | "high";

export type DrinkTypeId =
  | "water"
  | "tea"
  | "coffee"
  | "juice"
  | "milk"
  | "sparkling"
  | "soda";

export interface DrinkOption {
  id: DrinkTypeId;
  label: string;
  factor: number; // Hệ số bù nước (0.7 -> 1.0)
  emoji: string;
  color: string;
  description: string;
}

export interface UserProfile {
  weightKg: number;
  activityLevel: ActivityLevel;
  dailyGoalMl: number;
  boostMl: number;
  boostDate: string | null; // YYYY-MM-DD (chỉ áp dụng cộng thêm trong ngày này)
  wakeTime: string; // HH:mm
  sleepTime: string; // HH:mm
  reminderIntervalMin: number;
  reminderEnabled: boolean;
  soundEnabled: boolean;
  timezoneOffsetMin: number;
  quickAmounts: number[];
  onboarded: boolean;
}

export interface WaterLog {
  id: string;
  drinkType: DrinkTypeId;
  amountMl: number;
  hydrationFactor: number;
  effectiveMl: number;
  loggedAt: string; // ISO string
  localDate: string; // YYYY-MM-DD
}

export interface DailySummary {
  date: string; // YYYY-MM-DD
  label: string;
  totalEffectiveMl: number;
  totalRawMl: number;
  goalMl: number;
  percentage: number;
  reachedGoal: boolean;
}
