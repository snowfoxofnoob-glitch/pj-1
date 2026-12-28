"use client";

import { useState } from "react";
import { Flame, Plus, Sun } from "lucide-react";
import { DRINK_OPTIONS, getDrinkOption } from "@/lib/hydration";
import { DrinkTypeId } from "@/types/water";

interface QuickLogPanelProps {
  quickAmounts: number[];
  boostActive: boolean;
  boostMl: number;
  onLogWater: (amountMl: number, drinkType: DrinkTypeId) => void;
  onToggleBoost: () => void;
}

export function QuickLogPanel({
  quickAmounts,
  boostActive,
  boostMl,
  onLogWater,
  onToggleBoost,
}: QuickLogPanelProps) {
  const [selectedDrink, setSelectedDrink] = useState<DrinkTypeId>("water");
  const [customAmount, setCustomAmount] = useState<string>("");

  const activeDrink = getDrinkOption(selectedDrink);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(customAmount, 10);
    if (!Number.isNaN(parsed) && parsed >= 10 && parsed <= 3000) {
      onLogWater(parsed, selectedDrink);
      setCustomAmount("");
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-white/80 p-5 shadow-sm ring-1 ring-sky-100 backdrop-blur-md">
      {/* Chọn loại đồ uống */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800">
            Loại đồ uống
          </h2>
          <span className="text-xs font-medium text-sky-600">
            {activeDrink.emoji} {activeDrink.label} • {activeDrink.description}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {DRINK_OPTIONS.map((drink) => {
            const isSelected = drink.id === selectedDrink;
            return (
              <button
                key={drink.id}
                type="button"
                onClick={() => setSelectedDrink(drink.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                  isSelected
                    ? "bg-sky-600 text-white shadow-sm shadow-sky-200"
                    : "bg-slate-100/80 text-slate-600 hover:bg-sky-50 hover:text-sky-700"
                }`}
              >
                <span>{drink.emoji}</span>
                <span>{drink.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Nút ghi nhận 1 chạm */}
      <div>
        <h2 className="mb-2 text-sm font-semibold text-slate-800">
          Ghi nhận nhanh 1 chạm
        </h2>
        <div className="grid grid-cols-3 gap-2.5">
          {quickAmounts.map((amount) => {
            const effective = Math.round(amount * activeDrink.factor);
            return (
              <button
                key={amount}
                type="button"
                onClick={() => onLogWater(amount, selectedDrink)}
                className="group flex flex-col items-center justify-center rounded-2xl border border-sky-100 bg-gradient-to-b from-sky-50/70 to-white px-3 py-3.5 transition-all hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md active:scale-95"
              >
                <span className="text-lg font-bold text-sky-700 group-hover:text-sky-600">
                  +{amount} ml
                </span>
                <span className="mt-0.5 text-[11px] text-slate-400">
                  {activeDrink.factor < 1
                    ? `≈ ${effective} ml bù nước`
                    : "Bù nước 100%"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Nhập dung tích tùy chỉnh */}
      <form onSubmit={handleCustomSubmit} className="flex gap-2">
        <input
          type="number"
          min={10}
          max={3000}
          step={10}
          value={customAmount}
          onChange={(e) => setCustomAmount(e.target.value)}
          placeholder="Nhập dung tích khác (ml)..."
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-100"
        />
        <button
          type="submit"
          disabled={!customAmount}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Plus className="h-4 w-4" />
          Thêm
        </button>
      </form>

      {/* Nút cộng nhanh cho ngày vận động / trời nóng */}
      <button
        type="button"
        onClick={onToggleBoost}
        className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition-all ${
          boostActive
            ? "border-orange-200 bg-orange-50/90 text-orange-800"
            : "border-slate-200/80 bg-slate-50/70 text-slate-600 hover:border-orange-200 hover:bg-orange-50/40"
        }`}
      >
        <div className="flex items-center gap-2.5">
          {boostActive ? (
            <Flame className="h-5 w-5 text-orange-500" />
          ) : (
            <Sun className="h-5 w-5 text-amber-500" />
          )}
          <div>
            <p className="text-xs font-semibold">
              Ngày vận động / Trời nóng (+300 ml)
            </p>
            <p className="text-[11px] opacity-75">
              {boostActive
                ? `Đang cộng thêm +${boostMl} ml vào mục tiêu hôm nay`
                : "Bật để tăng thêm mục tiêu riêng cho hôm nay"}
            </p>
          </div>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
            boostActive
              ? "bg-orange-500 text-white"
              : "bg-white text-slate-500 ring-1 ring-slate-200"
          }`}
        >
          {boostActive ? "Đang bật" : "Bật"}
        </span>
      </button>
    </div>
  );
}
