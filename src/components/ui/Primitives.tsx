import React from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  Clock,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import type { ConceptStatus, Language } from '../../types/learnbridge';
import { getFriendlyStatusLabel } from '../../data/translations';
import { CuteEmptyIcon } from './MicroAnimations';

export function Surface({
  children,
  className = '',
  tone = 'default',
}: {
  children: React.ReactNode;
  className?: string;
  tone?: 'default' | 'sage' | 'amber' | 'subtle' | 'blue' | 'purple';
}) {
  const toneClass =
    tone === 'sage'
      ? 'bg-emerald-50 text-[#0F172A] dark:bg-emerald-500/10 dark:text-[#F1F5F9] border-emerald-200 dark:border-emerald-500/25'
      : tone === 'amber'
      ? 'bg-amber-50 text-[#0F172A] dark:bg-amber-500/10 dark:text-[#F1F5F9] border-amber-200 dark:border-amber-500/25'
      : tone === 'blue'
      ? 'bg-blue-50 text-[#0F172A] dark:bg-blue-500/10 dark:text-[#F1F5F9] border-blue-200 dark:border-blue-500/25'
      : tone === 'purple'
      ? 'bg-purple-50 text-[#0F172A] dark:bg-purple-500/10 dark:text-[#F1F5F9] border-purple-200 dark:border-purple-500/25'
      : tone === 'subtle'
      ? 'bg-[#F8FAFC] text-[#0F172A] dark:bg-[#141821] dark:text-[#F1F5F9] border-[#E2E8F0] dark:border-[#2A3142]'
      : 'bg-white text-[#0F172A] dark:bg-[#1A1F2B] dark:text-[#F1F5F9] border-[#E2E8F0] dark:border-[#2A3142]';

  return (
    <div className={`rounded-2xl border transition-colors duration-150 ${toneClass} ${className}`}>
      {children}
    </div>
  );
}

export function StatusIndicator({
  status,
  language,
}: {
  status: ConceptStatus;
  language: Language;
}) {
  const label = getFriendlyStatusLabel(status, language);
  if (status === 'mastered') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {label}
      </span>
    );
  }
  if (status === 'gap') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {label}
      </span>
    );
  }
  if (status === 'needs_revision') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {label}
      </span>
    );
  }
  if (status === 'learning') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap">
        <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {label}
      </span>
    );
  }
  if (status === 'objective') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-600 dark:text-purple-400 whitespace-nowrap">
        <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}

export function ContextualBackLink({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] transition-colors whitespace-nowrap"
    >
      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
      {label}
    </button>
  );
}

export function ProgressMeter({
  value,
  max,
  label,
  tone = 'blue',
  colorClass,
  slim = false,
}: {
  value: number;
  max: number;
  label: string;
  tone?: 'forest' | 'amber' | 'blue' | 'emerald' | 'purple';
  colorClass?: string;
  slim?: boolean;
}) {
  const safeMax = Math.max(1, max);
  const pct = Math.min(100, Math.round((value / safeMax) * 100));
  const fill =
    colorClass ??
    (tone === 'amber'
      ? 'bg-amber-500'
      : tone === 'forest' || tone === 'emerald'
      ? 'bg-emerald-500'
      : tone === 'purple'
      ? 'bg-purple-500'
      : 'bg-blue-500');

  return (
    <div
      className={`${slim ? 'h-1.5' : 'h-2'} w-full rounded-full bg-[#E2E8F0] dark:bg-[#2A3142] overflow-hidden`}
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={safeMax}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-500 ease-out lb-progress-bar ${fill} ${
          pct >= 100 ? 'lb-progress-shimmer' : ''
        }`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function EmptyNotice({
  title,
  description,
  actionLabel,
  onAction,
  variant = 'spark',
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  variant?: 'spark' | 'book' | 'circuit' | 'bookmark';
}) {
  return (
    <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white text-[#0F172A] dark:bg-[#1A1F2B] dark:text-[#F1F5F9] p-8 sm:p-10 text-center space-y-3">
      <CuteEmptyIcon variant={variant} className="mb-1" />
      <h2 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{title}</h2>
      <p className="text-sm text-[#64748B] dark:text-[#94A3B8] max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <div className="pt-2">
          <button
            type="button"
            onClick={onAction}
            className="lb-tactile-btn inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold"
          >
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}
