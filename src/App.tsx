import { useEffect, useMemo, useState } from 'react';
import { EditorialSections } from './components/EditorialSections';
import { HardwarePanel } from './components/HardwarePanel';
import { Header } from './components/Header';
import { ReportModal, SpeedSimulatorModal } from './components/Modals';
import { ModelPanel } from './components/ModelPanel';
import { QualityContextPanel } from './components/QualityContextPanel';
import { ResultSidebar } from './components/ResultSidebar';
import { RunningCostPanel } from './components/RunningCostPanel';
import { HARDWARE_LIST, getHardwareById, type HardwareSpec } from './data/hardware';
import {
  IMAGE_MODELS,
  LLM_MODELS,
  VIDEO_MODELS,
  getLLMById,
  type ImageModelSpec,
  type LLMModelSpec,
  type VideoModelSpec,
} from './data/models';
import { SUPPORTED_LOCALES, TRANSLATIONS, resolveLocale, type Locale } from './i18n/translations';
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
  type OptimizerType,
  type QuantKey,
  type RamType,
  type SuggestedChange,
  type WorkloadMode,
} from './lib/vram-engine';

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

export default function App() {
  const [locale, setLocale] = useState<Locale>(getInitialLocale);
  const t = TRANSLATIONS[locale];

  // Parse optional URL share params on first mount
  const initParams = useMemo(() => {
    if (typeof window === 'undefined') return new URLSearchParams();
    return new URLSearchParams(window.location.search);
  }, []);

  const [mode, setMode] = useState<WorkloadMode>(() => {
    const m = initParams.get('mode');
    return m === 'images' || m === 'video' || m === 'finetune' ? m : 'text';
  });

  // Hardware state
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

  // LLM / Image / Video model state
  const [customLLMs, setCustomLLMs] = useState<LLMModelSpec[]>([]);
  const [selectedLLM, setSelectedLLM] = useState<LLMModelSpec>(() => {
    const mid = initParams.get('model');
    return (mid && getLLMById(mid)) || getLLMById('qwen3.5-27b') || LLM_MODELS[0];
  });
  const [selectedImageModel, setSelectedImageModel] = useState<ImageModelSpec>(IMAGE_MODELS[0]);
  const [selectedVideoModel, setSelectedVideoModel] = useState<VideoModelSpec>(VIDEO_MODELS[0]);

  // Text quantization & context state
  const [quant, setQuant] = useState<QuantKey>(() => {
    const q = initParams.get('quant') as QuantKey | null;
    return q && QUANT_OPTIONS.some((o) => o.key === q) ? q : 'q4';
  });
  const [autoContext, setAutoContext] = useState(true);
  const [contextTokens, setContextTokens] = useState(32768);
  const [cachePrecision, setCachePrecision] = useState<CachePrecision>('fp16');
  const [concurrentChats, setConcurrentChats] = useState(1);

  // Image controls
  const [imgPrecision, setImgPrecision] = useState<ImagePrecision>('fp8');
  const [imgResolution, setImgResolution] = useState<512 | 1024 | 1536 | 2048>(1024);
  const [imgSteps, setImgSteps] = useState(28);
  const [imgBatch, setImgBatch] = useState(1);

  // Video controls
  const [vidPrecision, setVidPrecision] = useState<ImagePrecision>('fp8');
  const [vidResolution, setVidResolution] = useState<'480p' | '720p' | '1080p'>('720p');
  const [vidDuration, setVidDuration] = useState<2 | 5 | 10>(5);
  const [vidOffloadEncoder, setVidOffloadEncoder] = useState(true);

  // Fine-tune controls
  const [ftMethod, setFtMethod] = useState<FineTuneMethod>('qlora');
  const [ftOptimizer, setFtOptimizer] = useState<OptimizerType>('adamw_8bit');
  const [ftLoraRank, setFtLoraRank] = useState<8 | 16 | 32 | 64>(16);
  const [ftSeqLen, setFtSeqLen] = useState<1024 | 2048 | 4096 | 8192>(2048);
  const [ftBatchSize, setFtBatchSize] = useState(2);
  const [ftGradCkpt, setFtGradCkpt] = useState(true);

  // Running cost state
  const [hoursPerDay, setHoursPerDay] = useState(4);
  const [electricityPerKwh, setElectricityPerKwh] = useState(0.18);
  const [customMsrp, setCustomMsrp] = useState('');

  // UI overlays
  const [speedModalOpen, setSpeedModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const activeHardware = isCustomHw ? customHardware : selectedHardware;

  // Sync <html lang>, <title>, <meta name="description">, and localStorage when locale changes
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

  // Calculations across all 4 modes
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
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 1800);
  };

  const reportData = useMemo(() => {
    const deployCmd = generateDeployCommand(
      selectedLLM,
      activeHardware,
      gpuCount,
      engine,
      quant,
      textResult.effectiveContext
    );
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
        ? `## Performance & Launch\n- **Estimated Speed**: ${Math.round(textResult.tokensPerSec)} tok/s\n- **First Reply (TTFT)**: ${textResult.firstReplySec.toFixed(1)} s\n- **Command**: \`${deployCmd}\``
        : null,
      ``,
      `## Running Cost (${hoursPerDay}h/day @ $${electricityPerKwh}/kWh)`,
      `- **Local Power**: $${runningCost.powerMonthlyUsd.toFixed(2)}/mo (${runningCost.systemWatts} W)`,
      `- **Equivalent Cloud**: $${runningCost.cloudMonthlyUsd}/mo (${runningCost.cloudDescription})`,
    ]
      .filter((line) => line !== null)
      .join('\n');

    const json = {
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
      verdict: activeVerdict,
      breakdown: activeBreakdown,
      performance:
        mode === 'text'
          ? {
              tokensPerSec: textResult.tokensPerSec,
              firstReplySec: textResult.firstReplySec,
              effectiveContext: textResult.effectiveContext,
              deployCommand: deployCmd,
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
    engine,
    quant,
    cachePrecision,
    textResult,
    activeBreakdown,
    activeVerdict,
    hoursPerDay,
    electricityPerKwh,
    runningCost,
    locale,
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header t={t} locale={locale} onLocaleChange={handleLocaleChange} />

      <main id="calculator" className="flex-1">
        {/* Vibrant Orange Signature Hero + Calculator Workspace */}
        <div className="bg-[#F5821F] pb-16">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-6 sm:pt-9">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="text-xs font-medium text-white/85 mb-3">
              <span>{t.breadcrumbHome}</span>
              <span className="mx-2 text-white/60" aria-hidden="true">
                /
              </span>
              <span className="text-white">{t.breadcrumbTool}</span>
            </nav>

            {/* Hero Title */}
            <div className="max-w-2xl mb-7">
              <h1
                className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                {t.heroTitle}
              </h1>
              <p className="text-sm sm:text-base text-white/90 mt-2.5 leading-relaxed">
                {t.heroSubtitle}
              </p>
            </div>

            {/* 2-Column Calculator Grid: Left Config Cards + Right Sticky Result Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-5 items-start">
              {/* Left Column */}
              <div className="space-y-5 min-w-0">
                <HardwarePanel
                  t={t}
                  mode={mode}
                  selectedHardware={selectedHardware}
                  isCustomMode={isCustomHw}
                  customHardware={customHardware}
                  onSelectHardware={setSelectedHardware}
                  onToggleCustom={setIsCustomHw}
                  onUpdateCustom={(patch) => setCustomHardware((prev) => ({ ...prev, ...patch }))}
                  gpuCount={gpuCount}
                  onGpuCountChange={setGpuCount}
                  engine={engine}
                  onEngineChange={setEngine}
                  allowRamSpill={allowRamSpill}
                  onAllowRamSpillChange={setAllowRamSpill}
                  systemRamGB={systemRamGB}
                  onSystemRamChange={setSystemRamGB}
                  ramType={ramType}
                  onRamTypeChange={setRamType}
                  drivesMonitor={drivesMonitor}
                  onDrivesMonitorChange={setDrivesMonitor}
                />

                <ModelPanel
                  t={t}
                  mode={mode}
                  hardware={activeHardware}
                  gpuCount={gpuCount}
                  engine={engine}
                  allowRamSpill={allowRamSpill}
                  systemRamGB={systemRamGB}
                  ramType={ramType}
                  drivesMonitor={drivesMonitor}
                  selectedLLM={selectedLLM}
                  customLLMs={customLLMs}
                  onSelectLLM={setSelectedLLM}
                  onAddCustomLLM={(m) => setCustomLLMs((prev) => [m, ...prev])}
                  selectedImageModel={selectedImageModel}
                  onSelectImageModel={setSelectedImageModel}
                  selectedVideoModel={selectedVideoModel}
                  onSelectVideoModel={setSelectedVideoModel}
                  activeQuant={quant}
                  effectiveContext={textResult.effectiveContext}
                />

                <QualityContextPanel
                  t={t}
                  mode={mode}
                  hardware={activeHardware}
                  gpuCount={gpuCount}
                  engine={engine}
                  allowRamSpill={allowRamSpill}
                  systemRamGB={systemRamGB}
                  ramType={ramType}
                  drivesMonitor={drivesMonitor}
                  selectedLLM={selectedLLM}
                  quant={quant}
                  onQuantChange={setQuant}
                  autoContext={autoContext}
                  onAutoContextChange={setAutoContext}
                  contextTokens={contextTokens}
                  effectiveContext={textResult.effectiveContext}
                  onContextTokensChange={setContextTokens}
                  cachePrecision={cachePrecision}
                  onCachePrecisionChange={setCachePrecision}
                  concurrentChats={concurrentChats}
                  onConcurrentChatsChange={setConcurrentChats}
                  maxConcurrentAt16k={textResult.maxConcurrentAt16k}
                  imgPrecision={imgPrecision}
                  onImgPrecisionChange={setImgPrecision}
                  imgResolution={imgResolution}
                  onImgResolutionChange={setImgResolution}
                  imgSteps={imgSteps}
                  onImgStepsChange={setImgSteps}
                  imgBatch={imgBatch}
                  onImgBatchChange={setImgBatch}
                  vidPrecision={vidPrecision}
                  onVidPrecisionChange={setVidPrecision}
                  vidResolution={vidResolution}
                  onVidResolutionChange={setVidResolution}
                  vidDuration={vidDuration}
                  onVidDurationChange={setVidDuration}
                  vidOffloadEncoder={vidOffloadEncoder}
                  onVidOffloadEncoderChange={setVidOffloadEncoder}
                  ftMethod={ftMethod}
                  onFtMethodChange={setFtMethod}
                  ftOptimizer={ftOptimizer}
                  onFtOptimizerChange={setFtOptimizer}
                  ftLoraRank={ftLoraRank}
                  onFtLoraRankChange={setFtLoraRank}
                  ftSeqLen={ftSeqLen}
                  onFtSeqLenChange={setFtSeqLen}
                  ftBatchSize={ftBatchSize}
                  onFtBatchSizeChange={setFtBatchSize}
                  ftGradCkpt={ftGradCkpt}
                  onFtGradCkptChange={setFtGradCkpt}
                />

                <RunningCostPanel
                  t={t}
                  hoursPerDay={hoursPerDay}
                  onHoursPerDayChange={setHoursPerDay}
                  electricityPerKwh={electricityPerKwh}
                  onElectricityChange={setElectricityPerKwh}
                  customMsrp={customMsrp}
                  onCustomMsrpChange={setCustomMsrp}
                  defaultMsrp={activeHardware.msrpUsd}
                  cost={runningCost}
                />
              </div>

              {/* Right Column: Sticky Result Panel */}
              <ResultSidebar
                t={t}
                mode={mode}
                onModeChange={setMode}
                breakdown={activeBreakdown}
                verdict={activeVerdict}
                effectiveContext={textResult.effectiveContext}
                tokensPerSec={mode === 'text' ? textResult.tokensPerSec : finetuneResult.tokensPerSec}
                firstReplySec={textResult.firstReplySec}
                secondsPerImage={imageResult.secondsPerImage}
                renderTimeSec={videoResult.renderTimeSec}
                trainableParamsM={finetuneResult.trainableParamsM}
                resolutionLabel={
                  mode === 'images'
                    ? `${imgResolution}×${imgResolution}`
                    : `${vidResolution} · ${vidDuration}s`
                }
                suggestions={textResult.suggestions}
                onApplySuggestion={handleApplySuggestion}
                onOpenSpeedModal={() => setSpeedModalOpen(true)}
                onOpenReportModal={() => setReportModalOpen(true)}
                onCopyLink={handleCopyShareLink}
                linkCopied={linkCopied}
              />
            </div>
          </div>
        </div>

        {/* Lower Editorial Sections: Math, Model Table, FAQ, Footer */}
        <EditorialSections
          t={t}
          locale={locale}
          onLocaleChange={handleLocaleChange}
          onLoadModelFromTable={(m) => {
            setMode('text');
            setSelectedLLM(m);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </main>

      {/* Compact Mobile-Only Bottom Summary Bar (52px height, <=15% mobile sticky cap) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-sm border-t border-zinc-200 px-4 py-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.08)]">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                activeVerdict === 'comfortable'
                  ? 'bg-[#1D9A52]'
                  : activeVerdict === 'tight'
                    ? 'bg-[#D97706]'
                    : activeVerdict === 'spills'
                      ? 'bg-[#EA580C]'
                      : 'bg-[#DC2626]'
              }`}
              aria-hidden="true"
            />
            <span className="text-xs font-mono tabular-nums font-bold text-[#18181B] whitespace-nowrap">
              {activeBreakdown.gpuUsedGB.toFixed(1)} / {activeBreakdown.gpuUsableGB.toFixed(1)} GB
            </span>
            {mode === 'text' && textResult.tokensPerSec > 0 && (
              <span className="text-xs font-mono tabular-nums text-zinc-500 whitespace-nowrap">
                · {Math.round(textResult.tokensPerSec)} tok/s
              </span>
            )}
          </div>
          <a
            href="#result-panel"
            className="px-3 py-1.5 rounded-full bg-[#F5821F] text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            {activeVerdict === 'comfortable'
              ? t.legendFits
              : activeVerdict === 'tight'
                ? t.legendTight
                : activeVerdict === 'spills'
                  ? t.legendSpills
                  : t.legendTooBig}
          </a>
        </div>
      </div>

      {/* Modals */}
      <SpeedSimulatorModal
        open={speedModalOpen}
        onClose={() => setSpeedModalOpen(false)}
        t={t}
        tokensPerSec={textResult.tokensPerSec}
        firstReplySec={textResult.firstReplySec}
        modelName={selectedLLM.name}
        hardwareName={`${gpuCount > 1 ? `${gpuCount}× ` : ''}${activeHardware.name}`}
      />

      <ReportModal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        t={t}
        markdownReport={reportData.md}
        jsonPayload={reportData.json}
      />
    </div>
  );
}
