import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Layers,
  Link2,
  Loader2,
  Minus,
  Play,
  Plus,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { HardwareCombobox } from '@/components/HardwareCombobox';
import { ModelCombobox } from '@/components/ModelCombobox';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { useCalculator } from '@/context/CalculatorContext';
import { getModelHint } from '@/data/model-hints';
import { IMAGE_MODELS, VIDEO_MODELS, type LLMModelSpec } from '@/data/models';
import {
  MAX_USER_CONTEXT_TOKENS,
  QUANT_OPTIONS,
  calculateModelWeightsGB,
  calculateTextVRAM,
  formatContextShort,
  getHardwareMemoryBudget,
  type CachePrecision,
  type FineTuneMethod,
  type OptimizerType,
  type QuantKey,
  type RamType,
  type VerdictStatus,
  type WorkloadMode,
} from '@/lib/vram-engine';

const QUICK_QUANTS: QuantKey[] = ['bf16', 'q8', 'q6', 'q4', 'q3'];
const CONTEXT_PRESETS = [
  4096,
  8192,
  16384,
  32768,
  65536,
  131072,
  262144,
  524288,
  1048576,
] as const;

const MIN_CTX_LOG = Math.log2(2048); // 11
const MAX_CTX_LOG = Math.log2(MAX_USER_CONTEXT_TOKENS); // 20 (1M)

function tokensToSliderPos(tokens: number): number {
  const clamped = Math.max(2048, Math.min(MAX_USER_CONTEXT_TOKENS, tokens));
  return Math.log2(clamped);
}

function sliderPosToTokens(pos: number): number {
  const raw = Math.pow(2, pos);
  if (raw >= MAX_USER_CONTEXT_TOKENS * 0.97) return MAX_USER_CONTEXT_TOKENS;
  // Snap to clean increments (2K below 64K, 8K up to 256K, 16K above 256K)
  const step = raw < 65536 ? 2048 : raw < 262144 ? 8192 : 16384;
  return Math.max(2048, Math.min(MAX_USER_CONTEXT_TOKENS, Math.round(raw / step) * step));
}

function StatusDot({ status }: { status: VerdictStatus }) {
  const color =
    status === 'comfortable'
      ? 'bg-[#28CD41]'
      : status === 'tight'
        ? 'bg-[#FF9500]'
        : status === 'spills'
          ? 'bg-[#D95B00]'
          : 'bg-[#FF3B30]';
  return <span className={`w-2 h-2 rounded-full shrink-0 ${color}`} aria-hidden="true" />;
}

function SectionToggle({
  open,
  onToggle,
  openLabel,
  closedLabel,
  controlsId,
}: {
  open: boolean;
  onToggle: () => void;
  openLabel: string;
  closedLabel: string;
  controlsId: string;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={controlsId}
      onClick={onToggle}
      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6E6E73] hover:text-[#1D1D1F] px-2 py-1 rounded-lg hover:bg-black/[0.04] transition-colors cursor-pointer shrink-0"
    >
      <span>{open ? openLabel : closedLabel}</span>
      <ChevronDown
        className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        aria-hidden="true"
      />
    </button>
  );
}

export function CalculatorPage() {
  const {
    locale,
    t,
    mode,
    setMode,
    activeHardware,
    isCustomHw,
    setIsCustomHw,
    customHardware,
    updateCustomHardware,
    setSelectedHardware,
    setHardwareMemoryOption,
    gpuCount,
    setGpuCount,
    engine,
    setEngine,
    allowRamSpill,
    setAllowRamSpill,
    systemRamGB,
    setSystemRamGB,
    ramType,
    setRamType,
    drivesMonitor,
    setDrivesMonitor,
    allLLMs,
    addCustomLLM,
    selectedLLM,
    setSelectedLLM,
    selectedImageModel,
    setSelectedImageModel,
    selectedVideoModel,
    setSelectedVideoModel,
    quant,
    setQuant,
    autoContext,
    setAutoContext,
    contextTokens,
    setContextTokens,
    cachePrecision,
    setCachePrecision,
    concurrentChats,
    setConcurrentChats,
    imgPrecision,
    setImgPrecision,
    imgResolution,
    setImgResolution,
    imgSteps,
    setImgSteps,
    imgBatch,
    setImgBatch,
    vidPrecision,
    setVidPrecision,
    vidResolution,
    setVidResolution,
    vidDuration,
    setVidDuration,
    vidOffloadEncoder,
    setVidOffloadEncoder,
    ftMethod,
    setFtMethod,
    ftOptimizer,
    setFtOptimizer,
    ftLoraRank,
    setFtLoraRank,
    ftSeqLen,
    setFtSeqLen,
    ftBatchSize,
    setFtBatchSize,
    ftGradCkpt,
    setFtGradCkpt,
    hoursPerDay,
    setHoursPerDay,
    electricityPerKwh,
    setElectricityPerKwh,
    customMsrp,
    setCustomMsrp,
    runningCost,
    textResult,
    imageResult,
    videoResult,
    finetuneResult,
    activeBreakdown,
    activeVerdict,
    deployCommand,
    handleApplySuggestion,
    handleCopyShareLink,
    setSpeedModalOpen,
    setReportModalOpen,
  } = useCalculator();

  // Inline section-level expansion states (collapsed by default for clean Apple look)
  const [hwDetailsOpen, setHwDetailsOpen] = useState(false);
  const [modelDetailsOpen, setModelDetailsOpen] = useState(false);
  const [quantDetailsOpen, setQuantDetailsOpen] = useState(false);
  const [ctxDetailsOpen, setCtxDetailsOpen] = useState(false);

  // Inline hub import state inside Model section
  const [hubSource, setHubSource] = useState<'modelscope' | 'hf'>('modelscope');
  const [repoInput, setRepoInput] = useState('');
  const [fetchingHub, setFetchingHub] = useState(false);
  const [hubErr, setHubErr] = useState<string | null>(null);

  const isZh = locale === 'zh';
  const expandLabel = isZh ? '详细设置' : 'Details';
  const collapseLabel = isZh ? '收起' : 'Hide';

  const maxGpus = activeHardware.maxCount ?? 8;
  const budget = getHardwareMemoryBudget(activeHardware, gpuCount, systemRamGB, drivesMonitor);
  const activeCtx = autoContext ? textResult.effectiveContext : contextTokens;
  const exceedsNativeCtx = mode === 'text' && !autoContext && activeCtx > selectedLLM.maxContext;
  const modelHint = getModelHint(
    mode === 'images' ? selectedImageModel.id : mode === 'video' ? selectedVideoModel.id : selectedLLM.id,
    locale
  );

  const activeHubRepos =
    mode === 'images'
      ? { hf: selectedImageModel.hfRepo, ms: selectedImageModel.modelscopeRepo, license: selectedImageModel.license }
      : mode === 'video'
        ? { hf: selectedVideoModel.hfRepo, ms: selectedVideoModel.modelscopeRepo, license: selectedVideoModel.license }
        : { hf: selectedLLM.hfRepo, ms: selectedLLM.modelscopeRepo, license: selectedLLM.license };

  const visibleQuants = quantDetailsOpen
    ? QUANT_OPTIONS
    : QUANT_OPTIONS.filter((o) => QUICK_QUANTS.includes(o.key) || o.key === quant);

  const verdictMeta: Record<
    VerdictStatus,
    { label: string; bg: string; border: string; text: string; Icon: typeof CheckCircle2 }
  > = {
    comfortable: {
      label: t.verdictComfortable,
      bg: 'bg-[#EBF9EE]',
      border: 'border-[#28CD41]/30',
      text: 'text-[#157333]',
      Icon: CheckCircle2,
    },
    tight: {
      label: t.verdictTight,
      bg: 'bg-[#FFF7E6]',
      border: 'border-[#FF9500]/35',
      text: 'text-[#9A5500]',
      Icon: AlertTriangle,
    },
    spills: {
      label: t.verdictSpills,
      bg: 'bg-[#FFF3E8]',
      border: 'border-[#D95B00]/30',
      text: 'text-[#A64200]',
      Icon: Layers,
    },
    wont_fit: {
      label: t.verdictWontFit,
      bg: 'bg-[#FFF0F0]',
      border: 'border-[#FF3B30]/30',
      text: 'text-[#C40014]',
      Icon: XCircle,
    },
  };
  const vStyle = verdictMeta[activeVerdict];
  const VerdictIcon = vStyle.Icon;

  const totalBarDenom = Math.max(1, activeBreakdown.gpuTotalGB + activeBreakdown.inRamGB);
  const pct = (val: number) => `${Math.min(100, Math.max(0, (val / totalBarDenom) * 100)).toFixed(2)}%`;

  const copyCommand = async () => {
    try {
      await navigator.clipboard.writeText(deployCommand);
    } catch {
      // ignore
    }
    toast.success(t.copiedToast);
  };

  const handleFetchHub = async () => {
    const trimmed = repoInput.trim();
    if (!trimmed) return;
    setFetchingHub(true);
    setHubErr(null);
    try {
      const res = await fetch(
        `/api/hf-model?repo=${encodeURIComponent(trimmed)}&source=${encodeURIComponent(hubSource)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setHubErr(data.error || t.hfLookupError);
      } else {
        const imported = data as LLMModelSpec;
        addCustomLLM(imported);
        setSelectedLLM(imported);
        setMode('text');
        setRepoInput('');
        toast.success(`${imported.name} (${imported.totalParamsB}B)`);
      }
    } catch {
      setHubErr(t.hfLookupError);
    } finally {
      setFetchingHub(false);
    }
  };

  const firstSuggestion = mode === 'text' ? textResult.suggestions[0] : undefined;

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-6 sm:pt-9 pb-20 lg:pb-12">
      {/* Minimal Header Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-[34px] font-bold tracking-tight text-[#1D1D1F] leading-tight">
            {t.heroTitle}
          </h1>
          <p className="text-sm text-[#6E6E73] mt-1">{t.quickSubtitle}</p>
        </div>

        {mode !== 'text' && (
          <button
            type="button"
            onClick={() => setMode('text')}
            className="self-start sm:self-auto px-3 py-1.5 rounded-full bg-[#0071E3]/10 text-[#0071E3] text-xs font-medium hover:bg-[#0071E3]/15 transition-colors cursor-pointer"
          >
            {mode === 'images' ? t.modeImages : mode === 'video' ? t.modeVideo : t.modeFinetune} ×
          </button>
        )}
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] gap-5 items-start">
        {/* LEFT: Unified Minimal Configuration Card with Inline Section Detail Forms */}
        <Card className="rounded-[22px] border-black/[0.06] shadow-[0_2px_14px_rgba(0,0,0,0.03)] bg-white py-0">
          <CardContent className="p-5 sm:p-6 space-y-5">
            {/* ============================================================
                SECTION 1: HARDWARE / GPU
               ============================================================ */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
                <span className="text-[13px] font-semibold text-[#1D1D1F] whitespace-nowrap">{t.quickStepGpu}</span>
                <div className="flex items-center gap-2 ml-auto">
                  <span className="text-xs font-mono tabular-nums text-[#6E6E73] whitespace-nowrap">
                    {budget.gpuUsableGB.toFixed(1)} GB {t.usable}
                  </span>
                  {activeHardware.multiGpuCapable && (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Decrease GPU count"
                        disabled={gpuCount <= 1}
                        onClick={() => setGpuCount(Math.max(1, gpuCount - 1))}
                        className="w-6 h-6 rounded-full bg-[#F5F5F7] hover:bg-[#E8E8ED] flex items-center justify-center text-[#1D1D1F] disabled:opacity-35 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-mono tabular-nums font-semibold text-[#1D1D1F]">
                        {gpuCount}×
                      </span>
                      <button
                        type="button"
                        aria-label="Increase GPU count"
                        disabled={gpuCount >= maxGpus}
                        onClick={() => setGpuCount(Math.min(maxGpus, gpuCount + 1))}
                        className="w-6 h-6 rounded-full bg-[#F5F5F7] hover:bg-[#E8E8ED] flex items-center justify-center text-[#1D1D1F] disabled:opacity-35 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                  <SectionToggle
                    open={hwDetailsOpen}
                    onToggle={() => setHwDetailsOpen((v) => !v)}
                    openLabel={collapseLabel}
                    closedLabel={expandLabel}
                    controlsId="hw-details-form"
                  />
                </div>
              </div>

              <HardwareCombobox
                t={t}
                selected={activeHardware}
                isCustom={isCustomHw}
                onSelect={(hw) => {
                  setIsCustomHw(false);
                  setSelectedHardware(hw);
                  const cap = hw.maxCount ?? 8;
                  if (!hw.multiGpuCapable && gpuCount > 1) setGpuCount(1);
                  else if (gpuCount > cap) setGpuCount(cap);
                }}
              />

              {/* Unified Memory Tier Selector (Macs / Strix Halo / Jetson) */}
              {!isCustomHw && activeHardware.memoryOptions && activeHardware.memoryOptions.length > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <span className="text-[11px] text-[#6E6E73]">
                    {isZh ? '统一内存配置' : 'Unified Memory'}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeHardware.memoryOptions.map((gb) => {
                      const active = activeHardware.vramGB === gb;
                      return (
                        <button
                          key={gb}
                          type="button"
                          onClick={() => setHardwareMemoryOption(gb)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#0071E3] text-white'
                              : 'bg-[#F5F5F7] text-[#1D1D1F] hover:bg-[#E8E8ED]'
                          }`}
                        >
                          {gb} GB
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Subtle 1-line Hardware Spec Summary */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono tabular-nums text-[#86868B] px-0.5">
                {activeHardware.arch && (
                  <>
                    <span>{activeHardware.arch}</span>
                    <span className="text-black/20" aria-hidden="true">·</span>
                  </>
                )}
                <span>{activeHardware.fp16Tflops} TFLOPS FP16</span>
                <span className="text-black/20" aria-hidden="true">·</span>
                <span>{activeHardware.tdpWatts}W TDP</span>
                <span className="text-black/20" aria-hidden="true">·</span>
                <span>{engine === 'vllm' ? 'vLLM' : 'Ollama · LM Studio'}</span>
              </div>

              {/* Inline Expandable Hardware Details Form */}
              {hwDetailsOpen && (
                <div
                  id="hw-details-form"
                  className="rounded-2xl bg-[#F5F5F7]/75 border border-black/[0.06] p-4 space-y-4"
                >
                  {/* Inference Engine */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-[#1D1D1F]">{t.runsIn}</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setEngine('ollama')}
                        className={`py-2 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                          engine === 'ollama'
                            ? 'border-[#0071E3] bg-white text-[#0071E3] shadow-xs'
                            : 'border-black/[0.07] bg-white/50 text-[#1D1D1F]'
                        }`}
                      >
                        Ollama · LM Studio
                      </button>
                      <button
                        type="button"
                        onClick={() => setEngine('vllm')}
                        className={`py-2 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                          engine === 'vllm'
                            ? 'border-[#0071E3] bg-white text-[#0071E3] shadow-xs'
                            : 'border-black/[0.07] bg-white/50 text-[#1D1D1F]'
                        }`}
                      >
                        vLLM
                      </button>
                    </div>
                  </div>

                  {/* Discrete GPU: RAM Spill & Monitor Reserve */}
                  {!activeHardware.unifiedMemory && (
                    <div className="space-y-3 pt-2 border-t border-black/[0.06]">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-medium text-[#1D1D1F]">{t.spillRam}</div>
                          <div className="text-[11px] text-[#6E6E73]">{t.spillRamHint}</div>
                        </div>
                        <Switch
                          checked={allowRamSpill}
                          onCheckedChange={(c) => setAllowRamSpill(Boolean(c))}
                          disabled={engine === 'vllm'}
                        />
                      </div>

                      {allowRamSpill && (
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-[11px] text-[#6E6E73]">{t.systemRam}</Label>
                            <Select
                              value={String(systemRamGB)}
                              onValueChange={(v) => v && setSystemRamGB(Number(v))}
                            >
                              <SelectTrigger className="w-full rounded-xl h-8 bg-white text-xs font-mono">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {[16, 32, 48, 64, 96, 128, 192, 256, 384, 512, 768, 1024].map((gb) => (
                                  <SelectItem key={gb} value={String(gb)}>
                                    {gb} GB
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] text-[#6E6E73]">{t.ramType}</Label>
                            <Select value={ramType} onValueChange={(v) => v && setRamType(v as RamType)}>
                              <SelectTrigger className="w-full rounded-xl h-8 bg-white text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="ddr4">DDR4</SelectItem>
                                <SelectItem value="ddr5">DDR5</SelectItem>
                                <SelectItem value="server">{t.ramServer}</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-medium text-[#1D1D1F]">{t.drivesMonitor}</div>
                          <div className="text-[11px] text-[#6E6E73]">{t.drivesMonitorHint}</div>
                        </div>
                        <Switch checked={drivesMonitor} onCheckedChange={(c) => setDrivesMonitor(Boolean(c))} />
                      </div>
                    </div>
                  )}

                  {/* Custom Hardware Override */}
                  <div className="space-y-2.5 pt-2 border-t border-black/[0.06]">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-medium text-[#1D1D1F]">{t.catCustom} GPU</Label>
                      <Switch checked={isCustomHw} onCheckedChange={(c) => setIsCustomHw(Boolean(c))} />
                    </div>
                    {isCustomHw && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <div className="space-y-1">
                          <Label className="text-[11px] text-[#6E6E73]">VRAM (GB)</Label>
                          <Input
                            type="number"
                            min={4}
                            max={2048}
                            value={customHardware.vramGB}
                            onChange={(e) =>
                              updateCustomHardware({ vramGB: Math.max(4, Number(e.target.value) || 24) })
                            }
                            className="rounded-xl h-8 bg-white text-xs font-mono"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px] text-[#6E6E73]">GB/s</Label>
                          <Input
                            type="number"
                            min={50}
                            max={16000}
                            value={customHardware.bandwidthGBs}
                            onChange={(e) =>
                              updateCustomHardware({ bandwidthGBs: Math.max(50, Number(e.target.value) || 900) })
                            }
                            className="rounded-xl h-8 bg-white text-xs font-mono"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px] text-[#6E6E73]">FP16 TFLOPS</Label>
                          <Input
                            type="number"
                            min={1}
                            max={10000}
                            value={customHardware.fp16Tflops}
                            onChange={(e) =>
                              updateCustomHardware({ fp16Tflops: Math.max(1, Number(e.target.value) || 120) })
                            }
                            className="rounded-xl h-8 bg-white text-xs font-mono"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px] text-[#6E6E73]">TDP (W)</Label>
                          <Input
                            type="number"
                            min={15}
                            max={2500}
                            value={customHardware.tdpWatts}
                            onChange={(e) =>
                              updateCustomHardware({ tdpWatts: Math.max(15, Number(e.target.value) || 350) })
                            }
                            className="rounded-xl h-8 bg-white text-xs font-mono"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Running Cost Inline Estimator */}
                  <div className="space-y-2.5 pt-2 border-t border-black/[0.06]">
                    <div className="text-xs font-medium text-[#1D1D1F]">{t.runningCostTitle}</div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <Label className="text-[11px] text-[#6E6E73]">{t.hoursPerDay}</Label>
                        <Input
                          type="number"
                          min={0.5}
                          max={24}
                          step={0.5}
                          value={hoursPerDay}
                          onChange={(e) => setHoursPerDay(Math.max(0.5, Number(e.target.value) || 4))}
                          className="rounded-xl h-8 bg-white text-xs font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] text-[#6E6E73]">$/kWh</Label>
                        <Input
                          type="number"
                          min={0.01}
                          max={2}
                          step={0.01}
                          value={electricityPerKwh}
                          onChange={(e) => setElectricityPerKwh(Math.max(0.01, Number(e.target.value) || 0.18))}
                          className="rounded-xl h-8 bg-white text-xs font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] text-[#6E6E73]">MSRP ($)</Label>
                        <Input
                          type="number"
                          placeholder={String(activeHardware.msrpUsd ?? 2000)}
                          value={customMsrp}
                          onChange={(e) => setCustomMsrp(e.target.value)}
                          className="rounded-xl h-8 bg-white text-xs font-mono"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6E6E73] bg-white rounded-xl px-3 py-2 border border-black/[0.05]">
                      <span>
                        {t.powerAtHome}:{' '}
                        <strong className="font-mono text-[#1D1D1F]">
                          ${runningCost.powerMonthlyUsd.toFixed(2)}/mo
                        </strong>{' '}
                        ({runningCost.systemWatts}W)
                      </span>
                      <span>
                        {t.cloudLabel}:{' '}
                        <strong className="font-mono text-[#1D1D1F]">${runningCost.cloudMonthlyUsd}/mo</strong>
                      </span>
                      {runningCost.breakEvenMonths !== null && (
                        <span className="text-[#0071E3] font-medium font-mono">
                          {runningCost.breakEvenMonths} {t.monthsUnit}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Separator className="bg-black/[0.06]" />

            {/* ============================================================
                SECTION 2: OPEN-SOURCE MODEL & WORKLOAD
               ============================================================ */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-[#1D1D1F]">
                  {mode === 'images' ? t.modeImages : mode === 'video' ? t.modeVideo : t.quickStepModel}
                </span>
                <div className="flex items-center gap-2">
                  <Link
                    to="/models"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0071E3] hover:underline"
                  >
                    <span>{t.browseCatalog}</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </Link>
                  <SectionToggle
                    open={modelDetailsOpen}
                    onToggle={() => setModelDetailsOpen((v) => !v)}
                    openLabel={collapseLabel}
                    closedLabel={expandLabel}
                    controlsId="model-details-form"
                  />
                </div>
              </div>

              {mode === 'images' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {IMAGE_MODELS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedImageModel(m)}
                      className={`px-3 py-2 rounded-xl border text-left text-xs transition-colors cursor-pointer ${
                        selectedImageModel.id === m.id
                          ? 'border-[#0071E3] bg-[#0071E3]/[0.05] font-semibold text-[#1D1D1F]'
                          : 'border-black/[0.07] bg-[#F5F5F7]/60 text-[#1D1D1F] hover:bg-[#F5F5F7]'
                      }`}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
              ) : mode === 'video' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {VIDEO_MODELS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedVideoModel(m)}
                      className={`px-3 py-2 rounded-xl border text-left text-xs transition-colors cursor-pointer ${
                        selectedVideoModel.id === m.id
                          ? 'border-[#0071E3] bg-[#0071E3]/[0.05] font-semibold text-[#1D1D1F]'
                          : 'border-black/[0.07] bg-[#F5F5F7]/60 text-[#1D1D1F] hover:bg-[#F5F5F7]'
                      }`}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
              ) : (
                <ModelCombobox
                  t={t}
                  locale={locale}
                  models={allLLMs}
                  selected={selectedLLM}
                  onSelect={setSelectedLLM}
                  onAddCustomModel={addCustomLLM}
                  hardware={activeHardware}
                  gpuCount={gpuCount}
                  engine={engine}
                  allowRamSpill={allowRamSpill}
                  systemRamGB={systemRamGB}
                  ramType={ramType}
                  drivesMonitor={drivesMonitor}
                />
              )}

              {/* Quiet Model Capability Hint + ModelScope / Hugging Face Links */}
              <div className="rounded-xl bg-[#F5F5F7]/75 px-3.5 py-2.5 space-y-1.5">
                <p className="text-xs text-[#424245] leading-relaxed">{modelHint}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6E6E73]">
                  <span className="inline-flex items-center gap-2">
                    <span>{activeHubRepos.license}</span>
                    {mode === 'text' && selectedLLM.releasedAt && (
                      <span className="font-mono text-[#86868B]">{selectedLLM.releasedAt}</span>
                    )}
                  </span>
                  <div className="flex items-center gap-3">
                    <a
                      href={`https://modelscope.cn/models/${activeHubRepos.ms}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#0071E3] hover:underline"
                    >
                      <span>{t.modelScopeLabel}</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                    <span className="text-black/15" aria-hidden="true">
                      |
                    </span>
                    <a
                      href={`https://huggingface.co/${activeHubRepos.hf}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#0071E3] hover:underline"
                    >
                      <span>{t.huggingFaceLabel}</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>

              {/* Inline Expandable Model Details Form (Workload Mode + Hub Repo Import + Image/Video/Finetune) */}
              {modelDetailsOpen && (
                <div
                  id="model-details-form"
                  className="rounded-2xl bg-[#F5F5F7]/75 border border-black/[0.06] p-4 space-y-4"
                >
                  {/* Workload Mode Switch */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-[#1D1D1F]">{t.tabWorkload}</Label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {(
                        [
                          ['text', t.modeText],
                          ['images', t.modeImages],
                          ['video', t.modeVideo],
                          ['finetune', t.modeFinetune],
                        ] as [WorkloadMode, string][]
                      ).map(([m, label]) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMode(m)}
                          className={`px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                            mode === m
                              ? 'border-[#0071E3] bg-white text-[#0071E3] shadow-xs'
                              : 'border-black/[0.07] bg-white/50 text-[#1D1D1F]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Direct ModelScope / Hugging Face Import */}
                  <div className="space-y-2 pt-2 border-t border-black/[0.06]">
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-xs font-medium text-[#1D1D1F]">{t.modelHubLookupToggle}</Label>
                      <div className="inline-flex items-center rounded-lg bg-black/[0.05] p-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setHubSource('modelscope')}
                          className={`px-2 py-0.5 rounded-md font-medium cursor-pointer ${
                            hubSource === 'modelscope' ? 'bg-white text-[#1D1D1F] shadow-xs' : 'text-[#6E6E73]'
                          }`}
                        >
                          ModelScope
                        </button>
                        <button
                          type="button"
                          onClick={() => setHubSource('hf')}
                          className={`px-2 py-0.5 rounded-md font-medium cursor-pointer ${
                            hubSource === 'hf' ? 'bg-white text-[#1D1D1F] shadow-xs' : 'text-[#6E6E73]'
                          }`}
                        >
                          Hugging Face
                        </button>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Input
                        value={repoInput}
                        onChange={(e) => setRepoInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleFetchHub();
                        }}
                        placeholder={t.modelHubPlaceholder}
                        className="rounded-xl h-8 bg-white text-xs font-mono"
                      />
                      <Button
                        size="sm"
                        onClick={handleFetchHub}
                        disabled={fetchingHub || !repoInput.trim()}
                        className="rounded-xl h-8 px-3 text-xs bg-[#0071E3] hover:bg-[#0077ED] text-white shrink-0 cursor-pointer"
                      >
                        {fetchingHub ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>{t.hfLookupBtn}</span>
                      </Button>
                    </div>
                    {hubErr && <p className="text-xs text-[#D70015]">{hubErr}</p>}
                  </div>
                </div>
              )}
            </div>

            <Separator className="bg-black/[0.06]" />

            {/* ============================================================
                SECTION 3 & 4: TEXT MODE (QUANTIZATION + 1M CONTEXT) OR IMAGE/VIDEO/FINETUNE
               ============================================================ */}
            {mode === 'text' ? (
              <>
                {/* SECTION 3: QUANTIZATION */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[#1D1D1F]">{t.quickStepQuant}</span>
                    <SectionToggle
                      open={quantDetailsOpen}
                      onToggle={() => setQuantDetailsOpen((v) => !v)}
                      openLabel={collapseLabel}
                      closedLabel={isZh ? '全部 8 档' : 'All 8 levels'}
                      controlsId="quant-details-grid"
                    />
                  </div>
                  <div
                    id="quant-details-grid"
                    className={`grid gap-2 ${
                      quantDetailsOpen ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3 sm:grid-cols-5'
                    }`}
                    role="radiogroup"
                    aria-label={t.quickStepQuant}
                  >
                    {visibleQuants.map((opt) => {
                      const active = quant === opt.key;
                      const weightGB = calculateModelWeightsGB(selectedLLM.totalParamsB, opt.key);
                      const preview = calculateTextVRAM({
                        hardware: activeHardware,
                        gpuCount,
                        engine,
                        allowRamSpill,
                        systemRamGB,
                        ramType,
                        drivesMonitor,
                        model: selectedLLM,
                        quant: opt.key,
                        autoContext,
                        contextTokens,
                        cachePrecision,
                        concurrentChats,
                      });
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setQuant(opt.key)}
                          className={`flex flex-col items-start px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'border-[#0071E3] bg-[#0071E3]/[0.06] shadow-[0_0_0_1px_rgba(0,113,227,0.18)]'
                              : 'border-black/[0.07] bg-[#F5F5F7]/50 hover:bg-[#F5F5F7]'
                          }`}
                        >
                          <div className="w-full flex items-center justify-between gap-1">
                            <span className="text-xs font-semibold text-[#1D1D1F]">{opt.label}</span>
                            <StatusDot status={preview.verdict} />
                          </div>
                          <span className="text-[11px] font-mono tabular-nums text-[#6E6E73] mt-1">
                            {weightGB.toFixed(1)} GB
                          </span>
                          {quantDetailsOpen && (
                            <span className="text-[10px] font-mono text-[#86868B] mt-0.5">
                              {opt.ggufTag} · {opt.bitsPerWeight}b
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Separator className="bg-black/[0.06]" />

                {/* SECTION 4: CONTEXT WINDOW (UP TO 1M) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[#1D1D1F]">{t.quickStepContext}</span>
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-mono tabular-nums font-semibold text-[#0071E3]">
                        {formatContextShort(activeCtx)}
                      </span>
                      <label className="inline-flex items-center gap-1.5 text-xs text-[#6E6E73] cursor-pointer">
                        <Switch
                          size="sm"
                          checked={autoContext}
                          onCheckedChange={(checked) => setAutoContext(Boolean(checked))}
                          aria-label="Auto context"
                        />
                        <span>Auto</span>
                      </label>
                      <SectionToggle
                        open={ctxDetailsOpen}
                        onToggle={() => setCtxDetailsOpen((v) => !v)}
                        openLabel={collapseLabel}
                        closedLabel={expandLabel}
                        controlsId="ctx-details-form"
                      />
                    </div>
                  </div>

                  {/* Full 4K -> 1M Preset Strip */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {CONTEXT_PRESETS.map((preset) => {
                      const selectedPreset = !autoContext && contextTokens === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setAutoContext(false);
                            setContextTokens(preset);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors cursor-pointer ${
                            selectedPreset
                              ? 'bg-[#0071E3] text-white'
                              : 'bg-[#F5F5F7] text-[#1D1D1F] hover:bg-[#E8E8ED]'
                          }`}
                        >
                          {formatContextShort(preset)}
                        </button>
                      );
                    })}
                  </div>

                  {/* Logarithmic Slider (2K -> 1M smoothly) */}
                  <div className="pt-1">
                    <Slider
                      aria-label={t.quickStepContext}
                      min={MIN_CTX_LOG}
                      max={MAX_CTX_LOG}
                      step={0.05}
                      value={[tokensToSliderPos(activeCtx)]}
                      onValueChange={(vals) => {
                        const nextPos = Array.isArray(vals) ? vals[0] : vals;
                        if (typeof nextPos === 'number') {
                          if (autoContext) setAutoContext(false);
                          setContextTokens(sliderPosToTokens(nextPos));
                        }
                      }}
                    />
                    <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#86868B] mt-1.5">
                      <span>2K</span>
                      <span>32K</span>
                      <span>256K</span>
                      <span>1M</span>
                    </div>
                  </div>

                  {exceedsNativeCtx && (
                    <p className="text-[11px] text-[#9A5500] bg-[#FFF7E6] border border-[#FF9500]/25 rounded-xl px-3 py-1.5">
                      {isZh
                        ? `提示：该模型原生上下文上限为 ${formatContextShort(selectedLLM.maxContext)}，当前按 RoPE / YaRN 扩展至 ${formatContextShort(activeCtx)} 估算 KV 缓存显存。`
                        : `Note: Native limit is ${formatContextShort(selectedLLM.maxContext)}; KV cache is estimated for RoPE / YaRN extension to ${formatContextShort(activeCtx)}.`}
                    </p>
                  )}

                  {/* Inline Expandable Context & Concurrency Form */}
                  {ctxDetailsOpen && (
                    <div
                      id="ctx-details-form"
                      className="rounded-2xl bg-[#F5F5F7]/75 border border-black/[0.06] p-4 space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <Label className="text-[11px] text-[#6E6E73]">
                            {isZh ? '精确 Token 数 (最大 1M)' : 'Exact Tokens (up to 1M)'}
                          </Label>
                          <Input
                            type="number"
                            min={2048}
                            max={MAX_USER_CONTEXT_TOKENS}
                            step={2048}
                            value={activeCtx}
                            onChange={(e) => {
                              const val = Math.max(
                                2048,
                                Math.min(MAX_USER_CONTEXT_TOKENS, Number(e.target.value) || 8192)
                              );
                              setAutoContext(false);
                              setContextTokens(val);
                            }}
                            className="rounded-xl h-8 bg-white text-xs font-mono"
                          />
                        </div>

                        <div className="space-y-1">
                          <Label className="text-[11px] text-[#6E6E73]">{t.cachePrecision}</Label>
                          <div className="grid grid-cols-3 gap-1 bg-white rounded-xl p-0.5 border border-black/[0.07] h-8">
                            {(['fp16', 'q8', 'q4'] as CachePrecision[]).map((cp) => (
                              <button
                                key={cp}
                                type="button"
                                onClick={() => setCachePrecision(cp)}
                                className={`rounded-lg text-[11px] font-mono font-medium uppercase transition-colors cursor-pointer ${
                                  cachePrecision === cp
                                    ? 'bg-[#0071E3] text-white'
                                    : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                                }`}
                              >
                                {cp}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <Label className="text-[11px] text-[#6E6E73]">{t.chatsAtOnce}</Label>
                          <Input
                            type="number"
                            min={1}
                            max={64}
                            value={concurrentChats}
                            onChange={(e) =>
                              setConcurrentChats(Math.max(1, Math.min(64, Number(e.target.value) || 1)))
                            }
                            className="rounded-xl h-8 bg-white text-xs font-mono"
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#6E6E73]">
                        <span>
                          {isZh ? '原生支持上限' : 'Native limit'}:{' '}
                          <strong className="font-mono text-[#1D1D1F]">
                            {formatContextShort(selectedLLM.maxContext)}
                          </strong>
                        </span>
                        <span>
                          {t.upToAt16k.replace('{n}', String(textResult.maxConcurrentAt16k))}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : mode === 'images' ? (
              <div className="space-y-3">
                <span className="text-[13px] font-semibold text-[#1D1D1F] block">{t.precisionLabel}</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['bf16', 'fp8', 'q4'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setImgPrecision(p)}
                      className={`py-2 rounded-xl border text-xs font-mono font-semibold uppercase transition-colors cursor-pointer ${
                        imgPrecision === p
                          ? 'border-[#0071E3] bg-[#0071E3]/[0.06] text-[#0071E3]'
                          : 'border-black/[0.07] bg-[#F5F5F7]/60 text-[#1D1D1F]'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  <div className="space-y-1">
                    <Label className="text-[11px] text-[#6E6E73]">{t.resolutionLabel}</Label>
                    <Select
                      value={String(imgResolution)}
                      onValueChange={(v) => v && setImgResolution(Number(v) as 512 | 1024 | 1536 | 2048)}
                    >
                      <SelectTrigger className="w-full rounded-xl h-9 text-xs font-mono">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="512">512</SelectItem>
                        <SelectItem value="1024">1024</SelectItem>
                        <SelectItem value="1536">1536</SelectItem>
                        <SelectItem value="2048">2048</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] text-[#6E6E73]">{t.stepsLabel}</Label>
                    <Input
                      type="number"
                      min={4}
                      max={100}
                      value={imgSteps}
                      onChange={(e) => setImgSteps(Math.max(4, Number(e.target.value) || 28))}
                      className="rounded-xl h-9 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] text-[#6E6E73]">{t.batchSizeLabel}</Label>
                    <Input
                      type="number"
                      min={1}
                      max={16}
                      value={imgBatch}
                      onChange={(e) => setImgBatch(Math.max(1, Number(e.target.value) || 1))}
                      className="rounded-xl h-9 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>
            ) : mode === 'video' ? (
              <div className="space-y-3">
                <span className="text-[13px] font-semibold text-[#1D1D1F] block">{t.precisionLabel}</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['bf16', 'fp8', 'q4'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setVidPrecision(p)}
                      className={`py-2 rounded-xl border text-xs font-mono font-semibold uppercase transition-colors cursor-pointer ${
                        vidPrecision === p
                          ? 'border-[#0071E3] bg-[#0071E3]/[0.06] text-[#0071E3]'
                          : 'border-black/[0.07] bg-[#F5F5F7]/60 text-[#1D1D1F]'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <Label className="text-[11px] text-[#6E6E73]">{t.resolutionLabel}</Label>
                    <Select
                      value={vidResolution}
                      onValueChange={(v) => v && setVidResolution(v as '480p' | '720p' | '1080p')}
                    >
                      <SelectTrigger className="w-full rounded-xl h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="480p">480p</SelectItem>
                        <SelectItem value="720p">720p</SelectItem>
                        <SelectItem value="1080p">1080p</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] text-[#6E6E73]">{t.durationLabel}</Label>
                    <Select
                      value={String(vidDuration)}
                      onValueChange={(v) => v && setVidDuration(Number(v) as 2 | 5 | 10)}
                    >
                      <SelectTrigger className="w-full rounded-xl h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="2">2s</SelectItem>
                        <SelectItem value="5">5s</SelectItem>
                        <SelectItem value="10">10s</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <Label className="text-xs text-[#1D1D1F]">{t.offloadEncoderLabel}</Label>
                  <Switch checked={vidOffloadEncoder} onCheckedChange={(c) => setVidOffloadEncoder(Boolean(c))} />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <span className="text-[13px] font-semibold text-[#1D1D1F] block">{t.modeFinetune}</span>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <Label className="text-[11px] text-[#6E6E73]">{t.ftMethodLabel}</Label>
                    <Select value={ftMethod} onValueChange={(v) => v && setFtMethod(v as FineTuneMethod)}>
                      <SelectTrigger className="w-full rounded-xl h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="qlora">QLoRA (4-bit)</SelectItem>
                        <SelectItem value="lora">LoRA (16-bit)</SelectItem>
                        <SelectItem value="full">Full Fine-Tune</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] text-[#6E6E73]">{t.ftOptimizerLabel}</Label>
                    <Select value={ftOptimizer} onValueChange={(v) => v && setFtOptimizer(v as OptimizerType)}>
                      <SelectTrigger className="w-full rounded-xl h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="adamw_8bit">AdamW 8-bit</SelectItem>
                        <SelectItem value="adamw_32bit">AdamW FP32</SelectItem>
                        <SelectItem value="sgd">SGD</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="space-y-1">
                    <Label className="text-[11px] text-[#6E6E73]">Rank</Label>
                    <Select
                      value={String(ftLoraRank)}
                      onValueChange={(v) => v && setFtLoraRank(Number(v) as 8 | 16 | 32 | 64)}
                    >
                      <SelectTrigger className="w-full rounded-xl h-9 text-xs font-mono">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="8">8</SelectItem>
                        <SelectItem value="16">16</SelectItem>
                        <SelectItem value="32">32</SelectItem>
                        <SelectItem value="64">64</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] text-[#6E6E73]">Seq</Label>
                    <Select
                      value={String(ftSeqLen)}
                      onValueChange={(v) => v && setFtSeqLen(Number(v) as 1024 | 2048 | 4096 | 8192)}
                    >
                      <SelectTrigger className="w-full rounded-xl h-9 text-xs font-mono">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1024">1K</SelectItem>
                        <SelectItem value="2048">2K</SelectItem>
                        <SelectItem value="4096">4K</SelectItem>
                        <SelectItem value="8192">8K</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] text-[#6E6E73]">Batch</Label>
                    <Input
                      type="number"
                      min={1}
                      max={32}
                      value={ftBatchSize}
                      onChange={(e) => setFtBatchSize(Math.max(1, Number(e.target.value) || 2))}
                      className="rounded-xl h-9 text-xs font-mono"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <Label className="text-xs text-[#1D1D1F]">{t.ftGradCkptLabel}</Label>
                  <Switch checked={ftGradCkpt} onCheckedChange={(c) => setFtGradCkpt(Boolean(c))} />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* RIGHT: Unified Minimal Deployment Verdict Card */}
        <aside id="result-panel" className="lg:sticky lg:top-20">
          <Card className="rounded-[22px] border-black/[0.06] shadow-[0_2px_14px_rgba(0,0,0,0.03)] bg-white py-0">
            <CardContent className="p-5 sm:p-6 space-y-5">
              {/* Verdict Header */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#6E6E73]">
                  <span className="font-medium text-[#1D1D1F]">{t.deployVerdictTitle}</span>
                  <span className="font-mono tabular-nums">{activeBreakdown.gpuTotalGB.toFixed(0)} GB VRAM</span>
                </div>

                <div
                  className={`flex items-center gap-2.5 px-3.5 py-3 rounded-2xl border ${vStyle.bg} ${vStyle.border}`}
                  role="status"
                  aria-live="polite"
                >
                  <VerdictIcon className={`w-5 h-5 shrink-0 ${vStyle.text}`} aria-hidden="true" />
                  <span className={`text-[15px] font-semibold ${vStyle.text}`}>{vStyle.label}</span>
                </div>
              </div>

              {/* 3 Calm Key Metrics */}
              <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#F5F5F7]/80 p-3">
                <div>
                  <div className="text-[11px] text-[#6E6E73]">{t.gpuMemory}</div>
                  <div className="text-sm font-mono tabular-nums font-bold text-[#1D1D1F] mt-0.5">
                    {activeBreakdown.gpuUsedGB.toFixed(1)}
                    <span className="text-[11px] font-normal text-[#86868B]">
                      /{activeBreakdown.gpuUsableGB.toFixed(0)}G
                    </span>
                  </div>
                </div>

                <div>
                  <div className="text-[11px] text-[#6E6E73]">
                    {mode === 'text' ? t.contextLabel : mode === 'finetune' ? t.trainableParams : t.resolutionLabel}
                  </div>
                  <div className="text-sm font-mono tabular-nums font-bold text-[#1D1D1F] mt-0.5">
                    {mode === 'text'
                      ? formatContextShort(textResult.effectiveContext)
                      : mode === 'finetune'
                        ? `${finetuneResult.trainableParamsM}M`
                        : mode === 'images'
                          ? `${imgResolution}px`
                          : `${vidResolution}·${vidDuration}s`}
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1 text-[11px] text-[#6E6E73]">
                    <span>{t.speedLabel}</span>
                    {mode === 'text' && textResult.tokensPerSec > 0 && (
                      <button
                        type="button"
                        onClick={() => setSpeedModalOpen(true)}
                        title={t.watchSpeed}
                        className="text-[#0071E3] hover:opacity-80 cursor-pointer"
                      >
                        <Play className="w-2.5 h-2.5 fill-current" />
                      </button>
                    )}
                  </div>
                  <div className="text-sm font-mono tabular-nums font-bold text-[#1D1D1F] mt-0.5">
                    {mode === 'text'
                      ? textResult.tokensPerSec > 0
                        ? `${Math.round(textResult.tokensPerSec)} tok/s`
                        : '—'
                      : mode === 'images'
                        ? imageResult.secondsPerImage > 0
                          ? `${imageResult.secondsPerImage}s`
                          : '—'
                        : mode === 'video'
                          ? videoResult.renderTimeSec > 0
                            ? `${videoResult.renderTimeSec}s`
                            : '—'
                          : finetuneResult.tokensPerSec > 0
                            ? `${Math.round(finetuneResult.tokensPerSec)} t/s`
                            : '—'}
                  </div>
                </div>
              </div>

              {/* macOS Storage-Style VRAM Breakdown Bar */}
              <div className="space-y-2.5">
                <div className="w-full h-2.5 rounded-full bg-[#E8E8ED] overflow-hidden flex gap-[1.5px]">
                  <div
                    style={{ width: pct(activeBreakdown.modelGB) }}
                    className="h-full bg-[#0071E3] transition-all duration-300"
                  />
                  <div
                    style={{ width: pct(activeBreakdown.contextGB) }}
                    className="h-full bg-[#5856D6] transition-all duration-300"
                  />
                  <div
                    style={{ width: pct(activeBreakdown.overheadGB) }}
                    className="h-full bg-[#8E8E93] transition-all duration-300"
                  />
                  {activeBreakdown.osGB > 0 && (
                    <div
                      style={{ width: pct(activeBreakdown.osGB) }}
                      className="h-full bg-[#C7C7CC] transition-all duration-300"
                    />
                  )}
                  {activeBreakdown.inRamGB > 0 && (
                    <div
                      style={{ width: pct(activeBreakdown.inRamGB) }}
                      className="h-full bg-[#FF9500] transition-all duration-300"
                    />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[#6E6E73]">
                      <span className="w-2 h-2 rounded-full bg-[#0071E3]" />
                      {t.legendModel}
                    </span>
                    <span className="font-mono tabular-nums font-medium text-[#1D1D1F]">
                      {activeBreakdown.modelGB.toFixed(1)} GB
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[#6E6E73]">
                      <span className="w-2 h-2 rounded-full bg-[#5856D6]" />
                      {t.legendContext}
                    </span>
                    <span className="font-mono tabular-nums font-medium text-[#1D1D1F]">
                      {activeBreakdown.contextGB.toFixed(1)} GB
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[#6E6E73]">
                      <span className="w-2 h-2 rounded-full bg-[#8E8E93]" />
                      {t.legendOverhead}
                    </span>
                    <span className="font-mono tabular-nums font-medium text-[#1D1D1F]">
                      {activeBreakdown.overheadGB.toFixed(1)} GB
                    </span>
                  </div>
                  {activeBreakdown.inRamGB > 0 ? (
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-[#C45500]">
                        <span className="w-2 h-2 rounded-full bg-[#FF9500]" />
                        {t.legendInRam}
                      </span>
                      <span className="font-mono tabular-nums font-medium text-[#C45500]">
                        {activeBreakdown.inRamGB.toFixed(1)} GB
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-[#6E6E73]">
                        <span className="w-2 h-2 rounded-full bg-[#D1D1D6]" />
                        {t.legendFree}
                      </span>
                      <span className="font-mono tabular-nums font-medium text-[#1D1D1F]">
                        {activeBreakdown.freeGpuGB.toFixed(1)} GB
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Single Smart Suggestion */}
              {firstSuggestion && (
                <div className="flex items-center justify-between gap-2.5 pt-3 border-t border-black/[0.06]">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#1D1D1F] truncate">
                      {(t as unknown as Record<string, string>)[firstSuggestion.titleKey] ?? firstSuggestion.titleKey}
                    </div>
                    <div className="text-[11px] font-mono text-[#6E6E73] truncate">{firstSuggestion.detailText}</div>
                  </div>
                  <Button
                    size="xs"
                    variant="secondary"
                    onClick={() => handleApplySuggestion(firstSuggestion.patch)}
                    className="rounded-full bg-[#0071E3]/10 text-[#0071E3] hover:bg-[#0071E3]/15 shrink-0 cursor-pointer"
                  >
                    {(t as unknown as Record<string, string>)[firstSuggestion.actionLabelKey] ??
                      firstSuggestion.actionLabelKey}
                  </Button>
                </div>
              )}

              {/* Deploy Command */}
              {mode === 'text' && activeVerdict !== 'wont_fit' && (
                <div className="flex items-center justify-between gap-2 bg-[#F5F5F7] rounded-xl px-3 py-2 border border-black/[0.05]">
                  <code className="text-[11px] font-mono text-[#1D1D1F] truncate">{deployCommand}</code>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={copyCommand}
                    aria-label={t.copyBtn}
                    className="shrink-0 text-[#6E6E73] hover:text-[#1D1D1F] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </Button>
                </div>
              )}

              {/* Footer Action Pair */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button
                  variant="secondary"
                  onClick={handleCopyShareLink}
                  className="rounded-xl h-9 text-xs font-medium bg-[#F5F5F7] hover:bg-[#EBEBF0] text-[#1D1D1F] cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.copyLink}</span>
                </Button>
                <Button
                  onClick={() => setReportModalOpen(true)}
                  className="rounded-xl h-9 text-xs font-medium bg-[#0071E3] hover:bg-[#0077ED] text-white cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.generateReport}</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
