import React, { useEffect, useRef, useState } from 'react';
import { Volume2, Play, Pause, Square, Loader2, RotateCcw } from 'lucide-react';
import { Mood } from '../types';

interface VoiceNarratorProps {
  title?: string;
  descriptionText: string;
  albumId?: string;
  mood?: Mood;
  voiceId?: string;
  className?: string;
}

// Module-level audio cache to avoid re-generating identical speech and wasting credits
const audioCache = new Map<string, { src: string; duration: number }>();

export const VoiceNarrator: React.FC<VoiceNarratorProps> = ({
  title = 'Listen to Description',
  descriptionText,
  albumId,
  mood,
  voiceId,
  className = '',
}) => {
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'paused' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const cacheKey = albumId ? `album:${albumId}` : `text:${descriptionText.slice(0, 80)}`;

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current = null;
      }
    };
  }, []);

  const handleFetchAndPlay = async () => {
    setErrorMessage(null);

    // 1. Check cache first to conserve ElevenLabs credits
    const cached = audioCache.get(cacheKey);
    if (cached) {
      playAudioSource(cached.src, cached.duration);
      return;
    }

    // 2. Fetch from secure server endpoint
    setStatus('loading');
    try {
      const res = await fetch('/api/voice/narrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: descriptionText,
          albumId,
          mood,
          voiceId,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson?.error || 'Failed to generate voice narration');
      }

      const json = await res.json();
      const data = json?.data;
      if (!data?.audioBase64) {
        throw new Error('Narration audio payload was empty');
      }

      const mimeType = data.audioContentType || 'audio/wav';
      const audioSrc = `data:${mimeType};base64,${data.audioBase64}`;
      const estDuration = data.durationEstimateSeconds || 15;

      // Save to cache
      audioCache.set(cacheKey, { src: audioSrc, duration: estDuration });

      playAudioSource(audioSrc, estDuration);
    } catch (err: any) {
      setStatus('error');
      setErrorMessage(err?.message || 'Could not load voice narration');
    }
  };

  const playAudioSource = (src: string, initialDuration: number) => {
    if (!audioRef.current) {
      const audio = new Audio(src);
      audioRef.current = audio;

      audio.addEventListener('timeupdate', () => {
        setCurrentTime(audio.currentTime);
      });

      audio.addEventListener('loadedmetadata', () => {
        if (!isNaN(audio.duration) && isFinite(audio.duration) && audio.duration > 0) {
          setDuration(audio.duration);
        }
      });

      audio.addEventListener('ended', () => {
        setStatus('idle');
        setCurrentTime(0);
      });

      audio.addEventListener('error', () => {
        setStatus('error');
        setErrorMessage('Playback error while streaming audio');
      });
    } else {
      audioRef.current.src = src;
    }

    setDuration(initialDuration);
    audioRef.current
      .play()
      .then(() => {
        setStatus('playing');
      })
      .catch((err) => {
        setStatus('error');
        setErrorMessage(err?.message || 'Playback blocked by browser policy');
      });
  };

  const handleTogglePlayPause = () => {
    if (!audioRef.current) return;

    if (status === 'playing') {
      audioRef.current.pause();
      setStatus('paused');
    } else if (status === 'paused') {
      audioRef.current
        .play()
        .then(() => setStatus('playing'))
        .catch(() => setStatus('error'));
    }
  };

  const handleStop = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setStatus('idle');
    setCurrentTime(0);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setCurrentTime(val);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div
      className={`p-3.5 rounded-xl bg-[#141414] border border-[#242424] text-xs space-y-2.5 ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-[#F28C45]/15 text-[#F28C45] flex items-center justify-center">
            <Volume2 className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="font-serif font-semibold text-[#F5F1EA]">{title}</span>
            <span className="text-[10px] font-mono text-[#A5A5A5] ml-2">ElevenLabs Voice</span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5">
          {status === 'idle' && (
            <button
              type="button"
              onClick={handleFetchAndPlay}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#222222] hover:bg-[#2A2A2A] text-[#F28C45] hover:text-[#FFA96B] font-mono text-xs border border-[#303030] transition-colors"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Listen</span>
            </button>
          )}

          {status === 'loading' && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1C1C] text-[#A5A5A5] font-mono text-xs">
              <Loader2 className="w-3 h-3 animate-spin text-[#F28C45]" />
              <span>Generating...</span>
            </div>
          )}

          {(status === 'playing' || status === 'paused') && (
            <>
              <button
                type="button"
                onClick={handleTogglePlayPause}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F28C45] hover:bg-[#E07B34] text-black font-mono text-xs font-semibold transition-colors"
                title={status === 'playing' ? 'Pause' : 'Resume'}
              >
                {status === 'playing' ? (
                  <>
                    <Pause className="w-3 h-3 fill-current" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3 fill-current" />
                    <span>Resume</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleStop}
                className="p-1.5 rounded-lg bg-[#222222] hover:bg-[#2A2A2A] text-[#A5A5A5] hover:text-white border border-[#303030] transition-colors"
                title="Stop narration"
              >
                <Square className="w-3 h-3 fill-current" />
              </button>
            </>
          )}

          {status === 'error' && (
            <button
              type="button"
              onClick={handleFetchAndPlay}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-950/40 text-rose-300 hover:bg-rose-900/60 font-mono text-xs border border-rose-800/40 transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          )}
        </div>
      </div>

      {/* Progress & Duration Scrubber (active during play/pause) */}
      {(status === 'playing' || status === 'paused') && (
        <div className="space-y-1 pt-1">
          <input
            type="range"
            min={0}
            max={duration || 10}
            step={0.1}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-1 bg-[#2C2C2C] rounded-lg appearance-none cursor-pointer accent-[#F28C45]"
          />
          <div className="flex items-center justify-between text-[10px] font-mono text-[#6B6B6B]">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      )}

      {status === 'error' && errorMessage && (
        <div className="text-[11px] font-mono text-rose-400 bg-rose-950/20 px-2 py-1 rounded border border-rose-900/30">
          {errorMessage}
        </div>
      )}
    </div>
  );
};
