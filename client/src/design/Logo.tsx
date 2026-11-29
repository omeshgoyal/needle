import React from 'react';

interface LogoProps {
  size?: number | 'sm' | 'md' | 'lg' | 'xl';
  showSubtitle?: boolean;
  className?: string;
}

const sizeMap = {
  sm: { width: 140, height: 28, iconSize: 28 },
  md: { width: 180, height: 36, iconSize: 36 },
  lg: { width: 220, height: 44, iconSize: 44 },
  xl: { width: 260, height: 52, iconSize: 52 },
};

/**
 * Needle Icon Mark: Turntable stylus dropping into vinyl groove with ember needle glow.
 */
export const NeedleIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 36,
  className = '',
}) => {
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 transition-transform duration-300 hover:rotate-3 ${className}`}
      aria-label="Needle Brand Icon"
    >
      {/* Base container tile */}
      <rect width="48" height="48" rx="10" fill="#181818" stroke="#2C2C2C" strokeWidth="1.5" />

      {/* Concentric vinyl record grooves */}
      <circle cx="24" cy="24" r="17" stroke="#222222" strokeWidth="1.5" />
      <circle cx="24" cy="24" r="13" stroke="#2B2B2B" strokeWidth="1" strokeDasharray="3 3" />
      <circle cx="24" cy="24" r="9" stroke="#222222" strokeWidth="1.5" />

      {/* Center record spindle & label */}
      <circle cx="24" cy="24" r="4.5" fill="#1C1C1C" stroke="#F28C45" strokeWidth="1.5" />
      <circle cx="24" cy="24" r="1.5" fill="#F5F1EA" />

      {/* Turntable tone arm & needle stylus */}
      <path
        d="M37 11 L28 20 L25 22.5"
        stroke="#F5F1EA"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Cartridge headshell */}
      <rect
        x="23"
        y="21"
        width="5"
        height="3"
        rx="1"
        transform="rotate(-45 25.5 22.5)"
        fill="#F28C45"
      />
      {/* Ember contact glow */}
      <circle cx="22" cy="26" r="2.2" fill="#F28C45" className="animate-pulse" />
      <circle cx="22" cy="26" r="0.9" fill="#FFF2EA" />
    </svg>
  );
};

/**
 * Needle Full Wordmark + Icon Component
 */
export const NeedleLogo: React.FC<LogoProps> = ({
  size = 'md',
  showSubtitle = true,
  className = '',
}) => {
  const dimensions = typeof size === 'number' 
    ? { width: size * 4.5, height: size, iconSize: size }
    : sizeMap[size] || sizeMap.md;

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <NeedleIcon size={dimensions.iconSize} />
      <div className="flex flex-col justify-center">
        <div className="flex items-center gap-1.5 leading-none">
          <span className="font-serif text-xl sm:text-2xl font-semibold tracking-wider text-[#F5F1EA]">
            NEEDLE
          </span>
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#F28C45]" />
        </div>
        {showSubtitle && (
          <span className="font-sans text-[9px] font-semibold tracking-[0.22em] text-[#A5A5A5] uppercase mt-0.5">
            Independent Sounds
          </span>
        )}
      </div>
    </div>
  );
};

export default NeedleLogo;
