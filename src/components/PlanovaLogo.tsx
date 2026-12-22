import React from 'react';

interface PlanovaLogoProps {
  size?: number;
  showWordmark?: boolean;
  wordmarkClassName?: string;
}

export const PlanovaLogo: React.FC<PlanovaLogoProps> = ({
  size = 32,
  showWordmark = false,
  wordmarkClassName = 'text-lg font-bold tracking-tight text-white',
}) => {
  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="planova_bg_grad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6D28D9" />
            <stop offset="100%" stopColor="#4C1D95" />
          </linearGradient>
          <linearGradient id="planova_plane_top" x1="12" y1="8" x2="31" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#DDD6FE" />
          </linearGradient>
        </defs>
        <rect x="1" y="1" width="38" height="38" rx="10" fill="url(#planova_bg_grad)" />
        {/* Structured foundation plane (planning) */}
        <path
          d="M9 27.5L20 21.5L31 27.5L20 32.5L9 27.5Z"
          fill="#A78BFA"
          fillOpacity="0.45"
        />
        {/* Rising compass chevron (direction & growth) */}
        <path
          d="M11 21L20 11L29 21L24 21L20 16.5L16 21H11Z"
          fill="url(#planova_plane_top)"
        />
        {/* Achievement apex marker */}
        <path
          d="M17 24.5L20 21L23 24.5L20 27L17 24.5Z"
          fill="#FFFFFF"
        />
      </svg>
      {showWordmark && (
        <span className={`font-display whitespace-nowrap ${wordmarkClassName}`}>
          PLANOVA
        </span>
      )}
    </span>
  );
};
