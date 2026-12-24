import React from 'react';
import {
  Accessibility,
  ChevronDown,
  Contrast,
  Type,
  PauseCircle,
  Globe2,
} from 'lucide-react';
import { useLearnBridge } from '../../context/LearnBridgeContext';
import type { FontScale } from '../../types/learnbridge';

interface SidebarAccessibilityPanelProps {
  expanded: boolean;
  open: boolean;
  onToggleOpen: () => void;
  onRequestExpand?: () => void;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
}

export function SidebarAccessibilityPanel({
  expanded,
  open,
  onToggleOpen,
  onRequestExpand,
  triggerRef,
}: SidebarAccessibilityPanelProps) {
  const { state, updateAccessibility, setLanguage } = useLearnBridge();
  const lang = state.preferences.language;
  const a11y = state.accessibility;
  const fontScale: FontScale = a11y.fontScale ?? 'normal';

  const activeCount =
    (fontScale !== 'normal' ? 1 : 0) +
    (a11y.highContrast ? 1 : 0) +
    (a11y.dyslexiaFont ? 1 : 0) +
    (a11y.reducedMotion ? 1 : 0);

  const handleIncreaseFont = () => {
    if (fontScale === 'large') {
      updateAccessibility({ fontScale: 'xlarge' });
    } else if (fontScale === 'xlarge') {
      updateAccessibility({ fontScale: 'large' });
    } else {
      updateAccessibility({ fontScale: 'large' });
    }
  };

  if (!expanded) {
    return (
      <div className="px-2.5 pb-1.5 flex justify-center shrink-0">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => {
            onRequestExpand?.();
            if (!open) onToggleOpen();
          }}
          title={lang === 'ta' ? 'அணுகல்தன்மை (Alt+A)' : 'Accessibility (Alt+A)'}
          aria-label={lang === 'ta' ? 'அணுகல்தன்மைக் கட்டுப்பாடுகளைத் திற' : 'Open accessibility controls'}
          aria-expanded={open}
          className={`lb-tactile-btn relative w-10 h-9 rounded-xl flex items-center justify-center border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
            activeCount > 0 || open
              ? 'bg-blue-600/12 border-blue-500/35 text-blue-600 dark:text-blue-400'
              : 'border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#1A1F2B] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:border-blue-500/40'
          }`}
        >
          <Accessibility className="w-4 h-4" aria-hidden="true" />
          {activeCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-blue-500"
            />
          )}
        </button>
      </div>
    );
  }

  return (
    <div className="px-2.5 pb-2 shrink-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={onToggleOpen}
        aria-expanded={open}
        aria-controls="lb-sidebar-a11y-controls"
        title={lang === 'ta' ? 'அணுகல்தன்மை (Alt+A)' : 'Accessibility controls (Alt+A)'}
        className={`lb-tactile-btn w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
          open
            ? 'bg-blue-600/10 border-blue-500/30 text-blue-600 dark:text-blue-400'
            : 'border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#1A1F2B] text-[#334155] dark:text-[#CBD5E1] hover:border-blue-500/40 hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Accessibility className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">
            {lang === 'ta' ? 'அணுகல்தன்மை' : 'Accessibility'}
          </span>
        </span>
        <span className="flex items-center gap-1.5 shrink-0">
          {activeCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold tabular-nums">
              {activeCount}
            </span>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </span>
      </button>

      {open && (
        <div
          id="lb-sidebar-a11y-controls"
          role="region"
          aria-label={lang === 'ta' ? 'விரைவு அணுகல்தன்மை அமைப்புகள்' : 'Quick accessibility settings'}
          className="mt-2 p-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#1A1F2B] space-y-2"
        >
          {/* Font size A- / A / A+ */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] px-0.5">
              <span>{lang === 'ta' ? 'எழுத்து அளவு' : 'Font Size'}</span>
              <span className="font-mono normal-case text-[10px]">
                {fontScale === 'small'
                  ? '92%'
                  : fontScale === 'normal'
                  ? '100%'
                  : fontScale === 'large'
                  ? '112%'
                  : '125%'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1" role="group" aria-label="Font size">
              <button
                type="button"
                onClick={() => updateAccessibility({ fontScale: 'small' })}
                aria-pressed={fontScale === 'small'}
                title={lang === 'ta' ? 'சிறிய எழுத்து' : 'Smaller text (92%)'}
                className={`lb-tactile-btn py-1 rounded-full text-xs font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  fontScale === 'small'
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-white dark:bg-[#141821] border-[#E2E8F0] dark:border-[#2A3142] text-[#334155] dark:text-[#CBD5E1] hover:border-blue-500/40'
                }`}
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => updateAccessibility({ fontScale: 'normal' })}
                aria-pressed={fontScale === 'normal'}
                title={lang === 'ta' ? 'இயல்பு எழுத்து' : 'Default text (100%)'}
                className={`lb-tactile-btn py-1 rounded-full text-xs font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  fontScale === 'normal'
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-white dark:bg-[#141821] border-[#E2E8F0] dark:border-[#2A3142] text-[#334155] dark:text-[#CBD5E1] hover:border-blue-500/40'
                }`}
              >
                A
              </button>
              <button
                type="button"
                onClick={handleIncreaseFont}
                aria-pressed={fontScale === 'large' || fontScale === 'xlarge'}
                title={
                  fontScale === 'large'
                    ? lang === 'ta' ? 'மிகப் பெரிய எழுத்து (125%)' : 'Extra large text (125%)'
                    : lang === 'ta' ? 'பெரிய எழுத்து (112%)' : 'Large text (112%)'
                }
                className={`lb-tactile-btn py-1 rounded-full text-xs font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  fontScale === 'large' || fontScale === 'xlarge'
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-white dark:bg-[#141821] border-[#E2E8F0] dark:border-[#2A3142] text-[#334155] dark:text-[#CBD5E1] hover:border-blue-500/40'
                }`}
              >
                {fontScale === 'xlarge' ? 'A++' : 'A+'}
              </button>
            </div>
          </div>

          {/* Toggle Pills */}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => updateAccessibility({ highContrast: !a11y.highContrast })}
              aria-pressed={Boolean(a11y.highContrast)}
              title={lang === 'ta' ? 'உயர் மாறுபாடு' : 'Toggle high contrast mode'}
              className={`lb-tactile-btn w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-full border text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                a11y.highContrast
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'bg-white dark:bg-[#141821] border-[#E2E8F0] dark:border-[#2A3142] text-[#334155] dark:text-[#CBD5E1] hover:border-blue-500/40'
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <Contrast className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {lang === 'ta' ? 'உயர் மாறுபாடு' : 'High Contrast'}
                </span>
              </span>
              <span
                className={`text-[9px] font-mono uppercase ${
                  a11y.highContrast ? 'text-white/90' : 'text-[#94A3B8]'
                }`}
              >
                {a11y.highContrast ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => updateAccessibility({ dyslexiaFont: !a11y.dyslexiaFont })}
              aria-pressed={Boolean(a11y.dyslexiaFont)}
              title={lang === 'ta' ? 'எளிய வாசிப்பு எழுத்துரு' : 'Toggle dyslexia-friendly font'}
              className={`lb-tactile-btn w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-full border text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                a11y.dyslexiaFont
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'bg-white dark:bg-[#141821] border-[#E2E8F0] dark:border-[#2A3142] text-[#334155] dark:text-[#CBD5E1] hover:border-blue-500/40'
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <Type className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {lang === 'ta' ? 'எளிய எழுத்துரு' : 'Dyslexia Font'}
                </span>
              </span>
              <span
                className={`text-[9px] font-mono uppercase ${
                  a11y.dyslexiaFont ? 'text-white/90' : 'text-[#94A3B8]'
                }`}
              >
                {a11y.dyslexiaFont ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => updateAccessibility({ reducedMotion: !a11y.reducedMotion })}
              aria-pressed={Boolean(a11y.reducedMotion)}
              title={lang === 'ta' ? 'அசைவுகளைக் குறை' : 'Pause micro-animations and transitions'}
              className={`lb-tactile-btn w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-full border text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                a11y.reducedMotion
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'bg-white dark:bg-[#141821] border-[#E2E8F0] dark:border-[#2A3142] text-[#334155] dark:text-[#CBD5E1] hover:border-blue-500/40'
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <PauseCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {lang === 'ta' ? 'குறைந்த அசைவு' : 'Reduce Motion'}
                </span>
              </span>
              <span
                className={`text-[9px] font-mono uppercase ${
                  a11y.reducedMotion ? 'text-white/90' : 'text-[#94A3B8]'
                }`}
              >
                {a11y.reducedMotion ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          {/* Language quick pills (EN / TA) */}
          <div className="pt-1.5 border-t border-[#E2E8F0] dark:border-[#2A3142] flex items-center justify-between gap-2">
            <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              <Globe2 className="w-3 h-3" aria-hidden="true" />
              {lang === 'ta' ? 'மொழி' : 'Lang'}
            </span>
            <div className="inline-flex items-center gap-1" role="group" aria-label="Language toggle">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                aria-pressed={lang === 'en'}
                className={`lb-tactile-btn px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  lang === 'en'
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-white dark:bg-[#141821] border-[#E2E8F0] dark:border-[#2A3142] text-[#334155] dark:text-[#CBD5E1] hover:border-blue-500/40'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ta')}
                aria-pressed={lang === 'ta'}
                className={`lb-tactile-btn px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  lang === 'ta'
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-white dark:bg-[#141821] border-[#E2E8F0] dark:border-[#2A3142] text-[#334155] dark:text-[#CBD5E1] hover:border-blue-500/40'
                }`}
              >
                TA
              </button>
            </div>
          </div>

          <p className="text-[9px] text-center text-[#94A3B8] font-mono pt-0.5">
            Alt+A · [ · Esc
          </p>
        </div>
      )}
    </div>
  );
}
