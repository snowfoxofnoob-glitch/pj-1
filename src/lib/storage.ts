import { getDefaultProfile } from "@/lib/hydration";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { DrinkTypeId, UserProfile, WaterLog } from "@/types/water";

const LOCAL_PROFILE_KEY = "hydroflow_profile_v1";
const LOCAL_LOGS_KEY = "hydroflow_logs_v1";

// ---------- LOCAL STORAGE (Guest Mode & Offline Cache) ----------

export function loadLocalProfile(): UserProfile {
  if (typeof window === "undefined") return getDefaultProfile();
  try {
    const raw = window.localStorage.getItem(LOCAL_PROFILE_KEY);
    if (!raw) return getDefaultProfile();
    return { ...getDefaultProfile(), ...JSON.parse(raw) };
  } catch {
    return getDefaultProfile();
  }
}

export function saveLocalProfile(profile: UserProfile): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(profile));
}

export function loadLocalLogs(): WaterLog[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_LOGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalLogs(logs: WaterLog[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_LOGS_KEY, JSON.stringify(logs));
}

// ---------- SUPABASE CLOUD SYNC ----------

interface DbProfileRow {
  id: string;
  weight_kg: number;
  activity_level: UserProfile["activityLevel"];
  daily_goal_ml: number;
  boost_ml: number;
  boost_date: string | null;
  wake_time: string;
  sleep_time: string;
  reminder_interval_min: number;
  reminder_enabled: boolean;
  sound_enabled: boolean;
  timezone_offset_min: number;
  quick_amounts: number[];
  onboarded: boolean;
}

interface DbWaterLogRow {
  id: string;
  user_id: string;
  drink_type: DrinkTypeId;
  amount_ml: number;
  hydration_factor: number;
  effective_ml: number;
  logged_at: string;
  local_date: string;
}

function mapDbToProfile(row: DbProfileRow): UserProfile {
  return {
    weightKg: Number(row.weight_kg),
    activityLevel: row.activity_level,
    dailyGoalMl: row.daily_goal_ml,
    boostMl: row.boost_ml ?? 0,
    boostDate: row.boost_date ?? null,
    wakeTime: row.wake_time,
    sleepTime: row.sleep_time,
    reminderIntervalMin: row.reminder_interval_min,
    reminderEnabled: row.reminder_enabled,
    soundEnabled: row.sound_enabled,
    timezoneOffsetMin: row.timezone_offset_min ?? 420,
    quickAmounts: Array.isArray(row.quick_amounts)
      ? row.quick_amounts
      : [200, 350, 500],
    onboarded: row.onboarded,
  };
}

function mapProfileToDb(userId: string, profile: UserProfile) {
  return {
    id: userId,
    weight_kg: profile.weightKg,
    activity_level: profile.activityLevel,
    daily_goal_ml: profile.dailyGoalMl,
    boost_ml: profile.boostMl,
    boost_date: profile.boostDate,
    wake_time: profile.wakeTime,
    sleep_time: profile.sleepTime,
    reminder_interval_min: profile.reminderIntervalMin,
    reminder_enabled: profile.reminderEnabled,
    sound_enabled: profile.soundEnabled,
    timezone_offset_min: profile.timezoneOffsetMin,
    quick_amounts: profile.quickAmounts,
    onboarded: profile.onboarded,
  };
}

function mapDbToLog(row: DbWaterLogRow): WaterLog {
  return {
    id: row.id,
    drinkType: row.drink_type,
    amountMl: row.amount_ml,
    hydrationFactor: Number(row.hydration_factor),
    effectiveMl: row.effective_ml,
    loggedAt: row.logged_at,
    localDate: row.local_date,
  };
}

export async function fetchCloudData(userId: string): Promise<{
  profile: UserProfile | null;
  logs: WaterLog[];
}> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { profile: null, logs: [] };

  const since = new Date();
  since.setDate(since.getDate() - 35);
  const sinceDate = since.toISOString().slice(0, 10);

  const [profileRes, logsRes] = await Promise.all([
    supabase.from("user_profiles").select("*").eq("id", userId).maybeSingle(),
    supabase
      .from("water_logs")
      .select("*")
      .eq("user_id", userId)
      .gte("local_date", sinceDate)
      .order("logged_at", { ascending: false }),
  ]);

  const profile = profileRes.data
    ? mapDbToProfile(profileRes.data as DbProfileRow)
    : null;
  const logs = Array.isArray(logsRes.data)
    ? (logsRes.data as DbWaterLogRow[]).map(mapDbToLog)
    : [];

  return { profile, logs };
}

export async function upsertCloudProfile(
  userId: string,
  profile: UserProfile
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  await supabase.from("user_profiles").upsert(mapProfileToDb(userId, profile));
}

export async function insertCloudLog(
  userId: string,
  log: WaterLog
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  await supabase.from("water_logs").insert({
    id: log.id,
    user_id: userId,
    drink_type: log.drinkType,
    amount_ml: log.amountMl,
    hydration_factor: log.hydrationFactor,
    effective_ml: log.effectiveMl,
    logged_at: log.loggedAt,
    local_date: log.localDate,
  });
}

export async function deleteCloudLog(logId: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  await supabase.from("water_logs").delete().eq("id", logId);
}
