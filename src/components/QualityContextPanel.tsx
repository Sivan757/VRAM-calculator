import { AlertCircle, CheckCircle2, Layers, Minus, Plus, XCircle } from 'lucide-react';
import type { HardwareSpec } from '../data/hardware';
import type { LLMModelSpec } from '../data/models';
import type { TranslationDict } from '../i18n/translations';
import {
  QUANT_OPTIONS,
  calculateModelWeightsGB,
  calculateTextVRAM,
  formatContextShort,
  type CachePrecision,
  type FineTuneMethod,
  type ImagePrecision,
  type InferenceEngine,
  type OptimizerType,
  type QuantKey,
  type RamType,
  type VerdictStatus,
  type WorkloadMode,
} from '../lib/vram-engine';

interface QualityContextPanelProps {
  t: TranslationDict;
  mode: WorkloadMode;
  // Text props
  hardware: HardwareSpec;
  gpuCount: number;
  engine: InferenceEngine;
  allowRamSpill: boolean;
  systemRamGB: number;
  ramType: RamType;
  drivesMonitor: boolean;
  selectedLLM: LLMModelSpec;
  quant: QuantKey;
  onQuantChange: (q: QuantKey) => void;
  autoContext: boolean;
  onAutoContextChange: (v: boolean) => void;
  contextTokens: number;
  effectiveContext: number;
  onContextTokensChange: (v: number) => void;
  cachePrecision: CachePrecision;
  onCachePrecisionChange: (cp: CachePrecision) => void;
  concurrentChats: number;
  onConcurrentChatsChange: (n: number) => void;
  maxConcurrentAt16k: number;
  // Image props
  imgPrecision: ImagePrecision;
  onImgPrecisionChange: (p: ImagePrecision) => void;
  imgResolution: 512 | 1024 | 1536 | 2048;
  onImgResolutionChange: (r: 512 | 1024 | 1536 | 2048) => void;
  imgSteps: number;
  onImgStepsChange: (s: number) => void;
  imgBatch: number;
  onImgBatchChange: (b: number) => void;
  // Video props
  vidPrecision: ImagePrecision;
  onVidPrecisionChange: (p: ImagePrecision) => void;
  vidResolution: '480p' | '720p' | '1080p';
  onVidResolutionChange: (r: '480p' | '720p' | '1080p') => void;
  vidDuration: 2 | 5 | 10;
  onVidDurationChange: (d: 2 | 5 | 10) => void;
  vidOffloadEncoder: boolean;
  onVidOffloadEncoderChange: (v: boolean) => void;
  // Fine-tune props
  ftMethod: FineTuneMethod;
  onFtMethodChange: (m: FineTuneMethod) => void;
  ftOptimizer: OptimizerType;
  onFtOptimizerChange: (o: OptimizerType) => void;
  ftLoraRank: 8 | 16 | 32 | 64;
  onFtLoraRankChange: (r: 8 | 16 | 32 | 64) => void;
  ftSeqLen: 1024 | 2048 | 4096 | 8192;
  onFtSeqLenChange: (s: 1024 | 2048 | 4096 | 8192) => void;
  ftBatchSize: number;
  onFtBatchSizeChange: (b: number) => void;
  ftGradCkpt: boolean;
  onFtGradCkptChange: (v: boolean) => void;
}

function QuantStatusIcon({ status }: { status: VerdictStatus }) {
  if (status === 'comfortable') return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />;
  if (status === 'tight') return <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />;
  if (status === 'spills') return <Layers className="w-3.5 h-3.5 text-orange-600 shrink-0" />;
  return <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />;
}

export function QualityContextPanel(props: QualityContextPanelProps) {
  const { t, mode } = props;

  if (mode === 'images') {
    return (
      <section className="bg-white rounded-[24px] p-5 sm:p-6 shadow-[0_2px_16px_rgba(0,0,0,0.06)] space-y-5">
        <h2 className="font-display text-lg font-bold text-[#18181B]">{t.qualityTitle}</h2>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-zinc-800">{t.precisionLabel}</span>
          <div className="inline-flex p-1 bg-[#F4F4F5] rounded-full">
            {(['bf16', 'fp8', 'q4'] as ImagePrecision[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => props.onImgPrecisionChange(p)}
                className={`px-3 py-1 rounded-full text-xs font-semibold uppercase cursor-pointer transition-colors ${
                  props.imgPrecision === p ? 'bg-[#F5821F] text-white' : 'text-zinc-600 hover:text-[#18181B]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-zinc-800">{t.resolutionLabel}</span>
          <div className="inline-flex p-1 bg-[#F4F4F5] rounded-full">
            {([512, 1024, 1536, 2048] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => props.onImgResolutionChange(r)}
                className={`px-3 py-1 rounded-full text-xs font-mono font-semibold cursor-pointer transition-colors ${
                  props.imgResolution === r ? 'bg-[#F5821F] text-white' : 'text-zinc-600 hover:text-[#18181B]'
                }`}
              >
                {r}px
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <label htmlFor="img-steps-slider" className="font-medium text-zinc-800">
              {t.stepsLabel}
            </label>
            <span className="font-mono tabular-nums font-bold text-[#18181B]">{props.imgSteps}</span>
          </div>
          <input
            id="img-steps-slider"
            type="range"
            min={4}
            max={60}
            step={2}
            value={props.imgSteps}
            onChange={(e) => props.onImgStepsChange(Number(e.target.value))}
            className="w-full vram-slider bg-zinc-200"
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-zinc-800">{t.batchSizeLabel}</span>
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              aria-label="Decrease batch size"
              onClick={() => props.onImgBatchChange(Math.max(1, props.imgBatch - 1))}
              className="w-8 h-8 rounded-full bg-[#F4F4F5] flex items-center justify-center hover:bg-zinc-200 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-8 text-center font-mono tabular-nums font-bold text-sm">{props.imgBatch}</span>
            <button
              type="button"
              aria-label="Increase batch size"
              onClick={() => props.onImgBatchChange(Math.min(8, props.imgBatch + 1))}
              className="w-8 h-8 rounded-full bg-[#F4F4F5] flex items-center justify-center hover:bg-zinc-200 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (mode === 'video') {
    return (
      <section className="bg-white rounded-[24px] p-5 sm:p-6 shadow-[0_2px_16px_rgba(0,0,0,0.06)] space-y-5">
        <h2 className="font-display text-lg font-bold text-[#18181B]">{t.qualityTitle}</h2>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-zinc-800">{t.precisionLabel}</span>
          <div className="inline-flex p-1 bg-[#F4F4F5] rounded-full">
            {(['bf16', 'fp8', 'q4'] as ImagePrecision[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => props.onVidPrecisionChange(p)}
                className={`px-3 py-1 rounded-full text-xs font-semibold uppercase cursor-pointer transition-colors ${
                  props.vidPrecision === p ? 'bg-[#F5821F] text-white' : 'text-zinc-600 hover:text-[#18181B]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-zinc-800">{t.resolutionLabel}</span>
          <div className="inline-flex p-1 bg-[#F4F4F5] rounded-full">
            {(['480p', '720p', '1080p'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => props.onVidResolutionChange(r)}
                className={`px-3 py-1 rounded-full text-xs font-mono font-semibold cursor-pointer transition-colors ${
                  props.vidResolution === r ? 'bg-[#F5821F] text-white' : 'text-zinc-600 hover:text-[#18181B]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-zinc-800">{t.durationLabel}</span>
          <div className="inline-flex p-1 bg-[#F4F4F5] rounded-full">
            {([2, 5, 10] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => props.onVidDurationChange(d)}
                className={`px-3 py-1 rounded-full text-xs font-mono font-semibold cursor-pointer transition-colors ${
                  props.vidDuration === d ? 'bg-[#F5821F] text-white' : 'text-zinc-600 hover:text-[#18181B]'
                }`}
              >
                {d}s
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="text-sm font-medium text-zinc-800">{t.offloadEncoderLabel}</span>
          <button
            type="button"
            role="switch"
            aria-checked={props.vidOffloadEncoder}
            aria-label={t.offloadEncoderLabel}
            onClick={() => props.onVidOffloadEncoderChange(!props.vidOffloadEncoder)}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
              props.vidOffloadEncoder ? 'bg-[#F5821F]' : 'bg-zinc-300'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                props.vidOffloadEncoder ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </section>
    );
  }

  if (mode === 'finetune') {
    return (
      <section className="bg-white rounded-[24px] p-5 sm:p-6 shadow-[0_2px_16px_rgba(0,0,0,0.06)] space-y-5">
        <h2 className="font-display text-lg font-bold text-[#18181B]">{t.modeFinetune}</h2>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-zinc-800">{t.ftMethodLabel}</span>
          <div className="inline-flex p-1 bg-[#F4F4F5] rounded-full">
            {(
              [
                { id: 'qlora', label: 'QLoRA (4-bit)' },
                { id: 'lora', label: 'LoRA (16-bit)' },
                { id: 'full', label: 'Full FT' },
              ] as { id: FineTuneMethod; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => props.onFtMethodChange(m.id)}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  props.ftMethod === m.id ? 'bg-[#F5821F] text-white' : 'text-zinc-600 hover:text-[#18181B]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-zinc-800">{t.ftOptimizerLabel}</span>
          <div className="inline-flex p-1 bg-[#F4F4F5] rounded-full">
            {(
              [
                { id: 'adamw_8bit', label: 'AdamW 8-bit' },
                { id: 'adamw_32bit', label: 'AdamW 32-bit' },
                { id: 'sgd', label: 'SGD' },
              ] as { id: OptimizerType; label: string }[]
            ).map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => props.onFtOptimizerChange(o.id)}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  props.ftOptimizer === o.id ? 'bg-[#F5821F] text-white' : 'text-zinc-600 hover:text-[#18181B]'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>

        {props.ftMethod !== 'full' && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-zinc-800">{t.ftLoraRankLabel}</span>
            <div className="inline-flex p-1 bg-[#F4F4F5] rounded-full">
              {([8, 16, 32, 64] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => props.onFtLoraRankChange(r)}
                  className={`px-3 py-1 rounded-full text-xs font-mono font-semibold cursor-pointer transition-colors ${
                    props.ftLoraRank === r ? 'bg-[#F5821F] text-white' : 'text-zinc-600 hover:text-[#18181B]'
                  }`}
                >
                  r={r}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-zinc-800">{t.ftSeqLenLabel}</span>
          <div className="inline-flex p-1 bg-[#F4F4F5] rounded-full">
            {([1024, 2048, 4096, 8192] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => props.onFtSeqLenChange(s)}
                className={`px-3 py-1 rounded-full text-xs font-mono font-semibold cursor-pointer transition-colors ${
                  props.ftSeqLen === s ? 'bg-[#F5821F] text-white' : 'text-zinc-600 hover:text-[#18181B]'
                }`}
              >
                {s / 1024}K
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-zinc-800">{t.batchSizeLabel}</span>
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              aria-label="Decrease training batch size"
              onClick={() => props.onFtBatchSizeChange(Math.max(1, props.ftBatchSize - 1))}
              className="w-8 h-8 rounded-full bg-[#F4F4F5] flex items-center justify-center hover:bg-zinc-200 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-8 text-center font-mono tabular-nums font-bold text-sm">{props.ftBatchSize}</span>
            <button
              type="button"
              aria-label="Increase training batch size"
              onClick={() => props.onFtBatchSizeChange(Math.min(32, props.ftBatchSize + 1))}
              className="w-8 h-8 rounded-full bg-[#F4F4F5] flex items-center justify-center hover:bg-zinc-200 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="text-sm font-medium text-zinc-800">{t.ftGradCkptLabel}</span>
          <button
            type="button"
            role="switch"
            aria-checked={props.ftGradCkpt}
            aria-label={t.ftGradCkptLabel}
            onClick={() => props.onFtGradCkptChange(!props.ftGradCkpt)}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
              props.ftGradCkpt ? 'bg-[#F5821F]' : 'bg-zinc-300'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                props.ftGradCkpt ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </section>
    );
  }

  // TEXT MODE: Quality (Quantization) Card + Context Card
  const maxCtx = props.selectedLLM.maxContext;
  const sliderVal = props.autoContext ? props.effectiveContext : props.contextTokens;
  const sliderPct = Math.min(100, Math.max(0, ((sliderVal - 2048) / Math.max(1, maxCtx - 2048)) * 100));

  return (
    <>
      {/* Quality / Quantization Card */}
      <section
        aria-labelledby="quality-heading"
        className="bg-white rounded-[24px] p-5 sm:p-6 shadow-[0_2px_16px_rgba(0,0,0,0.06)]"
      >
        <h2 id="quality-heading" className="font-display text-lg font-bold text-[#18181B] mb-4">
          {t.qualityTitle}
        </h2>

        <div role="radiogroup" aria-label={t.qualityTitle} className="space-y-2">
          {QUANT_OPTIONS.map((opt) => {
            const checked = props.quant === opt.key;
            const preview = calculateTextVRAM({
              hardware: props.hardware,
              gpuCount: props.gpuCount,
              engine: props.engine,
              allowRamSpill: props.allowRamSpill,
              systemRamGB: props.systemRamGB,
              ramType: props.ramType,
              drivesMonitor: props.drivesMonitor,
              model: props.selectedLLM,
              quant: opt.key,
              autoContext: true,
              contextTokens: props.contextTokens,
              cachePrecision: props.cachePrecision,
              concurrentChats: props.concurrentChats,
            });
            const weightGB = calculateModelWeightsGB(props.selectedLLM.totalParamsB, opt.key);

            const tone =
              preview.verdict === 'comfortable'
                ? checked
                  ? 'border-[#F5821F] bg-[#FFF8F1]'
                  : 'border-emerald-200/70 bg-emerald-50/45 hover:bg-emerald-50/80'
                : preview.verdict === 'tight'
                  ? checked
                    ? 'border-[#F5821F] bg-[#FFF8F1]'
                    : 'border-amber-200/80 bg-amber-50/40 hover:bg-amber-50/75'
                  : preview.verdict === 'spills'
                    ? checked
                      ? 'border-[#F5821F] bg-[#FFF8F1]'
                      : 'border-orange-200/70 bg-orange-50/35 hover:bg-orange-50/70'
                    : checked
                      ? 'border-[#F5821F] bg-[#FFF8F1]'
                      : 'border-zinc-200/80 bg-zinc-50/70 hover:bg-zinc-100/70';

            return (
              <label
                key={opt.key}
                className={`grid grid-cols-[1fr_auto_74px_92px] items-center gap-2.5 px-3.5 py-2.5 rounded-xl border transition-colors cursor-pointer ${tone}`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="radio"
                    name="quant-choice"
                    checked={checked}
                    onChange={() => props.onQuantChange(opt.key)}
                    className="w-4 h-4 accent-[#F5821F] shrink-0"
                  />
                  <span className="text-sm font-semibold text-[#18181B] whitespace-nowrap">{opt.label}</span>
                  <span className="text-xs font-mono text-zinc-500 hidden sm:inline">{opt.ggufTag}</span>
                  {opt.recommended && (
                    <span className="text-[11px] font-semibold text-[#D96B0F] hidden sm:inline">
                      · {t.recommended}
                    </span>
                  )}
                </span>

                {/* Quality signal bars */}
                <span className="hidden xs:inline-flex items-end gap-[2px] h-3.5" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <span
                      key={i}
                      style={{ height: `${5 + i * 2}px` }}
                      className={`w-[3px] rounded-xs ${i <= opt.qualityBars ? 'bg-[#F5821F]' : 'bg-zinc-200'}`}
                    />
                  ))}
                </span>

                <span className="text-right text-sm font-mono tabular-nums font-semibold text-[#18181B] whitespace-nowrap">
                  {weightGB.toFixed(1)} GB
                </span>

                <span className="inline-flex items-center justify-end gap-1 text-xs font-medium text-zinc-700 whitespace-nowrap">
                  <QuantStatusIcon status={preview.verdict} />
                  <span>
                    {preview.verdict === 'wont_fit'
                      ? t.legendTooBig
                      : preview.verdict === 'spills'
                        ? t.legendSpills
                        : `${formatContextShort(preview.effectiveContext)} ctx`}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </section>

      {/* Context Card */}
      <section
        aria-labelledby="context-heading"
        className="bg-white rounded-[24px] p-5 sm:p-6 shadow-[0_2px_16px_rgba(0,0,0,0.06)] space-y-5"
      >
        <h2 id="context-heading" className="font-display text-lg font-bold text-[#18181B]">
          {t.contextTitle}
        </h2>

        <div className="flex items-center justify-between gap-4">
          <span className="text-sm font-medium text-zinc-800">{t.autoContext}</span>
          <button
            type="button"
            role="switch"
            aria-checked={props.autoContext}
            aria-label={t.autoContext}
            onClick={() => props.onAutoContextChange(!props.autoContext)}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
              props.autoContext ? 'bg-[#F5821F]' : 'bg-zinc-300'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                props.autoContext ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="context-slider" className="text-sm font-medium text-zinc-800">
              {t.contextLength}
            </label>
            <span className="text-base font-mono tabular-nums font-bold text-[#18181B]">
              {formatContextShort(sliderVal)}
            </span>
          </div>
          <input
            id="context-slider"
            type="range"
            min={2048}
            max={maxCtx}
            step={2048}
            value={sliderVal}
            onChange={(e) => {
              if (props.autoContext) props.onAutoContextChange(false);
              props.onContextTokensChange(Number(e.target.value));
            }}
            style={{
              background: `linear-gradient(to right, #F5821F 0%, #F5821F ${sliderPct}%, #E4E4E7 ${sliderPct}%, #E4E4E7 100%)`,
            }}
            className="w-full vram-slider"
          />
          <div className="flex justify-between text-[11px] font-mono tabular-nums text-zinc-500">
            <span>2K</span>
            <span>{formatContextShort(maxCtx)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-zinc-800">{t.cachePrecision}</span>
          <div className="inline-flex p-1 bg-[#F4F4F5] rounded-full">
            {(
              [
                { id: 'fp16', label: '16-bit' },
                { id: 'q8', label: '8-bit' },
                { id: 'q4', label: '4-bit' },
              ] as { id: CachePrecision; label: string }[]
            ).map((cp) => (
              <button
                key={cp.id}
                type="button"
                onClick={() => props.onCachePrecisionChange(cp.id)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  props.cachePrecision === cp.id
                    ? 'bg-[#F5821F] text-white'
                    : 'text-zinc-600 hover:text-[#18181B]'
                }`}
              >
                {cp.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-zinc-800">{t.chatsAtOnce}</span>
          <div className="flex items-center gap-3">
            {props.maxConcurrentAt16k > 0 && (
              <span className="text-xs text-zinc-500 tabular-nums">
                {t.upToAt16k.replace('{n}', String(props.maxConcurrentAt16k))}
              </span>
            )}
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease concurrent chats"
                disabled={props.concurrentChats <= 1}
                onClick={() => props.onConcurrentChatsChange(Math.max(1, props.concurrentChats - 1))}
                className="w-8 h-8 rounded-full bg-[#F4F4F5] flex items-center justify-center text-zinc-700 hover:bg-zinc-200 disabled:opacity-40 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-7 text-center text-sm font-mono tabular-nums font-bold text-[#18181B]">
                {props.concurrentChats}
              </span>
              <button
                type="button"
                aria-label="Increase concurrent chats"
                disabled={props.concurrentChats >= 32}
                onClick={() => props.onConcurrentChatsChange(Math.min(32, props.concurrentChats + 1))}
                className="w-8 h-8 rounded-full bg-[#F4F4F5] flex items-center justify-center text-zinc-700 hover:bg-zinc-200 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
