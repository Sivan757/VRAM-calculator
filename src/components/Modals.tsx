import { Copy, Download, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { TranslationDict } from '@/i18n/translations';

const SAMPLE_TOKENS = [
  'Memory', ' bandwidth', ' governs', ' autoregressive', ' LLM', ' generation', ' speed.',
  ' Every', ' output', ' token', ' requires', ' reading', ' active', ' weights', ' plus',
  ' KV', ' cache', ' from', ' VRAM', ' into', ' compute', ' cores.', ' Smaller', ' 4-bit',
  ' weights', ' and', ' sparse', ' MoE', ' layers', ' stream', ' dramatically', ' faster.',
];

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
  const [phase, setPhase] = useState<'prefill' | 'streaming' | 'done'>('prefill');
  const [tokenIndex, setTokenIndex] = useState(0);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    if (!open) return;
    setPhase('prefill');
    setTokenIndex(0);

    const ttftMs = Math.min(3500, Math.max(180, firstReplySec * 1000));
    let intervalId: ReturnType<typeof setInterval> | null = null;
    const prefillTimer = setTimeout(() => {
      setPhase('streaming');
      const msPerToken = Math.max(12, Math.round(1000 / Math.max(1, tokensPerSec)));
      intervalId = setInterval(() => {
        setTokenIndex((prev) => {
          if (prev + 1 >= SAMPLE_TOKENS.length) {
            if (intervalId) clearInterval(intervalId);
            setPhase('done');
            return SAMPLE_TOKENS.length;
          }
          return prev + 1;
        });
      }, msPerToken);
    }, ttftMs);

    return () => {
      clearTimeout(prefillTimer);
      if (intervalId) clearInterval(intervalId);
    };
  }, [open, tokensPerSec, firstReplySec, runId]);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg rounded-2xl p-5 bg-white">
        <DialogHeader>
          <DialogTitle className="font-display text-base font-semibold text-[#1D1D1F]">
            {t.speedSimTitle}
          </DialogTitle>
          <DialogDescription className="text-xs text-[#6E6E73]">
            {modelName} · {hardwareName} ·{' '}
            <span className="font-mono font-semibold text-[#0071E3]">{Math.round(tokensPerSec)} tok/s</span>
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-[140px] rounded-xl bg-[#F5F5F7] border border-black/[0.06] p-4 font-mono text-xs sm:text-sm leading-relaxed text-[#1D1D1F]">
          {phase === 'prefill' ? (
            <span className="text-[#6E6E73] animate-pulse">
              {t.firstReply}: {firstReplySec.toFixed(1)}s…
            </span>
          ) : (
            <>
              <span>{SAMPLE_TOKENS.slice(0, tokenIndex).join('')}</span>
              {phase === 'streaming' && (
                <span className="inline-block w-1.5 h-4 ml-0.5 bg-[#0071E3] align-middle animate-pulse" />
              )}
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setRunId((r) => r + 1)}
            className="rounded-xl text-xs cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.speedSimRestart}</span>
          </Button>
          <Button
            size="sm"
            onClick={onClose}
            className="rounded-xl text-xs bg-[#0071E3] hover:bg-[#0077ED] text-white cursor-pointer"
          >
            {t.speedSimClose}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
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
  const [tab, setTab] = useState<'md' | 'json'>('md');
  const activeText = tab === 'md' ? markdownReport : JSON.stringify(jsonPayload, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeText);
    } catch {
      // ignore
    }
    toast.success(t.copiedToast);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(jsonPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vram-report.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-2xl rounded-2xl p-5 bg-white">
        <DialogHeader>
          <DialogTitle className="font-display text-base font-semibold text-[#1D1D1F]">
            {t.reportTitle}
          </DialogTitle>
          <DialogDescription className="text-xs text-[#6E6E73]">
            {t.reportSubtitle}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(v) => setTab(v as 'md' | 'json')} className="space-y-3">
          <TabsList className="bg-[#F2F2F7] rounded-xl p-1 h-8">
            <TabsTrigger value="md" className="text-xs rounded-lg px-3">
              Markdown
            </TabsTrigger>
            <TabsTrigger value="json" className="text-xs rounded-lg px-3">
              JSON
            </TabsTrigger>
          </TabsList>

          <TabsContent value="md" className="mt-0">
            <pre className="max-h-[360px] overflow-auto rounded-xl bg-[#F5F5F7] border border-black/[0.06] p-4 font-mono text-xs text-[#1D1D1F] whitespace-pre-wrap picker-scroll">
              {markdownReport}
            </pre>
          </TabsContent>
          <TabsContent value="json" className="mt-0">
            <pre className="max-h-[360px] overflow-auto rounded-xl bg-[#F5F5F7] border border-black/[0.06] p-4 font-mono text-xs text-[#1D1D1F] whitespace-pre-wrap picker-scroll">
              {JSON.stringify(jsonPayload, null, 2)}
            </pre>
          </TabsContent>
        </Tabs>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={handleDownloadJson} className="rounded-xl text-xs cursor-pointer">
            <Download className="w-3.5 h-3.5" />
            <span>{t.reportDownloadJson}</span>
          </Button>
          <Button
            size="sm"
            onClick={handleCopy}
            className="rounded-xl text-xs bg-[#0071E3] hover:bg-[#0077ED] text-white cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{t.reportCopyMd}</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
