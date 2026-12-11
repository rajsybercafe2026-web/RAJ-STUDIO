import React from 'react';

interface StudioLogoProps {
  compact?: boolean;
  lightSurface?: boolean;
}

export const StudioLogo: React.FC<StudioLogoProps> = ({ compact = false, lightSurface = false }) => {
  return (
    <span className="inline-flex items-center gap-3 whitespace-nowrap shrink-0">
      <svg
        width={compact ? 34 : 40}
        height={compact ? 34 : 40}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="rajGoldGrad" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5CA68" />
            <stop offset="50%" stopColor="#E5A93C" />
            <stop offset="100%" stopColor="#B87A19" />
          </linearGradient>
        </defs>
        <rect
          x="3"
          y="7"
          width="42"
          height="34"
          rx="8"
          stroke="url(#rajGoldGrad)"
          strokeWidth="2.2"
          fill={lightSurface ? '#FFFDF8' : '#111115'}
        />
        <path
          d="M15 7L18.2 3.5H29.8L33 7"
          stroke="url(#rajGoldGrad)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="24" r="10.5" stroke="url(#rajGoldGrad)" strokeWidth="2" />
        <path
          d="M24 14.5L28.5 21.5H19.5L24 14.5Z"
          fill="url(#rajGoldGrad)"
          fillOpacity="0.24"
        />
        <path
          d="M24 15.5L29.5 24L24 32.5L18.5 24L24 15.5Z"
          stroke="url(#rajGoldGrad)"
          strokeWidth="1.5"
        />
        <circle cx="24" cy="24" r="3" fill="url(#rajGoldGrad)" />
        <circle cx="38.5" cy="12.5" r="1.6" fill="#E5A93C" />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-semibold tracking-tight ${
            compact ? 'text-base sm:text-lg' : 'text-xl'
          } ${lightSurface ? 'text-[#09090B]' : 'text-[#FAF9F6]'}`}
        >
          Raj Studio
        </span>
      </span>
    </span>
  );
};
