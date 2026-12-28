"use client";

import { Clock, Trash2 } from "lucide-react";
import { formatTimeVN, getDrinkOption } from "@/lib/hydration";
import { WaterLog } from "@/types/water";

interface TodayLogsProps {
  logs: WaterLog[];
  onDeleteLog: (id: string) => void;
}

export function TodayLogs({ logs, onDeleteLog }: TodayLogsProps) {
  return (
    <div className="rounded-3xl bg-white/80 p-5 shadow-sm ring-1 ring-sky-100 backdrop-blur-md">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-sky-600" />
          <h2 className="text-sm font-semibold text-slate-800">
            Nhật ký hôm nay
          </h2>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">
          {logs.length} lần
        </span>
      </div>

      {logs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 py-8 text-center">
          <p className="text-sm font-medium text-slate-500">
            Chưa có lần uống nước nào hôm nay
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Bấm một nút ở trên để ghi nhận ly nước đầu tiên nhé!
          </p>
        </div>
      ) : (
        <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
          {logs.map((log) => {
            const drink = getDrinkOption(log.drinkType);
            return (
              <li
                key={log.id}
                className="flex items-center justify-between rounded-2xl bg-slate-50/80 px-3.5 py-2.5 transition hover:bg-sky-50/60"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-lg shadow-xs ring-1 ring-slate-100">
                    {drink.emoji}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {drink.label}{" "}
                      <span className="text-sky-700">+{log.amountMl} ml</span>
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {formatTimeVN(log.loggedAt)}
                      {log.hydrationFactor < 1
                        ? ` • Bù nước thực tế: ${log.effectiveMl} ml`
                        : ""}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteLog(log.id)}
                  title="Xóa bản ghi này"
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
