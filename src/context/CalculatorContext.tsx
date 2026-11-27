import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { HARDWARE_LIST, applyMemoryOption, getHardwareById, type HardwareSpec } from '@/data/hardware';
import {
  IMAGE_MODELS,
  LLM_MODELS,
  VIDEO_MODELS,
  getLLMById,
  type ImageModelSpec,
  type LLMModelSpec,
  type VideoModelSpec,
} from '@/data/models';
import { SUPPORTED_LOCALES, TRANSLATIONS, resolveLocale, type Locale, type TranslationDict } from '@/i18n/translations';
import {
  QUANT_OPTIONS,
  calculateFineTuneVRAM,
  calculateImageVRAM,
  calculateRunningCost,
  calculateTextVRAM,
  calculateVideoVRAM,
  formatContextShort,
  generateDeployCommand,
  getQuantOption,
  type CachePrecision,
  type FineTuneMethod,
  type ImagePrecision,
  type InferenceEngine,
  type MemoryBreakdown,
  type OptimizerType,
  type QuantKey,
  type RamType,
  type RunningCostResult,
  type SuggestedChange,
  type TextCalculationResult,
  type VerdictStatus,
  type WorkloadMode,
} from '@/lib/vram-engine';

function getInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  const params = new URLSearchParams(window.location.search);
  const queryLang = params.get('lang');
  if (queryLang) return resolveLocale(queryLang);

  const pathMatch = window.location.pathname.match(/^\/(en|zh|ja|es|de|fr)(?:\/|$)/);
  if (pathMatch) return resolveLocale(pathMatch[1]);

  const saved = window.localStorage.getItem('vram-locale');
  if (saved) return resolveLocale(saved);

  return resolveLocale(navigator.language);
}

export interface CalculatorContextValue {
  locale: Locale;
  t: TranslationDict;
  handleLocaleChange: (nextLocale: Locale) => void;

  mode: WorkloadMode;
  setMode: (mode: WorkloadMode) => void;

  activeHardware: HardwareSpec;
  selectedHardware: HardwareSpec;
  setSelectedHardware: (hw: HardwareSpec) => void;
  setHardwareMemoryOption: (memoryGB: number) => void;
  isCustomHw: boolean;
  setIsCustomHw: (v: boolean) => void;
  customHardware: HardwareSpec;
  updateCustomHardware: (patch: Partial<HardwareSpec>) => void;
  gpuCount: number;
  setGpuCount: (n: number) => void;

  engine: InferenceEngine;
  setEngine: (e: InferenceEngine) => void;
  allowRamSpill: boolean;
  setAllowRamSpill: (v: boolean) => void;
  systemRamGB: number;
  setSystemRamGB: (n: number) => void;
  ramType: RamType;
  setRamType: (r: RamType) => void;
  drivesMonitor: boolean;
  setDrivesMonitor: (v: boolean) => void;

  allLLMs: LLMModelSpec[];
  customLLMs: LLMModelSpec[];
  addCustomLLM: (m: LLMModelSpec) => void;
  selectedLLM: LLMModelSpec;
  setSelectedLLM: (m: LLMModelSpec) => void;
  selectedImageModel: ImageModelSpec;
  setSelectedImageModel: (m: ImageModelSpec) => void;
  selectedVideoModel: VideoModelSpec;
  setSelectedVideoModel: (m: VideoModelSpec) => void;

  quant: QuantKey;
  setQuant: (q: QuantKey) => void;
  autoContext: boolean;
  setAutoContext: (v: boolean) => void;
  contextTokens: number;
  setContextTokens: (v: number) => void;
  cachePrecision: CachePrecision;
  setCachePrecision: (c: CachePrecision) => void;
  concurrentChats: number;
  setConcurrentChats: (n: number) => void;

  imgPrecision: ImagePrecision;
  setImgPrecision: (p: ImagePrecision) => void;
  imgResolution: 512 | 1024 | 1536 | 2048;
  setImgResolution: (r: 512 | 1024 | 1536 | 2048) => void;
  imgSteps: number;
  setImgSteps: (s: number) => void;
  imgBatch: number;
  setImgBatch: (b: number) => void;

  vidPrecision: ImagePrecision;
  setVidPrecision: (p: ImagePrecision) => void;
  vidResolution: '480p' | '720p' | '1080p';
  setVidResolution: (r: '480p' | '720p' | '1080p') => void;
  vidDuration: 2 | 5 | 10;
  setVidDuration: (d: 2 | 5 | 10) => void;
  vidOffloadEncoder: boolean;
  setVidOffloadEncoder: (v: boolean) => void;

  ftMethod: FineTuneMethod;
  setFtMethod: (m: FineTuneMethod) => void;
  ftOptimizer: OptimizerType;
  setFtOptimizer: (o: OptimizerType) => void;
  ftLoraRank: 8 | 16 | 32 | 64;
  setFtLoraRank: (r: 8 | 16 | 32 | 64) => void;
  ftSeqLen: 1024 | 2048 | 4096 | 8192;
  setFtSeqLen: (s: 1024 | 2048 | 4096 | 8192) => void;
  ftBatchSize: number;
  setFtBatchSize: (b: number) => void;
  ftGradCkpt: boolean;
  setFtGradCkpt: (v: boolean) => void;

  hoursPerDay: number;
  setHoursPerDay: (h: number) => void;
  electricityPerKwh: number;
  setElectricityPerKwh: (e: number) => void;
  customMsrp: string;
  setCustomMsrp: (s: string) => void;

  textResult: TextCalculationResult;
  imageResult: ReturnType<typeof calculateImageVRAM>;
  videoResult: ReturnType<typeof calculateVideoVRAM>;
  finetuneResult: ReturnType<typeof calculateFineTuneVRAM>;
  runningCost: RunningCostResult;

  activeBreakdown: MemoryBreakdown;
  activeVerdict: VerdictStatus;
  deployCommand: string;
  reportData: { md: string; json: Record<string, unknown> };

  handleApplySuggestion: (patch: SuggestedChange['patch']) => void;
  handleCopyShareLink: () => Promise<void>;

  speedModalOpen: boolean;
  setSpeedModalOpen: (v: boolean) => void;
  reportModalOpen: boolean;
  setReportModalOpen: (v: boolean) => void;
}

const CalculatorContext = createContext<CalculatorContextValue | null>(null);

export function CalculatorProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(getInitialLocale);
  const t = TRANSLATIONS[locale];

  const initParams = useMemo(() => {
    if (typeof window === 'undefined') return new URLSearchParams();
    return new URLSearchParams(window.location.search);
  }, []);

  const [mode, setMode] = useState<WorkloadMode>(() => {
    const m = initParams.get('mode');
    return m === 'images' || m === 'video' || m === 'finetune' ? m : 'text';
  });

  const [selectedHardware, setSelectedHardware] = useState<HardwareSpec>(() => {
    const hwId = initParams.get('hw');
    return (hwId && getHardwareById(hwId)) || getHardwareById('rtx-5090') || HARDWARE_LIST[0];
  });
  const [isCustomHw, setIsCustomHw] = useState(false);
  const [customHardware, setCustomHardware] = useState<HardwareSpec>({
    id: 'custom-gpu',
    name: 'Custom GPU',
    vendor: 'Custom',
    category: 'desktop',
    vramGB: 24,
    bandwidthGBs: 900,
    fp16Tflops: 120,
    tdpWatts: 350,
    multiGpuCapable: true,
    cloudHourlyUsd: 0.45,
    cloudLabel: 'Equivalent cloud GPU',
  });
  const [gpuCount, setGpuCount] = useState<number>(() => Math.max(1, Math.min(8, Number(initParams.get('gpus')) || 1)));
  const [engine, setEngine] = useState<InferenceEngine>(() => (initParams.get('engine') === 'vllm' ? 'vllm' : 'ollama'));
  const [allowRamSpill, setAllowRamSpill] = useState(true);
  const [systemRamGB, setSystemRamGB] = useState(64);
  const [ramType, setRamType] = useState<RamType>('ddr5');
  const [drivesMonitor, setDrivesMonitor] = useState(false);

  const [customLLMs, setCustomLLMs] = useState<LLMModelSpec[]>([]);
  const [selectedLLM, setSelectedLLMState] = useState<LLMModelSpec>(() => {
    const mid = initParams.get('model');
    return (mid && getLLMById(mid)) || getLLMById('qwen3.8-27b') || LLM_MODELS[0];
  });
  const [selectedImageModel, setSelectedImageModel] = useState<ImageModelSpec>(IMAGE_MODELS[0]);
  const [selectedVideoModel, setSelectedVideoModel] = useState<VideoModelSpec>(VIDEO_MODELS[0]);

  const [quant, setQuant] = useState<QuantKey>(() => {
    const q = initParams.get('quant') as QuantKey | null;
    return q && QUANT_OPTIONS.some((o) => o.key === q) ? q : 'q4';
  });
  const [autoContext, setAutoContext] = useState(true);
  const [contextTokens, setContextTokens] = useState(32768);
  const [cachePrecision, setCachePrecision] = useState<CachePrecision>('fp16');
  const [concurrentChats, setConcurrentChats] = useState(1);

  const [imgPrecision, setImgPrecision] = useState<ImagePrecision>('fp8');
  const [imgResolution, setImgResolution] = useState<512 | 1024 | 1536 | 2048>(1024);
  const [imgSteps, setImgSteps] = useState(28);
  const [imgBatch, setImgBatch] = useState(1);

  const [vidPrecision, setVidPrecision] = useState<ImagePrecision>('fp8');
  const [vidResolution, setVidResolution] = useState<'480p' | '720p' | '1080p'>('720p');
  const [vidDuration, setVidDuration] = useState<2 | 5 | 10>(5);
  const [vidOffloadEncoder, setVidOffloadEncoder] = useState(true);

  const [ftMethod, setFtMethod] = useState<FineTuneMethod>('qlora');
  const [ftOptimizer, setFtOptimizer] = useState<OptimizerType>('adamw_8bit');
  const [ftLoraRank, setFtLoraRank] = useState<8 | 16 | 32 | 64>(16);
  const [ftSeqLen, setFtSeqLen] = useState<1024 | 2048 | 4096 | 8192>(2048);
  const [ftBatchSize, setFtBatchSize] = useState(2);
  const [ftGradCkpt, setFtGradCkpt] = useState(true);

  const [hoursPerDay, setHoursPerDay] = useState(4);
  const [electricityPerKwh, setElectricityPerKwh] = useState(0.18);
  const [customMsrp, setCustomMsrp] = useState('');

  const [speedModalOpen, setSpeedModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const activeHardware = isCustomHw ? customHardware : selectedHardware;
  const allLLMs = useMemo(() => [...customLLMs, ...LLM_MODELS], [customLLMs]);

  const setHardwareMemoryOption = (memoryGB: number) => {
    setSelectedHardware((prev) => applyMemoryOption(prev, memoryGB));
  };

  const setSelectedLLM = (m: LLMModelSpec) => {
    setSelectedLLMState(m);
    // Embedding & reranker models typically deploy at BF16/FP16 or 8-bit when small
    if ((m.kind === 'embedding' || m.kind === 'reranker') && m.totalParamsB <= 8) {
      setQuant('bf16');
    } else if (quant === 'bf16' && m.totalParamsB >= 14) {
      setQuant('q4');
    }
  };

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t.seoTitle;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', t.seoDescription);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', t.seoTitle);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', t.seoDescription);
    const locMeta = SUPPORTED_LOCALES.find((l) => l.code === locale);
    const ogLoc = document.querySelector('meta[property="og:locale"]');
    if (ogLoc && locMeta) ogLoc.setAttribute('content', locMeta.ogLocale);

    try {
      window.localStorage.setItem('vram-locale', locale);
    } catch {
      // ignore
    }
  }, [locale, t]);

  const handleLocaleChange = (nextLocale: Locale) => {
    setLocale(nextLocale);
    const url = new URL(window.location.href);
    url.searchParams.set('lang', nextLocale);
    window.history.replaceState({}, '', url.toString());
  };

  const textResult = useMemo(
    () =>
      calculateTextVRAM({
        hardware: activeHardware,
        gpuCount,
        engine,
        allowRamSpill,
        systemRamGB,
        ramType,
        drivesMonitor,
        model: selectedLLM,
        quant,
        autoContext,
        contextTokens,
        cachePrecision,
        concurrentChats,
      }),
    [
      activeHardware,
      gpuCount,
      engine,
      allowRamSpill,
      systemRamGB,
      ramType,
      drivesMonitor,
      selectedLLM,
      quant,
      autoContext,
      contextTokens,
      cachePrecision,
      concurrentChats,
    ]
  );

  const imageResult = useMemo(
    () =>
      calculateImageVRAM({
        hardware: activeHardware,
        gpuCount,
        drivesMonitor,
        systemRamGB,
        model: selectedImageModel,
        precision: imgPrecision,
        resolution: imgResolution,
        steps: imgSteps,
        batchSize: imgBatch,
      }),
    [activeHardware, gpuCount, drivesMonitor, systemRamGB, selectedImageModel, imgPrecision, imgResolution, imgSteps, imgBatch]
  );

  const videoResult = useMemo(
    () =>
      calculateVideoVRAM({
        hardware: activeHardware,
        gpuCount,
        drivesMonitor,
        systemRamGB,
        model: selectedVideoModel,
        precision: vidPrecision,
        resolution: vidResolution,
        durationSec: vidDuration,
        offloadTextEncoder: vidOffloadEncoder,
      }),
    [activeHardware, gpuCount, drivesMonitor, systemRamGB, selectedVideoModel, vidPrecision, vidResolution, vidDuration, vidOffloadEncoder]
  );

  const finetuneResult = useMemo(
    () =>
      calculateFineTuneVRAM({
        hardware: activeHardware,
        gpuCount,
        drivesMonitor,
        systemRamGB,
        model: selectedLLM,
        method: ftMethod,
        optimizer: ftOptimizer,
        loraRank: ftLoraRank,
        seqLength: ftSeqLen,
        batchSize: ftBatchSize,
        gradientCheckpointing: ftGradCkpt,
      }),
    [activeHardware, gpuCount, drivesMonitor, systemRamGB, selectedLLM, ftMethod, ftOptimizer, ftLoraRank, ftSeqLen, ftBatchSize, ftGradCkpt]
  );

  const runningCost = useMemo(
    () =>
      calculateRunningCost({
        hardware: activeHardware,
        gpuCount,
        hoursPerDay,
        electricityPerKwh,
        customMsrpUsd: customMsrp.trim() ? Number(customMsrp) : activeHardware.msrpUsd,
      }),
    [activeHardware, gpuCount, hoursPerDay, electricityPerKwh, customMsrp]
  );

  const activeBreakdown =
    mode === 'text'
      ? textResult.breakdown
      : mode === 'images'
        ? imageResult.breakdown
        : mode === 'video'
          ? videoResult.breakdown
          : finetuneResult.breakdown;

  const activeVerdict =
    mode === 'text'
      ? textResult.verdict
      : mode === 'images'
        ? imageResult.verdict
        : mode === 'video'
          ? videoResult.verdict
          : finetuneResult.verdict;

  const deployCommand = useMemo(
    () =>
      generateDeployCommand(
        selectedLLM,
        activeHardware,
        gpuCount,
        engine,
        quant,
        textResult.effectiveContext
      ),
    [selectedLLM, activeHardware, gpuCount, engine, quant, textResult.effectiveContext]
  );

  const handleApplySuggestion = (patch: SuggestedChange['patch']) => {
    if (patch.quant) setQuant(patch.quant);
    if (patch.cachePrecision) setCachePrecision(patch.cachePrecision);
    if (patch.gpuCount) setGpuCount(patch.gpuCount);
    if (patch.contextTokens) setContextTokens(patch.contextTokens);
    if (patch.autoContext !== undefined) setAutoContext(patch.autoContext);
    if (patch.allowRamSpill !== undefined) setAllowRamSpill(patch.allowRamSpill);
  };

  const handleCopyShareLink = async () => {
    const url = new URL(window.location.href);
    url.pathname = '/';
    url.searchParams.set('lang', locale);
    url.searchParams.set('mode', mode);
    url.searchParams.set('hw', activeHardware.id);
    url.searchParams.set('gpus', String(gpuCount));
    url.searchParams.set('model', selectedLLM.id);
    url.searchParams.set('quant', quant);
    url.searchParams.set('engine', engine);
    window.history.replaceState({}, '', url.toString());
    try {
      await navigator.clipboard.writeText(url.toString());
    } catch {
      // ignore in restricted sandbox
    }
    toast.success(t.copiedToast);
  };

  const reportData = useMemo(() => {
    const activeModelName =
      mode === 'images'
        ? selectedImageModel.name
        : mode === 'video'
          ? selectedVideoModel.name
          : selectedLLM.name;

    const md = [
      `# VRAM Validation Report`,
      ``,
      `- **Workload**: ${mode.toUpperCase()}`,
      `- **Hardware**: ${gpuCount}× ${activeHardware.name} (${activeBreakdown.gpuUsableGB.toFixed(1)} GB usable VRAM)`,
      `- **Model**: ${activeModelName}`,
      mode === 'text' ? `- **ModelScope**: https://modelscope.cn/models/${selectedLLM.modelscopeRepo}` : null,
      mode === 'text' ? `- **Hugging Face**: https://huggingface.co/${selectedLLM.hfRepo}` : null,
      mode === 'text' ? `- **Quantization**: ${getQuantOption(quant).label} (${getQuantOption(quant).ggufTag})` : null,
      mode === 'text' ? `- **Context**: ${formatContextShort(textResult.effectiveContext)} (KV: ${cachePrecision.toUpperCase()})` : null,
      `- **Verdict**: ${activeVerdict.toUpperCase()}`,
      ``,
      `## Memory Breakdown`,
      `- **GPU Memory Used**: ${activeBreakdown.gpuUsedGB.toFixed(1)} / ${activeBreakdown.gpuUsableGB.toFixed(1)} GB`,
      `- **Model Weights**: ${activeBreakdown.modelGB.toFixed(1)} GB`,
      `- **Context / Activations**: ${activeBreakdown.contextGB.toFixed(1)} GB`,
      `- **Runtime Overhead**: ${activeBreakdown.overheadGB.toFixed(1)} GB`,
      `- **System RAM Spill**: ${activeBreakdown.inRamGB.toFixed(1)} GB`,
      `- **Free GPU VRAM**: ${activeBreakdown.freeGpuGB.toFixed(1)} GB`,
      ``,
      mode === 'text'
        ? `## Performance & Launch\n- **Estimated Speed**: ${Math.round(textResult.tokensPerSec)} tok/s\n- **First Reply (TTFT)**: ${textResult.firstReplySec.toFixed(1)} s\n- **Command**: \`${deployCommand}\``
        : null,
      ``,
      `## Running Cost (${hoursPerDay}h/day @ $${electricityPerKwh}/kWh)`,
      `- **Local Power**: $${runningCost.powerMonthlyUsd.toFixed(2)}/mo (${runningCost.systemWatts} W)`,
      `- **Equivalent Cloud**: $${runningCost.cloudMonthlyUsd}/mo (${runningCost.cloudDescription})`,
    ]
      .filter((line) => line !== null)
      .join('\n');

    const json: Record<string, unknown> = {
      generatedAt: new Date().toISOString(),
      locale,
      mode,
      hardware: {
        id: activeHardware.id,
        name: activeHardware.name,
        gpuCount,
        usableVramGB: activeBreakdown.gpuUsableGB,
      },
      model: activeModelName,
      repositories:
        mode === 'text'
          ? {
              modelscope: `https://modelscope.cn/models/${selectedLLM.modelscopeRepo}`,
              huggingface: `https://huggingface.co/${selectedLLM.hfRepo}`,
            }
          : undefined,
      verdict: activeVerdict,
      breakdown: activeBreakdown,
      performance:
        mode === 'text'
          ? {
              tokensPerSec: textResult.tokensPerSec,
              firstReplySec: textResult.firstReplySec,
              effectiveContext: textResult.effectiveContext,
              deployCommand,
            }
          : undefined,
      runningCost,
    };

    return { md, json };
  }, [
    mode,
    selectedLLM,
    selectedImageModel,
    selectedVideoModel,
    activeHardware,
    gpuCount,
    quant,
    cachePrecision,
    textResult,
    activeBreakdown,
    activeVerdict,
    deployCommand,
    hoursPerDay,
    electricityPerKwh,
    runningCost,
    locale,
  ]);

  return (
    <CalculatorContext.Provider
      value={{
        locale,
        t,
        handleLocaleChange,
        mode,
        setMode,
        activeHardware,
        selectedHardware,
        setSelectedHardware,
        setHardwareMemoryOption,
        isCustomHw,
        setIsCustomHw,
        customHardware,
        updateCustomHardware: (patch) => setCustomHardware((prev) => ({ ...prev, ...patch })),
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
        customLLMs,
        addCustomLLM: (m) => setCustomLLMs((prev) => [m, ...prev]),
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
        textResult,
        imageResult,
        videoResult,
        finetuneResult,
        runningCost,
        activeBreakdown,
        activeVerdict,
        deployCommand,
        reportData,
        handleApplySuggestion,
        handleCopyShareLink,
        speedModalOpen,
        setSpeedModalOpen,
        reportModalOpen,
        setReportModalOpen,
      }}
    >
      {children}
    </CalculatorContext.Provider>
  );
}

export function useCalculator() {
  const ctx = useContext(CalculatorContext);
  if (!ctx) throw new Error('useCalculator must be used within CalculatorProvider');
  return ctx;
}
