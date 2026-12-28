"use client";

import { Sparkles } from "lucide-react";

interface WaterTankProps {
  currentMl: number;
  goalMl: number;
  rawMl: number;
  streak: number;
}

export function WaterTank({
  currentMl,
  goalMl,
  rawMl,
  streak,
}: WaterTankProps) {
  const percentage = goalMl > 0 ? Math.round((currentMl / goalMl) * 100) : 0;
  const clampedFill = Math.min(100, Math.max(0, percentage));
  const remaining = Math.max(0, goalMl - currentMl);
  const reachedGoal = currentMl >= goalMl && goalMl > 0;

  return (
    <div className="relative flex flex-col items-center justify-center rounded-3xl bg-white/80 p-6 shadow-sm ring-1 ring-sky-100 backdrop-blur-md">
      {/* Header badge */}
      <div className="mb-4 flex w-full items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-sky-600">
            Tiến độ hôm nay
          </p>
          <p className="text-sm text-slate-500">
            {reachedGoal
              ? "Tuyệt vời! Bạn đã uống đủ nước"
              : `Còn thiếu ${remaining.toLocaleString("vi-VN")} ml`}
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200/80">
          <span>🔥</span>
          <span>{streak} ngày</span>
        </div>
      </div>

      {/* Animated Water Circle */}
      <div className="relative my-2 h-56 w-56 overflow-hidden rounded-full border-4 border-sky-200/80 bg-gradient-to-b from-sky-50 to-white shadow-inner">
        {/* Liquid Level Container */}
        <div
          className="absolute inset-x-0 bottom-0 transition-all duration-700 ease-out"
          style={{ height: `${clampedFill}%` }}
        >
          {/* Back Wave */}
          <div className="pointer-events-none absolute -top-5 left-0 flex w-[200%] animate-wave-slow opacity-55">
            <svg
              viewBox="0 0 120 28"
              preserveAspectRatio="none"
              className="h-6 w-1/2 fill-sky-300"
            >
              <path d="M0 14 Q 30 0, 60 14 T 120 14 L 120 28 L 0 28 Z" />
            </svg>
            <svg
              viewBox="0 0 120 28"
              preserveAspectRatio="none"
              className="h-6 w-1/2 fill-sky-300"
            >
              <path d="M0 14 Q 30 0, 60 14 T 120 14 L 120 28 L 0 28 Z" />
            </svg>
          </div>

          {/* Front Wave */}
          <div className="pointer-events-none absolute -top-4 left-0 flex w-[200%] animate-wave-fast">
            <svg
              viewBox="0 0 120 28"
              preserveAspectRatio="none"
              className="h-6 w-1/2 fill-sky-500"
            >
              <path d="M0 14 Q 30 28, 60 14 T 120 14 L 120 28 L 0 28 Z" />
            </svg>
            <svg
              viewBox="0 0 120 28"
              preserveAspectRatio="none"
              className="h-6 w-1/2 fill-sky-500"
            >
              <path d="M0 14 Q 30 28, 60 14 T 120 14 L 120 28 L 0 28 Z" />
            </svg>
          </div>

          {/* Liquid Body */}
          <div className="h-full w-full bg-gradient-to-b from-sky-500 via-sky-500 to-cyan-600" />
        </div>

        {/* Center Readout */}
        <div className="relative z-10 flex h-full flex-col items-center justify-center text-center">
          <span
            className={`text-4xl font-bold tracking-tight transition-colors ${
              clampedFill > 54 ? "text-white drop-shadow-sm" : "text-slate-800"
            }`}
          >
            {percentage}%
          </span>
          <span
            className={`mt-1 text-sm font-semibold transition-colors ${
              clampedFill > 42 ? "text-sky-50" : "text-sky-700"
            }`}
          >
            {currentMl.toLocaleString("vi-VN")} /{" "}
            {goalMl.toLocaleString("vi-VN")} ml
          </span>
          {rawMl !== currentMl && (
            <span
              className={`mt-0.5 text-[11px] transition-colors ${
                clampedFill > 35 ? "text-sky-100/90" : "text-slate-400"
              }`}
            >
              (Tổng uống: {rawMl.toLocaleString("vi-VN")} ml)
            </span>
          )}
        </div>
      </div>

      {reachedGoal && (
        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
          <Sparkles className="h-3.5 w-3.5" />
          Đã hoàn thành mục tiêu — nhắc nhở tạm nghỉ đến mai
        </div>
      )}
    </div>
  );
}
