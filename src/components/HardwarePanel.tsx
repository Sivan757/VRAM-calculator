import { Minus, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { HARDWARE_LIST, type HardwareCategory, type HardwareSpec } from '../data/hardware';
import type { TranslationDict } from '../i18n/translations';
import {
  getHardwareMemoryBudget,
  type InferenceEngine,
  type RamType,
  type WorkloadMode,
} from '../lib/vram-engine';

type FilterCategory = 'all' | HardwareCategory | 'custom';

interface HardwarePanelProps {
  t: TranslationDict;
  mode: WorkloadMode;
  selectedHardware: HardwareSpec;
  isCustomMode: boolean;
  customHardware: HardwareSpec;
  onSelectHardware: (hw: HardwareSpec) => void;
  onToggleCustom: (enabled: boolean) => void;
  onUpdateCustom: (patch: Partial<HardwareSpec>) => void;
  gpuCount: number;
  onGpuCountChange: (count: number) => void;
  engine: InferenceEngine;
  onEngineChange: (engine: InferenceEngine) => void;
  allowRamSpill: boolean;
  onAllowRamSpillChange: (v: boolean) => void;
  systemRamGB: number;
  onSystemRamChange: (ram: number) => void;
  ramType: RamType;
  onRamTypeChange: (rt: RamType) => void;
  drivesMonitor: boolean;
  onDrivesMonitorChange: (v: boolean) => void;
}

const SYSTEM_RAM_OPTIONS = [16, 24, 32, 48, 64, 96, 128, 192, 256, 384, 512];

export function HardwarePanel({
  t,
  mode,
  selectedHardware,
  isCustomMode,
  customHardware,
  onSelectHardware,
  onToggleCustom,
  onUpdateCustom,
  gpuCount,
  onGpuCountChange,
  engine,
  onEngineChange,
  allowRamSpill,
  onAllowRamSpillChange,
  systemRamGB,
  onSystemRamChange,
  ramType,
  onRamTypeChange,
  drivesMonitor,
  onDrivesMonitorChange,
}: HardwarePanelProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<FilterCategory>(isCustomMode ? 'custom' : 'all');

  const categories: { id: FilterCategory; label: string }[] = [
    { id: 'all', label: t.catAll },
    { id: 'desktop', label: t.catDesktop },
    { id: 'laptop', label: t.catLaptop },
    { id: 'workstation', label: t.catWorkstation },
    { id: 'datacenter', label: t.catDatacenter },
    { id: 'mac', label: t.catMac },
    { id: 'aibox', label: t.catAibox },
    { id: 'custom', label: t.catCustom },
  ];

  const categoryHeadings: Record<HardwareCategory, string> = {
    desktop: t.catDesktop,
    laptop: t.catLaptop,
    workstation: t.catWorkstation,
    datacenter: t.catDatacenter,
    mac: t.catMac,
    aibox: t.catAibox,
  };

  const filteredHardware = useMemo(() => {
    const q = search.trim().toLowerCase();
    return HARDWARE_LIST.filter((hw) => {
      if (category !== 'all' && category !== 'custom' && hw.category !== category) return false;
      if (!q) return true;
      return (
        hw.name.toLowerCase().includes(q) ||
        hw.vendor.toLowerCase().includes(q) ||
        `${hw.vramGB} gb`.includes(q)
      );
    });
  }, [search, category]);

  const groupedHardware = useMemo(() => {
    const order: HardwareCategory[] = ['desktop', 'laptop', 'workstation', 'datacenter', 'mac', 'aibox'];
    return order
      .map((cat) => ({
        cat,
        items: filteredHardware.filter((h) => h.category === cat),
      }))
      .filter((g) => g.items.length > 0);
  }, [filteredHardware]);

  const activeHw = isCustomMode ? customHardware : selectedHardware;
  const budget = getHardwareMemoryBudget(activeHw, gpuCount, systemRamGB, drivesMonitor);

  const handleCategoryClick = (cat: FilterCategory) => {
    setCategory(cat);
    if (cat === 'custom') {
      onToggleCustom(true);
    } else if (isCustomMode) {
      onToggleCustom(false);
    }
  };

  return (
    <section
      aria-labelledby="hardware-heading"
      className="bg-white rounded-[24px] p-5 sm:p-6 shadow-[0_2px_16px_rgba(0,0,0,0.06)]"
    >
      <h2 id="hardware-heading" className="font-display text-lg font-bold text-[#18181B] mb-4">
        {t.hardwareTitle}
      </h2>

      {/* Search input */}
      <div className="relative mb-3">
        <Search
          className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label={t.searchHardware}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            if (category === 'custom') {
              setCategory('all');
              onToggleCustom(false);
            }
          }}
          placeholder={`${t.searchHardware} (${HARDWARE_LIST.length})`}
          className="w-full pl-10 pr-4 py-2.5 bg-[#F4F4F5] text-sm text-[#18181B] placeholder:text-zinc-500 rounded-xl border border-transparent focus:border-[#F5821F] focus:bg-white focus:outline-none transition-colors"
        />
      </div>

      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="Hardware category"
        className="flex items-center gap-1 overflow-x-auto pb-2 mb-3 picker-scroll"
      >
        {categories.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleCategoryClick(cat.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#F5821F] text-white'
                  : 'bg-[#F4F4F5] text-zinc-700 hover:bg-zinc-200/80 hover:text-[#18181B]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Hardware Picker List OR Custom Form */}
      {category === 'custom' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 py-2 mb-4">
          <label className="block sm:col-span-2">
            <span className="block text-xs font-medium text-zinc-600 mb-1">{t.customName}</span>
            <input
              type="text"
              value={customHardware.name}
              onChange={(e) => onUpdateCustom({ name: e.target.value || 'Custom GPU' })}
              className="w-full px-3 py-2 bg-[#F4F4F5] rounded-xl text-sm text-[#18181B] border border-zinc-200 focus:border-[#F5821F] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-zinc-600 mb-1">{t.customVram}</span>
            <input
              type="number"
              min={4}
              max={2048}
              value={customHardware.vramGB}
              onChange={(e) => onUpdateCustom({ vramGB: Math.max(4, Math.min(2048, Number(e.target.value) || 4)) })}
              className="w-full px-3 py-2 bg-[#F4F4F5] rounded-xl text-sm font-mono tabular-nums text-[#18181B] border border-zinc-200 focus:border-[#F5821F] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-zinc-600 mb-1">{t.customBandwidth}</span>
            <input
              type="number"
              min={50}
              max={16000}
              value={customHardware.bandwidthGBs}
              onChange={(e) =>
                onUpdateCustom({ bandwidthGBs: Math.max(50, Math.min(16000, Number(e.target.value) || 100)) })
              }
              className="w-full px-3 py-2 bg-[#F4F4F5] rounded-xl text-sm font-mono tabular-nums text-[#18181B] border border-zinc-200 focus:border-[#F5821F] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-zinc-600 mb-1">{t.customTflops}</span>
            <input
              type="number"
              min={2}
              max={5000}
              value={customHardware.fp16Tflops}
              onChange={(e) =>
                onUpdateCustom({ fp16Tflops: Math.max(2, Math.min(5000, Number(e.target.value) || 20)) })
              }
              className="w-full px-3 py-2 bg-[#F4F4F5] rounded-xl text-sm font-mono tabular-nums text-[#18181B] border border-zinc-200 focus:border-[#F5821F] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-zinc-600 mb-1">{t.customTdp}</span>
            <input
              type="number"
              min={15}
              max={2000}
              value={customHardware.tdpWatts}
              onChange={(e) =>
                onUpdateCustom({ tdpWatts: Math.max(15, Math.min(2000, Number(e.target.value) || 100)) })
              }
              className="w-full px-3 py-2 bg-[#F4F4F5] rounded-xl text-sm font-mono tabular-nums text-[#18181B] border border-zinc-200 focus:border-[#F5821F] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="flex items-center gap-2.5 sm:col-span-2 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={Boolean(customHardware.unifiedMemory)}
              onChange={(e) =>
                onUpdateCustom({
                  unifiedMemory: e.target.checked,
                  usableFraction: e.target.checked ? 0.75 : undefined,
                  multiGpuCapable: !e.target.checked,
                })
              }
              className="w-4 h-4 accent-[#F5821F] rounded"
            />
            <span className="text-sm text-zinc-700">{t.customUnified}</span>
          </label>
        </div>
      ) : (
        <div className="mb-4">
          <div className="grid grid-cols-[1fr_54px_76px] sm:grid-cols-[1fr_76px_96px] gap-2 px-3 pb-1.5 text-[11px] font-medium text-zinc-500">
            <span>{t.colHardware}</span>
            <span className="text-right">{t.colMemory}</span>
            <span className="text-right">{t.colBandwidth}</span>
          </div>

          <div
            role="radiogroup"
            aria-label={t.hardwareTitle}
            className="max-h-[272px] overflow-y-auto pr-1 space-y-1.5 picker-scroll"
          >
            {groupedHardware.length === 0 ? (
              <div className="py-8 text-center text-sm text-zinc-500">No matching hardware found.</div>
            ) : (
              groupedHardware.map((group) => (
                <div key={group.cat} className="space-y-1.5">
                  {category === 'all' && (
                    <p className="px-2 pt-2 pb-0.5 text-[11px] font-semibold text-zinc-500">
                      {categoryHeadings[group.cat]}
                    </p>
                  )}
                  {group.items.map((hw) => {
                    const checked = !isCustomMode && selectedHardware.id === hw.id;
                    return (
                      <label
                        key={hw.id}
                        className={`grid grid-cols-[1fr_54px_76px] sm:grid-cols-[1fr_76px_96px] items-center gap-2 px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                          checked
                            ? 'border-[#F5821F] bg-[#FFF8F1]'
                            : 'border-zinc-200/80 bg-white hover:bg-zinc-50'
                        }`}
                      >
                        <span className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                          <input
                            type="radio"
                            name="hardware-choice"
                            checked={checked}
                            onChange={() => {
                              onToggleCustom(false);
                              onSelectHardware(hw);
                              if (!hw.multiGpuCapable && gpuCount > 1) {
                                onGpuCountChange(1);
                              }
                            }}
                            className="w-4 h-4 accent-[#F5821F] shrink-0"
                          />
                          <span className="text-[13px] sm:text-sm font-semibold text-[#18181B] truncate">{hw.name}</span>
                        </span>
                        <span className="text-right text-xs sm:text-sm font-mono tabular-nums text-zinc-700 whitespace-nowrap">
                          {hw.vramGB} GB
                        </span>
                        <span className="text-right text-[11px] sm:text-xs font-mono tabular-nums text-zinc-500 whitespace-nowrap">
                          {hw.bandwidthGBs.toLocaleString()} GB/s
                        </span>
                      </label>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Selected Hardware Summary + GPU Count Stepper */}
      <div className="bg-[#F4F4F5] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="text-sm text-[#18181B] flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="font-semibold">{activeHw.name}</span>
          <span className="text-zinc-400" aria-hidden="true">
            ·
          </span>
          <span className="font-mono tabular-nums font-medium">
            {budget.gpuUsableGB.toFixed(1)} GB {t.usable}
          </span>
          {!activeHw.unifiedMemory && allowRamSpill && engine !== 'vllm' && (
            <>
              <span className="text-zinc-400" aria-hidden="true">
                ·
              </span>
              <span className="font-mono tabular-nums text-zinc-600">
                +{budget.ramUsableGB.toFixed(1)} GB {t.systemRam}
              </span>
            </>
          )}
        </div>

        {activeHw.multiGpuCapable && (
          <div className="inline-flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Decrease GPU count"
              disabled={gpuCount <= 1}
              onClick={() => onGpuCountChange(Math.max(1, gpuCount - 1))}
              className="w-8 h-8 rounded-full bg-white border border-zinc-200 flex items-center justify-center text-zinc-700 hover:border-zinc-400 disabled:opacity-40 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-8 text-center text-sm font-mono tabular-nums font-bold text-[#18181B]">
              {gpuCount}×
            </span>
            <button
              type="button"
              aria-label="Increase GPU count"
              disabled={gpuCount >= 8}
              onClick={() => onGpuCountChange(Math.min(8, gpuCount + 1))}
              className="w-8 h-8 rounded-full bg-white border border-zinc-200 flex items-center justify-center text-zinc-700 hover:border-zinc-400 disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Hardware Runtime Options */}
      <div className="space-y-3.5 pt-1 border-t border-zinc-100">
        {mode === 'text' && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <span className="text-sm font-medium text-zinc-800">{t.runsIn}</span>
            <div className="inline-flex items-center p-1 bg-[#F4F4F5] rounded-full">
              <button
                type="button"
                onClick={() => onEngineChange('ollama')}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  engine === 'ollama' ? 'bg-[#F5821F] text-white' : 'text-zinc-600 hover:text-[#18181B]'
                }`}
              >
                Ollama · LM Studio
              </button>
              <button
                type="button"
                onClick={() => onEngineChange('vllm')}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  engine === 'vllm' ? 'bg-[#F5821F] text-white' : 'text-zinc-600 hover:text-[#18181B]'
                }`}
              >
                vLLM
              </button>
            </div>
          </div>
        )}

        {!activeHw.unifiedMemory && mode !== 'finetune' && engine !== 'vllm' && (
          <>
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-zinc-800">{t.spillRam}</div>
                <div className="text-xs text-zinc-500">{t.spillRamHint}</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={allowRamSpill}
                aria-label={t.spillRam}
                onClick={() => onAllowRamSpillChange(!allowRamSpill)}
                className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
                  allowRamSpill ? 'bg-[#F5821F]' : 'bg-zinc-300'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    allowRamSpill ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {allowRamSpill && (
              <>
                <div className="flex items-center justify-between gap-4">
                  <label htmlFor="sys-ram-select" className="text-sm font-medium text-zinc-800">
                    {t.systemRam}
                  </label>
                  <select
                    id="sys-ram-select"
                    value={systemRamGB}
                    onChange={(e) => onSystemRamChange(Number(e.target.value))}
                    className="px-3 py-1.5 rounded-xl border border-zinc-200 bg-white text-sm font-mono tabular-nums text-[#18181B] focus:border-[#F5821F] focus:outline-none cursor-pointer"
                  >
                    {SYSTEM_RAM_OPTIONS.map((gb) => (
                      <option key={gb} value={gb}>
                        {gb} GB
                      </option>
                    ))}
                  </select>
                </div>

                {mode === 'text' && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-zinc-800">{t.ramType}</span>
                    <div className="inline-flex items-center p-1 bg-[#F4F4F5] rounded-full">
                      {(
                        [
                          { id: 'ddr4', label: 'DDR4' },
                          { id: 'ddr5', label: 'DDR5' },
                          { id: 'server', label: t.ramServer },
                        ] as { id: RamType; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onRamTypeChange(opt.id)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            ramType === opt.id
                              ? 'bg-[#F5821F] text-white'
                              : 'text-zinc-600 hover:text-[#18181B]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {!activeHw.unifiedMemory && (
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-zinc-800">{t.drivesMonitor}</div>
              <div className="text-xs text-zinc-500">{t.drivesMonitorHint}</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={drivesMonitor}
              aria-label={t.drivesMonitor}
              onClick={() => onDrivesMonitorChange(!drivesMonitor)}
              className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
                drivesMonitor ? 'bg-[#F5821F]' : 'bg-zinc-300'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  drivesMonitor ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
