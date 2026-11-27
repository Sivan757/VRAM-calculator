import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronsUpDown,
  Download,
  Globe,
  Layers,
  Loader2,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { HardwareSpec } from '@/data/hardware';
import { getModelHint } from '@/data/model-hints';
import type { LLMModelSpec, ModelKind } from '@/data/models';
import type { Locale, TranslationDict } from '@/i18n/translations';
import type { LiveHubSummary } from '@/lib/hub-parser';
import {
  getModelBestFitSummary,
  type InferenceEngine,
  type RamType,
  type VerdictStatus,
} from '@/lib/vram-engine';

interface ModelComboboxProps {
  t: TranslationDict;
  locale: Locale;
  models: LLMModelSpec[];
  selected: LLMModelSpec;
  onSelect: (m: LLMModelSpec) => void;
  onAddCustomModel?: (m: LLMModelSpec) => void;
  hardware: HardwareSpec;
  gpuCount: number;
  engine: InferenceEngine;
  allowRamSpill: boolean;
  systemRamGB: number;
  ramType: RamType;
  drivesMonitor: boolean;
}

function StatusIcon({ status }: { status: VerdictStatus }) {
  if (status === 'comfortable') {
    return <CheckCircle2 className="w-3.5 h-3.5 text-[#1D8A42] shrink-0" aria-hidden="true" />;
  }
  if (status === 'tight') {
    return <AlertCircle className="w-3.5 h-3.5 text-[#C46D00] shrink-0" aria-hidden="true" />;
  }
  if (status === 'spills') {
    return <Layers className="w-3.5 h-3.5 text-[#D95B00] shrink-0" aria-hidden="true" />;
  }
  return <XCircle className="w-3.5 h-3.5 text-[#D70015] shrink-0" aria-hidden="true" />;
}

export function ModelCombobox({
  t,
  locale,
  models,
  selected,
  onSelect,
  onAddCustomModel,
  hardware,
  gpuCount,
  engine,
  allowRamSpill,
  systemRamGB,
  ramType,
  drivesMonitor,
}: ModelComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | ModelKind>('all');
  const [fitsOnly, setFitsOnly] = useState(false);

  // Live Hugging Face Hub search state
  const [liveResults, setLiveResults] = useState<LiveHubSummary[]>([]);
  const [liveSearching, setLiveSearching] = useState(false);
  const [importingRepo, setImportingRepo] = useState<string | null>(null);

  useEffect(() => {
    const q = search.trim();
    if (!open || q.length < 2) {
      setLiveResults([]);
      setLiveSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLiveSearching(true);
      try {
        const res = await fetch(`/api/hub-search?q=${encodeURIComponent(q)}&limit=8`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { items?: LiveHubSummary[]; results?: LiveHubSummary[] };
        const existingRepos = new Set(models.map((m) => m.hfRepo.toLowerCase()));
        const fresh = (data.items ?? data.results ?? []).filter(
          (r) => !existingRepos.has(r.repo.toLowerCase())
        );
        setLiveResults(fresh);
      } catch {
        // ignore abort or transient network failures
      } finally {
        if (!controller.signal.aborted) {
          setLiveSearching(false);
        }
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, open, models]);

  const handleImportLiveRepo = async (repo: string) => {
    setImportingRepo(repo);
    try {
      const res = await fetch(`/api/hf-model?repo=${encodeURIComponent(repo)}&source=hf`);
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || t.hfLookupError);
        return;
      }
      const spec = data as LLMModelSpec;
      onAddCustomModel?.(spec);
      onSelect(spec);
      setOpen(false);
      setSearch('');
      toast.success(`${spec.name} (${spec.totalParamsB}B)`);
    } catch {
      toast.error(t.hfLookupError);
    } finally {
      setImportingRepo(null);
    }
  };

  const evaluated = useMemo(
    () =>
      models.map((model) => ({
        model,
        hint: getModelHint(model.id, locale),
        summary: getModelBestFitSummary(
          hardware,
          gpuCount,
          engine,
          allowRamSpill,
          systemRamGB,
          ramType,
          drivesMonitor,
          model
        ),
      })),
    [models, locale, hardware, gpuCount, engine, allowRamSpill, systemRamGB, ramType, drivesMonitor]
  );

  const visible = useMemo(() => {
    return evaluated.filter(({ model, summary }) => {
      const k = model.kind ?? 'llm';
      if (kindFilter !== 'all' && k !== kindFilter) return false;
      if (fitsOnly && summary.status !== 'comfortable' && summary.status !== 'tight') return false;
      return true;
    });
  }, [evaluated, kindFilter, fitsOnly]);

  const selectedEval = evaluated.find((e) => e.model.id === selected.id);
  const selectedKind = selected.kind ?? 'llm';

  const kindLabel = (k: ModelKind) =>
    k === 'embedding' ? t.kindEmbedding : k === 'reranker' ? t.kindReranker : t.kindLlm;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-label={t.quickStepModel}
            className="w-full justify-between h-11 px-3.5 rounded-xl bg-[#F5F5F7]/80 hover:bg-[#EFEFF4] border-black/[0.07] font-normal text-left"
          />
        }
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {selectedEval && <StatusIcon status={selectedEval.summary.status} />}
          <span className="font-medium text-sm text-[#1D1D1F] truncate">{selected.name}</span>
          <span className="text-xs font-mono tabular-nums text-[#6E6E73] shrink-0">
            {selected.totalParamsB >= 1000
              ? `${(selected.totalParamsB / 1000).toFixed(2)}T`
              : `${selected.totalParamsB}B`}
          </span>
          {selectedKind !== 'llm' && (
            <span className="text-[11px] font-medium text-[#0071E3] shrink-0">{kindLabel(selectedKind)}</span>
          )}
        </span>
        <ChevronsUpDown className="w-4 h-4 text-[#86868B] shrink-0 ml-2" aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-[var(--anchor-width)] min-w-[320px] sm:min-w-[500px] p-0 rounded-2xl border-black/[0.08] shadow-[0_14px_40px_rgba(0,0,0,0.14)]"
      >
        <Command className="rounded-2xl" shouldFilter={true}>
          <CommandInput
            value={search}
            onValueChange={setSearch}
            placeholder={`${t.searchModels} (${models.length} + Live Hub)`}
            className="text-sm"
          />

          {/* Clean Kind + Fits Filter Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 border-b border-black/[0.06] bg-[#FAFAFC]">
            <div className="inline-flex items-center gap-1">
              {(['all', 'llm', 'embedding', 'reranker'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKindFilter(k)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    kindFilter === k
                      ? 'bg-[#1D1D1F] text-white'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.05]'
                  }`}
                >
                  {k === 'all' ? t.kindAll : kindLabel(k)}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setFitsOnly((v) => !v)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                fitsOnly
                  ? 'bg-[#0071E3] text-white'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F] bg-black/[0.04]'
              }`}
            >
              {t.filterFits}
            </button>
          </div>

          <CommandList className="max-h-[360px] picker-scroll">
            {!liveSearching && liveResults.length === 0 && (
              <CommandEmpty className="py-6 text-xs text-[#6E6E73]">
                {search.trim().length >= 2
                  ? locale === 'zh'
                    ? '未找到匹配模型，可尝试完整仓库名如 owner/model'
                    : 'No matching models found. Try owner/model.'
                  : '—'}
              </CommandEmpty>
            )}

            <CommandGroup>
              {visible.map(({ model, hint, summary }) => {
                const active = selected.id === model.id;
                const k = model.kind ?? 'llm';
                return (
                  <CommandItem
                    key={model.id}
                    value={`${model.name} ${model.family} ${model.hfRepo} ${hint} ${k} ${model.totalParamsB}b`}
                    onSelect={() => {
                      onSelect(model);
                      setOpen(false);
                    }}
                    className="flex flex-col items-start gap-0.5 py-2.5 px-2.5 rounded-lg cursor-pointer"
                  >
                    <div className="w-full flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Check
                          className={`w-3.5 h-3.5 shrink-0 text-[#0071E3] ${active ? 'opacity-100' : 'opacity-0'}`}
                          aria-hidden="true"
                        />
                        <span className="text-sm font-semibold text-[#1D1D1F] truncate">
                          {model.name}
                        </span>
                        {model.topPick && (
                          <span className="text-[10px] font-medium text-[#0071E3] shrink-0">{t.topPick}</span>
                        )}
                        {k !== 'llm' && (
                          <span className="text-[10px] font-medium text-[#6E6E73] bg-black/[0.05] px-1.5 py-0.5 rounded shrink-0">
                            {kindLabel(k)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0 text-xs font-mono tabular-nums">
                        <span className="text-[#6E6E73]">
                          {model.totalParamsB >= 1000
                            ? `${(model.totalParamsB / 1000).toFixed(2)}T`
                            : `${model.totalParamsB}B`}
                        </span>
                        <span className="inline-flex items-center gap-1 font-sans font-medium text-[#1D1D1F]">
                          <StatusIcon status={summary.status} />
                          <span className="hidden sm:inline text-[11px]">
                            {summary.status === 'wont_fit'
                              ? t.legendTooBig
                              : summary.status === 'spills'
                                ? t.legendSpills
                                : summary.bestQuantLabel}
                          </span>
                        </span>
                      </div>
                    </div>
                    <p className="text-[11px] text-[#6E6E73] leading-snug pl-5.5 line-clamp-1">{hint}</p>
                  </CommandItem>
                );
              })}
            </CommandGroup>

            {/* Live Hugging Face Hub Search Results */}
            {search.trim().length >= 2 && (liveSearching || liveResults.length > 0) && (
              <div className="border-t border-black/[0.06] px-2 py-2 bg-[#FAFAFC]/80">
                <div className="flex items-center justify-between px-2 pb-1.5 text-[11px] font-medium text-[#6E6E73]">
                  <span className="inline-flex items-center gap-1.5">
                    <Globe className="w-3 h-3 text-[#0071E3]" aria-hidden="true" />
                    <span>
                      {locale === 'zh'
                        ? '在线模型库实时搜索 (Hugging Face)'
                        : 'Live Hugging Face Hub Search'}
                    </span>
                  </span>
                  {liveSearching && <Loader2 className="w-3 h-3 animate-spin text-[#0071E3]" />}
                </div>
                <div className="space-y-1">
                  {liveResults.map((item) => {
                    const isBusy = importingRepo === item.repo;
                    return (
                      <button
                        key={item.repo}
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleImportLiveRepo(item.repo)}
                        className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left hover:bg-white hover:shadow-xs transition-all cursor-pointer disabled:opacity-60"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#1D1D1F] truncate">{item.repo}</div>
                          <div className="text-[11px] text-[#6E6E73] font-mono tabular-nums flex items-center gap-2">
                            {item.totalParamsB !== null && (
                              <span>
                                {item.totalParamsB >= 1000
                                  ? `${(item.totalParamsB / 1000).toFixed(2)}T`
                                  : `${item.totalParamsB}B`}
                              </span>
                            )}
                            {item.createdAt && <span>{item.createdAt.slice(0, 10)}</span>}
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0071E3] shrink-0">
                          {isBusy ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Download className="w-3 h-3" aria-hidden="true" />
                          )}
                          <span>{locale === 'zh' ? '解析测算' : 'Load'}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
