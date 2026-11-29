import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Album, Track } from '../types';
import { synthEngine } from '../services/synthAudio';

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
  
  // Voice narration player state
  isVoicePlaying: boolean;
  voiceTranscript: string | null;
  voiceProgress: number; // 0 - 100
  
  // Actions
  playTrack: (album: Album, track: Track) => void;
  pauseTrack: () => void;
  resumeTrack: () => void;
  togglePlay: () => void;
  seek: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleLoop: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  
  // Voice narration actions
  playVoiceNarration: (audioUrlOrBase64: string | undefined, transcript: string, durationSeconds?: number) => void;
  stopVoiceNarration: () => void;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentAlbum, setCurrentAlbum] = useState<Album | null>(null);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(180);
  const [volume, setVolumeState] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [isSynthFallback, setIsSynthFallback] = useState(false);

  // Voice narration state
  const [isVoicePlaying, setIsVoicePlaying] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const [voiceProgress, setVoiceProgress] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const synthTimerRef = useRef<number | null>(null);
  const voiceTimerRef = useRef<number | null>(null);

  // Initialize audio element
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audioRef.current = audio;

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      if (audio.duration && !isNaN(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    const onEnded = () => {
      if (isLooping) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      } else {
        nextTrack();
      }
    };

    const onError = () => {
      console.warn('Audio URL playback error, engaging Web Audio synth fallback...');
      setIsSynthFallback(true);
      if (currentAlbum) {
        synthEngine.start(currentAlbum.moods[0] || 'Dreamy', volume);
      }
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      synthEngine.stop();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, [isLooping, volume]);

  // Handle synth progress simulation when fallback is active
  useEffect(() => {
    if (isSynthFallback && isPlaying) {
      synthTimerRef.current = window.setInterval(() => {
        setCurrentTime(t => {
          if (t >= duration) {
            return isLooping ? 0 : t;
          }
          return t + 1;
        });
      }, 1000);
    } else {
      if (synthTimerRef.current) {
        clearInterval(synthTimerRef.current);
        synthTimerRef.current = null;
      }
    }
    return () => {
      if (synthTimerRef.current) clearInterval(synthTimerRef.current);
    };
  }, [isSynthFallback, isPlaying, duration, isLooping]);

  const playTrack = (album: Album, track: Track) => {
    setCurrentAlbum(album);
    setCurrentTrack(track);
    setDuration(track.duration || 210);
    setCurrentTime(0);
    setIsSynthFallback(false);
    synthEngine.stop();

    if (audioRef.current) {
      audioRef.current.src = track.audioUrl || track.previewUrl || '';
      audioRef.current.volume = isMuted ? 0 : volume;
      audioRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          // If browser blocks audio or link 404s, activate Web Audio synth engine
          setIsSynthFallback(true);
          setIsPlaying(true);
          synthEngine.start(album.moods[0] || 'Dreamy', isMuted ? 0 : volume);
        });
    }
  };

  const pauseTrack = () => {
    setIsPlaying(false);
    if (audioRef.current) audioRef.current.pause();
    synthEngine.stop();
  };

  const resumeTrack = () => {
    if (!currentTrack && currentAlbum && currentAlbum.tracks.length > 0) {
      playTrack(currentAlbum, currentAlbum.tracks[0]);
      return;
    }
    if (isSynthFallback && currentAlbum) {
      setIsPlaying(true);
      synthEngine.start(currentAlbum.moods[0] || 'Dreamy', isMuted ? 0 : volume);
      return;
    }
    if (audioRef.current && currentTrack) {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          setIsSynthFallback(true);
          setIsPlaying(true);
          if (currentAlbum) synthEngine.start(currentAlbum.moods[0] || 'Dreamy', isMuted ? 0 : volume);
        });
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
      pauseTrack();
    } else {
      resumeTrack();
    }
  };

  const seek = (seconds: number) => {
    setCurrentTime(seconds);
    if (audioRef.current && !isSynthFallback) {
      audioRef.current.currentTime = seconds;
    }
  };

  const setVolume = (vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : clamped;
    }
    synthEngine.setVolume(isMuted ? 0 : clamped);
  };

  const toggleMute = () => {
    setIsMuted(prev => {
      const next = !prev;
      if (audioRef.current) {
        audioRef.current.volume = next ? 0 : volume;
      }
      synthEngine.setVolume(next ? 0 : volume);
      return next;
    });
  };

  const toggleLoop = () => {
    setIsLooping(prev => !prev);
  };

  const nextTrack = () => {
    if (!currentAlbum || !currentTrack) return;
    const tracks = currentAlbum.tracks;
    const currentIndex = tracks.findIndex(t => t.id === currentTrack.id);
    if (currentIndex >= 0 && currentIndex < tracks.length - 1) {
      playTrack(currentAlbum, tracks[currentIndex + 1]);
    } else if (isLooping && tracks.length > 0) {
      playTrack(currentAlbum, tracks[0]);
    } else {
      pauseTrack();
    }
  };

  const prevTrack = () => {
    if (!currentAlbum || !currentTrack) return;
    if (currentTime > 3) {
      seek(0);
      return;
    }
    const tracks = currentAlbum.tracks;
    const currentIndex = tracks.findIndex(t => t.id === currentTrack.id);
    if (currentIndex > 0) {
      playTrack(currentAlbum, tracks[currentIndex - 1]);
    } else {
      seek(0);
    }
  };

  // Voice Narration
  const playVoiceNarration = (
    audioUrlOrBase64: string | undefined,
    transcript: string,
    durationSeconds = 12
  ) => {
    stopVoiceNarration();
    // Temporarily pause main music during voice critique
    if (isPlaying) {
      pauseTrack();
    }

    setVoiceTranscript(transcript);
    setIsVoicePlaying(true);
    setVoiceProgress(0);

    // If audio is provided (base64 or URL)
    if (audioUrlOrBase64 && audioUrlOrBase64.length > 20) {
      const src = audioUrlOrBase64.startsWith('data:') || audioUrlOrBase64.startsWith('http')
        ? audioUrlOrBase64
        : `data:audio/mp3;base64,${audioUrlOrBase64}`;

      const vAudio = new Audio(src);
      voiceAudioRef.current = vAudio;
      vAudio.volume = volume;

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
      // Use Web Speech API or simulated ticker
      simulateSpeech(transcript, durationSeconds);
    }
  };

  const simulateSpeech = (text: string, durationSec: number) => {
    if ('speechSynthesis' in window) {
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

    // Progress bar ticker
    const intervalTime = 100;
    const totalSteps = (durationSec * 1000) / intervalTime;
    let step = 0;

    voiceTimerRef.current = window.setInterval(() => {
      step++;
      const p = Math.min(100, (step / totalSteps) * 100);
      setVoiceProgress(p);
      if (step >= totalSteps) {
        stopVoiceNarration();
      }
    }, intervalTime);
  };

  const stopVoiceNarration = () => {
    setIsVoicePlaying(false);
    setVoiceProgress(0);
    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause();
      voiceAudioRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (voiceTimerRef.current) {
      clearInterval(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
  };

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
        isVoicePlaying,
        voiceTranscript,
        voiceProgress,
        playTrack,
        pauseTrack,
        resumeTrack,
        togglePlay,
        seek,
        setVolume,
        toggleMute,
        toggleLoop,
        nextTrack,
        prevTrack,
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
