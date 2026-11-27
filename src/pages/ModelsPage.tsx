import { ArrowUpRight, CheckCircle2, Download, ExternalLink, Globe, Loader2, RefreshCw, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { useCalculator } from '@/context/CalculatorContext';
import { getModelHint } from '@/data/model-hints';
import { IMAGE_MODELS, VIDEO_MODELS, type LLMModelSpec, type ModelKind } from '@/data/models';
import { OFFICIAL_HUB_ORGS, type LiveHubSummary } from '@/lib/hub-parser';
import {
  calculateKvCacheGB,
  calculateModelWeightsGB,
  getModelBestFitSummary,
} from '@/lib/vram-engine';

type SizeTier = 'all' | 'compact' | 'single' | 'workstation' | 'cluster';

export function ModelsPage() {
  const {
    locale,
    t,
    allLLMs,
    addCustomLLM,
    activeHardware,
    gpuCount,
    engine,
    allowRamSpill,
    systemRamGB,
    ramType,
    drivesMonitor,
    setMode,
    setSelectedLLM,
  } = useCalculator();

  const navigate = useNavigate();
  const isZh = locale === 'zh';

  // Top tab: Curated full-size catalog vs Live Hub official releases
  const [catalogView, setCatalogView] = useState<'curated' | 'live'>('curated');

  // Curated filters
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | ModelKind>('all');
  const [familyFilter, setFamilyFilter] = useState<string>('all');
  const [sizeTier, setSizeTier] = useState<SizeTier>('all');
  const [fitsOnly, setFitsOnly] = useState(false);

  // Live Hub state
  const [liveOrg, setLiveOrg] = useState<string>('all');
  const [liveQuery, setLiveQuery] = useState('');
  const [liveItems, setLiveItems] = useState<LiveHubSummary[]>([]);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [importingRepo, setImportingRepo] = useState<string | null>(null);

  const loadLiveReleases = useCallback(async (org: string, q: string) => {
    setLiveLoading(true);
    setLiveError(null);
    try {
      const url = q.trim().length >= 2
        ? `/api/hub-search?q=${encodeURIComponent(q.trim())}${org !== 'all' ? `&author=${encodeURIComponent(org)}` : ''}&limit=24`
        : `/api/live-releases?org=${encodeURIComponent(org)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Hub fetch failed');
      const data = (await res.json()) as {
        items?: LiveHubSummary[];
        releases?: LiveHubSummary[];
        results?: LiveHubSummary[];
      };
      setLiveItems(data.items ?? data.releases ?? data.results ?? []);
    } catch {
      setLiveError(isZh ? '暂时无法连接 Hugging Face 在线目录，请稍后重试。' : 'Could not reach Hugging Face Hub right now.');
    } finally {
      setLiveLoading(false);
    }
  }, [isZh]);

  useEffect(() => {
    if (catalogView !== 'live') return;
    const timer = setTimeout(() => {
      loadLiveReleases(liveOrg, liveQuery);
    }, liveQuery.trim().length >= 2 ? 320 : 0);
    return () => clearTimeout(timer);
  }, [catalogView, liveOrg, liveQuery, loadLiveReleases]);

  const handleParseAndTestLive = async (repo: string) => {
    setImportingRepo(repo);
    try {
      const res = await fetch(`/api/hf-model?repo=${encodeURIComponent(repo)}&source=hf`);
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || t.hfLookupError);
        return;
      }
      const spec = data as LLMModelSpec;
      addCustomLLM(spec);
      setMode('text');
      setSelectedLLM(spec);
      toast.success(`${spec.name} (${spec.totalParamsB}B)`);
      navigate('/');
    } catch {
      toast.error(t.hfLookupError);
    } finally {
      setImportingRepo(null);
    }
  };

  const families = useMemo(() => {
    const order = ['Qwen', 'DeepSeek', 'GLM', 'Kimi', 'Hunyuan', 'Google', 'Meta', 'Mistral', 'OpenAI', 'NVIDIA', 'BAAI', 'Jina'];
    const present = new Set(allLLMs.map((m) => m.family));
    const ordered = order.filter((f) => present.has(f));
    for (const f of present) {
      if (!ordered.includes(f)) ordered.push(f);
    }
    return ordered;
  }, [allLLMs]);

  const evaluated = useMemo(() => {
    return allLLMs.map((model) => ({
      model,
      hint: getModelHint(model.id, locale),
      summary: getModelBestFitSummary(
        activeHardware,
        gpuCount,
        engine,
        allowRamSpill,
        systemRamGB,
        ramType,
        drivesMonitor,
        model
      ),
    }));
  }, [allLLMs, locale, activeHardware, gpuCount, engine, allowRamSpill, systemRamGB, ramType, drivesMonitor]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return evaluated.filter(({ model, hint, summary }) => {
      const k = model.kind ?? 'llm';
      if (kindFilter !== 'all' && k !== kindFilter) return false;
      if (familyFilter !== 'all' && model.family !== familyFilter) return false;
      if (sizeTier === 'compact' && model.totalParamsB > 10) return false;
      if (sizeTier === 'single' && (model.totalParamsB <= 10 || model.totalParamsB > 50)) return false;
      if (sizeTier === 'workstation' && (model.totalParamsB <= 50 || model.totalParamsB > 350)) return false;
      if (sizeTier === 'cluster' && model.totalParamsB <= 350) return false;
      if (fitsOnly && summary.status !== 'comfortable' && summary.status !== 'tight') return false;
      if (!q) return true;
      return (
        model.name.toLowerCase().includes(q) ||
        model.family.toLowerCase().includes(q) ||
        hint.toLowerCase().includes(q) ||
        model.hfRepo.toLowerCase().includes(q)
      );
    });
  }, [evaluated, query, kindFilter, familyFilter, sizeTier, fitsOnly]);

  const handleExportCatalog = () => {
    const payload = {
      updatedAt: '2026-11-27',
      counts: {
        llmAndRag: allLLMs.length,
        image: IMAGE_MODELS.length,
        video: VIDEO_MODELS.length,
      },
      models: allLLMs,
      imageModels: IMAGE_MODELS,
      videoModels: VIDEO_MODELS,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vram-studio-models-2026.json';
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t.exportCatalogJson);
  };

  const kindLabel = (k: ModelKind) =>
    k === 'embedding' ? t.kindEmbedding : k === 'reranker' ? t.kindReranker : t.kindLlm;

  const sizeTierLabels: Record<SizeTier, string> = {
    all: isZh ? '全尺寸' : 'All sizes',
    compact: '≤10B',
    single: '10–50B',
    workstation: '50–350B',
    cluster: '350B+',
  };

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-6 sm:pt-9 pb-16 space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-[32px] font-bold tracking-tight text-[#1D1D1F]">
            {t.tableTitle}
          </h1>
          <p className="text-sm text-[#6E6E73] mt-1">{t.tableSubtitle}</p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Curated vs Live Official Hub Segmented Toggle */}
          <div className="inline-flex items-center p-1 rounded-full bg-white border border-black/[0.08] shadow-xs">
            <button
              type="button"
              onClick={() => setCatalogView('curated')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                catalogView === 'curated'
                  ? 'bg-[#1D1D1F] text-white'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              {isZh ? `全尺寸精选 (${allLLMs.length})` : `Curated (${allLLMs.length})`}
            </button>
            <button
              type="button"
              onClick={() => setCatalogView('live')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                catalogView === 'live'
                  ? 'bg-[#0071E3] text-white'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isZh ? '实时官方最新' : 'Live Hub'}</span>
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCatalog}
            className="rounded-full bg-white border-black/[0.08] text-[#1D1D1F] hover:bg-[#F5F5F7] h-9 px-3.5 gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#6E6E73]" aria-hidden="true" />
            <span className="hidden sm:inline">{t.exportCatalogJson}</span>
          </Button>
        </div>
      </div>

      {catalogView === 'curated' ? (
        <>
          {/* Row 1: Kind + Fits + Search */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'llm', 'embedding', 'reranker'] as const).map((k) => {
                const count =
                  k === 'all'
                    ? allLLMs.length
                    : allLLMs.filter((m) => (m.kind ?? 'llm') === k).length;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKindFilter(k)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      kindFilter === k
                        ? 'bg-[#1D1D1F] text-white'
                        : 'bg-white text-[#6E6E73] border border-black/[0.06] hover:text-[#1D1D1F]'
                    }`}
                  >
                    {k === 'all' ? t.kindAll : kindLabel(k)} · {count}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-[#6E6E73] whitespace-nowrap cursor-pointer">
                <Switch size="sm" checked={fitsOnly} onCheckedChange={(c) => setFitsOnly(Boolean(c))} />
                <span>
                  {t.filterFits} ({activeHardware.name})
                </span>
              </label>
              <div className="relative w-full sm:w-56">
                <Search
                  className="w-3.5 h-3.5 text-[#86868B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.searchModels}
                  className="pl-8 h-9 rounded-full bg-white border-black/[0.08] text-xs"
                />
              </div>
            </div>
          </div>

          {/* Row 2: Size Tier + Family Filter Strip */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'compact', 'single', 'workstation', 'cluster'] as SizeTier[]).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setSizeTier(tier)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  sizeTier === tier
                    ? 'bg-[#0071E3] text-white'
                    : 'bg-white text-[#6E6E73] border border-black/[0.06] hover:text-[#1D1D1F]'
                }`}
              >
                {sizeTierLabels[tier]}
              </button>
            ))}

            <span className="text-black/15 px-1 hidden sm:inline" aria-hidden="true">
              |
            </span>

            {(['all', ...families] as string[]).map((fam) => (
              <button
                key={fam}
                type="button"
                onClick={() => setFamilyFilter(fam)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  familyFilter === fam
                    ? 'bg-[#1D1D1F]/10 text-[#1D1D1F] font-semibold'
                    : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.04]'
                }`}
              >
                {fam === 'all' ? (isZh ? '全部系列' : 'All families') : fam}
              </button>
            ))}
          </div>

          {/* Curated Model Catalog Table */}
          <Card className="rounded-[22px] border-black/[0.06] shadow-[0_2px_14px_rgba(0,0,0,0.03)] bg-white py-0 overflow-hidden">
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-black/[0.06] text-[11px] uppercase tracking-wider text-[#6E6E73] bg-[#FAFAFC]">
                    <th className="py-3 px-5 font-semibold whitespace-nowrap">{t.colModel}</th>
                    <th className="py-3 px-3 font-semibold whitespace-nowrap">{t.tableColParams}</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">{t.tableCol4bit}</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">{t.tableCol8bit}</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">{t.tableColNative}</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">{t.tableColKv32k}</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Hub</th>
                    <th className="py-3 px-5 font-semibold text-right whitespace-nowrap" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] text-xs">
                  {filtered.map(({ model, hint, summary }) => {
                    const k = model.kind ?? 'llm';
                    const q4 = calculateModelWeightsGB(model.totalParamsB, 'q4');
                    const q8 = calculateModelWeightsGB(model.totalParamsB, 'q8');
                    const nativeGB =
                      model.nativePrecision === 'BF16'
                        ? calculateModelWeightsGB(model.totalParamsB, 'bf16')
                        : model.nativePrecision === 'FP8'
                          ? q8
                          : q4;
                    const kv32k = calculateKvCacheGB(model, Math.min(32768, model.maxContext), 'fp16', 1);
                    const fits = summary.status === 'comfortable' || summary.status === 'tight';

                    return (
                      <tr key={model.id} className="hover:bg-[#F5F5F7]/70 transition-colors">
                        <td className="py-3 px-5 max-w-[350px]">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-[#1D1D1F]">{model.name}</span>
                            {k !== 'llm' && (
                              <span className="text-[10px] font-medium text-[#0071E3] bg-[#0071E3]/10 px-1.5 py-0.5 rounded">
                                {kindLabel(k)}
                              </span>
                            )}
                            {model.releasedAt && (
                              <span className="text-[10px] font-mono text-[#86868B]">{model.releasedAt}</span>
                            )}
                            {fits && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#1D8A42] shrink-0" aria-hidden="true" />
                            )}
                          </div>
                          <p className="text-[11px] text-[#6E6E73] leading-snug mt-0.5 line-clamp-1">{hint}</p>
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-[#6E6E73] whitespace-nowrap">
                          {model.totalParamsB >= 1000
                            ? `${(model.totalParamsB / 1000).toFixed(2)}T`
                            : `${model.totalParamsB}B`}
                          {model.activeParamsB < model.totalParamsB && (
                            <span className="text-[#86868B] ml-1">({model.activeParamsB}B)</span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-right font-medium text-[#1D1D1F] whitespace-nowrap">
                          {q4.toFixed(1)} GB
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-right text-[#6E6E73] whitespace-nowrap">
                          {q8.toFixed(1)} GB
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-right text-[#6E6E73] whitespace-nowrap">
                          <span className="text-[10px] text-[#86868B] mr-1">{model.nativePrecision}</span>
                          {nativeGB.toFixed(1)} GB
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-right text-[#6E6E73] whitespace-nowrap">
                          {kv32k.toFixed(1)} GB
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5 text-[11px]">
                            <a
                              href={`https://modelscope.cn/models/${model.modelscopeRepo}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 text-[#0071E3] hover:underline font-medium"
                            >
                              MS
                              <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                            </a>
                            <span className="text-black/15">/</span>
                            <a
                              href={`https://huggingface.co/${model.hfRepo}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 text-[#0071E3] hover:underline font-medium"
                            >
                              HF
                              <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                            </a>
                          </div>
                        </td>
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          <Button
                            size="xs"
                            variant="secondary"
                            onClick={() => {
                              setMode('text');
                              setSelectedLLM(model);
                              navigate('/');
                            }}
                            className="rounded-full bg-[#0071E3]/10 text-[#0071E3] hover:bg-[#0071E3]/15 cursor-pointer"
                          >
                            <span>{t.testInCalculator}</span>
                            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      ) : (
        /* LIVE OFFICIAL HUB VIEW */
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLiveOrg('all')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  liveOrg === 'all'
                    ? 'bg-[#1D1D1F] text-white'
                    : 'bg-white text-[#6E6E73] border border-black/[0.06] hover:text-[#1D1D1F]'
                }`}
              >
                {isZh ? '全部官方' : 'All Official'}
              </button>
              {OFFICIAL_HUB_ORGS.map(({ org, label }) => (
                <button
                  key={org}
                  type="button"
                  onClick={() => setLiveOrg(org)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    liveOrg === org
                      ? 'bg-[#0071E3] text-white'
                      : 'bg-white text-[#6E6E73] border border-black/[0.06] hover:text-[#1D1D1F]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search
                  className="w-3.5 h-3.5 text-[#86868B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={liveQuery}
                  onChange={(e) => setLiveQuery(e.target.value)}
                  placeholder={isZh ? '实时搜索 Hugging Face 任意模型...' : 'Live search Hugging Face Hub...'}
                  className="pl-8 h-9 rounded-full bg-white border-black/[0.08] text-xs"
                />
              </div>
              <Button
                variant="outline"
                size="icon-sm"
                onClick={() => loadLiveReleases(liveOrg, liveQuery)}
                aria-label="Refresh live releases"
                className="rounded-full bg-white border-black/[0.08] h-9 w-9 shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#6E6E73] ${liveLoading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>

          <Card className="rounded-[22px] border-black/[0.06] shadow-[0_2px_14px_rgba(0,0,0,0.03)] bg-white py-0 overflow-hidden">
            <CardContent className="p-0 overflow-x-auto">
              {liveLoading && liveItems.length === 0 ? (
                <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-[#6E6E73]">
                  <Loader2 className="w-5 h-5 animate-spin text-[#0071E3]" />
                  <span>{isZh ? '正在从 Hugging Face 官方同步最新模型...' : 'Syncing live official releases...'}</span>
                </div>
              ) : liveError ? (
                <div className="py-12 text-center text-xs text-[#D70015]">{liveError}</div>
              ) : (
                <table className="w-full text-left border-collapse min-w-[720px]">
                  <thead>
                    <tr className="border-b border-black/[0.06] text-[11px] uppercase tracking-wider text-[#6E6E73] bg-[#FAFAFC]">
                      <th className="py-3 px-5 font-semibold">{t.colModel}</th>
                      <th className="py-3 px-3 font-semibold">{t.tableColParams}</th>
                      <th className="py-3 px-3 font-semibold">{isZh ? '发布日期' : 'Released'}</th>
                      <th className="py-3 px-3 font-semibold text-right">{isZh ? '下载量' : 'Downloads'}</th>
                      <th className="py-3 px-3 font-semibold text-right">Hub</th>
                      <th className="py-3 px-5 font-semibold text-right" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05] text-xs">
                    {liveItems.map((item) => {
                      const busy = importingRepo === item.repo;
                      return (
                        <tr key={item.repo} className="hover:bg-[#F5F5F7]/70 transition-colors">
                          <td className="py-3 px-5">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-[#1D1D1F]">{item.name}</span>
                              <span className="text-[10px] font-medium text-[#6E6E73] bg-black/[0.05] px-1.5 py-0.5 rounded">
                                {item.family}
                              </span>
                              {item.kind !== 'llm' && (
                                <span className="text-[10px] font-medium text-[#0071E3] bg-[#0071E3]/10 px-1.5 py-0.5 rounded">
                                  {kindLabel(item.kind)}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-[#86868B] mt-0.5">{item.repo}</div>
                          </td>
                          <td className="py-3 px-3 font-mono tabular-nums text-[#1D1D1F] whitespace-nowrap">
                            {item.totalParamsB !== null
                              ? item.totalParamsB >= 1000
                                ? `${(item.totalParamsB / 1000).toFixed(2)}T`
                                : `${item.totalParamsB}B`
                              : '—'}
                          </td>
                          <td className="py-3 px-3 font-mono tabular-nums text-[#6E6E73] whitespace-nowrap">
                            {item.createdAt ? item.createdAt.slice(0, 10) : '—'}
                          </td>
                          <td className="py-3 px-3 font-mono tabular-nums text-right text-[#6E6E73] whitespace-nowrap">
                            {item.downloads.toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5 text-[11px]">
                              <a
                                href={`https://modelscope.cn/models/${item.modelscopeRepo}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-[#0071E3] hover:underline font-medium"
                              >
                                MS
                                <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                              </a>
                              <span className="text-black/15">/</span>
                              <a
                                href={`https://huggingface.co/${item.repo}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-[#0071E3] hover:underline font-medium"
                              >
                                HF
                                <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                              </a>
                            </div>
                          </td>
                          <td className="py-3 px-5 text-right whitespace-nowrap">
                            <Button
                              size="xs"
                              variant="secondary"
                              disabled={busy}
                              onClick={() => handleParseAndTestLive(item.repo)}
                              className="rounded-full bg-[#0071E3]/10 text-[#0071E3] hover:bg-[#0071E3]/15 cursor-pointer"
                            >
                              {busy ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <>
                                  <span>{isZh ? '解析并测算' : 'Parse & Check'}</span>
                                  <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                                </>
                              )}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
