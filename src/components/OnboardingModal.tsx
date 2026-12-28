"use client";

import { useState } from "react";
import { Droplets, Sparkles } from "lucide-react";
import { ACTIVITY_OPTIONS, calculateRecommendedGoal } from "@/lib/hydration";
import { ActivityLevel, UserProfile } from "@/types/water";

interface OnboardingModalProps {
  profile: UserProfile;
  onComplete: (updated: UserProfile) => void;
}

export function OnboardingModal({ profile, onComplete }: OnboardingModalProps) {
  const [weightKg, setWeightKg] = useState<number>(profile.weightKg);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    profile.activityLevel
  );
  const [wakeTime, setWakeTime] = useState<string>(profile.wakeTime);
  const [sleepTime, setSleepTime] = useState<string>(profile.sleepTime);

  const recommended = calculateRecommendedGoal(weightKg, activityLevel);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete({
      ...profile,
      weightKg,
      activityLevel,
      dailyGoalMl: recommended,
      wakeTime,
      sleepTime,
      onboarded: true,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-sky-100"
      >
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
            <Droplets className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Chào mừng đến với HydroFlow
            </h2>
            <p className="text-xs text-slate-500">
              Thiết lập nhanh 15 giây để gợi ý mục tiêu nước chuẩn cho bạn
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {/* Cân nặng */}
          <div>
            <label className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>Cân nặng hiện tại</span>
              <span className="text-sky-600">{weightKg} kg</span>
            </label>
            <input
              type="range"
              min={35}
              max={130}
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              className="w-full accent-sky-600"
            />
          </div>

          {/* Mức độ vận động */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Mức độ vận động hằng ngày
            </label>
            <div className="grid gap-2">
              {ACTIVITY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setActivityLevel(opt.id)}
                  className={`rounded-2xl border px-3.5 py-2.5 text-left transition ${
                    activityLevel === opt.id
                      ? "border-sky-500 bg-sky-50/70"
                      : "border-slate-200 hover:border-sky-200"
                  }`}
                >
                  <p className="text-sm font-semibold text-slate-800">
                    {opt.label}
                  </p>
                  <p className="text-xs text-slate-500">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Giờ thức - ngủ */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Giờ thức dậy
              </label>
              <input
                type="time"
                value={wakeTime}
                onChange={(e) => setWakeTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Giờ đi ngủ
              </label>
              <input
                type="time"
                value={sleepTime}
                onChange={(e) => setSleepTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Mục tiêu gợi ý */}
          <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-sky-50 to-cyan-50 p-4 ring-1 ring-sky-200/70">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-sky-600" />
              <span className="text-xs font-semibold text-slate-700">
                Mục tiêu gợi ý mỗi ngày
              </span>
            </div>
            <span className="text-xl font-bold text-sky-700">
              {recommended.toLocaleString("vi-VN")} ml
            </span>
          </div>
        </div>

        <button
          type="submit"
          className="mt-5 w-full rounded-2xl bg-sky-600 py-3 text-sm font-semibold text-white shadow-sm shadow-sky-200 transition hover:bg-sky-700"
        >
          Bắt đầu theo dõi ngay
        </button>
      </form>
    </div>
  );
}
