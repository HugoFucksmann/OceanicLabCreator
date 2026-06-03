import React from 'react';

const Logo = () => {
  return (
    <div className="flex items-center gap-3">
      {/* A stylized representation of the provided logo */}
      <div className="text-primary-400">
        <svg
          width="40"
          height="40"
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M63 5H37V22H25C22.2386 22 20 24.2386 20 27V65C20 71.9314 26.6667 85.6667 40 95H60C73.3333 85.6667 80 71.9314 80 65V27C80 24.2386 77.7614 22 75 22H63V5Z"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M25 45C35 35 45 35 50 45C55 55 65 55 75 45"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M25 65C35 55 45 55 50 65C55 75 65 75 75 65"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="33" cy="14" r="3" fill="currentColor" />
          <circle cx="45" cy="17" r="2" fill="currentColor" />
          <circle cx="57" cy="11" r="3.5" fill="currentColor" />
        </svg>
      </div>
      <div className="flex flex-col">
        <span className="text-xl font-bold text-text-primary leading-none">
          OceanicLab
        </span>
        <span className="text-sm font-semibold tracking-widest text-text-secondary leading-tight mt-1">
          CREATOR
        </span>
      </div>
    </div>
  );
};

export default Logo;
