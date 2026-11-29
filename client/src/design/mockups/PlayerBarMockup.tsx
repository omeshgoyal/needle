import React, { useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Volume2,
  VolumeX,
  Heart,
  Sparkles,
} from 'lucide-react';
import { Album, Track } from '../../types';
import { AudioWaveformVisualizer } from '../icons';

interface PlayerBarProps {
  album?: Album;
  currentTrack?: Track;
  isPlaying?: boolean;
  isWishlisted?: boolean;
  currentTime?: number; // in seconds
  duration?: number;    // in seconds
  volume?: number;      // 0 - 1
  onPlayPause?: () => void;
  onNext?: () => void;
  onPrevious?: () => void;
  onSeek?: (time: number) => void;
  onVolumeChange?: (vol: number) => void;
  onToggleWishlist?: () => void;
  onOpenVoiceNarration?: () => void;
}

export const PlayerBarMockup: React.FC<PlayerBarProps> = ({
  album,
  currentTrack,
  isPlaying = false,
  isWishlisted = false,
  currentTime = 42,
  duration = 214,
  volume = 0.85,
  onPlayPause,
  onNext,
  onPrevious,
  onSeek,
  onVolumeChange,
  onToggleWishlist,
  onOpenVoiceNarration,
}) => {
  const [isMuted, setIsMuted] = useState(false);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  if (!album || !currentTrack) {
    return (
      <div className="fixed bottom-0 left-0 right-0 h-[84px] bg-[#141414]/90 backdrop-blur-md border-t border-[#242424] z-50 flex items-center justify-between px-6 text-[#6B6B6B] text-sm">
        <span className="font-serif italic">Select any album or track to spin Needle...</span>
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-[#333333]" />
          <span className="text-xs uppercase tracking-widest">Turntable Idle</span>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 h-[84px] bg-[#141414]/95 backdrop-blur-lg border-t border-[#262626] z-50 px-4 md:px-8 flex items-center justify-between gap-4 select-none shadow-[0_-8px_30px_rgba(0,0,0,0.85)]">
      {/* Left: Track Information */}
      <div className="flex items-center gap-3.5 min-w-0 w-1/4">
        <div className="relative shrink-0 w-12 h-12 rounded-lg overflow-hidden border border-[#2E2E2E] bg-[#1C1C1C]">
          <img
            src={album.coverUrl}
            alt={album.title}
            className="w-full h-full object-cover"
          />
          {isPlaying && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <AudioWaveformVisualizer isPlaying={true} barCount={3} color="#F28C45" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex flex-col">
          <span className="font-serif text-sm font-semibold text-[#F5F1EA] truncate">
            {currentTrack.title}
          </span>
          <span className="text-xs text-[#A5A5A5] truncate">
            {album.artistName}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleWishlist}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          className={`shrink-0 p-1.5 rounded-full transition-colors ${
            isWishlisted
              ? 'text-[#F28C45]'
              : 'text-[#A5A5A5] hover:text-[#F5F1EA]'
          }`}
        >
          <Heart size={16} fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* Center: Transport Controls & Scrubber */}
      <div className="flex flex-col items-center gap-1.5 max-w-xl w-2/4">
        {/* Buttons */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            className="text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors p-1"
            title="Shuffle"
          >
            <Shuffle size={15} />
          </button>
          <button
            type="button"
            onClick={onPrevious}
            className="text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors p-1"
            title="Previous"
          >
            <SkipBack size={18} />
          </button>
          <button
            type="button"
            onClick={onPlayPause}
            className="w-10 h-10 rounded-full bg-[#F28C45] hover:bg-[#FF9E5C] text-black flex items-center justify-center shadow-[0_0_15px_rgba(242,140,69,0.45)] transition-transform active:scale-95"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? (
              <Pause size={18} className="fill-current" />
            ) : (
              <Play size={18} className="fill-current ml-0.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onNext}
            className="text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors p-1"
            title="Next"
          >
            <SkipForward size={18} />
          </button>
          <button
            type="button"
            className="text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors p-1"
            title="Repeat"
          >
            <Repeat size={15} />
          </button>
        </div>

        {/* Scrubber slider */}
        <div className="w-full flex items-center gap-3">
          <span className="font-mono text-[11px] text-[#A5A5A5] w-9 text-right">
            {formatTime(currentTime)}
          </span>
          <div className="relative flex-1 flex items-center">
            <input
              type="range"
              min={0}
              max={duration}
              value={currentTime}
              onChange={(e) => onSeek?.(Number(e.target.value))}
              className="needle-slider w-full cursor-pointer"
            />
          </div>
          <span className="font-mono text-[11px] text-[#A5A5A5] w-9">
            {formatTime(duration)}
          </span>
        </div>
      </div>

      {/* Right: ElevenLabs Voice Guide & Volume */}
      <div className="flex items-center justify-end gap-4 w-1/4">
        {/* ElevenLabs Voice Narration Trigger */}
        <button
          type="button"
          onClick={onOpenVoiceNarration}
          className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F28C45]/10 hover:bg-[#F28C45]/20 border border-[#F28C45]/30 text-[#FDBA74] text-xs font-medium transition-all group shadow-[0_0_12px_rgba(242,140,69,0.15)]"
        >
          <Sparkles size={13} className="text-[#F28C45] group-hover:rotate-12 transition-transform" />
          <span>Why this fits</span>
        </button>

        {/* Volume controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            className="text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors"
          >
            {isMuted || volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={isMuted ? 0 : volume}
            onChange={(e) => onVolumeChange?.(Number(e.target.value))}
            className="needle-slider w-16 sm:w-20"
          />
        </div>
      </div>
    </div>
  );
};

export default PlayerBarMockup;
