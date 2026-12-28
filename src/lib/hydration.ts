import {
  ActivityLevel,
  DailySummary,
  DrinkOption,
  DrinkTypeId,
  UserProfile,
  WaterLog,
} from "@/types/water";

export const DRINK_OPTIONS: DrinkOption[] = [
  {
    id: "water",
    label: "Nước lọc",
    factor: 1.0,
    emoji: "💧",
    color: "#0ea5e9",
    description: "100% bù nước",
  },
  {
    id: "tea",
    label: "Trà",
    factor: 0.95,
    emoji: "🍵",
    color: "#10b981",
    description: "95% bù nước",
  },
  {
    id: "sparkling",
    label: "Nước khoáng",
    factor: 1.0,
    emoji: "🫧",
    color: "#06b6d4",
    description: "100% bù nước",
  },
  {
    id: "juice",
    label: "Nước ép",
    factor: 0.9,
    emoji: "🍊",
    color: "#f97316",
    description: "90% bù nước",
  },
  {
    id: "milk",
    label: "Sữa",
    factor: 0.9,
    emoji: "🥛",
    color: "#6366f1",
    description: "90% bù nước",
  },
  {
    id: "coffee",
    label: "Cà phê",
    factor: 0.8,
    emoji: "☕",
    color: "#92400e",
    description: "80% bù nước",
  },
  {
    id: "soda",
    label: "Nước ngọt",
    factor: 0.7,
    emoji: "🥤",
    color: "#ec4899",
    description: "70% bù nước",
  },
];

export const ACTIVITY_OPTIONS: {
  id: ActivityLevel;
  label: string;
  desc: string;
  extraMl: number;
}[] = [
  {
    id: "low",
    label: "Ít vận động",
    desc: "Ngồi văn phòng / học tập là chính",
    extraMl: 0,
  },
  {
    id: "moderate",
    label: "Vận động vừa",
    desc: "Đi bộ, tập nhẹ 30–45 phút/ngày",
    extraMl: 300,
  },
  {
    id: "high",
    label: "Vận động cao",
    desc: "Tập gym, chạy bộ, ra nhiều mồ hôi",
    extraMl: 600,
  },
];

export function getDrinkOption(id: DrinkTypeId): DrinkOption {
  return DRINK_OPTIONS.find((d) => d.id === id) ?? DRINK_OPTIONS[0];
}

export function calculateRecommendedGoal(
  weightKg: number,
  activityLevel: ActivityLevel
): number {
  const safeWeight = Math.min(200, Math.max(30, weightKg || 60));
  const base = safeWeight * 33; // ~33ml / kg cân nặng
  const activity =
    ACTIVITY_OPTIONS.find((a) => a.id === activityLevel)?.extraMl ?? 0;
  return Math.round((base + activity) / 50) * 50;
}

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getDefaultProfile(): UserProfile {
  const tzOffset =
    typeof window !== "undefined" ? -new Date().getTimezoneOffset() : 420;
  return {
    weightKg: 60,
    activityLevel: "moderate",
    dailyGoalMl: calculateRecommendedGoal(60, "moderate"),
    boostMl: 0,
    boostDate: null,
    wakeTime: "07:00",
    sleepTime: "22:30",
    reminderIntervalMin: 60,
    reminderEnabled: true,
    soundEnabled: true,
    timezoneOffsetMin: tzOffset,
    quickAmounts: [200, 350, 500],
    onboarded: false,
  };
}

export function getEffectiveDailyGoal(
  profile: UserProfile,
  dateStr: string = getLocalDateString()
): number {
  const activeBoost = profile.boostDate === dateStr ? profile.boostMl : 0;
  return profile.dailyGoalMl + activeBoost;
}

export function computeEffectiveMl(
  amountMl: number,
  drinkType: DrinkTypeId
): { factor: number; effectiveMl: number } {
  const drink = getDrinkOption(drinkType);
  return {
    factor: drink.factor,
    effectiveMl: Math.round(amountMl * drink.factor),
  };
}

export function buildDailySummaries(
  logs: WaterLog[],
  profile: UserProfile,
  days: number
): DailySummary[] {
  const byDate = new Map<string, { effective: number; raw: number }>();

  for (const log of logs) {
    const prev = byDate.get(log.localDate) ?? { effective: 0, raw: 0 };
    byDate.set(log.localDate, {
      effective: prev.effective + log.effectiveMl,
      raw: prev.raw + log.amountMl,
    });
  }

  const today = new Date();
  const result: DailySummary[] = [];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = getLocalDateString(d);
    const totals = byDate.get(dateStr) ?? { effective: 0, raw: 0 };
    const goalMl = getEffectiveDailyGoal(profile, dateStr);
    const percentage =
      goalMl > 0 ? Math.round((totals.effective / goalMl) * 100) : 0;

    const label =
      days <= 7
        ? d.toLocaleDateString("vi-VN", { weekday: "short" })
        : `${d.getDate()}/${d.getMonth() + 1}`;

    result.push({
      date: dateStr,
      label,
      totalEffectiveMl: totals.effective,
      totalRawMl: totals.raw,
      goalMl,
      percentage,
      reachedGoal: totals.effective >= goalMl,
    });
  }

  return result;
}

export function calculateStreak(logs: WaterLog[], profile: UserProfile): number {
  const byDate = new Map<string, number>();
  for (const log of logs) {
    byDate.set(log.localDate, (byDate.get(log.localDate) ?? 0) + log.effectiveMl);
  }

  const today = new Date();
  const todayStr = getLocalDateString(today);
  const todayTotal = byDate.get(todayStr) ?? 0;
  const todayGoal = getEffectiveDailyGoal(profile, todayStr);

  // Nếu hôm nay chưa đạt, bắt đầu tính streak từ hôm qua để không làm mất chuỗi giữa ngày
  let offset = todayTotal >= todayGoal ? 0 : 1;
  let streak = 0;

  while (offset < 365) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const dateStr = getLocalDateString(d);
    const total = byDate.get(dateStr) ?? 0;
    const goal = getEffectiveDailyGoal(profile, dateStr);
    if (total >= goal) {
      streak++;
      offset++;
    } else {
      break;
    }
  }

  return streak;
}

export function isWithinActiveHours(
  wakeTime: string,
  sleepTime: string,
  now: Date = new Date()
): boolean {
  const [wakeH, wakeM] = wakeTime.split(":").map(Number);
  const [sleepH, sleepM] = sleepTime.split(":").map(Number);
  const currentMin = now.getHours() * 60 + now.getMinutes();
  const wakeMin = (wakeH || 7) * 60 + (wakeM || 0);
  const sleepMin = (sleepH || 22) * 60 + (sleepM || 30);

  if (wakeMin <= sleepMin) {
    return currentMin >= wakeMin && currentMin <= sleepMin;
  }
  // Trường hợp ngủ sau 0h đêm (vd 09:00 -> 01:00)
  return currentMin >= wakeMin || currentMin <= sleepMin;
}

export function formatTimeVN(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}
