import React from 'react';
import { Volume2 } from 'lucide-react';
import type { Language } from '../types/learnbridge';

interface CircuitDiagramProps {
  conceptId: number;
  language: Language;
  reducedMotion?: boolean;
  onSpeak?: (text: string) => void;
  variant?: 'series_demo' | 'series' | 'parallel' | 'divider' | 'single';
}

export function CircuitDiagram({
  conceptId,
  language,
  reducedMotion = false,
  onSpeak,
  variant,
}: CircuitDiagramProps) {
  const mode =
    variant ??
    (conceptId >= 19 && conceptId <= 24
      ? 'parallel'
      : conceptId === 18
      ? 'divider'
      : conceptId >= 11 && conceptId <= 15
      ? 'single'
      : 'series');

  const descriptions = {
    series_demo: {
      title: language === 'ta' ? 'தொடர் மின்சுற்று வரைபடம் (24 V, 4 Ω, 2 Ω)' : 'Series circuit (24 V, 4 Ω and 2 Ω)',
      en: 'Structured circuit description: A 24 volt DC source sits on the left side, with positive terminal at the top and negative terminal at the bottom. One continuous wire leaves the positive terminal, passes right through a 4 ohm resistor labeled R1, continues through a 2 ohm resistor labeled R2 in series on the same path, and returns along the bottom wire to the negative terminal. Conventional current flows clockwise. Unknown quantity: total loop current I in amperes.',
      ta: 'மின்சுற்று விளக்கம்: இடது பக்கத்தில் 24 வோல்ட் DC மின்மூலம் உள்ளது. மேல் முனை நேர்மின் (+), கீழ் முனை எதிர்மின் (−). நேர்மின் முனையிலிருந்து ஒரே கம்பி வழியாக 4 ஓம் மின்தடை (R1) மற்றும் 2 ஓம் மின்தடை (R2) தொடராக இணைக்கப்பட்டு கீழ் முனைக்குத் திரும்புகிறது. மின்னோட்டம் கடிகாரத் திசையில் பாய்கிறது. காண வேண்டியது: சுற்றின் மின்னோட்டம் I (ஆம்பியரில்).',
    },
    series: {
      title: language === 'ta' ? 'தொடர் மின்சுற்று வரைபடம்' : 'Series circuit diagram',
      en: 'Structured circuit description: A DC source sits on the left side, with positive terminal at the top and negative terminal at the bottom. One continuous wire leaves the positive terminal, passes right through resistor R1, continues through resistor R2 in series on the same path, and returns along the bottom wire to the negative terminal. Conventional current is identical through every component in a single loop.',
      ta: 'தொடர் மின்சுற்று விளக்கம்: இடது பக்கத்தில் DC மின்மூலம் உள்ளது. ஒரே கம்பி வழியாக R1 மற்றும் R2 தொடராக இணைக்கப்பட்டுள்ளன. அனைத்து மின்தடைகளிலும் ஒரே மின்னோட்டம் பாய்கிறது.',
    },
    parallel: {
      title: language === 'ta' ? 'இணை மின்சுற்று வரைபடம்' : 'Parallel circuit diagram',
      en: 'Structured circuit description: A DC voltage source sits on the left with positive terminal on top. Two separate vertical branches connect directly between the top positive rail and bottom negative rail, so both branches experience the full source voltage. Branch 1 contains R1 and Branch 2 contains R2. Current splits at the top node and recombines at the bottom node according to Kirchhoff’s current law.',
      ta: 'இணை மின்சுற்று விளக்கம்: இடது பக்கத்தில் DC மின்மூலம் உள்ளது. மேல் நேர்மின் கம்பிக்கும் கீழ் எதிர்மின் கம்பிக்கும் இடையில் R1 மற்றும் R2 என இரு தனித்தனி கிளைகள் இணைக்கப்பட்டுள்ளன. இரு கிளைகளிலும் முழு மின்மூல மின்னழுத்தமும் இருக்கும். மேல் சந்தியில் மின்னோட்டம் பிரிந்து கீழ் சந்தியில் மீண்டும் சேர்கிறது.',
    },
    divider: {
      title: language === 'ta' ? 'மின்னழுத்தப் பிரிப்பி வரைபடம்' : 'Voltage divider diagram',
      en: 'Structured circuit description: A single closed loop connects a DC source to resistors R1 and R2 in series. The same current flows through both. Each resistor takes a voltage drop proportional to its resistance: V1 = I × R1 and V2 = I × R2. The drops add up to the full source voltage.',
      ta: 'மின்னழுத்தப் பிரிப்பி விளக்கம்: R1 மற்றும் R2 ஆகிய இரு மின்தடைகள் தொடராக ஒரே மின்மூலத்துடன் இணைக்கப்பட்டுள்ளன. இரு மின்தடைகளிலும் ஒரே மின்னோட்டம் பாய்கிறது. பெரிய மின்தடையில் அதிக மின்னழுத்த வீழ்ச்சி ஏற்படும்.',
    },
    single: {
      title: language === 'ta' ? 'தனி மின்தடை மின்சுற்று' : 'Single-resistor circuit',
      en: 'Structured circuit description: A single DC voltage source on the left drives one resistor R on the right side in a simple closed loop. Current leaves the positive terminal at the top, passes downward through R, and returns to the negative terminal at the bottom. Ohm’s law relates all three quantities: V = I × R.',
      ta: 'தனி மின்தடை விளக்கம்: இடது பக்க மின்மூலத்துடன் வலது பக்கத்தில் ஒரே ஒரு மின்தடை R இணைக்கப்பட்டுள்ளது. நேர்மின் முனையிலிருந்து கிளம்பும் மின்னோட்டம் R வழியாக எதிர்மின் முனைக்குத் திரும்புகிறது. V = I × R.',
    },
  }[mode];

  return (
    <figure className="rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#141821] overflow-hidden">
      <div className="px-5 py-3 bg-[#F8FAFC] dark:bg-[#1A1F2B] border-b border-[#E2E8F0] dark:border-[#2A3142] flex items-center justify-between gap-3">
        <figcaption className="text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
          {descriptions.title}
        </figcaption>
        {onSpeak && (
          <button
            type="button"
            onClick={() => onSpeak(language === 'ta' ? descriptions.ta : descriptions.en)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            aria-label={language === 'ta' ? 'வரைபட விளக்கத்தைப் படி' : 'Read circuit diagram description aloud'}
          >
            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            {language === 'ta' ? 'விவரி' : 'Hear diagram'}
          </button>
        )}
      </div>

      <div className="p-5 flex items-center justify-center bg-white dark:bg-[#141821]">
        {mode === 'parallel' ? (
          <svg
            viewBox="0 0 420 190"
            role="img"
            aria-label={descriptions.en}
            className="w-full max-w-md h-auto text-[#0F172A] dark:text-[#F1F5F9]"
          >
            <path d="M 65 40 H 335" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M 65 150 H 335" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="65" y1="40" x2="65" y2="75" stroke="currentColor" strokeWidth="2.4" />
            <line x1="65" y1="115" x2="65" y2="150" stroke="currentColor" strokeWidth="2.4" />
            <circle cx="65" cy="95" r="21" className="fill-blue-50 dark:fill-blue-950" stroke="#3B82F6" strokeWidth="2.4" />
            <text x="65" y="92" textAnchor="middle" fontSize="12" fontWeight="700" className="fill-blue-600 dark:fill-blue-400">+</text>
            <text x="65" y="106" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor">−</text>
            <text x="30" y="99" textAnchor="middle" fontSize="12" fontFamily="IBM Plex Mono, monospace" fontWeight="600" fill="currentColor">V</text>

            <line x1="210" y1="40" x2="210" y2="72" stroke="currentColor" strokeWidth="2.4" />
            <line x1="210" y1="118" x2="210" y2="150" stroke="currentColor" strokeWidth="2.4" />
            <rect x="196" y="72" width="28" height="46" rx="6" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="2.2" />
            <text x="180" y="99" textAnchor="end" fontSize="11.5" fontWeight="600" fill="currentColor">R1</text>

            <line x1="335" y1="40" x2="335" y2="72" stroke="currentColor" strokeWidth="2.4" />
            <line x1="335" y1="118" x2="335" y2="150" stroke="currentColor" strokeWidth="2.4" />
            <rect x="321" y="72" width="28" height="46" rx="6" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2.2" />
            <text x="357" y="99" textAnchor="start" fontSize="11.5" fontWeight="600" fill="currentColor">R2</text>

            <circle cx="210" cy="40" r="4" fill="#3B82F6" />
            <circle cx="210" cy="150" r="4" fill="#3B82F6" />
            <text x="138" y="29" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono, monospace" fontWeight="600" className="fill-blue-600 dark:fill-blue-400">I_total →</text>
            <text x="275" y="172" textAnchor="middle" fontSize="10.5" fill="currentColor" opacity="0.72">Same source voltage across both branches</text>
          </svg>
        ) : mode === 'single' ? (
          <svg
            viewBox="0 0 380 180"
            role="img"
            aria-label={descriptions.en}
            className="w-full max-w-sm h-auto text-[#0F172A] dark:text-[#F1F5F9]"
          >
            <path d="M 80 38 H 300 V 142 H 80 V 38" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="80" cy="90" r="21" className="fill-blue-50 dark:fill-blue-950" stroke="#3B82F6" strokeWidth="2.4" />
            <text x="80" y="86" textAnchor="middle" fontSize="12" fontWeight="700" className="fill-blue-600 dark:fill-blue-400">+</text>
            <text x="80" y="102" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor">−</text>
            <text x="42" y="94" textAnchor="middle" fontSize="12" fontWeight="600" fontFamily="IBM Plex Mono, monospace" fill="currentColor">V</text>
            <rect x="284" y="65" width="32" height="50" rx="6" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="2.2" />
            <text x="326" y="94" textAnchor="start" fontSize="12" fontWeight="600" fill="currentColor">R</text>
            <text x="190" y="25" textAnchor="middle" fontSize="11.5" fontFamily="IBM Plex Mono, monospace" fontWeight="600" className="fill-blue-600 dark:fill-blue-400">I = V / R →</text>
          </svg>
        ) : (
          <svg
            viewBox="0 0 460 190"
            role="img"
            aria-label={descriptions.en}
            className="w-full max-w-lg h-auto text-[#0F172A] dark:text-[#F1F5F9]"
          >
            <path
              d="M 75 45 H 390 V 148 H 75 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {!reducedMotion && (
              <circle r="4.5" fill="#F59E0B">
                <animateMotion dur="5.5s" repeatCount="indefinite" path="M 75 45 H 390 V 148 H 75 Z" />
              </circle>
            )}
            <circle cx="75" cy="96" r="22" className="fill-blue-50 dark:fill-blue-950" stroke="#3B82F6" strokeWidth="2.4" />
            <text x="75" y="91" textAnchor="middle" fontSize="12" fontWeight="700" className="fill-blue-600 dark:fill-blue-400">+</text>
            <text x="75" y="108" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor">−</text>
            <text x="33" y="100" textAnchor="middle" fontSize="12" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill="currentColor">
              {mode === 'series_demo' ? '24 V' : 'V_s'}
            </text>
            <rect x="148" y="30" width="80" height="30" rx="6" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="2.2" />
            <text x="188" y="49" textAnchor="middle" fontSize="12" fontWeight="600" fontFamily="IBM Plex Mono, monospace" fill="#0F172A">
              {mode === 'series_demo' ? '4 Ω' : 'R1'}
            </text>
            <text x="188" y="20" textAnchor="middle" fontSize="10.5" fill="currentColor" opacity="0.72">R1</text>
            <rect x="273" y="30" width="80" height="30" rx="6" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2.2" />
            <text x="313" y="49" textAnchor="middle" fontSize="12" fontWeight="600" fontFamily="IBM Plex Mono, monospace" fill="#0F172A">
              {mode === 'series_demo' ? '2 Ω' : 'R2'}
            </text>
            <text x="313" y="20" textAnchor="middle" fontSize="10.5" fill="currentColor" opacity="0.72">R2</text>
            <text x="232" y="170" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono, monospace" fontWeight="600" className="fill-blue-600 dark:fill-blue-400">
              ← Single loop · same current I everywhere
            </text>
          </svg>
        )}
      </div>

      <details className="px-5 py-3 border-t border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#1A1F2B]">
        <summary className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] cursor-pointer select-none">
          {language === 'ta' ? 'அணுகத்தக்க வரைபட விவரம் (திரை வாசிப்பி)' : 'Text description for screen readers'}
        </summary>
        <p className="mt-2 text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
          {language === 'ta' ? descriptions.ta : descriptions.en}
        </p>
      </details>
    </figure>
  );
}
