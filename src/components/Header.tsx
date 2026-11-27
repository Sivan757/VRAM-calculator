import { Globe } from 'lucide-react';
import { SUPPORTED_LOCALES, type Locale, type TranslationDict } from '../i18n/translations';

interface HeaderProps {
  t: TranslationDict;
  locale: Locale;
  onLocaleChange: (loc: Locale) => void;
}

export function Header({ t, locale, onLocaleChange }: HeaderProps) {
  return (
    <header className="w-full bg-[#F5821F] text-white border-b border-white/15">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#calculator"
          className="font-display text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
        >
          {t.brandName}
        </a>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-white/90"
        >
          <a
            href="#calculator"
            className="hover:text-white underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            {t.navCalculator}
          </a>
          <a
            href="#model-table"
            className="hover:text-white underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            {t.navModels}
          </a>
          <a
            href="#how-the-math-works"
            className="hover:text-white underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            {t.navMath}
          </a>
          <a
            href="#faq"
            className="hover:text-white underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            {t.navFaq}
          </a>
        </nav>

        {/* Zone 3: 1 primary action (Global Language Switcher) */}
        <div className="flex items-center shrink-0">
          <label htmlFor="global-locale-select" className="sr-only">
            Language
          </label>
          <div className="relative inline-flex items-center">
            <Globe
              className="w-4 h-4 text-[#18181B] pointer-events-none absolute left-3"
              aria-hidden="true"
            />
            <select
              id="global-locale-select"
              aria-label="Language"
              value={locale}
              onChange={(e) => onLocaleChange(e.target.value as Locale)}
              className="appearance-none bg-white text-[#18181B] text-xs font-semibold pl-8 pr-7 py-2 rounded-full cursor-pointer hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5821F] transition-colors whitespace-nowrap shrink-0"
            >
              {SUPPORTED_LOCALES.map((loc) => (
                <option key={loc.code} value={loc.code}>
                  {loc.nativeName}
                </option>
              ))}
            </select>
            <span
              className="pointer-events-none absolute right-2.5 text-[10px] text-zinc-500"
              aria-hidden="true"
            >
              ▾
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
