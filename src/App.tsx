import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppHeader } from '@/components/AppHeader';
import { ReportModal, SpeedSimulatorModal } from '@/components/Modals';
import { Toaster } from '@/components/ui/sonner';
import { CalculatorProvider, useCalculator } from '@/context/CalculatorContext';
import { CalculatorPage } from '@/pages/CalculatorPage';
import { GuidePage } from '@/pages/GuidePage';
import { ModelsPage } from '@/pages/ModelsPage';

function AppShell() {
  const location = useLocation();
  const {
    t,
    mode,
    activeHardware,
    gpuCount,
    selectedLLM,
    textResult,
    activeBreakdown,
    activeVerdict,
    reportData,
    speedModalOpen,
    setSpeedModalOpen,
    reportModalOpen,
    setReportModalOpen,
  } = useCalculator();

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F5F7] text-[#1D1D1F]">
      <AppHeader />

      <main className="flex-1">
        <Routes>
          <Route path="/" element={<CalculatorPage />} />
          <Route path="/models" element={<ModelsPage />} />
          <Route path="/guide" element={<GuidePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Compact Mobile-Only Bottom Summary Bar on Calculator route */}
      {location.pathname === '/' && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/90 backdrop-blur-xl border-t border-black/[0.08] px-4 py-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  activeVerdict === 'comfortable'
                    ? 'bg-[#28CD41]'
                    : activeVerdict === 'tight'
                      ? 'bg-[#FF9500]'
                      : activeVerdict === 'spills'
                        ? 'bg-[#D95B00]'
                        : 'bg-[#FF3B30]'
                }`}
                aria-hidden="true"
              />
              <span className="text-xs font-mono tabular-nums font-semibold text-[#1D1D1F] whitespace-nowrap">
                {activeBreakdown.gpuUsedGB.toFixed(1)} / {activeBreakdown.gpuUsableGB.toFixed(1)} GB
              </span>
              {mode === 'text' && textResult.tokensPerSec > 0 && (
                <span className="text-xs font-mono tabular-nums text-[#6E6E73] whitespace-nowrap">
                  · {Math.round(textResult.tokensPerSec)} tok/s
                </span>
              )}
            </div>
            <a
              href="#result-panel"
              className="px-3.5 py-1.5 rounded-full bg-[#0071E3] text-white text-xs font-medium whitespace-nowrap shrink-0"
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
      )}

      {/* shadcn Dialog Modals */}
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

      <Toaster position="bottom-center" />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <CalculatorProvider>
        <AppShell />
      </CalculatorProvider>
    </BrowserRouter>
  );
}
