import { Minus, Plus } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type { RunningCostResult } from '../lib/vram-engine';

interface RunningCostPanelProps {
  t: TranslationDict;
  hoursPerDay: number;
  onHoursPerDayChange: (h: number) => void;
  electricityPerKwh: number;
  onElectricityChange: (rate: number) => void;
  customMsrp: string;
  onCustomMsrpChange: (v: string) => void;
  defaultMsrp?: number;
  cost: RunningCostResult;
}

export function RunningCostPanel({
  t,
  hoursPerDay,
  onHoursPerDayChange,
  electricityPerKwh,
  onElectricityChange,
  customMsrp,
  onCustomMsrpChange,
  defaultMsrp,
  cost,
}: RunningCostPanelProps) {
  return (
    <section
      aria-labelledby="cost-heading"
      className="bg-white rounded-[24px] p-5 sm:p-6 shadow-[0_2px_16px_rgba(0,0,0,0.06)] space-y-4"
    >
      <h2 id="cost-heading" className="font-display text-lg font-bold text-[#18181B]">
        {t.runningCostTitle}
      </h2>

      {/* Hours a day */}
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-zinc-800">{t.hoursPerDay}</span>
        <div className="inline-flex items-center gap-2">
          <button
            type="button"
            aria-label="Decrease hours per day"
            disabled={hoursPerDay <= 1}
            onClick={() => onHoursPerDayChange(Math.max(1, hoursPerDay - 1))}
            className="w-8 h-8 rounded-full bg-[#F4F4F5] flex items-center justify-center text-zinc-700 hover:bg-zinc-200 disabled:opacity-40 cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="w-10 text-center text-sm font-mono tabular-nums font-bold text-[#18181B]">
            {hoursPerDay}h
          </span>
          <button
            type="button"
            aria-label="Increase hours per day"
            disabled={hoursPerDay >= 24}
            onClick={() => onHoursPerDayChange(Math.min(24, hoursPerDay + 1))}
            className="w-8 h-8 rounded-full bg-[#F4F4F5] flex items-center justify-center text-zinc-700 hover:bg-zinc-200 disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Electricity */}
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="electricity-input" className="text-sm font-medium text-zinc-800">
          {t.electricityLabel}
        </label>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 bg-white">
          <span className="text-xs text-zinc-400">$</span>
          <input
            id="electricity-input"
            type="number"
            min={0.01}
            max={2}
            step={0.01}
            value={electricityPerKwh}
            onChange={(e) => onElectricityChange(Math.max(0.01, Number(e.target.value) || 0.18))}
            className="w-14 text-right text-sm font-mono tabular-nums text-[#18181B] focus:outline-none"
          />
          <span className="text-xs text-zinc-500 whitespace-nowrap">{t.perKwh}</span>
        </div>
      </div>

      {/* Hardware MSRP */}
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="msrp-input" className="text-sm font-medium text-zinc-800">
          {t.hardwareMsrp}
        </label>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 bg-white">
          <span className="text-xs text-zinc-400">$</span>
          <input
            id="msrp-input"
            type="number"
            min={0}
            step={50}
            value={customMsrp}
            onChange={(e) => onCustomMsrpChange(e.target.value)}
            placeholder={defaultMsrp ? String(defaultMsrp) : t.listPricePlaceholder}
            className="w-24 text-right text-sm font-mono tabular-nums text-[#18181B] placeholder:text-zinc-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Comparison Cells */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div className="bg-[#F4F4F5] rounded-2xl p-4">
          <div className="text-xs font-medium text-zinc-500 mb-1">{t.powerAtHome}</div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-display font-bold font-mono tabular-nums text-[#18181B]">
              ${cost.powerMonthlyUsd.toFixed(2)}
            </span>
            <span className="text-xs text-zinc-500">{t.perMonth}</span>
          </div>
          <div className="text-xs font-mono tabular-nums text-zinc-500 mt-1">{cost.systemWatts} W</div>
        </div>

        <div className="bg-[#F4F4F5] rounded-2xl p-4">
          <div className="text-xs font-medium text-zinc-500 mb-1">{t.cloudLabel}</div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-display font-bold font-mono tabular-nums text-[#18181B]">
              ${cost.cloudMonthlyUsd.toLocaleString()}
            </span>
            <span className="text-xs text-zinc-500">{t.perMonth}</span>
          </div>
          <div className="text-xs text-zinc-500 mt-1 truncate" title={cost.cloudDescription}>
            {cost.cloudDescription}
          </div>
        </div>
      </div>

      {cost.breakEvenMonths !== null && (
        <div className="flex items-center justify-between text-xs text-zinc-600 pt-1 px-1">
          <span>{t.breakEvenLabel}</span>
          <span className="font-mono tabular-nums font-bold text-[#18181B]">
            ~{cost.breakEvenMonths} {t.monthsUnit}
          </span>
        </div>
      )}
    </section>
  );
}
