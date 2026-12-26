import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext.tsx';
import type { Language } from '../../types/dartimitr.ts';

const OPTIONS: Array<{ code: Language; nativeName: string; englishName: string }> = [
  { code: 'en', nativeName: 'English', englishName: 'English' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi' },
  { code: 'mr', nativeName: 'मराठी', englishName: 'Marathi' },
  { code: 'te', nativeName: 'తెలుగు', englishName: 'Telugu' },
];

export function LanguageSwitcher({ onSelect }: { onSelect?: (lang: Language) => void }) {
  const { language, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const current = OPTIONS.find((o) => o.code === language) ?? OPTIONS[0];

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  return (
    <div ref={rootRef} className="relative inline-block shrink-0">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select Language"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 min-h-[36px] px-3 py-1.5 rounded-lg bg-dm-bg hover:bg-dm-light border border-dm-border text-xs font-semibold text-dm-ink-soft transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Globe className="w-3.5 h-3.5 text-dm-accent shrink-0" aria-hidden="true" />
        <span>{current.nativeName}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-dm-muted transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Language options"
          className="absolute right-0 mt-1.5 w-44 bg-dm-surface border border-dm-border rounded-xl shadow-lg py-1.5 z-50 overflow-hidden"
        >
          {OPTIONS.map((opt) => {
            const active = opt.code === language;
            return (
              <li key={opt.code} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => {
                    setLanguage(opt.code);
                    onSelect?.(opt.code);
                    setOpen(false);
                  }}
                  className={`w-full px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-dm-light text-dm-accent font-semibold'
                      : 'text-dm-ink hover:bg-dm-bg'
                  }`}
                >
                  <span className="flex flex-col leading-tight">
                    <span>{opt.nativeName}</span>
                    {opt.code !== 'en' && (
                      <span className="text-[10px] text-dm-muted-dim font-normal">
                        {opt.englishName}
                      </span>
                    )}
                  </span>
                  {active && <Check className="w-4 h-4 text-dm-accent shrink-0" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
