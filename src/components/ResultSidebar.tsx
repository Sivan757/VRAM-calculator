import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FileText,
  Layers,
  Link2,
  Play,
  XCircle,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import {
  formatContextShort,
  type MemoryBreakdown,
  type SuggestedChange,
  type VerdictStatus,
  type WorkloadMode,
} from '../lib/vram-engine';

interface ResultSidebarProps {
  t: TranslationDict;
  mode: WorkloadMode;
  onModeChange: (m: WorkloadMode) => void;
  breakdown: MemoryBreakdown;
  verdict: VerdictStatus;
  // Mode-specific display metrics
  effectiveContext?: number;
  tokensPerSec?: number;
  firstReplySec?: number;
  secondsPerImage?: number;
  renderTimeSec?: number;
  trainableParamsM?: number;
  resolutionLabel?: string;
  suggestions: SuggestedChange[];
  onApplySuggestion: (patch: SuggestedChange['patch']) => void;
  onOpenSpeedModal: () => void;
  onOpenReportModal: () => void;
  onCopyLink: () => void;
  linkCopied: boolean;
}

function formatDuration(sec: number): string {
  if (sec <= 0) return '—';
  if (sec < 60) return `${sec} s`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

export function ResultSidebar({
  t,
  mode,
  onModeChange,
  breakdown,
  verdict,
  effectiveContext,
  tokensPerSec,
  firstReplySec,
  secondsPerImage,
  renderTimeSec,
  trainableParamsM,
  resolutionLabel,
  suggestions,
  onApplySuggestion,
  onOpenSpeedModal,
  onOpenReportModal,
  onCopyLink,
  linkCopied,
}: ResultSidebarProps) {
  const modes: { id: WorkloadMode; label: string }[] = [
    { id: 'text', label: t.modeText },
    { id: 'images', label: t.modeImages },
    { id: 'video', label: t.modeVideo },
    { id: 'finetune', label: t.modeFinetune },
  ];

  // Calculate bar segment percentages relative to total GPU capacity (gpuTotalGB)
  const barDenom = Math.max(1, breakdown.gpuTotalGB);
  const modelInGpu = Math.min(breakdown.gpuUsableGB, breakdown.modelGB);
  const ctxInGpu = Math.max(0, Math.min(breakdown.gpuUsableGB - modelInGpu, breakdown.contextGB));
  const ohInGpu = Math.max(0, Math.min(breakdown.gpuUsableGB - modelInGpu - ctxInGpu, breakdown.overheadGB));

  const pctModel = (modelInGpu / barDenom) * 100;
  const pctCtx = (ctxInGpu / barDenom) * 100;
  const pctOh = (ohInGpu / barDenom) * 100;
  const pctOs = (breakdown.osGB / barDenom) * 100;

  const verdictConfig: Record<
    VerdictStatus,
    { bg: string; text: string; label: string; icon: typeof CheckCircle2 }
  > = {
    comfortable: {
      bg: 'bg-[#1D9A52]',
      text: 'text-white',
      label: t.verdictComfortable,
      icon: CheckCircle2,
    },
    tight: {
      bg: 'bg-[#D97706]',
      text: 'text-white',
      label: t.verdictTight,
      icon: AlertTriangle,
    },
    spills: {
      bg: 'bg-[#EA580C]',
      text: 'text-white',
      label: t.verdictSpills,
      icon: Layers,
    },
    wont_fit: {
      bg: 'bg-[#DC2626]',
      text: 'text-white',
      label: t.verdictWontFit,
      icon: XCircle,
    },
  };

  const vc = verdictConfig[verdict];
  const VerdictIcon = vc.icon;

  return (
    <aside
      id="result-panel"
      aria-label="Calculation Result"
      className="bg-white rounded-[24px] p-5 sm:p-6 shadow-[0_2px_16px_rgba(0,0,0,0.08)] lg:sticky lg:top-6"
    >
      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label="Workload mode"
        className="grid grid-cols-4 gap-1 p-1 bg-[#F4F4F5] rounded-full mb-5"
      >
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            onClick={() => onModeChange(m.id)}
            className={`px-2 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap truncate cursor-pointer ${
              mode === m.id ? 'bg-[#F5821F] text-white' : 'text-zinc-700 hover:text-[#18181B]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Primary Metrics Table */}
      <dl className="space-y-2.5 pb-4 border-b border-zinc-100 text-sm">
        <div className="flex items-baseline justify-between gap-2">
          <dt className="text-zinc-600">{t.gpuMemory}</dt>
          <dd className="font-mono tabular-nums text-[#18181B]">
            <span className="text-lg font-bold">{breakdown.gpuUsedGB.toFixed(1)}</span>
            <span className="text-xs text-zinc-500"> / {breakdown.gpuUsableGB.toFixed(1)} GB</span>
          </dd>
        </div>

        {breakdown.ramUsableGB > 0 && (
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-zinc-600">{t.systemRam}</dt>
            <dd className="font-mono tabular-nums text-[#18181B]">
              <span className={`text-lg font-bold ${breakdown.inRamGB > 0 ? 'text-[#EA580C]' : ''}`}>
                {breakdown.inRamGB.toFixed(1)}
              </span>
              <span className="text-xs text-zinc-500"> / {breakdown.ramUsableGB.toFixed(1)} GB</span>
            </dd>
          </div>
        )}

        {mode === 'text' && effectiveContext !== undefined && (
          <>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-zinc-600">{t.contextLabel}</dt>
              <dd className="text-lg font-mono tabular-nums font-bold text-[#18181B]">
                {formatContextShort(effectiveContext)}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-2 text-zinc-600">
                <span>{t.speedLabel}</span>
                {tokensPerSec !== undefined && tokensPerSec > 0 && (
                  <button
                    type="button"
                    onClick={onOpenSpeedModal}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F4F4F5] hover:bg-zinc-200 text-[11px] font-semibold text-[#18181B] transition-colors cursor-pointer"
                  >
                    <Play className="w-2.5 h-2.5 fill-current" />
                    <span>{t.watchSpeed}</span>
                  </button>
                )}
              </dt>
              <dd className="font-mono tabular-nums text-[#18181B]">
                <span className="text-lg font-bold">
                  {tokensPerSec && tokensPerSec > 0 ? Math.round(tokensPerSec) : '—'}
                </span>
                {tokensPerSec && tokensPerSec > 0 ? (
                  <span className="text-xs text-zinc-500"> tok/s</span>
                ) : null}
              </dd>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-zinc-600">{t.firstReply}</dt>
              <dd className="font-mono tabular-nums text-[#18181B]">
                <span className="text-lg font-bold">
                  {firstReplySec && firstReplySec > 0 ? firstReplySec.toFixed(1) : '—'}
                </span>
                {firstReplySec && firstReplySec > 0 ? <span className="text-xs text-zinc-500"> s</span> : null}
              </dd>
            </div>
          </>
        )}

        {mode === 'images' && (
          <>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-zinc-600">{t.resolutionLabel}</dt>
              <dd className="text-base font-mono tabular-nums font-bold text-[#18181B]">{resolutionLabel}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-zinc-600">{t.renderTime}</dt>
              <dd className="font-mono tabular-nums text-[#18181B]">
                <span className="text-lg font-bold">
                  {secondsPerImage && secondsPerImage > 0 ? `${secondsPerImage.toFixed(1)} s` : '—'}
                </span>
              </dd>
            </div>
          </>
        )}

        {mode === 'video' && (
          <>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-zinc-600">{t.resolutionLabel}</dt>
              <dd className="text-base font-mono tabular-nums font-bold text-[#18181B]">{resolutionLabel}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-zinc-600">{t.renderTime}</dt>
              <dd className="text-lg font-mono tabular-nums font-bold text-[#18181B]">
                {renderTimeSec ? formatDuration(renderTimeSec) : '—'}
              </dd>
            </div>
          </>
        )}

        {mode === 'finetune' && (
          <>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-zinc-600">{t.trainableParams}</dt>
              <dd className="text-base font-mono tabular-nums font-bold text-[#18181B]">
                {trainableParamsM ? `${trainableParamsM.toLocaleString()}M` : '—'}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-zinc-600">{t.speedLabel}</dt>
              <dd className="font-mono tabular-nums text-[#18181B]">
                <span className="text-lg font-bold">
                  {tokensPerSec && tokensPerSec > 0 ? tokensPerSec.toLocaleString() : '—'}
                </span>
                {tokensPerSec && tokensPerSec > 0 ? (
                  <span className="text-xs text-zinc-500"> tok/s</span>
                ) : null}
              </dd>
            </div>
          </>
        )}
      </dl>

      {/* Stacked Memory Allocation Bar */}
      <div className="py-4 border-b border-zinc-100">
        <div
          className="w-full h-3.5 rounded-full bg-[#E4E4E7] overflow-hidden flex"
          role="img"
          aria-label={`Memory breakdown: Model ${breakdown.modelGB} GB, Context ${breakdown.contextGB} GB, Overhead ${breakdown.overheadGB} GB, Free ${breakdown.freeGpuGB} GB`}
        >
          {pctModel > 0 && (
            <div style={{ width: `${pctModel}%` }} className="h-full bg-[#18181B] transition-all duration-200" />
          )}
          {pctCtx > 0 && (
            <div style={{ width: `${pctCtx}%` }} className="h-full bg-[#F5821F] transition-all duration-200" />
          )}
          {pctOh > 0 && (
            <div style={{ width: `${pctOh}%` }} className="h-full bg-[#71717A] transition-all duration-200" />
          )}
          {pctOs > 0 && (
            <div style={{ width: `${pctOs}%` }} className="h-full bg-[#A1A1AA] transition-all duration-200" />
          )}
        </div>

        {/* 2-Column Legend */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-3 text-xs">
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1.5 text-zinc-600">
              <span className="w-2 h-2 rounded-full bg-[#18181B] shrink-0" />
              {t.legendModel}
            </span>
            <span className="font-mono tabular-nums font-semibold text-[#18181B]">
              {breakdown.modelGB.toFixed(1)} GB
            </span>
          </div>

          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1.5 text-zinc-600">
              <span className="w-2 h-2 rounded-full bg-[#F5821F] shrink-0" />
              {mode === 'text' ? t.legendContext : t.legendActivations}
            </span>
            <span className="font-mono tabular-nums font-semibold text-[#18181B]">
              {breakdown.contextGB.toFixed(1)} GB
            </span>
          </div>

          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1.5 text-zinc-600">
              <span className="w-2 h-2 rounded-full bg-[#71717A] shrink-0" />
              {t.legendOverhead}
            </span>
            <span className="font-mono tabular-nums font-semibold text-[#18181B]">
              {breakdown.overheadGB.toFixed(1)} GB
            </span>
          </div>

          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1.5 text-zinc-600">
              <span className="w-2 h-2 rounded-full bg-[#A1A1AA] shrink-0" />
              {t.legendOs}
            </span>
            <span className="font-mono tabular-nums font-semibold text-[#18181B]">
              {breakdown.osGB.toFixed(1)} GB
            </span>
          </div>

          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1.5 text-zinc-600">
              <span className="w-2 h-2 rounded-full bg-[#E4E4E7] border border-zinc-300 shrink-0" />
              {t.legendFree}
            </span>
            <span className="font-mono tabular-nums font-semibold text-[#18181B]">
              {breakdown.freeGpuGB.toFixed(1)} GB
            </span>
          </div>

          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1.5 text-zinc-600">
              <span className="w-2 h-2 rounded-full bg-[#EA580C]/40 border border-[#EA580C] shrink-0" />
              {t.legendInRam}
            </span>
            <span className="font-mono tabular-nums font-semibold text-[#18181B]">
              {breakdown.inRamGB.toFixed(1)} GB
            </span>
          </div>
        </div>
      </div>

      {/* Suggested Changes (when in Text mode and suggestions exist) */}
      {mode === 'text' && suggestions.length > 0 && (
        <div className="py-4 border-b border-zinc-100 space-y-2.5">
          <div className="text-xs font-bold text-[#18181B]">{t.suggestedChanges}</div>
          {suggestions.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#18181B] truncate">
                  {String(t[s.titleKey as keyof TranslationDict] ?? s.titleKey)}
                </div>
                <div className="text-[11px] text-zinc-500 font-mono tabular-nums truncate">{s.detailText}</div>
              </div>
              <button
                type="button"
                onClick={() => onApplySuggestion(s.patch)}
                className="px-2.5 py-1 rounded-full bg-[#F4F4F5] hover:bg-zinc-200 text-xs font-semibold text-[#18181B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {String(t[s.actionLabelKey as keyof TranslationDict] ?? s.actionLabelKey)}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Verdict Banner & Primary Actions */}
      <div className="pt-4 space-y-2.5">
        <div
          data-testid="verdict-banner"
          className={`w-full py-3 px-4 rounded-xl flex items-center justify-center gap-2 font-display font-bold text-sm ${vc.bg} ${vc.text}`}
        >
          <VerdictIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{vc.label}</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onCopyLink}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#F4F4F5] hover:bg-zinc-200 text-xs font-semibold text-[#18181B] transition-colors whitespace-nowrap cursor-pointer"
          >
            {linkCopied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Link2 className="w-3.5 h-3.5" />
            )}
            <span>{linkCopied ? t.linkCopied : t.copyLink}</span>
          </button>

          <button
            type="button"
            onClick={onOpenReportModal}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#F4F4F5] hover:bg-zinc-200 text-xs font-semibold text-[#18181B] transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{t.generateReport}</span>
          </button>
        </div>

        <div className="text-center pt-1">
          <a
            href="#how-the-math-works"
            className="text-xs font-medium text-[#D96B0F] hover:underline"
          >
            {t.howMathWorksLink}
          </a>
        </div>
      </div>
    </aside>
  );
}
