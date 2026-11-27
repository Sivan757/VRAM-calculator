import { Check, ChevronsUpDown } from 'lucide-react';
import { useMemo, useState } from 'react';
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
import { HARDWARE_LIST, type HardwareCategory, type HardwareSpec } from '@/data/hardware';
import type { TranslationDict } from '@/i18n/translations';

interface HardwareComboboxProps {
  t: TranslationDict;
  selected: HardwareSpec;
  isCustom: boolean;
  onSelect: (hw: HardwareSpec) => void;
}

const CATEGORY_ORDER: HardwareCategory[] = [
  'desktop',
  'laptop',
  'workstation',
  'datacenter',
  'mac',
  'aibox',
];

export function HardwareCombobox({ t, selected, isCustom, onSelect }: HardwareComboboxProps) {
  const [open, setOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'all' | HardwareCategory>('all');

  const catLabels: Record<HardwareCategory, string> = {
    desktop: t.catDesktop,
    laptop: t.catLaptop,
    workstation: t.catWorkstation,
    datacenter: t.catDatacenter,
    mac: t.catMac,
    aibox: t.catAibox,
  };

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: HARDWARE_LIST.length };
    for (const c of CATEGORY_ORDER) {
      map[c] = HARDWARE_LIST.filter((h) => h.category === c).length;
    }
    return map;
  }, []);

  const visibleCategories = categoryFilter === 'all' ? CATEGORY_ORDER : [categoryFilter];

  const formatMemBadge = (hw: HardwareSpec) => {
    if (hw.memoryOptions && hw.memoryOptions.length > 1) {
      const min = Math.min(...hw.memoryOptions);
      const max = Math.max(...hw.memoryOptions);
      return `${min}–${max} GB`;
    }
    return `${hw.vramGB} GB`;
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-label={t.quickStepGpu}
            className="w-full justify-between h-11 px-3.5 rounded-xl bg-[#F5F5F7]/80 hover:bg-[#EFEFF4] border-black/[0.07] font-normal text-left"
          />
        }
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          <span className="font-medium text-sm text-[#1D1D1F] truncate">
            {isCustom ? `${selected.name} (${t.catCustom})` : selected.name}
          </span>
          <span className="text-xs font-mono tabular-nums text-[#6E6E73] shrink-0">
            {selected.vramGB} GB · {selected.bandwidthGBs.toLocaleString()} GB/s
          </span>
        </span>
        <ChevronsUpDown className="w-4 h-4 text-[#86868B] shrink-0 ml-2" aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-[var(--anchor-width)] min-w-[320px] sm:min-w-[460px] p-0 rounded-2xl border-black/[0.08] shadow-[0_14px_40px_rgba(0,0,0,0.14)]"
      >
        <Command className="rounded-2xl">
          <CommandInput placeholder={`${t.searchHardware} (${HARDWARE_LIST.length})`} className="text-sm" />

          {/* Clean Category Filter Strip */}
          <div className="flex flex-wrap items-center gap-1 px-2.5 py-2 border-b border-black/[0.06] bg-[#FAFAFC]">
            {(['all', ...CATEGORY_ORDER] as const).map((cat) => {
              const active = categoryFilter === cat;
              const label = cat === 'all' ? t.catAll : catLabels[cat];
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#1D1D1F] text-white'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.05]'
                  }`}
                >
                  {label}
                  <span className={`ml-1 font-mono text-[10px] ${active ? 'text-white/75' : 'text-[#86868B]'}`}>
                    {counts[cat]}
                  </span>
                </button>
              );
            })}
          </div>

          <CommandList className="max-h-[360px] picker-scroll">
            <CommandEmpty className="py-6 text-xs text-[#6E6E73]">—</CommandEmpty>
            {visibleCategories.map((cat) => {
              const items = HARDWARE_LIST.filter((h) => h.category === cat);
              if (items.length === 0) return null;
              return (
                <CommandGroup key={cat} heading={`${catLabels[cat]} (${items.length})`}>
                  {items.map((hw) => {
                    const active = !isCustom && selected.id === hw.id;
                    return (
                      <CommandItem
                        key={hw.id}
                        value={`${hw.name} ${hw.vendor} ${hw.arch ?? ''} ${hw.vramGB}gb ${hw.keywords ?? ''} ${catLabels[cat]}`}
                        onSelect={() => {
                          onSelect(hw);
                          setOpen(false);
                        }}
                        className="flex items-center justify-between gap-2 py-2 px-2.5 rounded-lg cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Check
                            className={`w-3.5 h-3.5 shrink-0 text-[#0071E3] ${active ? 'opacity-100' : 'opacity-0'}`}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-medium text-[#1D1D1F] truncate">{hw.name}</span>
                              {hw.arch && (
                                <span className="hidden sm:inline text-[10px] text-[#86868B] shrink-0">
                                  {hw.arch}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs font-mono tabular-nums text-[#6E6E73] shrink-0">
                          {formatMemBadge(hw)} · {hw.bandwidthGBs.toLocaleString()} GB/s
                        </span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              );
            })}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
