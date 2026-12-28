"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  Cloud,
  CloudOff,
  Droplets,
  RotateCcw,
  Settings,
} from "lucide-react";
import { AuthModal } from "@/components/AuthModal";
import { HistoryChart } from "@/components/HistoryChart";
import { OnboardingModal } from "@/components/OnboardingModal";
import { QuickLogPanel } from "@/components/QuickLogPanel";
import { SettingsModal } from "@/components/SettingsModal";
import { TodayLogs } from "@/components/TodayLogs";
import { WaterTank } from "@/components/WaterTank";
import {
  buildDailySummaries,
  calculateStreak,
  computeEffectiveMl,
  getDefaultProfile,
  getEffectiveDailyGoal,
  getLocalDateString,
  isWithinActiveHours,
} from "@/lib/hydration";
import {
  getExistingPushSubscription,
  isWebPushSupported,
  registerServiceWorker,
  showLocalBrowserNotification,
  subscribeToWebPush,
  unsubscribeFromWebPush,
} from "@/lib/push-client";
import { playReminderChime, playWaterDropSound } from "@/lib/sound";
import {
  deleteCloudLog,
  fetchCloudData,
  insertCloudLog,
  loadLocalLogs,
  loadLocalProfile,
  saveLocalLogs,
  saveLocalProfile,
  upsertCloudProfile,
} from "@/lib/storage";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import { DrinkTypeId, UserProfile, WaterLog } from "@/types/water";

export function WaterDashboard() {
  const [hydrated, setHydrated] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(getDefaultProfile);
  const [logs, setLogs] = useState<WaterLog[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const [showSettings, setShowSettings] = useState(false);
  const [showAuth, setShowAuth] = useState(false);

  const [toast, setToast] = useState<{
    message: string;
    undoLogId?: string;
  } | null>(null);
  const [inAppReminder, setInAppReminder] = useState<boolean>(false);

  // Push state
  const [pushSupported, setPushSupported] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushStatusMessage, setPushStatusMessage] = useState<string | null>(
    null
  );

  const lastLocalReminderRef = useRef<number>(0);

  const showToast = useCallback((message: string, undoLogId?: string) => {
    setToast({ message, undoLogId });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Đồng bộ session Supabase & dữ liệu
  const syncAuthAndData = useCallback(async () => {
    const localProf = loadLocalProfile();
    const localLogs = loadLocalLogs();

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setUserId(null);
      setUserEmail(null);
      setProfile(localProf);
      setLogs(localLogs);
      setHydrated(true);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setUserId(null);
      setUserEmail(null);
      setProfile(localProf);
      setLogs(localLogs);
      setHydrated(true);
      return;
    }

    setUserId(user.id);
    setUserEmail(user.email ?? null);

    const cloud = await fetchCloudData(user.id);
    if (cloud.profile) {
      setProfile(cloud.profile);
      saveLocalProfile(cloud.profile);
    } else {
      setProfile(localProf);
      await upsertCloudProfile(user.id, localProf);
    }

    if (cloud.logs.length > 0) {
      setLogs(cloud.logs);
      saveLocalLogs(cloud.logs);
    } else if (localLogs.length > 0) {
      setLogs(localLogs);
      for (const item of localLogs.slice(0, 50)) {
        await insertCloudLog(user.id, item);
      }
    } else {
      setLogs([]);
    }

    setHydrated(true);
  }, []);

  // Khởi tạo lần đầu + đăng ký Service Worker
  useEffect(() => {
    syncAuthAndData();

    const supported = isWebPushSupported();
    setPushSupported(supported);
    if (supported) {
      registerServiceWorker().then(async () => {
        const sub = await getExistingPushSubscription();
        setPushSubscribed(Boolean(sub));
      });
    }
  }, [syncAuthAndData]);

  // Lắng nghe Realtime từ Supabase khi đăng nhập (đồng bộ giữa máy tính & điện thoại)
  useEffect(() => {
    if (!userId) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`water-sync-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "water_logs",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          syncAuthAndData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, syncAuthAndData]);

  const todayStr = getLocalDateString();
  const todayLogs = useMemo(
    () => logs.filter((l) => l.localDate === todayStr),
    [logs, todayStr]
  );

  const todayEffectiveMl = useMemo(
    () => todayLogs.reduce((acc, l) => acc + l.effectiveMl, 0),
    [todayLogs]
  );

  const todayRawMl = useMemo(
    () => todayLogs.reduce((acc, l) => acc + l.amountMl, 0),
    [todayLogs]
  );

  const dailyGoalMl = useMemo(
    () => getEffectiveDailyGoal(profile, todayStr),
    [profile, todayStr]
  );

  const boostActive = profile.boostDate === todayStr && profile.boostMl > 0;
  const streak = useMemo(() => calculateStreak(logs, profile), [logs, profile]);
  const summaries7 = useMemo(
    () => buildDailySummaries(logs, profile, 7),
    [logs, profile]
  );
  const summaries30 = useMemo(
    () => buildDailySummaries(logs, profile, 30),
    [logs, profile]
  );

  // Tính thời điểm nhắc nhở kế tiếp
  const nextReminderInfo = useMemo(() => {
    if (!profile.reminderEnabled) return "Nhắc nhở đang tắt";
    if (todayEffectiveMl >= dailyGoalMl) {
      return "Đã đủ mục tiêu hôm nay — tạm nghỉ nhắc nhở";
    }
    const now = new Date();
    if (!isWithinActiveHours(profile.wakeTime, profile.sleepTime, now)) {
      return `Ngoài giờ nhắc (${profile.wakeTime} – ${profile.sleepTime})`;
    }
    const lastLogMs = todayLogs[0]?.loggedAt
      ? new Date(todayLogs[0].loggedAt).getTime()
      : now.getTime();
    const nextDate = new Date(
      lastLogMs + profile.reminderIntervalMin * 60 * 1000
    );
    const timeStr = nextDate.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
    return `Nhắc kế tiếp dự kiến lúc ${timeStr} (mỗi ${profile.reminderIntervalMin} phút)`;
  }, [profile, todayEffectiveMl, dailyGoalMl, todayLogs]);

  // Bộ đếm nhắc nhở thông minh khi đang mở app
  useEffect(() => {
    if (!hydrated || !profile.reminderEnabled) return;

    const checkReminder = () => {
      const now = new Date();
      if (todayEffectiveMl >= dailyGoalMl) {
        setInAppReminder(false);
        return;
      }
      if (!isWithinActiveHours(profile.wakeTime, profile.sleepTime, now)) {
        return;
      }

      const intervalMs = profile.reminderIntervalMin * 60 * 1000;
      const lastLoggedMs = todayLogs[0]?.loggedAt
        ? new Date(todayLogs[0].loggedAt).getTime()
        : 0;
      const latestActivity = Math.max(
        lastLoggedMs,
        lastLocalReminderRef.current
      );

      if (latestActivity > 0 && now.getTime() - latestActivity >= intervalMs) {
        lastLocalReminderRef.current = now.getTime();
        setInAppReminder(true);
        if (profile.soundEnabled) {
          playReminderChime();
        }
        const remaining = Math.max(0, dailyGoalMl - todayEffectiveMl);
        showLocalBrowserNotification(
          "HydroFlow • Đến giờ uống nước rồi! 💧",
          `Còn thiếu ${remaining.toLocaleString("vi-VN")} ml để đạt mục tiêu hôm nay.`
        );
      }
    };

    const timer = setInterval(checkReminder, 60 * 1000);
    return () => clearInterval(timer);
  }, [hydrated, profile, todayEffectiveMl, dailyGoalMl, todayLogs]);

  const handleSaveProfile = async (updated: UserProfile) => {
    setProfile(updated);
    saveLocalProfile(updated);
    if (userId) {
      await upsertCloudProfile(userId, updated);
    }
    showToast("Đã lưu cài đặt mới");
  };

  const handleLogWater = async (amountMl: number, drinkType: DrinkTypeId) => {
    const { factor, effectiveMl } = computeEffectiveMl(amountMl, drinkType);
    const newLog: WaterLog = {
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      drinkType,
      amountMl,
      hydrationFactor: factor,
      effectiveMl,
      loggedAt: new Date().toISOString(),
      localDate: getLocalDateString(),
    };

    const nextLogs = [newLog, ...logs];
    setLogs(nextLogs);
    saveLocalLogs(nextLogs);
    setInAppReminder(false);
    lastLocalReminderRef.current = Date.now();

    if (profile.soundEnabled) {
      playWaterDropSound();
    }

    showToast(`Đã thêm +${amountMl} ml`, newLog.id);

    if (userId) {
      await insertCloudLog(userId, newLog);
    }
  };

  const handleDeleteLog = async (id: string) => {
    const nextLogs = logs.filter((l) => l.id !== id);
    setLogs(nextLogs);
    saveLocalLogs(nextLogs);
    if (userId) {
      await deleteCloudLog(id);
    }
    showToast("Đã xóa bản ghi");
  };

  const handleToggleBoost = async () => {
    const updated: UserProfile = boostActive
      ? { ...profile, boostMl: 0, boostDate: null }
      : { ...profile, boostMl: 300, boostDate: todayStr };
    setProfile(updated);
    saveLocalProfile(updated);
    if (userId) {
      await upsertCloudProfile(userId, updated);
    }
    showToast(
      boostActive
        ? "Đã tắt cộng thêm mục tiêu ngày nóng/vận động"
        : "Đã cộng thêm +300 ml vào mục tiêu hôm nay"
    );
  };

  const handleEnablePush = async () => {
    setPushBusy(true);
    setPushStatusMessage(null);
    const res = await subscribeToWebPush(userId);
    setPushStatusMessage(res.message);
    if (res.subscription) {
      setPushSubscribed(true);
    }
    setPushBusy(false);
  };

  const handleDisablePush = async () => {
    setPushBusy(true);
    await unsubscribeFromWebPush();
    setPushSubscribed(false);
    setPushStatusMessage("Đã tắt Web Push trên thiết bị này.");
    setPushBusy(false);
  };

  const handleTestNotification = async () => {
    setPushStatusMessage("Đang gửi thông báo thử...");
    if (profile.soundEnabled) {
      playReminderChime();
    }

    const sub = await getExistingPushSubscription();
    if (sub) {
      const resp = await fetch("/api/push/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub.toJSON() }),
      }).catch(() => null);

      if (resp && resp.ok) {
        const data = await resp.json();
        if (data.sent) {
          setPushStatusMessage("Đã gửi Web Push thành công!");
          return;
        }
      }
    }

    const ok = await showLocalBrowserNotification(
      "HydroFlow • Thông báo thử 💧",
      "Nhắc nhở uống nước đang hoạt động tốt trên thiết bị của bạn!"
    );
    setPushStatusMessage(
      ok
        ? "Đã hiển thị thông báo trình duyệt!"
        : "Vui lòng cấp quyền Thông báo (Notifications) trong trình duyệt."
    );
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 py-5 sm:px-6 lg:py-8">
      {/* Header */}
      <header className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-sky-600 text-white shadow-md shadow-sky-200">
            <Droplets className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900">
              HydroFlow
            </h1>
            <p className="text-xs text-slate-500">
              Uống đủ nước, tỉnh táo mỗi ngày
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAuth(true)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              userEmail
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100"
                : "bg-white/90 text-slate-600 ring-1 ring-slate-200 hover:bg-sky-50 hover:text-sky-700"
            }`}
          >
            {userEmail ? (
              <>
                <Cloud className="h-4 w-4" />
                <span className="hidden sm:inline">Đã đồng bộ</span>
              </>
            ) : (
              <>
                {isSupabaseConfigured() ? (
                  <Cloud className="h-4 w-4 text-sky-600" />
                ) : (
                  <CloudOff className="h-4 w-4 text-amber-500" />
                )}
                <span>{isSupabaseConfigured() ? "Đăng nhập" : "Chế độ Local"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowSettings(true)}
            aria-label="Cài đặt"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 px-3 py-2 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-sky-50 hover:text-sky-700"
          >
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">Cài đặt</span>
          </button>
        </div>
      </header>

      {/* Reminder status bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/75 px-4 py-2.5 text-xs text-slate-600 ring-1 ring-sky-100 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 shrink-0 text-sky-600" />
          <span>{nextReminderInfo}</span>
        </div>
        <button
          type="button"
          onClick={() => setShowSettings(true)}
          className="font-semibold text-sky-700 hover:underline"
        >
          Chỉnh lịch nhắc
        </button>
      </div>

      {/* Banner nhắc nhở nổi khi đến giờ */}
      {inAppReminder && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sky-600 px-4 py-3 text-sm text-white shadow-lg shadow-sky-200">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">💧</span>
            <div>
              <p className="font-semibold">Đến giờ uống nước rồi!</p>
              <p className="text-xs text-sky-100">
                Uống một ngụm nhỏ giúp cơ thể tập trung và khỏe khoắn hơn.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleLogWater(profile.quickAmounts[0] || 200, "water")}
              className="rounded-xl bg-white px-3.5 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-50"
            >
              Đã uống +{profile.quickAmounts[0] || 200} ml
            </button>
            <button
              type="button"
              onClick={() => setInAppReminder(false)}
              className="rounded-xl bg-sky-700/80 px-3 py-1.5 text-xs font-medium text-sky-100 hover:bg-sky-700"
            >
              Để sau
            </button>
          </div>
        </div>
      )}

      {/* Main Responsive Grid */}
      <main className="grid flex-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <WaterTank
            currentMl={todayEffectiveMl}
            goalMl={dailyGoalMl}
            rawMl={todayRawMl}
            streak={streak}
          />
          <QuickLogPanel
            quickAmounts={profile.quickAmounts}
            boostActive={boostActive}
            boostMl={profile.boostMl}
            onLogWater={handleLogWater}
            onToggleBoost={handleToggleBoost}
          />
        </div>

        <div className="space-y-5 lg:col-span-7">
          <HistoryChart
            summaries7={summaries7}
            summaries30={summaries30}
            streak={streak}
          />
          <TodayLogs logs={todayLogs} onDeleteLog={handleDeleteLog} />
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-8 pb-2 text-center text-xs text-slate-400">
        HydroFlow PWA • Cài ra màn hình chính trên điện thoại để dùng như ứng dụng
        gốc
      </footer>

      {/* Toast thông báo & hoàn tác */}
      {toast && (
        <div className="fixed right-4 bottom-5 left-4 z-40 mx-auto flex max-w-sm items-center justify-between gap-3 rounded-2xl bg-slate-900/95 px-4 py-3 text-xs font-medium text-white shadow-xl backdrop-blur-sm">
          <span>{toast.message}</span>
          {toast.undoLogId && (
            <button
              type="button"
              onClick={() => {
                handleDeleteLog(toast.undoLogId!);
                setToast(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold text-sky-300 hover:bg-white/25"
            >
              <RotateCcw className="h-3 w-3" />
              Hoàn tác
            </button>
          )}
        </div>
      )}

      {/* Modals */}
      {hydrated && !profile.onboarded && (
        <OnboardingModal profile={profile} onComplete={handleSaveProfile} />
      )}

      {showSettings && (
        <SettingsModal
          profile={profile}
          pushSupported={pushSupported}
          pushSubscribed={pushSubscribed}
          pushBusy={pushBusy}
          pushStatusMessage={pushStatusMessage}
          onEnablePush={handleEnablePush}
          onDisablePush={handleDisablePush}
          onTestNotification={handleTestNotification}
          onSave={handleSaveProfile}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showAuth && (
        <AuthModal
          userEmail={userEmail}
          onAuthChanged={syncAuthAndData}
          onClose={() => setShowAuth(false)}
        />
      )}
    </div>
  );
}
