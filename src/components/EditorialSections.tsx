import { ChevronDown } from 'lucide-react';
import { useMemo, useState } from 'react';
import { LLM_MODELS, type LLMModelSpec } from '../data/models';
import { SUPPORTED_LOCALES, type Locale, type TranslationDict } from '../i18n/translations';
import { calculateKvCacheGB, calculateModelWeightsGB } from '../lib/vram-engine';

interface EditorialSectionsProps {
  t: TranslationDict;
  locale: Locale;
  onLocaleChange: (loc: Locale) => void;
  onLoadModelFromTable: (model: LLMModelSpec) => void;
}

const VRAM_TIERS = [8, 12, 16, 24, 32, 48, 96] as const;

export function EditorialSections({
  t,
  locale,
  onLocaleChange,
  onLoadModelFromTable,
}: EditorialSectionsProps) {
  const [tierFilter, setTierFilter] = useState<number | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const tableRows = useMemo(() => {
    return LLM_MODELS.map((m) => {
      const q4 = calculateModelWeightsGB(m.totalParamsB, 'q4');
      const q8 = calculateModelWeightsGB(m.totalParamsB, 'q8');
      const nativeQuant =
        m.nativePrecision === 'BF16' ? 'bf16' : m.nativePrecision === 'FP8' ? 'q8' : 'q4';
      const nativeGB = calculateModelWeightsGB(m.totalParamsB, nativeQuant);
      const kv32k = calculateKvCacheGB(m, 32768, 'fp16', 1);
      return { model: m, q4, q8, nativeGB, kv32k };
    }).filter((row) => {
      if (tierFilter === null) return true;
      // Fits comfortably at 4-bit + basic context + overhead inside tier VRAM
      return row.q4 + 1.5 <= tierFilter;
    });
  }, [tierFilter]);

  const mathCards = [
    { title: t.mathCard1Title, formula: t.mathCard1Formula, desc: t.mathCard1Desc },
    { title: t.mathCard2Title, formula: t.mathCard2Formula, desc: t.mathCard2Desc },
    { title: t.mathCard3Title, formula: t.mathCard3Formula, desc: t.mathCard3Desc },
    { title: t.mathCard4Title, formula: t.mathCard4Formula, desc: t.mathCard4Desc },
  ];

  return (
    <div className="bg-[#F9FAFB] text-[#18181B]">
      {/* Section 1: How the math works */}
      <section
        id="how-the-math-works"
        aria-labelledby="math-heading"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 border-b border-zinc-200/80"
      >
        <div className="max-w-2xl mb-8">
          <h2 id="math-heading" className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B]">
            {t.mathTitle}
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 mt-2 leading-relaxed">{t.mathIntro}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {mathCards.map((card) => (
            <div
              key={card.title}
              className="bg-white rounded-2xl p-6 border border-zinc-200/90 space-y-2.5"
            >
              <h3 className="font-display text-base font-bold text-[#18181B]">{card.title}</h3>
              <div className="font-mono text-xs bg-[#F4F4F5] text-[#18181B] px-3 py-2 rounded-lg overflow-x-auto">
                {card.formula}
              </div>
              <p className="text-sm text-zinc-600 leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: How much memory each model needs */}
      <section
        id="model-table"
        aria-labelledby="table-heading"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 border-b border-zinc-200/80"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div className="max-w-2xl">
            <h2 id="table-heading" className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B]">
              {t.tableTitle}
            </h2>
            <p className="text-sm text-zinc-600 mt-1.5">{t.tableSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-zinc-500 mr-1">{t.vramTierHeading}</span>
            <button
              type="button"
              onClick={() => setTierFilter(null)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                tierFilter === null
                  ? 'bg-[#18181B] text-white'
                  : 'bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-400'
              }`}
            >
              {t.vramTierAll}
            </button>
            {VRAM_TIERS.map((gb) => (
              <button
                key={gb}
                type="button"
                onClick={() => setTierFilter(gb)}
                className={`px-3 py-1 rounded-full text-xs font-mono font-semibold transition-colors cursor-pointer ${
                  tierFilter === gb
                    ? 'bg-[#F5821F] text-white'
                    : 'bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-400'
                }`}
              >
                {gb} GB
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-[#FAFAFA] text-xs font-semibold text-zinc-500">
                  <th className="py-3 px-4">{t.colModel}</th>
                  <th className="py-3 px-4">{t.tableColParams}</th>
                  <th className="py-3 px-4 text-right">{t.tableCol4bit}</th>
                  <th className="py-3 px-4 text-right">{t.tableCol8bit}</th>
                  <th className="py-3 px-4 text-right">{t.tableColNative}</th>
                  <th className="py-3 px-4 text-right">{t.tableColKv32k}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-sm">
                {tableRows.map(({ model, q4, q8, nativeGB, kv32k }) => (
                  <tr
                    key={model.id}
                    onClick={() => onLoadModelFromTable(model)}
                    className="hover:bg-[#FFF8F1] transition-colors cursor-pointer group"
                  >
                    <th scope="row" className="py-3 px-4 font-semibold text-[#18181B] whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onLoadModelFromTable(model);
                        }}
                        className="text-left group-hover:text-[#D96B0F] transition-colors cursor-pointer"
                      >
                        {model.name}
                      </button>
                    </th>
                    <td className="py-3 px-4 text-xs font-mono tabular-nums text-zinc-600 whitespace-nowrap">
                      {model.totalParamsB >= 1000
                        ? `${(model.totalParamsB / 1000).toFixed(1)}T`
                        : `${model.totalParamsB}B`}
                      {model.activeParamsB < model.totalParamsB && (
                        <span className="text-zinc-400"> ({model.activeParamsB}B active)</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#18181B] whitespace-nowrap">
                      {q4.toFixed(1)} GB
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-700 whitespace-nowrap">
                      {model.nativePrecision === 'FP4' || model.nativePrecision === 'INT4'
                        ? 'n/a'
                        : `${q8.toFixed(1)} GB`}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-700 whitespace-nowrap">
                      <span className="text-[11px] text-zinc-400 mr-1.5">{model.nativePrecision}</span>
                      {nativeGB >= 1000 ? `${Math.round(nativeGB).toLocaleString()} GB` : `${nativeGB.toFixed(1)} GB`}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-600 whitespace-nowrap">
                      {kv32k < 1 ? `${Math.round(kv32k * 1024)} MB` : `${kv32k.toFixed(1)} GB`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 3: Questions people ask (FAQ) */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16"
      >
        <h2 id="faq-heading" className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B] mb-6">
          {t.faqTitle}
        </h2>

        <div className="bg-white rounded-2xl border border-zinc-200/90 divide-y divide-zinc-200/80">
          {t.faqs.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-zinc-50 transition-colors cursor-pointer"
                >
                  <span className="font-display text-sm sm:text-base font-semibold text-[#18181B]">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-zinc-500 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-zinc-600 leading-relaxed max-w-3xl">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="border-t border-zinc-200 bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <div className="font-display font-extrabold text-base text-[#18181B]">{t.brandName}</div>
            <p className="text-xs text-zinc-500 mt-1">{t.footerTagline}</p>
            <p className="text-xs text-zinc-400 mt-1">{t.footerCloudflareNote}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            {SUPPORTED_LOCALES.map((loc) => (
              <button
                key={loc.code}
                type="button"
                onClick={() => onLocaleChange(loc.code)}
                className={`transition-colors cursor-pointer ${
                  locale === loc.code
                    ? 'font-bold text-[#D96B0F] underline underline-offset-4'
                    : 'text-zinc-500 hover:text-[#18181B]'
                }`}
              >
                {loc.nativeName}
              </button>
            ))}
            <span className="text-zinc-300" aria-hidden="true">
              ·
            </span>
            <a href="/sitemap.xml" className="text-zinc-500 hover:text-[#18181B]">
              Sitemap
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
