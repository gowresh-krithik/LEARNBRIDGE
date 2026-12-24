import React from 'react';
import { motion } from 'framer-motion';
import type { Language } from '../../types/learnbridge';

interface LanguageSquashToggleProps {
  language: Language;
  onChange: (lang: Language) => void;
  reducedMotion?: boolean;
  className?: string;
}

/**
 * Tactile English ↔ Tamil squash-and-stretch toggle switch placed in the top-right header.
 * Switching from English moves the sliding pill smoothly to Tamil (ta);
 * clicking again springs it back to English (en).
 */
export function LanguageSquashToggle({
  language,
  onChange,
  reducedMotion = false,
  className = '',
}: LanguageSquashToggleProps) {
  const isTamil = language === 'ta';

  const handleToggle = () => {
    onChange(isTamil ? 'en' : 'ta');
  };

  return (
    <motion.button
      type="button"
      role="switch"
      aria-checked={isTamil}
      aria-label={
        isTamil
          ? 'Switch language from Tamil to English'
          : 'Switch language from English to Tamil'
      }
      title={isTamil ? 'Switch to English' : 'தமிழுக்கு மாற்றவும் (Switch to Tamil)'}
      onClick={handleToggle}
      whileTap={reducedMotion ? undefined : { scaleX: 1.06, scaleY: 0.92 }}
      transition={{ type: 'spring', stiffness: 520, damping: 24 }}
      className={`relative inline-flex items-center h-9 p-1 rounded-full border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F1F5F9] dark:bg-[#1E2330] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 shrink-0 ${className}`}
    >
      {/* Active sliding squash thumb */}
      <motion.span
        aria-hidden="true"
        layout={!reducedMotion}
        initial={false}
        animate={
          reducedMotion
            ? { x: isTamil ? 44 : 0 }
            : {
                x: isTamil ? 44 : 0,
                scaleX: [1, 1.18, 0.96, 1],
                scaleY: [1, 0.86, 1.04, 1],
              }
        }
        transition={
          reducedMotion
            ? { duration: 0 }
            : {
                x: { type: 'spring', stiffness: 500, damping: 30 },
                scaleX: { duration: 0.34, times: [0, 0.35, 0.72, 1] },
                scaleY: { duration: 0.34, times: [0, 0.35, 0.72, 1] },
              }
        }
        className={`absolute inset-y-1 left-1 rounded-full bg-blue-600 dark:bg-blue-500 shadow-xs pointer-events-none ${
          isTamil ? 'w-[58px]' : 'w-[44px]'
        }`}
      />

      <span
        className={`relative z-10 inline-flex items-center justify-center h-full w-[44px] text-center text-xs font-bold leading-none transition-colors whitespace-nowrap ${
          !isTamil
            ? 'text-white'
            : 'text-[#64748B] dark:text-[#94A3B8]'
        }`}
      >
        EN
      </span>
      <span
        className={`relative z-10 inline-flex items-center justify-center h-full w-[58px] text-center text-xs font-bold leading-none transition-colors whitespace-nowrap ${
          isTamil
            ? 'text-white'
            : 'text-[#64748B] dark:text-[#94A3B8]'
        }`}
      >
        தமிழ்
      </span>
    </motion.button>
  );
}
