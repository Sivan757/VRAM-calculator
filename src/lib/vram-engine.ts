import type { HardwareSpec } from '../data/hardware.ts';
import type { ImageModelSpec, LLMModelSpec, VideoModelSpec } from '../data/models.ts';

export type WorkloadMode = 'text' | 'images' | 'video' | 'finetune';
export type InferenceEngine = 'ollama' | 'vllm';
export type RamType = 'ddr4' | 'ddr5' | 'server';
export type QuantKey = 'bf16' | 'q8' | 'q6' | 'q5' | 'q4' | 'q3' | 'q2' | 'iq1';
export type CachePrecision = 'fp16' | 'q8' | 'q4';
export type VerdictStatus = 'comfortable' | 'tight' | 'spills' | 'wont_fit';

/** Universal interactive context window ceiling (1M tokens) */
export const MAX_USER_CONTEXT_TOKENS = 1048576;

export interface QuantOption {
  key: QuantKey;
  label: string;
  ggufTag: string;
  bitsPerWeight: number;
  qualityBars: number; // 1..5
  recommended?: boolean;
}

export const QUANT_OPTIONS: QuantOption[] = [
  { key: 'bf16', label: '16-bit', ggufTag: 'BF16', bitsPerWeight: 16.0, qualityBars: 5 },
  { key: 'q8', label: '8-bit', ggufTag: 'Q8_0', bitsPerWeight: 8.5, qualityBars: 5 },
  { key: 'q6', label: '6-bit', ggufTag: 'Q6_K', bitsPerWeight: 6.56, qualityBars: 5 },
  { key: 'q5', label: '5-bit', ggufTag: 'Q5_K_M', bitsPerWeight: 5.68, qualityBars: 4 },
  { key: 'q4', label: '4-bit', ggufTag: 'Q4_K_M', bitsPerWeight: 4.85, qualityBars: 4, recommended: true },
  { key: 'q3', label: '3-bit', ggufTag: 'Q3_K_M', bitsPerWeight: 3.9, qualityBars: 3 },
  { key: 'q2', label: '2-bit', ggufTag: 'Q2_K', bitsPerWeight: 3.0, qualityBars: 2 },
  { key: 'iq1', label: '1.6-bit', ggufTag: 'IQ1_S', bitsPerWeight: 1.65, qualityBars: 1 },
];

export const RAM_BANDWIDTH_GBS: Record<RamType, number> = {
  ddr4: 45,
  ddr5: 85,
  server: 260,
};

export interface TextCalculationInput {
  hardware: HardwareSpec;
  gpuCount: number;
  engine: InferenceEngine;
  allowRamSpill: boolean;
  systemRamGB: number;
  ramType: RamType;
  drivesMonitor: boolean;
  model: LLMModelSpec;
  quant: QuantKey;
  autoContext: boolean;
  contextTokens: number;
  cachePrecision: CachePrecision;
  concurrentChats: number;
}

export interface SuggestedChange {
  id: string;
  titleKey: string;
  detailText: string;
  actionLabelKey: string;
  patch: Partial<{
    quant: QuantKey;
    cachePrecision: CachePrecision;
    gpuCount: number;
    contextTokens: number;
    autoContext: boolean;
    allowRamSpill: boolean;
  }>;
}

export interface MemoryBreakdown {
  modelGB: number;
  contextGB: number;
  overheadGB: number;
  osGB: number;
  inRamGB: number;
  freeGpuGB: number;
  gpuUsedGB: number;
  gpuUsableGB: number;
  gpuTotalGB: number;
  ramUsableGB: number;
}

export interface TextCalculationResult {
  breakdown: MemoryBreakdown;
  effectiveContext: number;
  tokensPerSec: number;
  firstReplySec: number;
  verdict: VerdictStatus;
  maxConcurrentAt16k: number;
  suggestions: SuggestedChange[];
}

export function getQuantOption(key: QuantKey): QuantOption {
  return QUANT_OPTIONS.find((q) => q.key === key) ?? QUANT_OPTIONS[4];
}

/**
 * Compute model weight memory in GB (GiB-aligned decimal GB commonly reported by llama.cpp/vLLM)
 */
export function calculateModelWeightsGB(totalParamsB: number, quant: QuantKey): number {
  const q = getQuantOption(quant);
  // 1e9 params * (bits / 8) / 1024^3 * 1.03 metadata/quant-scales factor
  const rawGiB = (totalParamsB * 1e9 * (q.bitsPerWeight / 8)) / (1024 ** 3);
  return round1(rawGiB * 1.03);
}

/**
 * Compute KV cache memory in GB for a given context length, precision, and concurrency.
 */
export function calculateKvCacheGB(
  model: LLMModelSpec,
  contextTokens: number,
  cachePrecision: CachePrecision,
  concurrentChats: number
): number {
  const bytesPerElement = cachePrecision === 'fp16' ? 2 : cachePrecision === 'q8' ? 1 : 0.55;
  const isEncoderOnly = model.kind === 'embedding' || model.kind === 'reranker';
  const compression = isEncoderOnly ? 0.18 : (model.mlaCompression ?? model.hybridKvFactor ?? 1.0);
  // 2 (K and V) * layers * kvHeads * headDim * tokens * bytes * concurrency * compression
  const bytes =
    2 *
    model.layers *
    model.kvHeads *
    model.headDim *
    contextTokens *
    bytesPerElement *
    Math.max(1, concurrentChats) *
    compression;
  return bytes / (1024 ** 3);
}

/**
 * Compute usable GPU VRAM and OS/display reservation.
 */
export function getHardwareMemoryBudget(
  hardware: HardwareSpec,
  gpuCount: number,
  systemRamGB: number,
  drivesMonitor: boolean
): { gpuTotalGB: number; gpuUsableGB: number; osGB: number; ramUsableGB: number } {
  const maxGpus = hardware.maxCount ?? 8;
  const count = hardware.multiGpuCapable ? Math.max(1, Math.min(maxGpus, gpuCount)) : 1;
  const gpuTotalGB = hardware.vramGB * count;

  if (hardware.unifiedMemory) {
    const frac = hardware.usableFraction ?? 0.75;
    const gpuUsableGB = round1(gpuTotalGB * frac);
    const osGB = round1(gpuTotalGB - gpuUsableGB);
    return { gpuTotalGB, gpuUsableGB, osGB, ramUsableGB: 0 };
  }

  const monitorReserve = drivesMonitor ? 1.0 : 0.0;
  const gpuUsableGB = Math.max(0.5, round1(gpuTotalGB - monitorReserve));
  const osGB = monitorReserve;
  // Reserve 8 GB of system RAM for OS before spilling
  const ramUsableGB = Math.max(0, round1(systemRamGB - 8));
  return { gpuTotalGB, gpuUsableGB, osGB, ramUsableGB };
}

/**
 * Solve the maximum context length that fits inside available GPU VRAM for a given model + quant.
 */
export function solveMaxFittingContext(
  model: LLMModelSpec,
  availableForKvGB: number,
  cachePrecision: CachePrecision,
  concurrentChats: number
): number {
  if (availableForKvGB <= 0.1) return 2048;
  const kvPer1k = calculateKvCacheGB(model, 1024, cachePrecision, concurrentChats);
  if (kvPer1k <= 0) return model.maxContext;
  const rawTokens = Math.floor((availableForKvGB / kvPer1k) * 1024);
  // Snap cleanly to 2K increments within [2048, model.maxContext]
  const clamped = Math.max(2048, Math.min(model.maxContext, rawTokens));
  return Math.max(2048, Math.floor(clamped / 2048) * 2048);
}

/**
 * Core LLM Text Inference VRAM & Performance Estimator.
 */
export function calculateTextVRAM(
  input: TextCalculationInput,
  includeSuggestions = true
): TextCalculationResult {
  const {
    hardware,
    engine,
    allowRamSpill,
    systemRamGB,
    ramType,
    drivesMonitor,
    model,
    quant,
    autoContext,
    cachePrecision,
    concurrentChats,
  } = input;

  const maxGpus = hardware.maxCount ?? 8;
  const count = hardware.multiGpuCapable ? Math.max(1, Math.min(maxGpus, input.gpuCount)) : 1;
  const budget = getHardwareMemoryBudget(hardware, count, systemRamGB, drivesMonitor);

  const modelGB = calculateModelWeightsGB(model.totalParamsB, quant);
  // Runtime CUDA / Metal / ROCm + compute graph overhead scales mildly with GPU count, model size & engine
  const engineFactor = engine === 'vllm' ? 1.35 : 1.0;
  const baseOverhead = model.totalParamsB < 2 ? 0.35 : 0.7;
  const overheadGB = round1((baseOverhead + 0.018 * modelGB + 0.35 * (count - 1)) * engineFactor);

  // Determine effective context length (user can test up to 1M even for 128K/256K models via RoPE/YaRN)
  const canSpill = allowRamSpill && !hardware.unifiedMemory && engine !== 'vllm';
  const contextCeiling = Math.max(model.maxContext, MAX_USER_CONTEXT_TOKENS);
  let effectiveContext = Math.max(2048, Math.min(contextCeiling, input.contextTokens));

  if (autoContext) {
    // Keep ~6% safety headroom in GPU when auto-sizing context
    const safetyHeadroom = Math.min(2.1, budget.gpuUsableGB * 0.065);
    const availForKv = budget.gpuUsableGB - modelGB - overheadGB - safetyHeadroom;
    if (availForKv > 0.25) {
      effectiveContext = solveMaxFittingContext(model, availForKv, cachePrecision, concurrentChats);
    } else {
      effectiveContext = 8192;
    }
  }

  const contextGB = round1(calculateKvCacheGB(model, effectiveContext, cachePrecision, concurrentChats));
  const totalNeededGB = round1(modelGB + contextGB + overheadGB);

  let gpuUsedGB = 0;
  let inRamGB = 0;
  let freeGpuGB = 0;
  let verdict: VerdictStatus = 'comfortable';

  if (totalNeededGB <= budget.gpuUsableGB) {
    gpuUsedGB = totalNeededGB;
    freeGpuGB = round1(Math.max(0, budget.gpuUsableGB - gpuUsedGB));
    const usageRatio = gpuUsedGB / budget.gpuUsableGB;
    verdict = usageRatio > 0.94 && freeGpuGB < 1.2 ? 'tight' : 'comfortable';
  } else if (canSpill && totalNeededGB <= budget.gpuUsableGB + budget.ramUsableGB) {
    gpuUsedGB = budget.gpuUsableGB;
    inRamGB = round1(totalNeededGB - budget.gpuUsableGB);
    freeGpuGB = 0;
    verdict = 'spills';
  } else {
    gpuUsedGB = Math.min(budget.gpuUsableGB, totalNeededGB);
    inRamGB = canSpill ? Math.min(budget.ramUsableGB, round1(totalNeededGB - budget.gpuUsableGB)) : 0;
    freeGpuGB = 0;
    verdict = 'wont_fit';
  }

  // Token generation speed (memory-bandwidth bound for autoregressive decode)
  const activeWeightGB = calculateModelWeightsGB(model.activeParamsB, quant);
  // Multi-GPU scaling: vLLM Tensor Parallel scales ~0.78^log2(N); Ollama layer-split scales marginally (~1.05x)
  const multiGpuBwScale =
    count === 1 ? 1.0 : engine === 'vllm' ? Math.pow(count, 0.72) : 1.0 + Math.min(0.18, (count - 1) * 0.06);
  const effectiveGpuBw = hardware.bandwidthGBs * multiGpuBwScale;
  const vendorEfficiency = hardware.vendor === 'Apple' ? 0.72 : hardware.vendor === 'AMD' ? 0.68 : 0.76;

  // Portion of active weights resident in GPU vs spilled to system RAM
  const spillFraction = modelGB > 0 ? Math.min(1, Math.max(0, inRamGB / modelGB)) : 0;
  const gpuWeightRead = activeWeightGB * (1 - spillFraction);
  const ramWeightRead = activeWeightGB * spillFraction;
  const kvReadPerTokenGB = contextGB * 0.14; // approximate KV scan during decode

  const gpuTimeSec = (gpuWeightRead + kvReadPerTokenGB) / Math.max(10, effectiveGpuBw * vendorEfficiency);
  const ramBw = RAM_BANDWIDTH_GBS[ramType] * (model.activeParamsB < model.totalParamsB * 0.4 ? 0.75 : 0.55);
  const ramTimeSec = ramWeightRead > 0 ? ramWeightRead / ramBw : 0;

  // Per-stream speed degrades gently under high concurrency
  const concurrencyPenalty = concurrentChats > 1 ? 1 / (1 + (concurrentChats - 1) * 0.28) : 1;
  let tokensPerSec = (1 / Math.max(0.001, gpuTimeSec + ramTimeSec)) * concurrencyPenalty;
  if (verdict === 'wont_fit') {
    tokensPerSec = 0;
  } else {
    tokensPerSec = Math.max(0.5, Math.min(450, Math.round(tokensPerSec * 10) / 10));
  }

  // First Reply (Time To First Token) for a representative ~1024-token prompt
  // FLOPs ≈ 2 * activeParams * promptTokens
  const promptTokens = Math.min(2048, Math.max(512, effectiveContext * 0.05));
  const computeTflops = hardware.fp16Tflops * (count === 1 ? 1 : Math.pow(count, 0.85));
  const prefillEff = hardware.vendor === 'Apple' ? 0.28 : 0.45;
  const rawTtft = (2 * model.activeParamsB * promptTokens) / (computeTflops * 1000 * prefillEff);
  const spillTtftPenalty = spillFraction > 0 ? 1 + spillFraction * 3.5 : 1;
  const firstReplySec = verdict === 'wont_fit' ? 0 : Math.max(0.1, round1(rawTtft * spillTtftPenalty + 0.12));

  // Max concurrent chats at 16K context
  const kv16k = calculateKvCacheGB(model, 16384, cachePrecision, 1);
  const availForConcurrency = budget.gpuUsableGB - modelGB - overheadGB;
  const maxConcurrentAt16k =
    kv16k > 0 && availForConcurrency > kv16k ? Math.min(64, Math.floor(availForConcurrency / kv16k)) : 0;

  // Build actionable suggestions (skip on internal preview passes to avoid recursion)
  const suggestions = includeSuggestions
    ? buildTextSuggestions(input, {
        verdict,
        modelGB,
        contextGB,
        overheadGB,
        gpuUsableGB: budget.gpuUsableGB,
        freeGpuGB,
        effectiveContext,
        count,
      })
    : [];

  return {
    breakdown: {
      modelGB,
      contextGB,
      overheadGB,
      osGB: budget.osGB,
      inRamGB,
      freeGpuGB,
      gpuUsedGB,
      gpuUsableGB: budget.gpuUsableGB,
      gpuTotalGB: budget.gpuTotalGB,
      ramUsableGB: budget.ramUsableGB,
    },
    effectiveContext,
    tokensPerSec,
    firstReplySec,
    verdict,
    maxConcurrentAt16k,
    suggestions,
  };
}

function buildTextSuggestions(
  input: TextCalculationInput,
  ctx: {
    verdict: VerdictStatus;
    modelGB: number;
    contextGB: number;
    overheadGB: number;
    gpuUsableGB: number;
    freeGpuGB: number;
    effectiveContext: number;
    count: number;
  }
): SuggestedChange[] {
  const suggestions: SuggestedChange[] = [];
  const { quant, cachePrecision, hardware, model } = input;

  // 1. If comfortable at 4-bit and 6-bit fits comfortably with decent context -> suggest upgrading quality
  if (ctx.verdict === 'comfortable' && (quant === 'q4' || quant === 'q3' || quant === 'q2')) {
    const nextQuant: QuantKey = quant === 'q4' ? 'q6' : 'q4';
    const nextW = calculateModelWeightsGB(model.totalParamsB, nextQuant);
    const rem = ctx.gpuUsableGB - nextW - ctx.overheadGB - 1.0;
    if (rem > 1.5) {
      const nextCtx = solveMaxFittingContext(model, rem, cachePrecision, input.concurrentChats);
      if (nextCtx >= 16384) {
        const preview = calculateTextVRAM({ ...input, quant: nextQuant, autoContext: true }, false);
        suggestions.push({
          id: `upgrade-${nextQuant}`,
          titleKey: nextQuant === 'q6' ? 'sug_6bit_title' : 'sug_4bit_title',
          detailText: `${formatContextShort(preview.effectiveContext)} ctx, ${Math.round(preview.tokensPerSec)} tok/s`,
          actionLabelKey: nextQuant === 'q6' ? 'sug_use_6bit' : 'sug_use_4bit',
          patch: { quant: nextQuant },
        });
      }
    }
  }

  // 2. If tight, spilling, or won't fit -> suggest dropping to 4-bit if currently higher
  if (ctx.verdict !== 'comfortable' && (quant === 'bf16' || quant === 'q8' || quant === 'q6' || quant === 'q5')) {
    const preview = calculateTextVRAM({ ...input, quant: 'q4' }, false);
    if (preview.verdict === 'comfortable' || preview.verdict === 'tight' || preview.breakdown.inRamGB < ctx.modelGB) {
      suggestions.push({
        id: 'drop-q4',
        titleKey: 'sug_drop_4bit_title',
        detailText: `${preview.breakdown.modelGB.toFixed(1)} GB weights · ${Math.round(preview.tokensPerSec)} tok/s`,
        actionLabelKey: 'sug_use_4bit',
        patch: { quant: 'q4' },
      });
    }
  }

  // 3. If KV cache is large (> 25% of VRAM) and cachePrecision is fp16 -> suggest 8-bit KV cache
  if (cachePrecision === 'fp16' && ctx.contextGB > ctx.gpuUsableGB * 0.22 && (ctx.verdict !== 'comfortable' || ctx.effectiveContext < 32768)) {
    suggestions.push({
      id: 'kv-q8',
      titleKey: 'sug_kv8_title',
      detailText: `-${(ctx.contextGB * 0.5).toFixed(1)} GB KV cache`,
      actionLabelKey: 'sug_use_kv8',
      patch: { cachePrecision: 'q8' },
    });
  }

  // 4. If spilling or won't fit and multi-GPU capable -> suggest adding GPU
  const maxAllowedGpus = hardware.maxCount ?? 8;
  if ((ctx.verdict === 'spills' || ctx.verdict === 'wont_fit') && hardware.multiGpuCapable && ctx.count < maxAllowedGpus) {
    const nextCount = Math.min(maxAllowedGpus, ctx.count === 1 ? 2 : ctx.count === 2 ? 4 : ctx.count * 2);
    if (nextCount > ctx.count) {
      const preview = calculateTextVRAM({ ...input, gpuCount: nextCount }, false);
      if (preview.verdict === 'comfortable' || preview.verdict === 'tight') {
        suggestions.push({
          id: `scale-gpu-${nextCount}`,
          titleKey: 'sug_multi_gpu_title',
          detailText: `${nextCount}× ${hardware.name} (${nextCount * hardware.vramGB} GB) · ${Math.round(preview.tokensPerSec)} tok/s`,
          actionLabelKey: 'sug_add_gpu',
          patch: { gpuCount: nextCount },
        });
      }
    }
  }

  return suggestions.slice(0, 2);
}

/**
 * Helper to determine the best fitting quantization for a model on current hardware (used in Model Table rows).
 */
export function getModelBestFitSummary(
  hardware: HardwareSpec,
  gpuCount: number,
  engine: InferenceEngine,
  allowRamSpill: boolean,
  systemRamGB: number,
  ramType: RamType,
  drivesMonitor: boolean,
  model: LLMModelSpec
): {
  status: VerdictStatus;
  bestQuant: QuantKey;
  bestQuantLabel: string;
  contextTokens: number;
  tokensPerSec: number;
} {
  const candidates: QuantKey[] = ['q8', 'q6', 'q5', 'q4', 'q3'];
  for (const q of candidates) {
    const res = calculateTextVRAM({
      hardware,
      gpuCount,
      engine,
      allowRamSpill: false,
      systemRamGB,
      ramType,
      drivesMonitor,
      model,
      quant: q,
      autoContext: true,
      contextTokens: 16384,
      cachePrecision: 'fp16',
      concurrentChats: 1,
    });
    if ((res.verdict === 'comfortable' || res.verdict === 'tight') && res.effectiveContext >= 8192) {
      return {
        status: res.verdict,
        bestQuant: q,
        bestQuantLabel: getQuantOption(q).label,
        contextTokens: res.effectiveContext,
        tokensPerSec: res.tokensPerSec,
      };
    }
  }

  // Check with RAM spill at 4-bit
  const spillRes = calculateTextVRAM({
    hardware,
    gpuCount,
    engine,
    allowRamSpill,
    systemRamGB,
    ramType,
    drivesMonitor,
    model,
    quant: 'q4',
    autoContext: false,
    contextTokens: 8192,
    cachePrecision: 'q8',
    concurrentChats: 1,
  });

  return {
    status: spillRes.verdict,
    bestQuant: 'q4',
    bestQuantLabel: '4-bit',
    contextTokens: spillRes.effectiveContext,
    tokensPerSec: spillRes.tokensPerSec,
  };
}

// ---------------- Image Mode ----------------

export type ImagePrecision = 'bf16' | 'fp8' | 'q4';

export interface ImageCalculationInput {
  hardware: HardwareSpec;
  gpuCount: number;
  drivesMonitor: boolean;
  systemRamGB: number;
  model: ImageModelSpec;
  precision: ImagePrecision;
  resolution: 512 | 1024 | 1536 | 2048;
  steps: number;
  batchSize: number;
}

export interface ImageCalculationResult {
  breakdown: MemoryBreakdown;
  secondsPerImage: number;
  verdict: VerdictStatus;
}

export function calculateImageVRAM(input: ImageCalculationInput): ImageCalculationResult {
  const budget = getHardwareMemoryBudget(input.hardware, input.gpuCount, input.systemRamGB, input.drivesMonitor);
  const bytesPerParam = input.precision === 'bf16' ? 2.0 : input.precision === 'fp8' ? 1.05 : 0.62;
  const modelGB = round1((input.model.paramsB * 1e9 * bytesPerParam) / (1024 ** 3));
  const encoderGB = round1(input.model.textEncoderGB * (input.precision === 'bf16' ? 1.0 : 0.6));
  const resMultiplier = Math.pow(input.resolution / 1024, 2);
  const activationsGB = round1(input.model.vaeActivationBaseGB * resMultiplier * input.batchSize);
  const overheadGB = 1.1;

  const totalModelGB = round1(modelGB + encoderGB);
  const totalNeededGB = round1(totalModelGB + activationsGB + overheadGB);

  let verdict: VerdictStatus = 'comfortable';
  let gpuUsedGB = totalNeededGB;
  let inRamGB = 0;
  let freeGpuGB = 0;

  if (totalNeededGB <= budget.gpuUsableGB) {
    freeGpuGB = round1(budget.gpuUsableGB - totalNeededGB);
    verdict = freeGpuGB < 1.0 ? 'tight' : 'comfortable';
  } else if (!input.hardware.unifiedMemory && totalNeededGB <= budget.gpuUsableGB + budget.ramUsableGB) {
    gpuUsedGB = budget.gpuUsableGB;
    inRamGB = round1(totalNeededGB - budget.gpuUsableGB);
    verdict = 'spills';
  } else {
    gpuUsedGB = budget.gpuUsableGB;
    verdict = 'wont_fit';
  }

  // Estimate seconds per image from FP16 TFLOPS
  const baseFlopsPerStep = input.model.paramsB * 0.45 * resMultiplier;
  const tflops = input.hardware.fp16Tflops * (input.precision === 'fp8' ? 1.35 : 1.0);
  const spillPenalty = verdict === 'spills' ? 2.8 : 1.0;
  const secondsPerImage =
    verdict === 'wont_fit'
      ? 0
      : Math.max(0.8, round1(((baseFlopsPerStep * input.steps * input.batchSize) / Math.max(5, tflops * 0.35)) * spillPenalty));

  return {
    breakdown: {
      modelGB: totalModelGB,
      contextGB: activationsGB,
      overheadGB,
      osGB: budget.osGB,
      inRamGB,
      freeGpuGB,
      gpuUsedGB,
      gpuUsableGB: budget.gpuUsableGB,
      gpuTotalGB: budget.gpuTotalGB,
      ramUsableGB: budget.ramUsableGB,
    },
    secondsPerImage,
    verdict,
  };
}

// ---------------- Video Mode ----------------

export interface VideoCalculationInput {
  hardware: HardwareSpec;
  gpuCount: number;
  drivesMonitor: boolean;
  systemRamGB: number;
  model: VideoModelSpec;
  precision: ImagePrecision;
  resolution: '480p' | '720p' | '1080p';
  durationSec: 2 | 5 | 10;
  offloadTextEncoder: boolean;
}

export interface VideoCalculationResult {
  breakdown: MemoryBreakdown;
  renderTimeSec: number;
  verdict: VerdictStatus;
}

export function calculateVideoVRAM(input: VideoCalculationInput): VideoCalculationResult {
  const budget = getHardwareMemoryBudget(input.hardware, input.gpuCount, input.systemRamGB, input.drivesMonitor);
  const bytesPerParam = input.precision === 'bf16' ? 2.0 : input.precision === 'fp8' ? 1.05 : 0.62;
  const ditGB = round1((input.model.paramsB * 1e9 * bytesPerParam) / (1024 ** 3));
  const encoderGB = input.offloadTextEncoder ? 0.6 : round1(input.model.textEncoderGB * (input.precision === 'bf16' ? 1 : 0.65));

  const resScale = input.resolution === '480p' ? 0.55 : input.resolution === '720p' ? 1.0 : 1.85;
  const durScale = input.durationSec / 5;
  const activationsGB = round1(input.model.activationBaseGB * resScale * Math.pow(durScale, 1.15));
  const overheadGB = 1.4;

  const modelGB = round1(ditGB + encoderGB);
  const totalNeededGB = round1(modelGB + activationsGB + overheadGB);

  let verdict: VerdictStatus = 'comfortable';
  let gpuUsedGB = totalNeededGB;
  let inRamGB = 0;
  let freeGpuGB = 0;

  if (totalNeededGB <= budget.gpuUsableGB) {
    freeGpuGB = round1(budget.gpuUsableGB - totalNeededGB);
    verdict = freeGpuGB < 1.2 ? 'tight' : 'comfortable';
  } else if (!input.hardware.unifiedMemory && totalNeededGB <= budget.gpuUsableGB + budget.ramUsableGB) {
    gpuUsedGB = budget.gpuUsableGB;
    inRamGB = round1(totalNeededGB - budget.gpuUsableGB);
    verdict = 'spills';
  } else {
    gpuUsedGB = budget.gpuUsableGB;
    verdict = 'wont_fit';
  }

  const steps = input.model.distilled ? 12 : 40;
  const computeFactor = input.model.activeParamsB * steps * resScale * durScale;
  const tflops = input.hardware.fp16Tflops * Math.max(1, input.gpuCount * 0.8);
  const spillPenalty = verdict === 'spills' ? 2.5 : 1.0;
  const renderTimeSec =
    verdict === 'wont_fit'
      ? 0
      : Math.max(12, Math.round(((computeFactor * 14) / Math.max(8, tflops * 0.4)) * spillPenalty));

  return {
    breakdown: {
      modelGB,
      contextGB: activationsGB,
      overheadGB,
      osGB: budget.osGB,
      inRamGB,
      freeGpuGB,
      gpuUsedGB,
      gpuUsableGB: budget.gpuUsableGB,
      gpuTotalGB: budget.gpuTotalGB,
      ramUsableGB: budget.ramUsableGB,
    },
    renderTimeSec,
    verdict,
  };
}

// ---------------- Fine-tune Mode ----------------

export type FineTuneMethod = 'qlora' | 'lora' | 'full';
export type OptimizerType = 'adamw_8bit' | 'adamw_32bit' | 'sgd';

export interface FineTuneCalculationInput {
  hardware: HardwareSpec;
  gpuCount: number;
  drivesMonitor: boolean;
  systemRamGB: number;
  model: LLMModelSpec;
  method: FineTuneMethod;
  optimizer: OptimizerType;
  loraRank: 8 | 16 | 32 | 64;
  seqLength: 1024 | 2048 | 4096 | 8192;
  batchSize: number;
  gradientCheckpointing: boolean;
}

export interface FineTuneCalculationResult {
  breakdown: MemoryBreakdown;
  trainableParamsM: number;
  tokensPerSec: number;
  verdict: VerdictStatus;
}

export function calculateFineTuneVRAM(input: FineTuneCalculationInput): FineTuneCalculationResult {
  const count = input.hardware.multiGpuCapable ? Math.max(1, Math.min(8, input.gpuCount)) : 1;
  const budget = getHardwareMemoryBudget(input.hardware, count, input.systemRamGB, input.drivesMonitor);

  // Base weights
  const baseWeightsGB =
    input.method === 'qlora'
      ? calculateModelWeightsGB(input.model.totalParamsB, 'q4')
      : calculateModelWeightsGB(input.model.totalParamsB, 'bf16');

  // Trainable params fraction
  const loraFrac = (input.loraRank / 16) * 0.012;
  const trainableParamsB = input.method === 'full' ? input.model.totalParamsB : input.model.totalParamsB * loraFrac;
  const trainableParamsM = Math.max(1, Math.round(trainableParamsB * 1000));

  // Gradients (2 bytes FP16/BF16 per trainable param) + Optimizer states
  const optBytes = input.optimizer === 'adamw_32bit' ? 12 : input.optimizer === 'adamw_8bit' ? 4 : 2;
  const gradAndOptGB = round1((trainableParamsB * 1e9 * (2 + optBytes)) / (1024 ** 3));

  // Activations
  const hiddenApprox = input.model.kvHeads * input.model.headDim * 4;
  const rawActGB =
    (input.model.layers * input.seqLength * input.batchSize * hiddenApprox * 4) / (1024 ** 3) * 0.28;
  const activationsGB = round1(input.gradientCheckpointing ? rawActGB * 0.25 : rawActGB);

  const overheadGB = round1(1.2 + 0.4 * (count - 1));
  const modelGB = round1(baseWeightsGB + gradAndOptGB);
  const totalNeededGB = round1(modelGB + activationsGB + overheadGB);

  let verdict: VerdictStatus = 'comfortable';
  let gpuUsedGB = totalNeededGB;
  let freeGpuGB = 0;

  if (totalNeededGB <= budget.gpuUsableGB) {
    freeGpuGB = round1(budget.gpuUsableGB - totalNeededGB);
    verdict = freeGpuGB < 1.2 ? 'tight' : 'comfortable';
  } else {
    gpuUsedGB = budget.gpuUsableGB;
    verdict = 'wont_fit';
  }

  // Training throughput: ~6 FLOPs per active param per token (2 fwd + 4 bwd)
  const ckptOverhead = input.gradientCheckpointing ? 1.3 : 1.0;
  const flopsPerToken = 6 * input.model.activeParamsB * 1e9 * ckptOverhead;
  const effectiveTflops = input.hardware.fp16Tflops * Math.pow(count, 0.85) * 0.36;
  const tokensPerSec =
    verdict === 'wont_fit' ? 0 : Math.max(15, Math.round((effectiveTflops * 1e12) / flopsPerToken));

  return {
    breakdown: {
      modelGB,
      contextGB: activationsGB,
      overheadGB,
      osGB: budget.osGB,
      inRamGB: 0,
      freeGpuGB,
      gpuUsedGB,
      gpuUsableGB: budget.gpuUsableGB,
      gpuTotalGB: budget.gpuTotalGB,
      ramUsableGB: budget.ramUsableGB,
    },
    trainableParamsM,
    tokensPerSec,
    verdict,
  };
}

// ---------------- Running Cost ----------------

export interface RunningCostInput {
  hardware: HardwareSpec;
  gpuCount: number;
  hoursPerDay: number;
  electricityPerKwh: number;
  customMsrpUsd?: number;
}

export interface RunningCostResult {
  systemWatts: number;
  powerMonthlyUsd: number;
  cloudHourlyUsd: number;
  cloudMonthlyUsd: number;
  cloudDescription: string;
  breakEvenMonths: number | null;
}

export function calculateRunningCost(input: RunningCostInput): RunningCostResult {
  const count = input.hardware.multiGpuCapable ? Math.max(1, Math.min(8, input.gpuCount)) : 1;
  // Active inference power is ~75% of GPU TDP + 75W host system draw (Macs/AI boxes already include host)
  const hostWatts = input.hardware.unifiedMemory ? 0 : 75;
  const systemWatts = Math.round(input.hardware.tdpWatts * count * 0.75 + hostWatts);
  const monthlyHours = input.hoursPerDay * 30;
  const kwhMonth = (systemWatts / 1000) * monthlyHours;
  const powerMonthlyUsd = Math.round(kwhMonth * input.electricityPerKwh * 100) / 100;

  const baseCloud = input.hardware.cloudHourlyUsd ?? 0.48;
  const cloudHourlyUsd = Math.round(baseCloud * count * 100) / 100;
  const cloudMonthlyUsd = Math.round(cloudHourlyUsd * monthlyHours);
  const cloudDescription =
    count > 1
      ? `${count}× ${input.hardware.cloudLabel ?? 'Cloud GPU'} @ $${cloudHourlyUsd.toFixed(2)}/h`
      : `${input.hardware.cloudLabel ?? 'Cloud GPU'} @ $${cloudHourlyUsd.toFixed(2)}/h`;

  const msrp = input.customMsrpUsd && input.customMsrpUsd > 0 ? input.customMsrpUsd : undefined;
  const netMonthlySavings = cloudMonthlyUsd - powerMonthlyUsd;
  const breakEvenMonths =
    msrp && netMonthlySavings > 1 ? Math.round((msrp / netMonthlySavings) * 10) / 10 : null;

  return {
    systemWatts,
    powerMonthlyUsd,
    cloudHourlyUsd,
    cloudMonthlyUsd,
    cloudDescription,
    breakEvenMonths,
  };
}

// ---------------- Deploy Command & Report ----------------

export function generateDeployCommand(
  model: LLMModelSpec,
  hardware: HardwareSpec,
  gpuCount: number,
  engine: InferenceEngine,
  quant: QuantKey,
  contextTokens: number
): string {
  if (hardware.vendor === 'Apple') {
    return `mlx_lm.generate --model ${model.hfRepo} --max-tokens 1024`;
  }
  if (engine === 'vllm') {
    const tp = hardware.multiGpuCapable && gpuCount > 1 ? ` --tensor-parallel-size ${gpuCount}` : '';
    const qFlag = quant === 'q4' ? ' --quantization awq' : quant === 'q8' ? ' --quantization fp8' : '';
    return `vllm serve ${model.hfRepo}${tp}${qFlag} --max-model-len ${contextTokens}`;
  }
  const quantSuffix = quant === 'q4' ? '' : `-${getQuantOption(quant).ggufTag.toLowerCase()}`;
  return `ollama run ${model.ollamaTag}${quantSuffix}`;
}

export function formatContextShort(tokens: number): string {
  if (tokens >= 1048576) {
    const m = tokens / 1048576;
    return Number.isInteger(m) ? `${m}M` : `${m.toFixed(1)}M`;
  }
  if (tokens >= 1024) {
    const k = Math.round(tokens / 1024);
    return `${k}K`;
  }
  return `${tokens}`;
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
