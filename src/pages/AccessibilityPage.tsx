import React from 'react';
import { Eye, Volume2 } from 'lucide-react';
import { Surface } from '../components/ui/Primitives';
import { useLearnBridge } from '../context/LearnBridgeContext';
import type { FontScale } from '../types/learnbridge';

export function AccessibilityPage() {
  const { state, updateAccessibility, setLanguage, speak } = useLearnBridge();
  const a11y = state.accessibility;
  const lang = state.preferences.language;
  const vcActive = Boolean(a11y.visuallyChallengedMode);

  const toggleVisuallyChallengedMode = () => {
    if (!vcActive) {
      updateAccessibility({
        visuallyChallengedMode: true,
        readAloud: true,
        audioFeedback: true,
        screenReaderMode: true,
        fontScale: a11y.fontScale === 'normal' ? 'large' : a11y.fontScale,
        highContrast: true,
      });
      speak(
        lang === 'ta'
          ? 'பார்வைக் குறைபாடுள்ளவர்களுக்கான ஆடியோ வழிகாட்டும் முறை இயக்கப்பட்டது.'
          : 'Visually challenged audio-first learning mode is now enabled.',
        lang
      );
    } else {
      updateAccessibility({
        visuallyChallengedMode: false,
      });
    }
  };

  return (
    <div className="max-w-3xl space-y-6 mx-auto">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          {lang === 'ta' ? 'அணுகல்தன்மை அமைப்புகள்' : 'Accessibility'}
        </h1>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
          Tailor reading size, audio guidance, contrast, and motion to suit how you learn best. No disclosure of any disability is ever required.
        </p>
      </div>

      {/* Prominent Visually Challenged Mode Card */}
      <Surface tone={vcActive ? 'sage' : 'default'} className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
              <Eye className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              {lang === 'ta'
                ? 'பார்வைக் குறைபாடுள்ளவர்களுக்கான முறை'
                : 'Visually Challenged Mode'}
            </p>
            <p className="text-xs text-[#64748B] dark:text-[#CBD5E1] leading-relaxed max-w-xl">
              {lang === 'ta'
                ? 'பெரிய எழுத்துக்கள், தெளிவான கவனம் (focus) கோடுகள், ஆடியோ-முதல் வழிகாட்டல் மற்றும் பட்டியல் அடிப்படையிலான அறிவு வரைபடத்தை ஒரே கிளிக்கில் இயக்கும்.'
                : 'Turns on an audio-first top guidance strip with Read This Page, larger text, stronger keyboard focus outlines, high contrast, and defaults the Learning Journey to the screen-reader list.'}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleVisuallyChallengedMode}
            aria-pressed={vcActive}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              vcActive
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'border border-blue-500 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10'
            }`}
          >
            {vcActive
              ? lang === 'ta'
                ? 'இயக்கத்தில் உள்ளது (நிறுத்து)'
                : 'Active · Turn off'
              : lang === 'ta'
              ? 'இந்த முறையை இயக்கு'
              : 'Enable mode'}
          </button>
        </div>
      </Surface>

      <Surface className="divide-y divide-[#E2E8F0] dark:divide-[#2A3142]">
        {/* Speech controls */}
        <section className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Read aloud & audio feedback
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                Speak feedback automatically and hear formulas read in plain words.
              </p>
            </div>
            <button
              type="button"
              onClick={() => speak('Voltage equals current multiplied by resistance.', lang)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 text-xs font-semibold shrink-0 hover:bg-blue-500/20 transition-colors"
            >
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              Test voice
            </button>
          </div>

          <label className="flex items-center justify-between gap-4 text-sm text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer">
            <span>Auto-read feedback aloud</span>
            <input
              type="checkbox"
              checked={a11y.readAloud}
              onChange={(e) => updateAccessibility({ readAloud: e.target.checked })}
              className="w-4 h-4 accent-blue-600 dark:accent-blue-500"
            />
          </label>

          <label className="flex items-center justify-between gap-4 text-sm text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer">
            <span>Subtle audio cues on correct / hint responses</span>
            <input
              type="checkbox"
              checked={a11y.audioFeedback}
              onChange={(e) => updateAccessibility({ audioFeedback: e.target.checked })}
              className="w-4 h-4 accent-blue-600 dark:accent-blue-500"
            />
          </label>

          <div>
            <label
              htmlFor="speech-rate"
              className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1 tabular-nums"
            >
              Speech speed: {a11y.speechRate.toFixed(1)}×
            </label>
            <input
              id="speech-rate"
              type="range"
              min="0.7"
              max="1.6"
              step="0.1"
              value={a11y.speechRate}
              onChange={(e) => updateAccessibility({ speechRate: Number(e.target.value) })}
              className="w-full accent-blue-600 dark:accent-blue-500"
            />
          </div>
        </section>

        {/* Visual & Keyboard */}
        <section className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Visual comfort & screen readers
          </h2>

          <label className="flex items-center justify-between gap-4 text-sm text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer">
            <span>High contrast mode</span>
            <input
              type="checkbox"
              checked={a11y.highContrast}
              onChange={(e) => updateAccessibility({ highContrast: e.target.checked })}
              className="w-4 h-4 accent-blue-600 dark:accent-blue-500"
            />
          </label>

          <label className="flex items-center justify-between gap-4 text-sm text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer">
            <span>Default Learning Journey to accessible list view</span>
            <input
              type="checkbox"
              checked={a11y.screenReaderMode}
              onChange={(e) => updateAccessibility({ screenReaderMode: e.target.checked })}
              className="w-4 h-4 accent-blue-600 dark:accent-blue-500"
            />
          </label>

          <label className="flex items-center justify-between gap-4 text-sm text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer">
            <span>Reduced motion (turn off transitions & animations)</span>
            <input
              type="checkbox"
              checked={a11y.reducedMotion}
              onChange={(e) => updateAccessibility({ reducedMotion: e.target.checked })}
              className="w-4 h-4 accent-blue-600 dark:accent-blue-500"
            />
          </label>

          <div>
            <span className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-2">
              Text size
            </span>
            <div className="flex flex-wrap gap-2">
              {(['normal', 'large', 'xlarge'] as FontScale[]).map((scale) => (
                <button
                  key={scale}
                  type="button"
                  onClick={() => updateAccessibility({ fontScale: scale })}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold border capitalize transition-colors ${
                    a11y.fontScale === scale
                      ? 'bg-blue-600 text-white border-transparent'
                      : 'border-[#E2E8F0] dark:border-[#2A3142] text-[#0F172A] dark:text-[#F1F5F9] hover:border-blue-500/50'
                  }`}
                >
                  {scale === 'xlarge' ? 'Extra Large' : scale}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Low Bandwidth & Language */}
        <section className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Low-bandwidth & language
          </h2>

          <label className="flex items-center justify-between gap-4 text-sm text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer">
            <span>Low-bandwidth text-first mode (offline cached curriculum)</span>
            <input
              type="checkbox"
              checked={a11y.lowBandwidth}
              onChange={(e) => updateAccessibility({ lowBandwidth: e.target.checked })}
              className="w-4 h-4 accent-blue-600 dark:accent-blue-500"
            />
          </label>

          <div>
            <span className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-2">
              Interface & explanation language
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  lang === 'en'
                    ? 'bg-blue-600 text-white border-transparent'
                    : 'border-[#E2E8F0] dark:border-[#2A3142] text-[#0F172A] dark:text-[#F1F5F9] hover:border-blue-500/50'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ta')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  lang === 'ta'
                    ? 'bg-blue-600 text-white border-transparent'
                    : 'border-[#E2E8F0] dark:border-[#2A3142] text-[#0F172A] dark:text-[#F1F5F9] hover:border-blue-500/50'
                }`}
              >
                தமிழ் (Tamil)
              </button>
            </div>
          </div>
        </section>
      </Surface>
    </div>
  );
}
