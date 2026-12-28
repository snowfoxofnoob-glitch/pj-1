"use client";

import { useState } from "react";
import { Bell, BellRing, Calculator, Volume2, X } from "lucide-react";
import { ACTIVITY_OPTIONS, calculateRecommendedGoal } from "@/lib/hydration";
import { ActivityLevel, UserProfile } from "@/types/water";

interface SettingsModalProps {
  profile: UserProfile;
  pushSupported: boolean;
  pushSubscribed: boolean;
  pushBusy: boolean;
  pushStatusMessage: string | null;
  onEnablePush: () => Promise<void>;
  onDisablePush: () => Promise<void>;
  onTestNotification: () => Promise<void>;
  onSave: (updated: UserProfile) => void;
  onClose: () => void;
}

export function SettingsModal({
  profile,
  pushSupported,
  pushSubscribed,
  pushBusy,
  pushStatusMessage,
  onEnablePush,
  onDisablePush,
  onTestNotification,
  onSave,
  onClose,
}: SettingsModalProps) {
  const [weightKg, setWeightKg] = useState(profile.weightKg);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    profile.activityLevel
  );
  const [dailyGoalMl, setDailyGoalMl] = useState(profile.dailyGoalMl);
  const [wakeTime, setWakeTime] = useState(profile.wakeTime);
  const [sleepTime, setSleepTime] = useState(profile.sleepTime);
  const [reminderIntervalMin, setReminderIntervalMin] = useState(
    profile.reminderIntervalMin
  );
  const [reminderEnabled, setReminderEnabled] = useState(
    profile.reminderEnabled
  );
  const [soundEnabled, setSoundEnabled] = useState(profile.soundEnabled);
  const [quickAmountsStr, setQuickAmountsStr] = useState(
    profile.quickAmounts.join(", ")
  );

  const handleRecalculate = () => {
    setDailyGoalMl(calculateRecommendedGoal(weightKg, activityLevel));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmounts = quickAmountsStr
      .split(",")
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !Number.isNaN(n) && n >= 50 && n <= 2000)
      .slice(0, 3);

    onSave({
      ...profile,
      weightKg,
      activityLevel,
      dailyGoalMl: Math.min(8000, Math.max(500, dailyGoalMl)),
      wakeTime,
      sleepTime,
      reminderIntervalMin,
      reminderEnabled,
      soundEnabled,
      quickAmounts:
        parsedAmounts.length === 3 ? parsedAmounts : profile.quickAmounts,
      onboarded: true,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-sky-100">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Cài đặt mục tiêu & nhắc nhở
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Mục tiêu lượng nước */}
          <section className="space-y-3 rounded-2xl bg-slate-50/80 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-700">
              Mục tiêu lượng nước hằng ngày
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Cân nặng (kg)
                </label>
                <input
                  type="number"
                  min={30}
                  max={200}
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Mức độ vận động
                </label>
                <select
                  value={activityLevel}
                  onChange={(e) =>
                    setActivityLevel(e.target.value as ActivityLevel)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  {ACTIVITY_OPTIONS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Mục tiêu ngày (ml)
                </label>
                <input
                  type="number"
                  min={500}
                  max={8000}
                  step={50}
                  value={dailyGoalMl}
                  onChange={(e) => setDailyGoalMl(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-sky-700"
                />
              </div>
              <button
                type="button"
                onClick={handleRecalculate}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-100 px-3 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-200"
              >
                <Calculator className="h-3.5 w-3.5" />
                Tính gợi ý
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                3 nút dung tích nhanh (ml, cách nhau bằng dấu phẩy)
              </label>
              <input
                type="text"
                value={quickAmountsStr}
                onChange={(e) => setQuickAmountsStr(e.target.value)}
                placeholder="200, 350, 500"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
          </section>

          {/* Lịch nhắc nhở thông minh */}
          <section className="space-y-3 rounded-2xl bg-slate-50/80 p-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-700">
                <Bell className="h-3.5 w-3.5" />
                Nhắc nhở thông minh
              </h3>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={(e) => setReminderEnabled(e.target.checked)}
                  className="h-4 w-4 accent-sky-600"
                />
                Bật nhắc nhở
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Giờ thức
                </label>
                <input
                  type="time"
                  value={wakeTime}
                  onChange={(e) => setWakeTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Giờ ngủ
                </label>
                <input
                  type="time"
                  value={sleepTime}
                  onChange={(e) => setSleepTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Chu kỳ nhắc
                </label>
                <select
                  value={reminderIntervalMin}
                  onChange={(e) =>
                    setReminderIntervalMin(Number(e.target.value))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm"
                >
                  <option value={30}>30 phút</option>
                  <option value={45}>45 phút</option>
                  <option value={60}>60 phút</option>
                  <option value={90}>90 phút</option>
                  <option value={120}>120 phút</option>
                </select>
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl bg-white px-3 py-2.5 ring-1 ring-slate-200/70">
              <span className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <Volume2 className="h-4 w-4 text-sky-600" />
                Âm thanh giọt nước & chuông nhắc khi mở app
              </span>
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(e) => setSoundEnabled(e.target.checked)}
                className="h-4 w-4 accent-sky-600"
              />
            </label>

            {/* Web Push Notification */}
            <div className="rounded-xl bg-sky-50/70 p-3 ring-1 ring-sky-200/60">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                    <BellRing className="h-3.5 w-3.5 text-sky-600" />
                    Web Push Notification (kể cả khi đóng tab)
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {pushSupported
                      ? pushSubscribed
                        ? "Thiết bị này đã đăng ký nhận thông báo đẩy."
                        : "Bật để nhận thông báo trên máy tính và điện thoại."
                      : "Trình duyệt hiện tại chưa hỗ trợ Web Push."}
                  </p>
                </div>

                {pushSupported && (
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={pushSubscribed ? onDisablePush : onEnablePush}
                    className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      pushSubscribed
                        ? "bg-slate-200 text-slate-700 hover:bg-slate-300"
                        : "bg-sky-600 text-white hover:bg-sky-700"
                    }`}
                  >
                    {pushBusy
                      ? "Đang xử lý..."
                      : pushSubscribed
                      ? "Tắt Push"
                      : "Bật Push"}
                  </button>
                )}
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onTestNotification}
                  className="text-xs font-semibold text-sky-700 underline underline-offset-2 hover:text-sky-800"
                >
                  Gửi thông báo thử ngay
                </button>
                {pushStatusMessage && (
                  <span className="text-[11px] text-slate-600">
                    {pushStatusMessage}
                  </span>
                )}
              </div>
            </div>
          </section>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700"
            >
              Lưu cài đặt
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
