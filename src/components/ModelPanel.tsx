import { AlertCircle, Check, CheckCircle2, Copy, Layers, Plus, Search, XCircle } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { HardwareSpec } from '../data/hardware';
import {
  IMAGE_MODELS,
  LLM_MODELS,
  VIDEO_MODELS,
  type ImageModelSpec,
  type LLMModelSpec,
  type UseCaseTag,
  type VideoModelSpec,
} from '../data/models';
import type { TranslationDict } from '../i18n/translations';
import {
  formatContextShort,
  generateDeployCommand,
  getModelBestFitSummary,
  type InferenceEngine,
  type QuantKey,
  type RamType,
  type VerdictStatus,
  type WorkloadMode,
} from '../lib/vram-engine';

interface ModelPanelProps {
  t: TranslationDict;
  mode: WorkloadMode;
  hardware: HardwareSpec;
  gpuCount: number;
  engine: InferenceEngine;
  allowRamSpill: boolean;
  systemRamGB: number;
  ramType: RamType;
  drivesMonitor: boolean;
  selectedLLM: LLMModelSpec;
  customLLMs: LLMModelSpec[];
  onSelectLLM: (m: LLMModelSpec) => void;
  onAddCustomLLM: (m: LLMModelSpec) => void;
  selectedImageModel: ImageModelSpec;
  onSelectImageModel: (m: ImageModelSpec) => void;
  selectedVideoModel: VideoModelSpec;
  onSelectVideoModel: (m: VideoModelSpec) => void;
  activeQuant: QuantKey;
  effectiveContext: number;
}

function StatusIcon({ status }: { status: VerdictStatus }) {
  if (status === 'comfortable') {
    return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />;
  }
  if (status === 'tight') {
    return <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />;
  }
  if (status === 'spills') {
    return <Layers className="w-3.5 h-3.5 text-orange-600 shrink-0" aria-hidden="true" />;
  }
  return <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0" aria-hidden="true" />;
}

function ScoreBars({ score }: { score: number }) {
  return (
    <div className="inline-flex items-end gap-[2px] h-3.5" aria-label={`${score} of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          style={{ height: `${5 + i * 2}px` }}
          className={`w-[3px] rounded-xs ${i <= score ? 'bg-[#F5821F]' : 'bg-zinc-200'}`}
        />
      ))}
    </div>
  );
}

export function ModelPanel({
  t,
  mode,
  hardware,
  gpuCount,
  engine,
  allowRamSpill,
  systemRamGB,
  ramType,
  drivesMonitor,
  selectedLLM,
  customLLMs,
  onSelectLLM,
  onAddCustomLLM,
  selectedImageModel,
  onSelectImageModel,
  selectedVideoModel,
  onSelectVideoModel,
  activeQuant,
  effectiveContext,
}: ModelPanelProps) {
  const [search, setSearch] = useState('');
  const [useCase, setUseCase] = useState<UseCaseTag>('chat');
  const [fitsOnly, setFitsOnly] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const listContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = listContainerRef.current;
    if (!container) return;
    const activeRow = container.querySelector<HTMLElement>('[data-selected="true"]');
    if (activeRow) {
      const targetTop = activeRow.offsetTop - container.clientHeight / 2 + activeRow.clientHeight / 2;
      container.scrollTop = Math.max(0, targetTop);
    }
  }, [selectedLLM.id, mode]);

  // Hugging Face lookup state
  const [hfOpen, setHfOpen] = useState(false);
  const [hfRepo, setHfRepo] = useState('');
  const [hfLoading, setHfLoading] = useState(false);
  const [hfError, setHfError] = useState<string | null>(null);
  const [manualParamsB, setManualParamsB] = useState('32');

  const allLLMs = useMemo(() => [...customLLMs, ...LLM_MODELS], [customLLMs]);

  const evaluatedLLMs = useMemo(() => {
    return allLLMs.map((m) => ({
      model: m,
      summary: getModelBestFitSummary(
        hardware,
        gpuCount,
        engine,
        allowRamSpill,
        systemRamGB,
        ramType,
        drivesMonitor,
        m
      ),
    }));
  }, [allLLMs, hardware, gpuCount, engine, allowRamSpill, systemRamGB, ramType, drivesMonitor]);

  const fitCounts = useMemo(() => {
    let fit = 0;
    let spill = 0;
    for (const item of evaluatedLLMs) {
      if (item.summary.status === 'comfortable' || item.summary.status === 'tight') fit++;
      else if (item.summary.status === 'spills') spill++;
    }
    return { fit, spill, total: evaluatedLLMs.length };
  }, [evaluatedLLMs]);

  const filteredLLMs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return evaluatedLLMs.filter(({ model, summary }) => {
      if (fitsOnly && summary.status !== 'comfortable' && summary.status !== 'tight') return false;
      if (!q) return true;
      return (
        model.name.toLowerCase().includes(q) ||
        model.family.toLowerCase().includes(q) ||
        `${model.totalParamsB}b`.includes(q)
      );
    });
  }, [evaluatedLLMs, search, fitsOnly]);

  const deployCommand = useMemo(
    () => generateDeployCommand(selectedLLM, hardware, gpuCount, engine, activeQuant, effectiveContext),
    [selectedLLM, hardware, gpuCount, engine, activeQuant, effectiveContext]
  );

  const handleCopyCmd = async () => {
    try {
      await navigator.clipboard.writeText(deployCommand);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // Clipboard blocked in sandbox fallback
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1800);
    }
  };

  const handleHfFetch = async () => {
    const trimmed = hfRepo.trim();
    if (!trimmed) return;
    setHfLoading(true);
    setHfError(null);
    try {
      const resp = await fetch(`/api/hf-model?repo=${encodeURIComponent(trimmed)}`);
      if (!resp.ok) {
        throw new Error('Fetch failed');
      }
      const data = (await resp.json()) as LLMModelSpec;
      onAddCustomLLM(data);
      onSelectLLM(data);
      setHfRepo('');
      setHfOpen(false);
    } catch {
      setHfError(t.hfLookupError);
    } finally {
      setHfLoading(false);
    }
  };

  const handleApplyManual = () => {
    const p = Math.max(0.5, Math.min(2000, Number(manualParamsB) || 32));
    const layers = Math.max(16, Math.min(128, Math.round(Math.sqrt(p) * 10)));
    const custom: LLMModelSpec = {
      id: `custom-${p}b-${Date.now()}`,
      name: `Custom ${p}B Model`,
      family: 'Custom',
      totalParamsB: p,
      activeParamsB: p,
      layers,
      kvHeads: 8,
      headDim: 128,
      maxContext: 131072,
      nativePrecision: 'BF16',
      license: 'Custom',
      ollamaTag: `custom:${p}b`,
      hfRepo: `custom/model-${p}b`,
      scores: { chat: 4, coding: 4, agents: 4, docs: 4 },
    };
    onAddCustomLLM(custom);
    onSelectLLM(custom);
    setHfOpen(false);
  };

  // Image mode picker
  if (mode === 'images') {
    return (
      <section
        aria-labelledby="model-heading"
        className="bg-white rounded-[24px] p-5 sm:p-6 shadow-[0_2px_16px_rgba(0,0,0,0.06)]"
      >
        <h2 id="model-heading" className="font-display text-lg font-bold text-[#18181B] mb-4">
          {t.modelTitle}
        </h2>
        <div role="radiogroup" aria-label={t.modelTitle} className="space-y-2">
          {IMAGE_MODELS.map((m) => {
            const checked = selectedImageModel.id === m.id;
            return (
              <label
                key={m.id}
                className={`flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border transition-colors cursor-pointer ${
                  checked ? 'border-[#F5821F] bg-[#FFF8F1]' : 'border-zinc-200/80 hover:bg-zinc-50'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="radio"
                    name="image-model"
                    checked={checked}
                    onChange={() => onSelectImageModel(m)}
                    className="w-4 h-4 accent-[#F5821F] shrink-0"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-[#18181B] truncate">{m.name}</span>
                    <span className="text-xs text-zinc-500">
                      {m.family} · {m.license}
                    </span>
                  </span>
                </span>
                <span className="text-right font-mono tabular-nums text-xs text-zinc-700 shrink-0">
                  {m.paramsB}B · {m.nativePrecision}
                </span>
              </label>
            );
          })}
        </div>
      </section>
    );
  }

  // Video mode picker
  if (mode === 'video') {
    return (
      <section
        aria-labelledby="model-heading"
        className="bg-white rounded-[24px] p-5 sm:p-6 shadow-[0_2px_16px_rgba(0,0,0,0.06)]"
      >
        <h2 id="model-heading" className="font-display text-lg font-bold text-[#18181B] mb-4">
          {t.modelTitle}
        </h2>
        <div role="radiogroup" aria-label={t.modelTitle} className="space-y-2">
          {VIDEO_MODELS.map((m) => {
            const checked = selectedVideoModel.id === m.id;
            return (
              <label
                key={m.id}
                className={`flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border transition-colors cursor-pointer ${
                  checked ? 'border-[#F5821F] bg-[#FFF8F1]' : 'border-zinc-200/80 hover:bg-zinc-50'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="radio"
                    name="video-model"
                    checked={checked}
                    onChange={() => onSelectVideoModel(m)}
                    className="w-4 h-4 accent-[#F5821F] shrink-0"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-[#18181B] truncate">{m.name}</span>
                    <span className="text-xs text-zinc-500">
                      {m.family} · {m.license}
                    </span>
                  </span>
                </span>
                <span className="text-right font-mono tabular-nums text-xs text-zinc-700 shrink-0">
                  {m.paramsB}B · {m.nativePrecision}
                </span>
              </label>
            );
          })}
        </div>
      </section>
    );
  }

  // Text & Fine-tune LLM Picker
  const summaryText = t.modelsFitSummary
    .replace('{fit}', String(fitCounts.fit))
    .replace('{total}', String(fitCounts.total))
    .replace('{spill}', String(fitCounts.spill));

  const useCases: { id: UseCaseTag; label: string }[] = [
    { id: 'chat', label: t.useChat },
    { id: 'coding', label: t.useCoding },
    { id: 'agents', label: t.useAgents },
    { id: 'docs', label: t.useDocs },
  ];

  return (
    <section
      aria-labelledby="model-heading"
      className="bg-white rounded-[24px] p-5 sm:p-6 shadow-[0_2px_16px_rgba(0,0,0,0.06)]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <h2 id="model-heading" className="font-display text-lg font-bold text-[#18181B]">
          {t.modelTitle}
        </h2>
        <p className="text-xs font-medium text-zinc-500 tabular-nums">{summaryText}</p>
      </div>

      {/* Search */}
      <div className="relative mb-3">
        <Search
          className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label={t.searchModels}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`${t.searchModels} (${allLLMs.length})`}
          className="w-full pl-10 pr-4 py-2.5 bg-[#F4F4F5] text-sm text-[#18181B] placeholder:text-zinc-500 rounded-xl border border-transparent focus:border-[#F5821F] focus:bg-white focus:outline-none transition-colors"
        />
      </div>

      {/* Use-case tabs + All / Fits filter */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="inline-flex items-center p-1 bg-[#F4F4F5] rounded-full">
          {useCases.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => setUseCase(u.id)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                useCase === u.id ? 'bg-[#F5821F] text-white' : 'text-zinc-600 hover:text-[#18181B]'
              }`}
            >
              {u.label}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center p-1 bg-[#F4F4F5] rounded-full">
          <button
            type="button"
            onClick={() => setFitsOnly(false)}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !fitsOnly ? 'bg-[#F5821F] text-white' : 'text-zinc-600 hover:text-[#18181B]'
            }`}
          >
            {t.filterAll}
          </button>
          <button
            type="button"
            onClick={() => setFitsOnly(true)}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              fitsOnly ? 'bg-[#F5821F] text-white' : 'text-zinc-600 hover:text-[#18181B]'
            }`}
          >
            {t.filterFits}
          </button>
        </div>
      </div>

      {/* Column Headers */}
      <div className="hidden sm:grid grid-cols-[1fr_64px_92px_58px_72px_38px] gap-2 px-3 pb-1.5 text-[11px] font-medium text-zinc-500">
        <span>{t.colModel}</span>
        <span className="text-right">{t.colSize}</span>
        <span>{t.colBestFit}</span>
        <span className="text-right">{t.colContext}</span>
        <span className="text-right">{t.colSpeed}</span>
        <span className="text-right">{useCases.find((u) => u.id === useCase)?.label}</span>
      </div>

      {/* Scrollable Model Radio List */}
      <div
        ref={listContainerRef}
        role="radiogroup"
        aria-label={t.modelTitle}
        className="relative max-h-[300px] overflow-y-auto pr-1 space-y-1.5 picker-scroll"
      >
        {filteredLLMs.map(({ model, summary }) => {
          const checked = selectedLLM.id === model.id;
          const rowTone =
            summary.status === 'comfortable'
              ? checked
                ? 'border-[#F5821F] bg-[#FFF8F1]'
                : 'border-emerald-200/70 bg-emerald-50/45 hover:bg-emerald-50/80'
              : summary.status === 'tight'
                ? checked
                  ? 'border-[#F5821F] bg-[#FFF8F1]'
                  : 'border-amber-200/80 bg-amber-50/40 hover:bg-amber-50/75'
                : summary.status === 'spills'
                  ? checked
                    ? 'border-[#F5821F] bg-[#FFF8F1]'
                    : 'border-orange-200/70 bg-orange-50/35 hover:bg-orange-50/70'
                  : checked
                    ? 'border-[#F5821F] bg-[#FFF8F1]'
                    : 'border-zinc-200/80 bg-zinc-50/70 hover:bg-zinc-100/70';

          return (
            <label
              key={model.id}
              data-selected={checked ? 'true' : 'false'}
              className={`grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_64px_92px_58px_72px_38px] items-center gap-2 px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${rowTone}`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <input
                  type="radio"
                  name="llm-choice"
                  checked={checked}
                  onChange={() => onSelectLLM(model)}
                  className="w-4 h-4 accent-[#F5821F] shrink-0"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-[#18181B] truncate">
                    {model.name}
                    {model.topPick && (
                      <span className="ml-2 text-[11px] font-semibold text-[#E07010]">{t.topPick}</span>
                    )}
                  </span>
                </span>
              </span>

              <span className="text-right text-xs font-mono tabular-nums text-zinc-600 whitespace-nowrap">
                {model.totalParamsB >= 1000 ? `${(model.totalParamsB / 1000).toFixed(1)}T` : `${model.totalParamsB}B`}
              </span>

              <span className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-zinc-700 whitespace-nowrap">
                <StatusIcon status={summary.status} />
                <span>
                  {summary.status === 'wont_fit'
                    ? t.legendTooBig
                    : summary.status === 'spills'
                      ? t.legendSpills
                      : summary.bestQuantLabel}
                </span>
              </span>

              <span className="hidden sm:block text-right text-xs font-mono tabular-nums text-zinc-600 whitespace-nowrap">
                {summary.status === 'wont_fit' ? '—' : formatContextShort(summary.contextTokens)}
              </span>

              <span className="hidden sm:block text-right text-xs font-mono tabular-nums text-zinc-700 whitespace-nowrap">
                {summary.status === 'wont_fit' ? '—' : `${Math.round(summary.tokensPerSec)} tok/s`}
              </span>

              <span className="hidden sm:flex justify-end">
                <ScoreBars score={model.scores[useCase]} />
              </span>
            </label>
          );
        })}
      </div>

      {/* Fit Status Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-500 pt-3 pb-3">
        <span className="inline-flex items-center gap-1">
          <StatusIcon status="comfortable" /> {t.legendFits}
        </span>
        <span className="inline-flex items-center gap-1">
          <StatusIcon status="tight" /> {t.legendTight}
        </span>
        <span className="inline-flex items-center gap-1">
          <StatusIcon status="spills" /> {t.legendSpills}
        </span>
        <span className="inline-flex items-center gap-1">
          <StatusIcon status="wont_fit" /> {t.legendTooBig}
        </span>
      </div>

      {/* Quick CLI Command Bar */}
      <div className="bg-[#F4F4F5] rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <code className="text-xs font-mono text-[#18181B] truncate">{deployCommand}</code>
          <button
            type="button"
            onClick={handleCopyCmd}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-zinc-200 text-xs font-semibold text-zinc-700 hover:text-[#18181B] hover:border-zinc-300 shrink-0 cursor-pointer"
          >
            {copiedCmd ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedCmd ? t.copiedBtn : t.copyBtn}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-500 shrink-0">
          <a
            href={`https://huggingface.co/${selectedLLM.hfRepo}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#D96B0F] font-medium hover:underline"
          >
            Hugging Face
          </a>
          <span aria-hidden="true">·</span>
          <span>{selectedLLM.license}</span>
        </div>
      </div>

      {/* Hugging Face / Custom Model Lookup */}
      <div className="pt-3">
        <button
          type="button"
          onClick={() => setHfOpen((o) => !o)}
          aria-expanded={hfOpen}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#18181B] hover:text-[#D96B0F] transition-colors cursor-pointer"
        >
          <Plus className={`w-4 h-4 transition-transform ${hfOpen ? 'rotate-45' : ''}`} />
          <span>{t.hfLookupToggle}</span>
        </button>

        {hfOpen && (
          <div className="mt-3 p-4 rounded-2xl bg-[#F9FAFB] border border-zinc-200 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={hfRepo}
                onChange={(e) => setHfRepo(e.target.value)}
                placeholder={t.hfLookupPlaceholder}
                className="flex-1 px-3 py-2 bg-white rounded-xl border border-zinc-200 text-sm focus:border-[#F5821F] focus:outline-none"
              />
              <button
                type="button"
                disabled={hfLoading || !hfRepo.trim()}
                onClick={handleHfFetch}
                className="px-4 py-2 rounded-xl bg-[#18181B] text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {hfLoading ? t.hfLookupLoading : t.hfLookupBtn}
              </button>
            </div>
            {hfError && <p className="text-xs text-amber-700">{hfError}</p>}

            <div className="pt-2 border-t border-zinc-200/80 flex flex-wrap items-center gap-2">
              <label htmlFor="manual-params-input" className="text-xs font-medium text-zinc-600">
                {t.hfCustomParams}
              </label>
              <input
                id="manual-params-input"
                type="number"
                min={0.5}
                max={2000}
                step={0.5}
                value={manualParamsB}
                onChange={(e) => setManualParamsB(e.target.value)}
                className="w-24 px-2.5 py-1.5 bg-white rounded-lg border border-zinc-200 text-xs font-mono tabular-nums"
              />
              <button
                type="button"
                onClick={handleApplyManual}
                className="px-3 py-1.5 rounded-lg bg-[#F5821F] text-white text-xs font-semibold hover:bg-[#E07010] whitespace-nowrap cursor-pointer"
              >
                {t.hfCustomApply}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
