import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Album, ListeningHistoryEntry, Track } from '../types';
import { synthEngine } from '../services/synthAudio';

export interface QueueItem {
  album: Album;
  track: Track;
}

interface PlayerContextType {
  currentAlbum: Album | null;
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isLooping: boolean;
  isSynthFallback: boolean;
  isLoadingAudio: boolean;
  audioError: string | null;
  queue: QueueItem[];
  currentQueueIndex: number;

  // Voice narration player state
  isVoicePlaying: boolean;
  voiceTranscript: string | null;
  voiceProgress: number; // 0 - 100

  // Actions
  playTrack: (album: Album, track: Track) => void;
  playQueueItem: (index: number) => void;
  pauseTrack: () => void;
  resumeTrack: () => void;
  togglePlay: () => void;
  seek: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleLoop: () => void;
  nextTrack: () => void;
  prevTrack: () => void;

  // Queue actions
  addToQueue: (album: Album, track: Track) => void;
  addAlbumToQueue: (album: Album) => void;
  playNextInQueue: (album: Album, track: Track) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
  playAlbum: (album: Album, startIndex?: number) => void;

  // Voice narration actions
  playVoiceNarration: (audioUrlOrBase64: string | undefined, transcript: string, durationSeconds?: number) => void;
  stopVoiceNarration: () => void;
}

interface PlayerProviderProps {
  children: React.ReactNode;
  getAccessToken?: () => string | null | undefined;
}

const RECENTLY_VIEWED_KEY = 'needle_recently_viewed';
const LISTENING_HISTORY_KEY = 'needle_listening_history';
const MAX_RECENTLY_VIEWED = 20;
const MAX_HISTORY_ENTRIES = 50;

function getStoredAuthToken(): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;

    const directKeys = ['needle_session_token', 'needle_access_token', 'access_token'];
    for (const key of directKeys) {
      const value = window.localStorage.getItem(key);
      if (value && value.trim().length > 0) {
        return value.trim();
      }
    }

    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith('sb-') && key.endsWith('-auth-token')) {
        const raw = window.localStorage.getItem(key);
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw) as {
            access_token?: string;
            currentSession?: { access_token?: string };
          };
          const token = parsed?.access_token || parsed?.currentSession?.access_token;
          if (token) return token;
        } catch {
          // Ignore malformed storage entry
        }
      }
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function persistLocalListeningHistory(album: Album, track: Track): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const nowIso = new Date().toISOString();

    // Update listening history log
    const rawHistory = window.localStorage.getItem(LISTENING_HISTORY_KEY);
    const parsedHistory: ListeningHistoryEntry[] = rawHistory ? JSON.parse(rawHistory) : [];
    const safeHistory = Array.isArray(parsedHistory) ? parsedHistory : [];
    const newEntry: ListeningHistoryEntry = {
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId: 'local',
      albumId: album.id,
      trackId: track.id,
      album,
      playedAt: nowIso,
    };
    const updatedHistory = [newEntry, ...safeHistory].slice(0, MAX_HISTORY_ENTRIES);
    window.localStorage.setItem(LISTENING_HISTORY_KEY, JSON.stringify(updatedHistory));

    // Update deduplicated recently viewed/played albums
    const rawRecent = window.localStorage.getItem(RECENTLY_VIEWED_KEY);
    const parsedRecent: unknown[] = rawRecent ? JSON.parse(rawRecent) : [];
    const safeRecent = Array.isArray(parsedRecent) ? parsedRecent : [];
    const filteredRecent = safeRecent.filter(item => {
      if (typeof item === 'string') return item !== album.id;
      if (item && typeof item === 'object' && 'id' in item) {
        return (item as { id?: string }).id !== album.id;
      }
      return true;
    });
    const updatedRecent = [album, ...filteredRecent].slice(0, MAX_RECENTLY_VIEWED);
    window.localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(updatedRecent));

    window.dispatchEvent(
      new CustomEvent('needle:history-updated', {
        detail: { album, track, playedAt: nowIso },
      })
    );
  } catch {
    // Ignore localStorage quota or serialization errors
  }
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export const PlayerProvider: React.FC<PlayerProviderProps> = ({ children, getAccessToken }) => {
  const [currentAlbum, setCurrentAlbum] = useState<Album | null>(null);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(180);
  const [volume, setVolumeState] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [isSynthFallback, setIsSynthFallback] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [currentQueueIndex, setCurrentQueueIndex] = useState(-1);

  // Voice narration state
  const [isVoicePlaying, setIsVoicePlaying] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const [voiceProgress, setVoiceProgress] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const synthTimerRef = useRef<number | null>(null);
  const voiceTimerRef = useRef<number | null>(null);

  // Fresh state refs to avoid stale closures in audio event listeners & timers
  const currentAlbumRef = useRef<Album | null>(null);
  const currentTrackRef = useRef<Track | null>(null);
  const isPlayingRef = useRef(false);
  const currentTimeRef = useRef(0);
  const durationRef = useRef(180);
  const volumeRef = useRef(0.8);
  const isMutedRef = useRef(false);
  const isLoopingRef = useRef(false);
  const isSynthFallbackRef = useRef(false);
  const queueRef = useRef<QueueItem[]>([]);
  const currentQueueIndexRef = useRef(-1);
  const playRequestIdRef = useRef(0);
  const getAccessTokenRef = useRef(getAccessToken);
  const nextTrackRef = useRef<() => void>(() => {});

  useEffect(() => {
    getAccessTokenRef.current = getAccessToken;
  }, [getAccessToken]);

  const recordListeningHistory = useCallback((album: Album, track: Track) => {
    persistLocalListeningHistory(album, track);

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const token = getAccessTokenRef.current?.() || getStoredAuthToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    fetch('/api/social/history', {
      method: 'POST',
      headers,
      body: JSON.stringify({ albumId: album.id, trackId: track.id }),
    }).catch(() => {
      // Fire-and-forget: ignore network errors cleanly
    });
  }, []);

  const activateSynthFallback = useCallback((album: Album | null, reason?: string) => {
    setIsLoadingAudio(false);
    setIsSynthFallback(true);
    isSynthFallbackRef.current = true;
    setIsPlaying(true);
    isPlayingRef.current = true;
    setAudioError(reason || 'Stream unavailable — Analog Synth active');

    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (album) {
      synthEngine.start(album.moods[0] || 'Dreamy', isMutedRef.current ? 0 : volumeRef.current);
    }
  }, []);

  const resolveCurrentQueueIndex = useCallback((): number => {
    const q = queueRef.current;
    const idx = currentQueueIndexRef.current;
    const track = currentTrackRef.current;
    const album = currentAlbumRef.current;
    if (!track || !album || q.length === 0) return -1;
    if (idx >= 0 && idx < q.length && q[idx].track.id === track.id && q[idx].album.id === album.id) {
      return idx;
    }
    return q.findIndex(item => item.track.id === track.id && item.album.id === album.id);
  }, []);

  const startPlayback = useCallback(
    (album: Album, track: Track, queueIdx: number) => {
      const reqId = ++playRequestIdRef.current;

      currentAlbumRef.current = album;
      currentTrackRef.current = track;
      currentQueueIndexRef.current = queueIdx;
      const trackDuration = track.duration || 210;
      durationRef.current = trackDuration;
      currentTimeRef.current = 0;
      isSynthFallbackRef.current = false;

      setCurrentAlbum(album);
      setCurrentTrack(track);
      setCurrentQueueIndex(queueIdx);
      setDuration(trackDuration);
      setCurrentTime(0);
      setIsSynthFallback(false);
      setAudioError(null);
      synthEngine.stop();

      recordListeningHistory(album, track);

      const src = track.audioUrl || track.previewUrl || '';
      if (!src) {
        activateSynthFallback(album, 'No external stream URL — Analog Synth active');
        return;
      }

      const audio = audioRef.current;
      if (!audio) {
        activateSynthFallback(album);
        return;
      }

      setIsLoadingAudio(true);
      audio.src = src;
      audio.volume = isMutedRef.current ? 0 : volumeRef.current;
      audio
        .play()
        .then(() => {
          if (playRequestIdRef.current !== reqId) return;
          setIsLoadingAudio(false);
          setIsPlaying(true);
          isPlayingRef.current = true;
          setAudioError(null);
        })
        .catch((err: unknown) => {
          if (playRequestIdRef.current !== reqId) return;
          if (err instanceof DOMException && err.name === 'AbortError') return;
          activateSynthFallback(album, 'Audio stream unavailable — Analog Synth active');
        });
    },
    [activateSynthFallback, recordListeningHistory]
  );

  const pauseTrack = useCallback(() => {
    playRequestIdRef.current += 1;
    isPlayingRef.current = false;
    setIsPlaying(false);
    setIsLoadingAudio(false);
    if (audioRef.current) {
      audioRef.current.pause();
    }
    synthEngine.stop();
  }, []);

  const playTrack = useCallback(
    (album: Album, track: Track) => {
      const q = queueRef.current;
      const activeIdx = resolveCurrentQueueIndex();
      if (
        activeIdx >= 0 &&
        q[activeIdx]?.album.id === album.id &&
        q[activeIdx]?.track.id === track.id
      ) {
        startPlayback(album, track, activeIdx);
        return;
      }

      const existingIdx = q.findIndex(
        item => item.album.id === album.id && item.track.id === track.id
      );
      if (existingIdx >= 0) {
        startPlayback(album, track, existingIdx);
        return;
      }

      const newQueue: QueueItem[] =
        album.tracks && album.tracks.length > 0
          ? album.tracks.map(t => ({ album, track: t }))
          : [{ album, track }];

      let idx = newQueue.findIndex(item => item.track.id === track.id);
      if (idx === -1) {
        newQueue.unshift({ album, track });
        idx = 0;
      }

      queueRef.current = newQueue;
      setQueue(newQueue);
      startPlayback(album, track, idx);
    },
    [resolveCurrentQueueIndex, startPlayback]
  );

  const playQueueItem = useCallback(
    (index: number) => {
      const item = queueRef.current[index];
      if (!item) return;
      startPlayback(item.album, item.track, index);
    },
    [startPlayback]
  );

  const playAlbum = useCallback(
    (album: Album, startIndex = 0) => {
      if (!album.tracks || album.tracks.length === 0) return;
      const safeIndex = Math.max(0, Math.min(startIndex, album.tracks.length - 1));
      const newQueue: QueueItem[] = album.tracks.map(track => ({ album, track }));
      queueRef.current = newQueue;
      setQueue(newQueue);
      startPlayback(album, album.tracks[safeIndex], safeIndex);
    },
    [startPlayback]
  );

  const addToQueue = useCallback((album: Album, track: Track) => {
    const nextQueue = [...queueRef.current, { album, track }];
    queueRef.current = nextQueue;
    setQueue(nextQueue);
  }, []);

  const addAlbumToQueue = useCallback((album: Album) => {
    if (!album.tracks || album.tracks.length === 0) return;
    const additions: QueueItem[] = album.tracks.map(track => ({ album, track }));
    const nextQueue = [...queueRef.current, ...additions];
    queueRef.current = nextQueue;
    setQueue(nextQueue);
  }, []);

  const playNextInQueue = useCallback(
    (album: Album, track: Track) => {
      const currIdx = resolveCurrentQueueIndex();
      const insertAt = currIdx >= 0 ? currIdx + 1 : 0;
      const nextQueue = [...queueRef.current];
      nextQueue.splice(insertAt, 0, { album, track });
      queueRef.current = nextQueue;
      setQueue(nextQueue);
    },
    [resolveCurrentQueueIndex]
  );

  const removeFromQueue = useCallback(
    (index: number) => {
      const q = queueRef.current;
      if (index < 0 || index >= q.length) return;
      const currIdx = resolveCurrentQueueIndex();
      const nextQueue = q.filter((_, i) => i !== index);
      queueRef.current = nextQueue;
      setQueue(nextQueue);

      if (currIdx === index) {
        currentQueueIndexRef.current = -1;
        setCurrentQueueIndex(-1);
      } else if (currIdx > index) {
        const adjusted = currIdx - 1;
        currentQueueIndexRef.current = adjusted;
        setCurrentQueueIndex(adjusted);
      }
    },
    [resolveCurrentQueueIndex]
  );

  const clearQueue = useCallback(() => {
    queueRef.current = [];
    currentQueueIndexRef.current = -1;
    setQueue([]);
    setCurrentQueueIndex(-1);
  }, []);

  const resumeTrack = useCallback(() => {
    const track = currentTrackRef.current;
    const album = currentAlbumRef.current;

    if (!track) {
      if (queueRef.current.length > 0) {
        playQueueItem(0);
      } else if (album && album.tracks.length > 0) {
        playAlbum(album, 0);
      }
      return;
    }

    if (isSynthFallbackRef.current && album) {
      isPlayingRef.current = true;
      setIsPlaying(true);
      synthEngine.start(album.moods[0] || 'Dreamy', isMutedRef.current ? 0 : volumeRef.current);
      return;
    }

    const audio = audioRef.current;
    if (audio && track) {
      const reqId = ++playRequestIdRef.current;
      setIsLoadingAudio(true);
      audio
        .play()
        .then(() => {
          if (playRequestIdRef.current !== reqId) return;
          setIsLoadingAudio(false);
          isPlayingRef.current = true;
          setIsPlaying(true);
          setAudioError(null);
        })
        .catch((err: unknown) => {
          if (playRequestIdRef.current !== reqId) return;
          if (err instanceof DOMException && err.name === 'AbortError') return;
          activateSynthFallback(album, 'Audio stream unavailable — Analog Synth active');
        });
    }
  }, [activateSynthFallback, playAlbum, playQueueItem]);

  const togglePlay = useCallback(() => {
    if (isPlayingRef.current) {
      pauseTrack();
    } else {
      resumeTrack();
    }
  }, [pauseTrack, resumeTrack]);

  const seek = useCallback((seconds: number) => {
    const maxDur = durationRef.current > 0 ? durationRef.current : seconds;
    const clamped = Math.max(0, Math.min(seconds, maxDur));
    currentTimeRef.current = clamped;
    setCurrentTime(clamped);
    if (audioRef.current && !isSynthFallbackRef.current) {
      audioRef.current.currentTime = clamped;
    }
  }, []);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    volumeRef.current = clamped;
    setVolumeState(clamped);
    const effective = isMutedRef.current ? 0 : clamped;
    if (audioRef.current) {
      audioRef.current.volume = effective;
    }
    synthEngine.setVolume(effective);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted(prev => {
      const next = !prev;
      isMutedRef.current = next;
      const effective = next ? 0 : volumeRef.current;
      if (audioRef.current) {
        audioRef.current.volume = effective;
      }
      synthEngine.setVolume(effective);
      return next;
    });
  }, []);

  const toggleLoop = useCallback(() => {
    setIsLooping(prev => {
      const next = !prev;
      isLoopingRef.current = next;
      return next;
    });
  }, []);

  const nextTrack = useCallback(() => {
    const q = queueRef.current;
    const activeIdx = resolveCurrentQueueIndex();

    if (q.length > 0) {
      if (activeIdx >= 0 && activeIdx < q.length - 1) {
        const nextItem = q[activeIdx + 1];
        startPlayback(nextItem.album, nextItem.track, activeIdx + 1);
      } else if (activeIdx === -1) {
        const firstItem = q[0];
        startPlayback(firstItem.album, firstItem.track, 0);
      } else if (isLoopingRef.current) {
        const firstItem = q[0];
        startPlayback(firstItem.album, firstItem.track, 0);
      } else {
        pauseTrack();
      }
      return;
    }

    const album = currentAlbumRef.current;
    const track = currentTrackRef.current;
    if (!album || !track) return;

    const tracks = album.tracks;
    const currentIndex = tracks.findIndex(t => t.id === track.id);
    if (currentIndex >= 0 && currentIndex < tracks.length - 1) {
      startPlayback(album, tracks[currentIndex + 1], -1);
    } else if (isLoopingRef.current && tracks.length > 0) {
      startPlayback(album, tracks[0], -1);
    } else {
      pauseTrack();
    }
  }, [pauseTrack, resolveCurrentQueueIndex, startPlayback]);

  useEffect(() => {
    nextTrackRef.current = nextTrack;
  }, [nextTrack]);

  const prevTrack = useCallback(() => {
    const album = currentAlbumRef.current;
    const track = currentTrackRef.current;
    if (!album || !track) return;

    if (currentTimeRef.current > 3) {
      seek(0);
      return;
    }

    const q = queueRef.current;
    const activeIdx = resolveCurrentQueueIndex();
    if (q.length > 0) {
      if (activeIdx > 0) {
        const prevItem = q[activeIdx - 1];
        startPlayback(prevItem.album, prevItem.track, activeIdx - 1);
      } else {
        seek(0);
      }
      return;
    }

    const tracks = album.tracks;
    const currentIndex = tracks.findIndex(t => t.id === track.id);
    if (currentIndex > 0) {
      startPlayback(album, tracks[currentIndex - 1], -1);
    } else {
      seek(0);
    }
  }, [resolveCurrentQueueIndex, seek, startPlayback]);

  // Initialize audio element once on mount; read latest state through refs
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audioRef.current = audio;

    const onTimeUpdate = () => {
      if (isSynthFallbackRef.current) return;
      currentTimeRef.current = audio.currentTime;
      setCurrentTime(audio.currentTime);
      if (audio.duration && !isNaN(audio.duration) && isFinite(audio.duration)) {
        durationRef.current = audio.duration;
        setDuration(audio.duration);
      }
    };

    const onWaiting = () => {
      if (!isSynthFallbackRef.current && audio.src) {
        setIsLoadingAudio(true);
      }
    };

    const onCanPlay = () => {
      setIsLoadingAudio(false);
    };

    const onPlaying = () => {
      setIsLoadingAudio(false);
      isPlayingRef.current = true;
      setIsPlaying(true);
      setAudioError(null);
    };

    const onEnded = () => {
      if (isSynthFallbackRef.current) return;
      if (isLoopingRef.current) {
        audio.currentTime = 0;
        currentTimeRef.current = 0;
        setCurrentTime(0);
        audio.play().catch(() => {});
      } else {
        nextTrackRef.current();
      }
    };

    const onError = () => {
      if (!audio.src || isSynthFallbackRef.current) return;
      if (
        typeof MediaError !== 'undefined' &&
        audio.error?.code === MediaError.MEDIA_ERR_ABORTED
      ) {
        return;
      }
      console.warn('Audio URL playback error, engaging Web Audio synth fallback...');
      activateSynthFallback(
        currentAlbumRef.current,
        'Audio stream unavailable — Analog Synth active'
      );
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      audio.removeAttribute('src');
      synthEngine.stop();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, [activateSynthFallback]);

  // Handle synth progress simulation when fallback is active
  useEffect(() => {
    if (isSynthFallback && isPlaying) {
      synthTimerRef.current = window.setInterval(() => {
        const nextTime = currentTimeRef.current + 1;
        if (nextTime >= durationRef.current) {
          if (isLoopingRef.current) {
            currentTimeRef.current = 0;
            setCurrentTime(0);
          } else {
            nextTrackRef.current();
          }
        } else {
          currentTimeRef.current = nextTime;
          setCurrentTime(nextTime);
        }
      }, 1000);
    } else if (synthTimerRef.current) {
      clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }

    return () => {
      if (synthTimerRef.current) {
        clearInterval(synthTimerRef.current);
        synthTimerRef.current = null;
      }
    };
  }, [isSynthFallback, isPlaying]);

  const stopVoiceNarration = useCallback(() => {
    setIsVoicePlaying(false);
    setVoiceProgress(0);
    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause();
      voiceAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (voiceTimerRef.current) {
      clearInterval(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
  }, []);

  const simulateSpeech = useCallback(
    (text: string, durationSec: number) => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.95;
        utterance.pitch = 1.0;

        utterance.onend = () => {
          stopVoiceNarration();
        };
        utterance.onerror = () => {
          stopVoiceNarration();
        };

        window.speechSynthesis.speak(utterance);
      }

      const intervalTime = 100;
      const totalSteps = Math.max(1, (durationSec * 1000) / intervalTime);
      let step = 0;

      voiceTimerRef.current = window.setInterval(() => {
        step += 1;
        const p = Math.min(100, (step / totalSteps) * 100);
        setVoiceProgress(p);
        if (step >= totalSteps) {
          stopVoiceNarration();
        }
      }, intervalTime);
    },
    [stopVoiceNarration]
  );

  // Voice Narration
  const playVoiceNarration = useCallback(
    (audioUrlOrBase64: string | undefined, transcript: string, durationSeconds = 12) => {
      stopVoiceNarration();
      if (isPlayingRef.current) {
        pauseTrack();
      }

      setVoiceTranscript(transcript);
      setIsVoicePlaying(true);
      setVoiceProgress(0);

      if (audioUrlOrBase64 && audioUrlOrBase64.length > 20) {
        const src =
          audioUrlOrBase64.startsWith('data:') || audioUrlOrBase64.startsWith('http')
            ? audioUrlOrBase64
            : `data:audio/mp3;base64,${audioUrlOrBase64}`;

        const vAudio = new Audio(src);
        voiceAudioRef.current = vAudio;
        vAudio.volume = isMutedRef.current ? 0 : volumeRef.current;

        vAudio.ontimeupdate = () => {
          if (vAudio.duration) {
            setVoiceProgress((vAudio.currentTime / vAudio.duration) * 100);
          }
        };

        vAudio.onended = () => {
          stopVoiceNarration();
        };

        vAudio.onerror = () => {
          console.warn('Voice audio error, engaging Web Speech fallback');
          simulateSpeech(transcript, durationSeconds);
        };

        vAudio.play().catch(() => {
          simulateSpeech(transcript, durationSeconds);
        });
      } else {
        simulateSpeech(transcript, durationSeconds);
      }
    },
    [pauseTrack, simulateSpeech, stopVoiceNarration]
  );

  useEffect(() => {
    return () => {
      stopVoiceNarration();
    };
  }, [stopVoiceNarration]);

  return (
    <PlayerContext.Provider
      value={{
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
        playTrack,
        playQueueItem,
        pauseTrack,
        resumeTrack,
        togglePlay,
        seek,
        setVolume,
        toggleMute,
        toggleLoop,
        nextTrack,
        prevTrack,
        addToQueue,
        addAlbumToQueue,
        playNextInQueue,
        removeFromQueue,
        clearQueue,
        playAlbum,
        playVoiceNarration,
        stopVoiceNarration,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => {
  const context = useContext(PlayerContext);
  if (!context) throw new Error('usePlayer must be used within PlayerProvider');
  return context;
};
