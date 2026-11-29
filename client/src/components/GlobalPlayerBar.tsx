import React from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Repeat,
  Heart,
  Mic,
  X,
  Activity,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { useStore } from '../context/StoreContext';

export const GlobalPlayerBar: React.FC = () => {
  const {
    currentAlbum,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    isLooping,
    isSynthFallback,
    isVoicePlaying,
    voiceTranscript,
    voiceProgress,
    togglePlay,
    seek,
    setVolume,
    toggleMute,
    toggleLoop,
    nextTrack,
    prevTrack,
    stopVoiceNarration,
  } = usePlayer();

  const { openAlbumDetail, toggleWishlist, isWishlisted } = useStore();

  if (!currentTrack && !currentAlbum && !isVoicePlaying) {
    return null;
  }

  const wishlisted = currentAlbum ? isWishlisted(currentAlbum.id) : false;

  const formatTime = (sec: number) => {
    if (isNaN(sec)) return '0:00';
    const mins = Math.floor(sec / 60);
    const remainder = Math.floor(sec % 60);
    return `${mins}:${remainder.toString().padStart(2, '0')}`;
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    seek(Number(e.target.value));
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setVolume(Number(e.target.value));
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#141414]/98 backdrop-blur-lg border-t border-[#262626] shadow-2xl transition-all">
      
      {/* ElevenLabs Voice Narration Notification Strip */}
      {isVoicePlaying && voiceTranscript && (
        <div className="bg-gradient-to-r from-[#2A180E] via-[#1F1713] to-[#2A180E] border-b border-[#F28C45]/30 px-4 py-2 flex items-center justify-between text-xs animate-pulse">
          <div className="flex items-center gap-3 overflow-hidden">
            <span className="p-1 rounded bg-[#F28C45] text-black shrink-0">
              <Mic className="w-3.5 h-3.5" />
            </span>
            <div className="flex items-center gap-2 overflow-hidden">
              <span className="font-mono text-[10px] text-[#F28C45] uppercase tracking-wider font-semibold shrink-0">
                Needle Voice Narration:
              </span>
              <p className="text-[#F5F1EA] italic truncate text-xs">
                "{voiceTranscript}"
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 ml-4">
            {/* Waveform indicator */}
            <div className="flex items-end gap-0.5 h-4">
              <span className="w-1 bg-[#F28C45] h-2 animate-bounce rounded-full" />
              <span className="w-1 bg-[#F28C45] h-4 animate-bounce rounded-full delay-100" />
              <span className="w-1 bg-[#F28C45] h-3 animate-bounce rounded-full delay-200" />
              <span className="w-1 bg-[#F28C45] h-1 animate-bounce rounded-full delay-150" />
            </div>

            <button
              onClick={stopVoiceNarration}
              className="text-[#A5A5A5] hover:text-[#F5F1EA] p-1"
              title="Stop Narration"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Player Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
        
        {/* Left: Current Track Metadata */}
        <div className="flex items-center gap-3 min-w-[200px] sm:min-w-[240px] max-w-xs">
          {currentAlbum && (
            <div
              onClick={() => openAlbumDetail(currentAlbum)}
              className="relative w-11 h-11 rounded-lg overflow-hidden shrink-0 cursor-pointer border border-[#303030] group"
              title="View album details"
            >
              <img
                src={currentAlbum.coverUrl}
                alt={currentAlbum.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
              />
            </div>
          )}

          <div className="overflow-hidden">
            <p className="text-xs sm:text-sm font-semibold text-[#F5F1EA] truncate">
              {currentTrack?.title || currentAlbum?.title || 'No track selected'}
            </p>
            <p className="text-[11px] text-[#A5A5A5] truncate">
              {currentAlbum?.artistName || 'Needle Independent'}
            </p>
          </div>

          {currentAlbum && (
            <button
              onClick={() => toggleWishlist(currentAlbum.id)}
              className={`p-1.5 rounded-full transition-colors hidden sm:block ${
                wishlisted ? 'text-rose-400' : 'text-[#6B6B6B] hover:text-white'
              }`}
              title="Wishlist"
            >
              <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-rose-400' : ''}`} />
            </button>
          )}
        </div>

        {/* Center: Playback Controls & Scrubber */}
        <div className="flex-1 max-w-xl flex flex-col items-center gap-1">
          <div className="flex items-center gap-4">
            <button
              onClick={prevTrack}
              className="text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors"
              title="Previous Track"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              onClick={togglePlay}
              className="w-9 h-9 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-black flex items-center justify-center shadow-lg transition-transform active:scale-95"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-black" />
              ) : (
                <Play className="w-4 h-4 fill-black translate-x-0.2" />
              )}
            </button>

            <button
              onClick={nextTrack}
              className="text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors"
              title="Next Track"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              onClick={toggleLoop}
              className={`p-1 rounded transition-colors ${
                isLooping ? 'text-[#F28C45]' : 'text-[#6B6B6B] hover:text-[#A5A5A5]'
              }`}
              title={isLooping ? 'Loop enabled' : 'Loop disabled'}
            >
              <Repeat className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Time Scrubber */}
          <div className="w-full flex items-center gap-2 text-[10px] font-mono text-[#A5A5A5]">
            <span className="w-8 text-right">{formatTime(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              onChange={handleSeek}
              className="flex-1 h-1 bg-[#282828] rounded-lg appearance-none cursor-pointer accent-[#F28C45]"
            />
            <span className="w-8">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Right: Volume & Format Badge */}
        <div className="hidden md:flex items-center gap-3 min-w-[200px] justify-end">
          {/* Audio Engine Status */}
          {isSynthFallback ? (
            <span className="flex items-center gap-1 text-[9px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
              <Activity className="w-2.5 h-2.5" />
              <span>Analog Synth</span>
            </span>
          ) : (
            <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-[#222222] text-[#888888] border border-[#2E2E2E]">
              Lossless Preview
            </span>
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={toggleMute}
              className="text-[#A5A5A5] hover:text-[#F5F1EA]"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>

            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="w-16 h-1 bg-[#282828] rounded-lg appearance-none cursor-pointer accent-[#F28C45]"
            />
          </div>
        </div>

      </div>
    </div>
  );
};
