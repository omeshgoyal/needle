import React from 'react';
import { MoodKey } from './tokens';

interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  className?: string;
  color?: string;
}

/**
 * Animated Turntable Vinyl Record
 */
export const VinylRecordIcon: React.FC<IconProps & { spinning?: boolean }> = ({
  size = 24,
  spinning = false,
  className = '',
  color = '#F28C45',
  ...props
}) => {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${spinning ? 'animate-spin-slow' : ''} ${className}`}
      {...props}
    >
      <circle cx="12" cy="12" r="10" stroke="#333333" strokeWidth="1.5" fill="#181818" />
      <circle cx="12" cy="12" r="7.5" stroke="#262626" strokeWidth="1" strokeDasharray="1.5 2" />
      <circle cx="12" cy="12" r="5" stroke="#262626" strokeWidth="1" />
      <circle cx="12" cy="12" r="3" fill="#222222" stroke={color} strokeWidth="1.2" />
      <circle cx="12" cy="12" r="1" fill="#F5F1EA" />
    </svg>
  );
};

/**
 * Stylus Turntable Needle Icon
 */
export const StylusNeedleIcon: React.FC<IconProps> = ({
  size = 24,
  className = '',
  color = '#F28C45',
  ...props
}) => {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      {...props}
    >
      <path
        d="M20 4 L14 10 L11 13"
        stroke="#F5F1EA"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="9.5"
        y="12"
        width="3.5"
        height="2.2"
        rx="0.6"
        transform="rotate(-45 11.25 13.1)"
        fill={color}
      />
      <circle cx="9" cy="16.5" r="1.6" fill={color} />
      <circle cx="9" cy="16.5" r="0.6" fill="#FFF" />
    </svg>
  );
};

/**
 * Equalizer Waveform Bars (Active when playing)
 */
export const AudioWaveformVisualizer: React.FC<{
  isPlaying?: boolean;
  barCount?: number;
  className?: string;
  color?: string;
}> = ({
  isPlaying = true,
  barCount = 5,
  className = '',
  color = '#F28C45',
}) => {
  return (
    <div className={`flex items-end gap-[3px] h-4 ${className}`} aria-label="Audio Visualizer">
      {Array.from({ length: barCount }).map((_, i) => (
        <span
          key={i}
          className={`w-[2.5px] rounded-full transition-all duration-200 ${
            isPlaying ? 'waveform-bar' : 'h-1.5'
          }`}
          style={{
            backgroundColor: color,
            height: isPlaying ? undefined : '30%',
            animationDuration: `${0.8 + (i % 3) * 0.3}s`,
            animationDelay: `${i * 0.12}s`,
          }}
        />
      ))}
    </div>
  );
};

/**
 * Voice Narration Icon (ElevenLabs AI Voice Guide)
 */
export const VoiceNarrationIcon: React.FC<IconProps> = ({
  size = 20,
  className = '',
  color = '#F28C45',
  ...props
}) => {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      {...props}
    >
      {/* Microphone / Acoustic Core */}
      <rect x="9" y="3" width="6" height="10" rx="3" stroke="#F5F1EA" strokeWidth="1.6" />
      <path d="M5 10a7 7 0 0 0 14 0" stroke="#F5F1EA" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="12" y1="17" x2="12" y2="21" stroke="#F5F1EA" strokeWidth="1.6" strokeLinecap="round" />
      {/* AI Voice Sparkle */}
      <path
        d="M19 3 L19.8 4.8 L21.6 5.6 L19.8 6.4 L19 8.2 L18.2 6.4 L16.4 5.6 L18.2 4.8 Z"
        fill={color}
      />
    </svg>
  );
};

/**
 * Physical Vinyl Disc Badge Icon
 */
export const VinylFormatIcon: React.FC<IconProps> = ({
  size = 18,
  className = '',
  ...props
}) => {
  return (
    <svg
      viewBox="0 0 20 20"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      {...props}
    >
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="10" cy="10" r="5" stroke="currentColor" strokeWidth="0.8" strokeDasharray="1 1" />
      <circle cx="10" cy="10" r="2.5" fill="currentColor" />
    </svg>
  );
};

/**
 * Physical Cassette Tape Badge Icon
 */
export const CassetteFormatIcon: React.FC<IconProps> = ({
  size = 18,
  className = '',
  ...props
}) => {
  return (
    <svg
      viewBox="0 0 20 20"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      {...props}
    >
      <rect x="2" y="4" width="16" height="12" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="7" cy="10" r="1.8" stroke="currentColor" strokeWidth="1" />
      <circle cx="13" cy="10" r="1.8" stroke="currentColor" strokeWidth="1" />
      <line x1="7" y1="14" x2="13" y2="14" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
};

/**
 * High-Res Digital Download Format Icon
 */
export const DigitalFormatIcon: React.FC<IconProps> = ({
  size = 18,
  className = '',
  ...props
}) => {
  return (
    <svg
      viewBox="0 0 20 20"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      {...props}
    >
      <path
        d="M4 14.5 C4 13.5 5 12 7 12 C7.5 10 9 8.5 11 8.5 C13 8.5 14.5 10 15 11.5 C16.5 11.8 17 13 17 14 C17 15.5 15.5 16.5 14 16.5 L6 16.5 C4.8 16.5 4 15.6 4 14.5 Z"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path d="M10 5 L10 12 M7.5 9.5 L10 12 L12.5 9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

/**
 * Dedicated Mood Badges for the 6 Core Discovery Moods
 */
export const MoodIcon: React.FC<{
  mood: MoodKey;
  size?: number;
  className?: string;
}> = ({ mood, size = 16, className = '' }) => {
  switch (mood) {
    case 'Dreamy':
      return (
        <svg viewBox="0 0 20 20" width={size} height={size} fill="none" className={className}>
          <path
            d="M10 2 L11.5 7 L16.5 8.5 L11.5 10 L10 15 L8.5 10 L3.5 8.5 L8.5 7 Z"
            fill="currentColor"
          />
          <circle cx="15.5" cy="4.5" r="1.5" fill="currentColor" />
        </svg>
      );
    case 'Energetic':
      return (
        <svg viewBox="0 0 20 20" width={size} height={size} fill="none" className={className}>
          <path
            d="M11 2 L4 11 L10 11 L9 18 L16 9 L10 9 Z"
            fill="currentColor"
          />
        </svg>
      );
    case 'Calm':
      return (
        <svg viewBox="0 0 20 20" width={size} height={size} fill="none" className={className}>
          <path
            d="M10 3 C5 3 4 8 4 12 C4 15 6.5 17 10 17 C13.5 17 16 15 16 12 C16 8 15 3 10 3 Z M10 6 L10 14"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'Melancholic':
      return (
        <svg viewBox="0 0 20 20" width={size} height={size} fill="none" className={className}>
          <path
            d="M10 4 C10 4 6 9 6 12.5 C6 14.8 7.8 16.5 10 16.5 C12.2 16.5 14 14.8 14 12.5 C14 9 10 4 10 4 Z"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path d="M9 11 A2 2 0 0 1 11 11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'Focused':
      return (
        <svg viewBox="0 0 20 20" width={size} height={size} fill="none" className={className}>
          <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="10" cy="10" r="3.5" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="10" cy="10" r="1.2" fill="currentColor" />
        </svg>
      );
    case 'Atmospheric':
      return (
        <svg viewBox="0 0 20 20" width={size} height={size} fill="none" className={className}>
          <ellipse cx="10" cy="10" rx="8" ry="3.5" transform="rotate(-25 10 10)" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="10" cy="10" r="4" fill="currentColor" />
        </svg>
      );
    default:
      return null;
  }
};
