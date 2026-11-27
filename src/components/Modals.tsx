import { Check, Copy, Download, RotateCcw, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { TranslationDict } from '../i18n/translations';

interface SpeedSimulatorModalProps {
  open: boolean;
  onClose: () => void;
  t: TranslationDict;
  tokensPerSec: number;
  firstReplySec: number;
  modelName: string;
  hardwareName: string;
}

export function SpeedSimulatorModal({
  open,
  onClose,
  t,
  tokensPerSec,
  firstReplySec,
  modelName,
  hardwareName,
}: SpeedSimulatorModalProps) {
  const [displayedCount, setDisplayedCount] = useState(0);
  const [phase, setPhase] = useState<'prefill' | 'streaming' | 'done'>('prefill');
  const [runId, setRunId] = useState(0);
  const timerRef = useRef<number | null>(null);

  // Split sample text into token-like chunks (~4 chars / word piece)
  const chunks = t.speedSimSampleText.match(/\S+\s*|[\u4e00-\u9fff\u3040-\u30ff]/g) ?? [t.speedSimSampleText];

  useEffect(() => {
    if (!open) return;
    setDisplayedCount(0);
    setPhase('prefill');

    const ttftMs = Math.min(3000, Math.max(200, Math.round(firstReplySec * 1000)));
    const msPerToken = Math.max(8, Math.round(1000 / Math.max(1, tokensPerSec)));

    const startTimeout = window.setTimeout(() => {
      setPhase('streaming');
      let idx = 0;
      timerRef.current = window.setInterval(() => {
        idx += 1;
        setDisplayedCount(idx);
        if (idx >= chunks.length) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          setPhase('done');
        }
      }, msPerToken);
    }, ttftMs);

    return () => {
      window.clearTimeout(startTimeout);
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [open, tokensPerSec, firstReplySec, runId, t.speedSimSampleText]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="speed-modal-title"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-[24px] max-w-xl w-full p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 id="speed-modal-title" className="font-display text-lg font-bold text-[#18181B]">
              {t.speedSimTitle}
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              {t.speedSimSubtitle
                .replace('{speed}', String(Math.round(tokensPerSec)))
                .replace('{ttft}', firstReplySec.toFixed(1))}
            </p>
            <p className="text-xs font-mono text-zinc-500 mt-1">
              {modelName} · {hardwareName}
            </p>
          </div>
          <button
            type="button"
            aria-label={t.speedSimClose}
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F4F4F5] hover:bg-zinc-200 flex items-center justify-center text-zinc-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-[#F4F4F5] rounded-2xl p-4 text-xs text-zinc-700 font-medium">
          {t.speedSimPrompt}
        </div>

        <div className="bg-[#18181B] text-zinc-100 rounded-2xl p-5 min-h-[168px] text-sm leading-relaxed font-sans">
          {phase === 'prefill' ? (
            <span className="text-zinc-400 font-mono text-xs">{t.speedSimWaiting}</span>
          ) : (
            <p>
              {chunks.slice(0, displayedCount).join('')}
              {phase === 'streaming' && (
                <span className="inline-block w-2 h-4 bg-[#F5821F] ml-0.5 align-middle" />
              )}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs font-mono tabular-nums text-zinc-500">
            {displayedCount} / {chunks.length} tokens · {Math.round(tokensPerSec)} tok/s
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRunId((n) => n + 1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F4F4F5] hover:bg-zinc-200 text-xs font-semibold text-[#18181B] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.speedSimRestart}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#F5821F] hover:bg-[#E07010] text-xs font-semibold text-white cursor-pointer"
            >
              {t.speedSimClose}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  t: TranslationDict;
  markdownReport: string;
  jsonPayload: Record<string, unknown>;
}

export function ReportModal({ open, onClose, t, markdownReport, jsonPayload }: ReportModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdownReport);
    } catch {
      // ignore
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(jsonPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vram-validation-report.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-[24px] max-w-2xl w-full p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 id="report-modal-title" className="font-display text-lg font-bold text-[#18181B]">
              {t.reportTitle}
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">{t.reportSubtitle}</p>
          </div>
          <button
            type="button"
            aria-label={t.speedSimClose}
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F4F4F5] hover:bg-zinc-200 flex items-center justify-center text-zinc-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <pre className="bg-[#18181B] text-zinc-100 rounded-2xl p-4 text-xs font-mono overflow-x-auto max-h-[340px] leading-relaxed whitespace-pre-wrap">
          {markdownReport}
        </pre>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F4F4F5] hover:bg-zinc-200 text-xs font-semibold text-[#18181B] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.reportDownloadJson}</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5821F] hover:bg-[#E07010] text-xs font-semibold text-white cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? t.copiedBtn : t.reportCopyMd}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
