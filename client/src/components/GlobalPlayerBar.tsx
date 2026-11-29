import React, { useEffect, useState } from 'react';
import { useInRouterContext, useNavigate } from 'react-router-dom';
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
  ListMusic,
  Loader2,
  Trash2,
  AlertCircle,
  Music,
} from 'lucide-react';
import { Album } from '../types';
import { usePlayer } from '../context/PlayerContext';
import { useStore } from '../context/StoreContext';

interface GlobalPlayerBarProps {
  onOpenAlbum?: (album: Album) => void;
}

interface GlobalPlayerBarContentProps extends GlobalPlayerBarProps {
  navigate: ((to: string) => void) | null;
}

const GlobalPlayerBarContent: React.FC<GlobalPlayerBarContentProps> = ({
  onOpenAlbum,
  navigate,
}) => {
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
    isLoadingAudio,
    audioError,
    queue,
    currentQueueIndex,
    isVoicePlaying,
    voiceTranscript,
    voiceProgress,
    playQueueItem,
    togglePlay,
    seek,
    setVolume,
    toggleMute,
    toggleLoop,
    nextTrack,
    prevTrack,
    removeFromQueue,
    clearQueue,
    stopVoiceNarration,
  } = usePlayer();

  const { openAlbumDetail, toggleWishlist, isWishlisted } = useStore();
  const [isQueueOpen, setIsQueueOpen] = useState(false);

  useEffect(() => {
    if (!isQueueOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsQueueOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isQueueOpen]);

  if (!currentTrack && !currentAlbum && !isVoicePlaying && queue.length === 0) {
    return null;
  }

  const wishlisted = currentAlbum ? isWishlisted(currentAlbum.id) : false;

  const formatTime = (sec: number) => {
    if (isNaN(sec) || !isFinite(sec) || sec < 0) return '0:00';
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

  const handleAlbumNavigate = () => {
    if (!currentAlbum) return;
    if (onOpenAlbum) {
      onOpenAlbum(currentAlbum);
    }
    if (navigate) {
      navigate(`/album/${currentAlbum.slug || currentAlbum.id}`);
    } else if (!onOpenAlbum) {
      openAlbumDetail(currentAlbum);
    }
  };

  const isQueueItemCurrent = (index: number, albumId: string, trackId: string) => {
    if (currentQueueIndex >= 0) {
      return index === currentQueueIndex;
    }
    return currentAlbum?.id === albumId && currentTrack?.id === trackId;
  };

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 bg-[#141414]/98 backdrop-blur-lg border-t border-[#262626] shadow-2xl transition-all"
      role="region"
      aria-label="Global audio player"
    >
      {/* Interactive Queue Drawer / Popover ("Up Next") */}
      {isQueueOpen && (
        <div
          className="absolute bottom-full right-2 sm:right-6 mb-2 w-[calc(100vw-1rem)] sm:w-96 max-h-[60vh] bg-[#1C1C1C] border border-[#2C2C2C] rounded-xl shadow-2xl overflow-hidden flex flex-col z-50"
          role="dialog"
          aria-label="Up Next playback queue"
        >
          <div className="px-4 py-3 bg-[#141414] border-b border-[#262626] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <ListMusic className="w-4 h-4 text-[#F28C45] shrink-0" />
              <h3 className="text-xs font-mono uppercase tracking-wider text-[#F5F1EA] font-semibold">
                Up Next
              </h3>
              <span className="text-[11px] font-mono text-[#888888] bg-[#222222] px-1.5 py-0.5 rounded">
                {queue.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {queue.length > 0 && (
                <button
                  type="button"
                  onClick={clearQueue}
                  className="text-[11px] font-mono text-[#A5A5A5] hover:text-[#F28C45] px-2 py-1 rounded hover:bg-[#242424] transition-colors flex items-center gap-1"
                  aria-label="Clear playback queue"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsQueueOpen(false)}
                className="text-[#A5A5A5] hover:text-[#F5F1EA] p-1 rounded hover:bg-[#242424] transition-colors"
                aria-label="Close playback queue"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="overflow-y-auto divide-y divide-[#242424] max-h-[48vh]">
            {queue.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-[#888888] flex flex-col items-center gap-2">
                <Music className="w-5 h-5 text-[#555555]" />
                <p>Your queue is empty.</p>
              </div>
            ) : (
              queue.map((item, index) => {
                const isCurrent = isQueueItemCurrent(index, item.album.id, item.track.id);
                return (
                  <div
                    key={`${item.album.id}-${item.track.id}-${index}`}
                    className={`group flex items-center gap-2.5 px-3 py-2 transition-colors ${
                      isCurrent
                        ? 'bg-[#261D17] border-l-2 border-l-[#F28C45]'
                        : 'hover:bg-[#232323]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => playQueueItem(index)}
                      className="flex items-center gap-2.5 flex-1 min-w-0 text-left"
                      aria-label={`Play ${item.track.title} by ${item.album.artistName}`}
                    >
                      <div className="relative w-9 h-9 rounded overflow-hidden shrink-0 border border-[#303030] bg-[#111111]">
                        <img
                          src={item.album.coverUrl}
                          alt={item.album.title}
                          className="w-full h-full object-cover"
                        />
                        {isCurrent && (
                          <span className="absolute inset-0 bg-black/55 flex items-center justify-center">
                            {isPlaying ? (
                              <Activity className="w-3.5 h-3.5 text-[#F28C45]" />
                            ) : (
                              <Play className="w-3.5 h-3.5 text-[#F28C45] fill-[#F28C45]" />
                            )}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-xs font-medium truncate ${
                            isCurrent ? 'text-[#F28C45]' : 'text-[#F5F1EA]'
                          }`}
                        >
                          {item.track.title}
                        </p>
                        <p className="text-[11px] text-[#A5A5A5] truncate">
                          {item.album.artistName} — {item.album.title}
                        </p>
                      </div>

                      <span className="text-[10px] font-mono text-[#777777] shrink-0">
                        {formatTime(item.track.duration)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        removeFromQueue(index);
                      }}
                      className="text-[#6B6B6B] hover:text-rose-400 p-1 rounded hover:bg-[#2A2A2A] transition-colors shrink-0"
                      aria-label={`Remove ${item.track.title} from queue`}
                      title="Remove from queue"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ElevenLabs Voice Narration Notification Strip */}
      {isVoicePlaying && voiceTranscript && (
        <div className="relative bg-gradient-to-r from-[#2A180E] via-[#1F1713] to-[#2A180E] border-b border-[#F28C45]/30 px-4 py-2 flex items-center justify-between text-xs">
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
            <div className="flex items-end gap-0.5 h-4" aria-hidden="true">
              <span className="w-1 bg-[#F28C45] h-2 animate-bounce rounded-full" />
              <span className="w-1 bg-[#F28C45] h-4 animate-bounce rounded-full delay-100" />
              <span className="w-1 bg-[#F28C45] h-3 animate-bounce rounded-full delay-200" />
              <span className="w-1 bg-[#F28C45] h-1 animate-bounce rounded-full delay-150" />
            </div>

            <button
              type="button"
              onClick={stopVoiceNarration}
              className="text-[#A5A5A5] hover:text-[#F5F1EA] p-1"
              title="Stop Narration"
              aria-label="Stop voice narration"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Subtle Voice Progress Line */}
          <div
            className="absolute bottom-0 left-0 h-[2px] bg-[#F28C45]/80 transition-all duration-150"
            style={{ width: `${Math.min(100, Math.max(0, voiceProgress))}%` }}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Player Row */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
        {/* Top/Left Row on Mobile: Album Info + Mobile Quick Controls */}
        <div className="flex items-center justify-between gap-2 sm:gap-3 min-w-0 sm:min-w-[210px] md:min-w-[240px] sm:max-w-xs">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            {currentAlbum && (
              <button
                type="button"
                onClick={handleAlbumNavigate}
                className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-lg overflow-hidden shrink-0 cursor-pointer border border-[#303030] group focus:outline-none focus:ring-2 focus:ring-[#F28C45]"
                title={`View ${currentAlbum.title}`}
                aria-label={`Open album ${currentAlbum.title}`}
              >
                <img
                  src={currentAlbum.coverUrl}
                  alt={currentAlbum.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              </button>
            )}

            <div className="overflow-hidden min-w-0 flex-1">
              {currentAlbum ? (
                <button
                  type="button"
                  onClick={handleAlbumNavigate}
                  className="block w-full text-left text-xs sm:text-sm font-semibold text-[#F5F1EA] hover:text-[#F28C45] transition-colors truncate focus:outline-none"
                  aria-label={`View album details for ${currentAlbum.title}`}
                >
                  {currentTrack?.title || currentAlbum.title}
                </button>
              ) : (
                <p className="text-xs sm:text-sm font-semibold text-[#F5F1EA] truncate">
                  {currentTrack?.title || 'No track selected'}
                </p>
              )}
              <p className="text-[11px] text-[#A5A5A5] truncate">
                {currentAlbum?.artistName || 'Needle Independent'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {currentAlbum && (
              <button
                type="button"
                onClick={() => toggleWishlist(currentAlbum.id)}
                className={`p-1.5 rounded-full transition-colors ${
                  wishlisted ? 'text-rose-400' : 'text-[#6B6B6B] hover:text-white'
                }`}
                title={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              >
                <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-rose-400' : ''}`} />
              </button>
            )}

            {/* Mobile-only Queue Toggle */}
            <button
              type="button"
              onClick={() => setIsQueueOpen(prev => !prev)}
              className={`sm:hidden relative p-1.5 rounded-lg transition-colors ${
                isQueueOpen
                  ? 'bg-[#F28C45]/15 text-[#F28C45]'
                  : 'text-[#A5A5A5] hover:text-[#F5F1EA]'
              }`}
              aria-label="Toggle playback queue"
              aria-expanded={isQueueOpen}
              title="Up Next Queue"
            >
              <ListMusic className="w-4 h-4" />
              {queue.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#F28C45] text-black text-[9px] font-mono font-bold flex items-center justify-center">
                  {queue.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Center: Playback Controls & Scrubber */}
        <div className="flex-1 max-w-xl flex flex-col items-center gap-1">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={prevTrack}
              className="text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors p-1"
              title="Previous Track"
              aria-label="Previous track"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              className="w-9 h-9 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-black flex items-center justify-center shadow-lg transition-transform active:scale-95"
              title={isLoadingAudio ? 'Loading audio' : isPlaying ? 'Pause' : 'Play'}
              aria-label={isLoadingAudio ? 'Loading audio' : isPlaying ? 'Pause' : 'Play'}
            >
              {isLoadingAudio ? (
                <Loader2 className="w-4 h-4 animate-spin text-black" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4 fill-black" />
              ) : (
                <Play className="w-4 h-4 fill-black translate-x-0.2" />
              )}
            </button>

            <button
              type="button"
              onClick={nextTrack}
              className="text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors p-1"
              title="Next Track"
              aria-label="Next track"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleLoop}
              className={`p-1 rounded transition-colors ${
                isLooping ? 'text-[#F28C45]' : 'text-[#6B6B6B] hover:text-[#A5A5A5]'
              }`}
              title={isLooping ? 'Loop enabled' : 'Loop disabled'}
              aria-label={isLooping ? 'Disable loop' : 'Enable loop'}
              aria-pressed={isLooping}
            >
              <Repeat className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Time Scrubber */}
          <div className="w-full flex items-center gap-2 text-[10px] font-mono text-[#A5A5A5]">
            <span className="w-8 text-right tabular-nums">{formatTime(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={Math.min(currentTime, duration || 100)}
              onChange={handleSeek}
              aria-label="Seek track position"
              className="flex-1 h-1 bg-[#282828] rounded-lg appearance-none cursor-pointer accent-[#F28C45]"
            />
            <span className="w-8 tabular-nums">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Right: Audio Status, Queue Drawer Toggle, and Volume */}
        <div className="hidden sm:flex items-center gap-2.5 md:gap-3 min-w-[140px] md:min-w-[230px] justify-end">
          {/* Audio Engine Status / Loading / Non-intrusive Error Indicator */}
          {isLoadingAudio ? (
            <span
              className="hidden lg:flex items-center gap-1.5 text-[9px] font-mono px-2 py-0.5 rounded bg-[#222222] text-[#F28C45] border border-[#F28C45]/30"
              role="status"
            >
              <Loader2 className="w-2.5 h-2.5 animate-spin" />
              <span>Buffering</span>
            </span>
          ) : audioError || isSynthFallback ? (
            <span
              className="hidden lg:flex items-center gap-1 text-[9px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20"
              title={audioError || 'Analog Synth fallback active'}
              role="status"
            >
              {isSynthFallback ? (
                <Activity className="w-2.5 h-2.5 shrink-0" />
              ) : (
                <AlertCircle className="w-2.5 h-2.5 shrink-0" />
              )}
              <span className="truncate max-w-[110px]">
                {isSynthFallback ? 'Analog Synth' : audioError}
              </span>
            </span>
          ) : (
            <span className="hidden lg:inline-flex text-[9px] font-mono px-2 py-0.5 rounded bg-[#222222] text-[#888888] border border-[#2E2E2E]">
              Lossless Preview
            </span>
          )}

          {/* Queue Toggle Button */}
          <button
            type="button"
            onClick={() => setIsQueueOpen(prev => !prev)}
            className={`relative p-1.5 rounded-lg border transition-colors flex items-center gap-1.5 text-xs ${
              isQueueOpen
                ? 'bg-[#F28C45]/15 text-[#F28C45] border-[#F28C45]/40'
                : 'bg-[#1C1C1C] text-[#A5A5A5] border-[#2C2C2C] hover:text-[#F5F1EA] hover:border-[#3A3A3A]'
            }`}
            title="Toggle Up Next queue"
            aria-label="Toggle playback queue"
            aria-expanded={isQueueOpen}
          >
            <ListMusic className="w-3.5 h-3.5" />
            {queue.length > 0 && (
              <span className="text-[10px] font-mono tabular-nums">{queue.length}</span>
            )}
          </button>

          {/* Volume Controls */}
          <div className="hidden md:flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              className="text-[#A5A5A5] hover:text-[#F5F1EA] p-1"
              title={isMuted ? 'Unmute' : 'Mute'}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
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
              aria-label="Volume"
              className="w-16 h-1 bg-[#282828] rounded-lg appearance-none cursor-pointer accent-[#F28C45]"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

const GlobalPlayerBarWithRouter: React.FC<GlobalPlayerBarProps> = ({ onOpenAlbum }) => {
  const navigate = useNavigate();
  return <GlobalPlayerBarContent onOpenAlbum={onOpenAlbum} navigate={navigate} />;
};

export const GlobalPlayerBar: React.FC<GlobalPlayerBarProps> = ({ onOpenAlbum }) => {
  const inRouter = useInRouterContext();
  if (inRouter) {
    return <GlobalPlayerBarWithRouter onOpenAlbum={onOpenAlbum} />;
  }
  return <GlobalPlayerBarContent onOpenAlbum={onOpenAlbum} navigate={null} />;
};
