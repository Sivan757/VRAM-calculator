import { Globe } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCalculator } from '@/context/CalculatorContext';
import { SUPPORTED_LOCALES, type Locale } from '@/i18n/translations';

export function AppHeader() {
  const { locale, t, handleLocaleChange } = useCalculator();
  const currentLoc = SUPPORTED_LOCALES.find((l) => l.code === locale) ?? SUPPORTED_LOCALES[0];

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-1.5 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
      isActive
        ? 'bg-black/[0.07] text-[#1D1D1F]'
        : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.03]'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-xl border-b border-black/[0.06]">
      <div className="max-w-[1120px] h-14 mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
        {/* Left: Minimal Brand */}
        <NavLink
          to="/"
          className="font-display font-semibold text-[15px] tracking-tight text-[#1D1D1F] whitespace-nowrap shrink-0"
        >
          VRAM Studio
        </NavLink>

        {/* Center (Desktop): Clean 3-Route SPA Navigation */}
        <nav aria-label="Primary" className="hidden sm:flex items-center gap-1">
          <NavLink to="/" end className={navLinkClass}>
            {t.navCalculator}
          </NavLink>
          <NavLink to="/models" className={navLinkClass}>
            {t.navModels}
          </NavLink>
          <NavLink to="/guide" className={navLinkClass}>
            {t.navGuide}
          </NavLink>
        </nav>

        {/* Right: shadcn Language Select */}
        <div className="shrink-0">
          <Select
            value={locale}
            onValueChange={(val) => {
              if (val) handleLocaleChange(val as Locale);
            }}
          >
            <SelectTrigger
              aria-label="Language"
              size="sm"
              className="rounded-full bg-[#F5F5F7] border-black/[0.06] text-xs font-medium text-[#1D1D1F] px-3 h-8 gap-1.5"
            >
              <Globe className="w-3.5 h-3.5 text-[#6E6E73]" aria-hidden="true" />
              <SelectValue>{currentLoc.nativeName}</SelectValue>
            </SelectTrigger>
            <SelectContent align="end" alignItemWithTrigger={false} className="rounded-xl">
              {SUPPORTED_LOCALES.map((loc) => (
                <SelectItem key={loc.code} value={loc.code} className="text-xs">
                  {loc.nativeName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Mobile compact SPA nav strip */}
      <nav
        aria-label="Mobile Navigation"
        className="sm:hidden border-t border-black/[0.05] px-4 py-1.5 flex items-center justify-center gap-1.5 overflow-x-auto"
      >
        <NavLink to="/" end className={navLinkClass}>
          {t.navCalculator}
        </NavLink>
        <NavLink to="/models" className={navLinkClass}>
          {t.navModels}
        </NavLink>
        <NavLink to="/guide" className={navLinkClass}>
          {t.navGuide}
        </NavLink>
      </nav>
    </header>
  );
}
