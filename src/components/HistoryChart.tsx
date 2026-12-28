"use client";

import { useState } from "react";
import { BarChart3, CheckCircle2, Flame, TrendingUp } from "lucide-react";
import { DailySummary } from "@/types/water";

interface HistoryChartProps {
  summaries7: DailySummary[];
  summaries30: DailySummary[];
  streak: number;
}

export function HistoryChart({
  summaries7,
  summaries30,
  streak,
}: HistoryChartProps) {
  const [range, setRange] = useState<7 | 30>(7);
  const data = range === 7 ? summaries7 : summaries30;

  const avgMl = Math.round(
    data.reduce((acc, d) => acc + d.totalEffectiveMl, 0) / (data.length || 1)
  );
  const daysReached = data.filter((d) => d.reachedGoal).length;
  const maxVal = Math.max(
    ...data.map((d) => Math.max(d.totalEffectiveMl, d.goalMl)),
    2000
  );

  return (
    <div className="rounded-3xl bg-white/80 p-5 shadow-sm ring-1 ring-sky-100 backdrop-blur-md">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
            <BarChart3 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-800">
              Thống kê lịch sử
            </h2>
            <p className="text-xs text-slate-500">
              Theo dõi sự đều đặn của bạn
            </p>
          </div>
        </div>

        <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => setRange(7)}
            className={`rounded-lg px-3 py-1 transition ${
              range === 7
                ? "bg-white text-sky-700 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            7 ngày
          </button>
          <button
            type="button"
            onClick={() => setRange(30)}
            className={`rounded-lg px-3 py-1 transition ${
              range === 30
                ? "bg-white text-sky-700 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            30 ngày
          </button>
        </div>
      </div>

      {/* Mini KPI row */}
      <div className="mb-5 grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-sky-50/70 p-3">
          <div className="flex items-center gap-1 text-[11px] font-medium text-sky-700">
            <TrendingUp className="h-3.5 w-3.5" />
            Trung bình
          </div>
          <p className="mt-1 text-base font-bold text-slate-800">
            {avgMl.toLocaleString("vi-VN")} ml
          </p>
        </div>
        <div className="rounded-2xl bg-emerald-50/70 p-3">
          <div className="flex items-center gap-1 text-[11px] font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Đạt mục tiêu
          </div>
          <p className="mt-1 text-base font-bold text-slate-800">
            {daysReached}/{range} ngày
          </p>
        </div>
        <div className="rounded-2xl bg-amber-50/70 p-3">
          <div className="flex items-center gap-1 text-[11px] font-medium text-amber-700">
            <Flame className="h-3.5 w-3.5" />
            Chuỗi hiện tại
          </div>
          <p className="mt-1 text-base font-bold text-slate-800">
            {streak} ngày
          </p>
        </div>
      </div>

      {/* Bar Chart */}
      <div className="relative flex h-44 items-end gap-1.5 pt-4">
        {data.map((day, index) => {
          const barHeight = Math.max(
            4,
            Math.round((day.totalEffectiveMl / maxVal) * 100)
          );
          const showLabel =
            range === 7 || index === 0 || index === data.length - 1 || index % 5 === 0;

          return (
            <div
              key={day.date}
              className="group relative flex h-full flex-1 flex-col items-center justify-end"
            >
              {/* Hover tooltip */}
              <div className="pointer-events-none absolute -top-11 z-20 hidden whitespace-nowrap rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-white shadow-md group-hover:block">
                <div>{day.date}</div>
                <div className="text-sky-300">
                  {day.totalEffectiveMl.toLocaleString("vi-VN")} /{" "}
                  {day.goalMl.toLocaleString("vi-VN")} ml ({day.percentage}%)
                </div>
              </div>

              <div className="flex h-32 w-full items-end justify-center">
                <div
                  className={`w-full max-w-[30px] rounded-t-lg transition-all duration-500 ${
                    day.totalEffectiveMl === 0
                      ? "bg-slate-100"
                      : day.reachedGoal
                      ? "bg-gradient-to-t from-emerald-500 to-teal-400"
                      : "bg-gradient-to-t from-sky-500 to-cyan-400"
                  }`}
                  style={{ height: `${barHeight}%` }}
                />
              </div>

              <span className="mt-2 h-4 text-[10px] font-medium text-slate-400">
                {showLabel ? day.label : ""}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
