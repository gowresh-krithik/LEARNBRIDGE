import React from 'react';

interface LogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
  wordmarkClassName?: string;
}

export function Logo({
  size = 30,
  showWordmark = true,
  className = '',
  wordmarkClassName = 'text-[#0F172A] dark:text-[#F1F5F9]',
}: LogoProps) {
  const gradId = React.useId();
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
        </defs>
        <rect width="36" height="36" rx="10" fill={`url(#${gradId})`} />
        <path
          d="M7 24C10 14.5 14.5 12 18 12C21.5 12 26 14.5 29 24"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <line
          x1="7"
          y1="24"
          x2="29"
          y2="24"
          stroke="#DBEAFE"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeOpacity="0.7"
        />
        <circle cx="8.5" cy="24" r="2.75" fill="#FFFFFF" />
        <circle cx="27.5" cy="24" r="2.75" fill="#FFFFFF" />
        <circle cx="18" cy="12" r="2.6" fill="#0D1117" />
      </svg>
      {showWordmark && (
        <span className={`text-[1.08rem] font-bold tracking-tight whitespace-nowrap shrink-0 ${wordmarkClassName}`}>
          LearnBridge
        </span>
      )}
    </span>
  );
}
