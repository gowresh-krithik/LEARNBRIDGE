import React, { useId } from 'react';

/**
 * Lightweight animated flickering flame SVG for active learning streaks.
 * Stays calm and muted when inactive, and respects prefers-reduced-motion.
 */
export function FlickeringFlame({
  active,
  size = 16,
  className = '',
}: {
  active: boolean;
  size?: number;
  className?: string;
}) {
  const gradId = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`${active ? 'lb-flame-active' : 'opacity-65'} shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={active ? '#FDE047' : '#94A3B8'} />
          <stop offset="55%" stopColor={active ? '#F59E0B' : '#94A3B8'} />
          <stop offset="100%" stopColor={active ? '#EA580C' : '#64748B'} />
        </linearGradient>
      </defs>
      <path
        d="M12 2.5C12.3 6.2 15.8 7.8 17 11.4C17.4 10.2 17.8 9.2 17.9 8.2C19.6 10.1 20.5 12.2 20.5 14.3C20.5 18.8 16.7 21.8 12 21.8C7.3 21.8 3.5 18.8 3.5 14.3C3.5 10.8 6.1 8.1 8.6 6.2C10.4 4.8 11.5 3.6 12 2.5Z"
        fill={active ? `url(#${gradId})` : 'none'}
        stroke={active ? '#F59E0B' : 'currentColor'}
        strokeWidth={active ? '0.6' : '1.8'}
        strokeLinejoin="round"
      />
      {active && (
        <path
          d="M12 12.2C12.4 14 14.6 15 14.6 17.1C14.6 18.7 13.5 19.7 12 19.7C10.5 19.7 9.4 18.7 9.4 17.1C9.4 15.4 11.2 14.2 12 12.2Z"
          fill="#FEF9C3"
          opacity="0.92"
        />
      )}
    </svg>
  );
}

/**
 * Crisp inline SVG checkmark with stroke draw + spring bounce pop.
 */
export function SpringCheckIcon({
  size = 20,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`lb-check-pop shrink-0 ${className}`}
    >
      <circle cx="12" cy="12" r="10" fill="currentColor" opacity="0.16" />
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M8 12.3L10.8 15L16.2 9.4"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="lb-check-stroke"
      />
    </svg>
  );
}

const CONFETTI_PARTICLES = [
  { dx: -32, dy: -26, rot: -140, color: '#10B981', size: 6, round: true },
  { dx: -14, dy: -38, rot: 110, color: '#3B82F6', size: 5, round: false },
  { dx: 12, dy: -36, rot: -115, color: '#F59E0B', size: 6, round: true },
  { dx: 34, dy: -24, rot: 165, color: '#8B5CF6', size: 5, round: false },
  { dx: -38, dy: 4, rot: 95, color: '#F59E0B', size: 5, round: false },
  { dx: 38, dy: 6, rot: -105, color: '#10B981', size: 5, round: true },
  { dx: -20, dy: 24, rot: 145, color: '#3B82F6', size: 4, round: true },
  { dx: 22, dy: 22, rot: -160, color: '#EC4899', size: 4, round: false },
] as const;

/**
 * Tiny 8-particle CSS confetti burst triggered when triggerKey changes.
 */
export function CorrectBurst({
  triggerKey,
  className = '',
}: {
  triggerKey: string | number;
  className?: string;
}) {
  return (
    <span
      key={triggerKey}
      aria-hidden="true"
      className={`pointer-events-none relative inline-flex items-center justify-center w-6 h-6 shrink-0 ${className}`}
    >
      {CONFETTI_PARTICLES.map((p, idx) => (
        <span
          key={idx}
          className={`lb-confetti-piece absolute left-1/2 top-1/2 ${
            p.round ? 'rounded-full' : 'rounded-[2px]'
          }`}
          style={
            {
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              '--dx': `${p.dx}px`,
              '--dy': `${p.dy}px`,
              '--rot': `${p.rot}deg`,
              animationDelay: `${idx * 18}ms`,
            } as React.CSSProperties
          }
        />
      ))}
      <SpringCheckIcon size={20} className="text-emerald-500 relative z-10" />
    </span>
  );
}

/**
 * Cute 3-dot bouncing pixel-style loader (Codédex-inspired) for AI/async states.
 */
export function PixelDotLoader({
  label,
  className = '',
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-2.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] ${className}`}
    >
      <span className="inline-flex items-center gap-1" aria-hidden="true">
        <span
          className="w-1.5 h-1.5 rounded-[2px] bg-purple-500 lb-pixel-dot"
          style={{ animationDelay: '0ms' }}
        />
        <span
          className="w-1.5 h-1.5 rounded-[2px] bg-blue-500 lb-pixel-dot"
          style={{ animationDelay: '140ms' }}
        />
        <span
          className="w-1.5 h-1.5 rounded-[2px] bg-emerald-500 lb-pixel-dot"
          style={{ animationDelay: '280ms' }}
        />
      </span>
      {label && <span>{label}</span>}
    </div>
  );
}

/**
 * Cute gently floating inline SVG icon inside a tinted square for empty states.
 */
export function CuteEmptyIcon({
  variant = 'spark',
  className = '',
}: {
  variant?: 'spark' | 'book' | 'circuit' | 'bookmark';
  className?: string;
}) {
  const palette =
    variant === 'circuit'
      ? 'bg-amber-500/12 border-amber-500/25 text-amber-500'
      : variant === 'bookmark'
      ? 'bg-purple-500/12 border-purple-500/25 text-purple-500'
      : variant === 'book'
      ? 'bg-emerald-500/12 border-emerald-500/25 text-emerald-500'
      : 'bg-blue-500/12 border-blue-500/25 text-blue-500';

  return (
    <div
      aria-hidden="true"
      className={`lb-float mx-auto w-14 h-14 rounded-2xl border flex items-center justify-center ${palette} ${className}`}
    >
      {variant === 'circuit' ? (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
          <path
            d="M3 12H6.5L8.2 7L11 17L13.5 9.5L15.3 12H21"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="3" cy="12" r="1.5" fill="currentColor" />
          <circle cx="21" cy="12" r="1.5" fill="currentColor" />
        </svg>
      ) : variant === 'bookmark' ? (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path
            d="M6.5 4.5C6.5 3.67 7.17 3 8 3H16C16.83 3 17.5 3.67 17.5 4.5V20.2L12 16.4L6.5 20.2V4.5Z"
            fill="currentColor"
            opacity="0.18"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path d="M12 7.2V11.2M10 9.2H14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ) : variant === 'book' ? (
        <svg width="25" height="25" viewBox="0 0 24 24" fill="none">
          <path
            d="M4 5.5C4 4.7 4.7 4 5.5 4H10.5C11.3 4 12 4.7 12 5.5V19C11.2 18.2 10 17.8 8.8 17.8H4V5.5Z"
            fill="currentColor"
            opacity="0.18"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M20 5.5C20 4.7 19.3 4 18.5 4H13.5C12.7 4 12 4.7 12 5.5V19C12.8 18.2 14 17.8 15.2 17.8H20V5.5Z"
            fill="currentColor"
            opacity="0.1"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      ) : (
        <svg width="25" height="25" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 3L14.2 9.2L20.5 11.5L14.2 13.8L12 20L9.8 13.8L3.5 11.5L9.8 9.2L12 3Z"
            fill="currentColor"
            opacity="0.2"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="19" cy="5" r="1.4" fill="currentColor" />
        </svg>
      )}
    </div>
  );
}
