import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Card, CardContent } from '@/components/ui/card';
import { useCalculator } from '@/context/CalculatorContext';
import { SUPPORTED_LOCALES } from '@/i18n/translations';

export function GuidePage() {
  const { locale, t, handleLocaleChange } = useCalculator();

  return (
    <div className="max-w-[920px] mx-auto px-4 sm:px-6 pt-6 sm:pt-9 pb-16 space-y-10">
      {/* VRAM Math Section */}
      <section className="space-y-4">
        <div>
          <h1 className="font-display text-2xl sm:text-[32px] font-bold tracking-tight text-[#1D1D1F]">
            {t.mathTitle}
          </h1>
          <p className="text-sm text-[#6E6E73] mt-1">{t.mathIntro}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { title: t.mathCard1Title, formula: t.mathCard1Formula, body: t.mathCard1Desc },
            { title: t.mathCard2Title, formula: t.mathCard2Formula, body: t.mathCard2Desc },
            { title: t.mathCard3Title, formula: t.mathCard3Formula, body: t.mathCard3Desc },
            { title: t.mathCard4Title, formula: t.mathCard4Formula, body: t.mathCard4Desc },
          ].map((item) => (
            <Card
              key={item.title}
              className="rounded-[20px] border-black/[0.06] shadow-[0_2px_12px_rgba(0,0,0,0.03)] bg-white py-0"
            >
              <CardContent className="p-5 space-y-2">
                <h2 className="font-display text-[15px] font-semibold text-[#1D1D1F]">{item.title}</h2>
                <div className="font-mono text-[11px] text-[#0071E3] bg-[#0071E3]/[0.05] rounded-lg px-2.5 py-1.5 break-words">
                  {item.formula}
                </div>
                <p className="text-xs text-[#6E6E73] leading-relaxed">{item.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* FAQ Section using shadcn Accordion */}
      <section className="space-y-4">
        <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#1D1D1F]">
          {t.faqTitle}
        </h2>

        <Card className="rounded-[22px] border-black/[0.06] shadow-[0_2px_12px_rgba(0,0,0,0.03)] bg-white py-0">
          <CardContent className="px-5 sm:px-6 py-2">
            <Accordion defaultValue={['faq-0']} multiple>
              {t.faqs.map((faq, idx) => (
                <AccordionItem key={faq.q} value={`faq-${idx}`} className="border-black/[0.06]">
                  <AccordionTrigger className="py-4 text-sm font-semibold text-[#1D1D1F] hover:no-underline">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-xs sm:text-sm text-[#6E6E73] leading-relaxed pb-4">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      </section>

      {/* Quiet Footer */}
      <footer className="pt-6 border-t border-black/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#6E6E73]">
        <div>
          <span className="font-display font-semibold text-[#1D1D1F]">VRAM Studio</span>
          <span className="mx-2 text-black/20">·</span>
          <span>{t.footerCloudflareNote}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {SUPPORTED_LOCALES.map((loc) => (
            <button
              key={loc.code}
              type="button"
              onClick={() => handleLocaleChange(loc.code)}
              className={`cursor-pointer transition-colors ${
                loc.code === locale ? 'text-[#0071E3] font-semibold' : 'hover:text-[#1D1D1F]'
              }`}
            >
              {loc.nativeName}
            </button>
          ))}
          <span className="text-black/15">·</span>
          <a href="/sitemap.xml" className="hover:text-[#1D1D1F]">
            Sitemap
          </a>
        </div>
      </footer>
    </div>
  );
}
