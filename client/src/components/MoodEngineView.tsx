import React, { useState } from 'react';
import {
  Sparkles,
  Play,
  Pause,
  Mic,
  Volume2,
  Disc,
  ArrowRight,
  RotateCcw,
  Sliders,
  CheckCircle2,
  Workflow,
  Radio,
  Clock,
} from 'lucide-react';
import { Genre, Mood, DiscoveryResult, WorkflowDiscoverResponse } from '../types';
import { useStore } from '../context/StoreContext';
import { usePlayer } from '../context/PlayerContext';
import { api } from '../services/api';
import { MoodIcon, AudioWaveformVisualizer } from '../design/icons';
import { MoodKey } from '../design/tokens';

const MOODS: Array<{ id: Mood; label: string; desc: string }> = [
  { id: 'Dreamy', label: 'Dreamy', desc: 'Shoegaze, ethereal reverb, lush synths' },
  { id: 'Energetic', label: 'Energetic', desc: 'Driving beats, angular riffs, kinetic pace' },
  { id: 'Calm', label: 'Calm', desc: 'Subtle drones, acoustic fingerpicking, quiet space' },
  { id: 'Melancholic', label: 'Melancholic', desc: 'Minor keys, late-night hard-bop, somber poetry' },
  { id: 'Focused', label: 'Focused', desc: 'Dusty lofi tape, rhythmic precision, study pulse' },
  { id: 'Atmospheric', label: 'Atmospheric', desc: 'Granular textures, field recordings, cinematic depth' },
];

const GENRES: Genre[] = [
  'Ambient',
  'Indie Rock',
  'Electronic',
  'Jazz',
  'Lo-fi',
  'Alternative',
  'Folk',
  'Experimental',
];

export const MoodEngineView: React.FC = () => {
  const { openAlbumDetail, openCheckout } = useStore();
  const {
    playTrack,
    currentTrack,
    isPlaying,
    togglePlay,
    playVoiceNarration,
    stopVoiceNarration,
    isVoicePlaying,
    voiceTranscript,
  } = usePlayer();

  const [selectedMood, setSelectedMood] = useState<Mood>('Dreamy');
  const [selectedGenre, setSelectedGenre] = useState<Genre | undefined>(undefined);
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [results, setResults] = useState<DiscoveryResult[] | null>(null);
  const [workflowData, setWorkflowData] = useState<WorkflowDiscoverResponse | null>(null);
  const [activeWorkflowStage, setActiveWorkflowStage] = useState<number>(0);
  const [isVoiceLoading, setIsVoiceLoading] = useState(false);

  const handleRunDiscovery = async () => {
    setIsDiscovering(true);
    setResults(null);
    setWorkflowData(null);
    setActiveWorkflowStage(0);

    // Staged animation simulating the Render discovery workflow pipeline
    const timer1 = setTimeout(() => setActiveWorkflowStage(1), 300);
    const timer2 = setTimeout(() => setActiveWorkflowStage(2), 700);

    try {
      // Execute Render Workflow Discovery API endpoint
      const wfRes = await api.triggerWorkflowDiscovery({
        mood: selectedMood,
        genre: selectedGenre,
      });

      clearTimeout(timer1);
      clearTimeout(timer2);
      setActiveWorkflowStage(3);

      setWorkflowData(wfRes);
      setResults([wfRes.primaryRecommendation, ...wfRes.runnerUpRecommendations]);
    } catch {
      // Fallback to direct discover
      const disc = await api.discoverByMood({
        mood: selectedMood,
        genre: selectedGenre,
      });
      setResults(disc);
    } finally {
      setIsDiscovering(false);
    }
  };

  const primaryResult = results ? results[0] : null;
  const runnerUps = results ? results.slice(1, 4) : [];

  const handlePlayRecommendedTrack = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!primaryResult) return;
    const isThisTrackPlaying = isPlaying && currentTrack?.id === primaryResult.recommendedTrack.id;
    if (isThisTrackPlaying) {
      togglePlay();
    } else {
      playTrack(primaryResult.album, primaryResult.recommendedTrack);
    }
  };

  const handleHearWhyFits = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!primaryResult) return;

    if (isVoicePlaying) {
      stopVoiceNarration();
      return;
    }

    setIsVoiceLoading(true);
    try {
      const voiceRes = await api.narrateAlbum({
        albumId: primaryResult.album.id,
        mood: selectedMood,
        text: `For your ${selectedMood.toLowerCase()} mood, here is why "${primaryResult.album.title}" by ${primaryResult.album.artistName} is our top recommendation. ${primaryResult.explanation} As our needle curator noted: ${primaryResult.album.editorialNote}`,
      });

      playVoiceNarration(
        voiceRes.audioBase64,
        voiceRes.narrationText,
        voiceRes.durationEstimateSeconds || 14
      );
    } catch {
      playVoiceNarration(
        undefined,
        primaryResult.explanation,
        12
      );
    } finally {
      setIsVoiceLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      
      {/* Editorial Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F28C45]/15 border border-[#F28C45]/30 text-[#F28C45] text-xs font-mono uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          <span>The ONE Beat Point</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#F5F1EA]">
          Discover by Mood Engine
        </h1>
        <p className="text-sm sm:text-base text-[#A5A5A5] leading-relaxed">
          Select an atmospheric state and let Needle’s Render Workflow pipeline match harmonic profiles across our independent catalogue, narrated with ElevenLabs AI voice critique.
        </p>
      </div>

      {/* Control Deck */}
      <div className="bg-[#181818] border border-[#2A2A2A] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
        
        {/* Step A: Mood Selector Pills */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-[#A5A5A5] flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#242424] text-[#F5F1EA] text-[10px] flex items-center justify-center font-bold">1</span>
              <span>Select Your Atmospheric Mood</span>
            </span>
            <span className="text-xs font-mono text-[#F28C45]">{selectedMood}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {MOODS.map((mood) => {
              const isSelected = selectedMood === mood.id;
              return (
                <button
                  key={mood.id}
                  onClick={() => setSelectedMood(mood.id)}
                  className={`flex flex-col items-start p-3.5 rounded-xl border text-left transition-all ${
                    isSelected
                      ? 'bg-[#222222] border-[#F28C45] shadow-lg shadow-[#F28C45]/15 scale-[1.02]'
                      : 'bg-[#141414] border-[#252525] hover:border-[#383838] text-[#A5A5A5]'
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-1.5">
                    <MoodIcon mood={mood.id as MoodKey} size={18} />
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-[#F28C45] animate-pulse" />
                    )}
                  </div>
                  <span
                    className={`text-sm font-semibold ${
                      isSelected ? 'text-[#F5F1EA]' : 'text-[#A5A5A5]'
                    }`}
                  >
                    {mood.label}
                  </span>
                  <span className="text-[10px] text-[#6B6B6B] line-clamp-1 mt-0.5">
                    {mood.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step B: Genre Filter Chips */}
        <div className="space-y-3 pt-2 border-t border-[#242424]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-[#A5A5A5] flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#242424] text-[#F5F1EA] text-[10px] flex items-center justify-center font-bold">2</span>
              <span>Optional Genre Affinity Bias</span>
            </span>
            {selectedGenre && (
              <button
                onClick={() => setSelectedGenre(undefined)}
                className="text-xs font-mono text-[#A5A5A5] hover:text-[#F28C45]"
              >
                Clear Bias
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setSelectedGenre(undefined)}
              className={`px-3 py-1.5 rounded-full text-xs transition-all ${
                selectedGenre === undefined
                  ? 'bg-[#F5F1EA] text-black font-semibold'
                  : 'bg-[#141414] text-[#A5A5A5] border border-[#252525] hover:border-[#333333]'
              }`}
            >
              Any Genre
            </button>
            {GENRES.map((genre) => {
              const isSelected = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  onClick={() => setSelectedGenre(genre)}
                  className={`px-3 py-1.5 rounded-full text-xs transition-all ${
                    isSelected
                      ? 'bg-[#F28C45] text-black font-semibold'
                      : 'bg-[#141414] text-[#A5A5A5] border border-[#252525] hover:border-[#333333]'
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>
        </div>

        {/* Action Button: Trigger Discovery Pipeline */}
        <div className="pt-2">
          <button
            onClick={handleRunDiscovery}
            disabled={isDiscovering}
            className="w-full py-4 rounded-xl bg-[#F28C45] hover:bg-[#E07B34] text-black font-bold text-sm tracking-wide transition-all shadow-lg shadow-[#F28C45]/20 flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-70 cursor-pointer"
          >
            {isDiscovering ? (
              <>
                <Workflow className="w-4 h-4 animate-spin" />
                <span>Running Render Discovery Pipeline...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Discover Independent Records for {selectedMood} Mood</span>
              </>
            )}
          </button>
        </div>

      </div>

      {/* Render Workflow Pipeline Execution Indicator */}
      {isDiscovering && (
        <div className="p-6 rounded-2xl bg-[#161616] border border-[#2A2A2A] space-y-4 animate-fadeIn">
          <div className="flex items-center gap-2 text-xs font-mono text-[#F28C45]">
            <Workflow className="w-4 h-4 animate-spin" />
            <span className="uppercase tracking-wider">Render Discovery Workflow Executing</span>
          </div>
          <div className="space-y-2">
            {[
              '1. Ingestion & Preference Vectorization',
              '2. Acoustic Mood & Harmonic Affinity Matrix Evaluation',
              '3. ElevenLabs Narration Synthesis & Ranking Finalization',
            ].map((step, idx) => (
              <div
                key={step}
                className={`flex items-center gap-3 p-3 rounded-lg text-xs font-mono transition-all ${
                  idx <= activeWorkflowStage
                    ? 'bg-[#222222] text-[#F5F1EA] border border-[#333333]'
                    : 'text-[#6B6B6B] bg-[#121212]'
                }`}
              >
                {idx < activeWorkflowStage ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : idx === activeWorkflowStage ? (
                  <div className="w-4 h-4 rounded-full border-2 border-[#F28C45] border-t-transparent animate-spin shrink-0" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-[#444444] shrink-0" />
                )}
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Discovery Results Section */}
      {primaryResult && (
        <div className="space-y-6 animate-fadeIn">
          <div className="border-b border-[#262626] pb-3 flex items-center justify-between">
            <div>
              <h2 className="font-serif text-2xl font-bold text-[#F5F1EA]">
                Top Editorial Recommendation
              </h2>
              <p className="text-xs text-[#A5A5A5] mt-0.5">
                Calculated through harmonic mood resonance & acoustic feature matching
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 font-mono text-xs border border-emerald-500/30">
              {primaryResult.matchScore}% Affinity Match
            </span>
          </div>

          {/* Primary Recommendation Showcase Card */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1C1C1C] via-[#181818] to-[#121212] border border-[#2E2E2E] p-6 sm:p-8 shadow-2xl">
            
            <div className="flex flex-col lg:flex-row gap-8 items-start">
              
              {/* Cover Art with Vinyl Slide Out */}
              <div
                onClick={() => openAlbumDetail(primaryResult.album)}
                className="relative w-52 h-52 sm:w-60 sm:h-60 shrink-0 rounded-xl overflow-hidden shadow-2xl border border-[#333333] cursor-pointer group"
              >
                <img
                  src={primaryResult.album.coverUrl}
                  alt={primaryResult.album.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-[#F28C45] text-black flex items-center justify-center">
                    <Play className="w-5 h-5 fill-black translate-x-0.5" />
                  </div>
                </div>
              </div>

              {/* Rationale & Actions */}
              <div className="flex-1 space-y-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-[#F28C45]/15 text-[#F28C45] border border-[#F28C45]/30">
                      {primaryResult.album.genre}
                    </span>
                    <span className="text-xs font-mono text-[#A5A5A5]">
                      • {primaryResult.album.moods.join(' / ')}
                    </span>
                  </div>

                  <h3
                    onClick={() => openAlbumDetail(primaryResult.album)}
                    className="font-serif text-2xl sm:text-3xl font-bold text-[#F5F1EA] hover:text-[#F28C45] transition-colors cursor-pointer"
                  >
                    {primaryResult.album.title}
                  </h3>
                  <p className="text-sm text-[#F28C45] font-medium mt-0.5">
                    by {primaryResult.album.artistName}
                  </p>
                </div>

                {/* Why This Fits Editorial Explanation */}
                <div className="p-4 rounded-xl bg-[#141414] border border-[#282828] space-y-2">
                  <div className="flex items-center gap-2 text-xs font-mono text-[#F28C45]">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Why This Album Fits Your Mood:</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#D8D4CC] leading-relaxed">
                    {primaryResult.explanation}
                  </p>

                  {/* Highlights Pills */}
                  <div className="flex items-center gap-2 pt-1 flex-wrap">
                    {primaryResult.highlights.map((hl) => (
                      <span
                        key={hl}
                        className="px-2 py-0.5 rounded bg-[#222222] text-[#A5A5A5] text-[10px] font-mono"
                      >
                        {hl}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Spotlight Track & ElevenLabs Narration Triggers */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  
                  {/* Recommended Track Play */}
                  <button
                    onClick={handlePlayRecommendedTrack}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-black font-semibold text-xs transition-all shadow-md active:scale-95 cursor-pointer"
                  >
                    {isPlaying && currentTrack?.id === primaryResult.recommendedTrack.id ? (
                      <>
                        <Pause className="w-3.5 h-3.5 fill-black" />
                        <span>Pause "{primaryResult.recommendedTrack.title}"</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-black" />
                        <span>Play Spotlight: "{primaryResult.recommendedTrack.title}"</span>
                      </>
                    )}
                  </button>

                  {/* ELEVENLABS AI VOICE NARRATION BUTTON */}
                  <button
                    onClick={handleHearWhyFits}
                    disabled={isVoiceLoading}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-full font-medium text-xs border transition-all cursor-pointer ${
                      isVoicePlaying
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                        : 'bg-[#222222] hover:bg-[#2A2A2A] text-[#F5F1EA] border-[#383838]'
                    }`}
                  >
                    <Mic className={`w-3.5 h-3.5 ${isVoicePlaying ? 'text-rose-400 animate-pulse' : 'text-[#F28C45]'}`} />
                    <span>
                      {isVoiceLoading
                        ? 'Synthesizing Rachel Voice...'
                        : isVoicePlaying
                        ? 'Stop Voice Critique'
                        : 'Hear why this album fits (ElevenLabs Voice)'}
                    </span>
                  </button>

                  {/* Buy Button */}
                  <button
                    onClick={() => openCheckout(primaryResult.album, 'digital')}
                    className="px-4 py-2.5 rounded-full bg-[#181818] hover:bg-[#202020] text-[#F5F1EA] font-mono text-xs border border-[#303030]"
                  >
                    Buy ${primaryResult.album.price.toFixed(2)}
                  </button>
                </div>

                {/* Live ElevenLabs Audio Waveform & Transcript Box */}
                {isVoicePlaying && voiceTranscript && (
                  <div className="p-4 rounded-xl bg-gradient-to-r from-[#221610] to-[#1A1614] border border-[#F28C45]/40 space-y-2 animate-fadeIn">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <AudioWaveformVisualizer isPlaying={true} barCount={6} />
                        <span className="text-[11px] font-mono font-semibold text-[#F28C45]">
                          ElevenLabs Voice Narration (Rachel)
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-[#A5A5A5] animate-pulse">
                        Speaking...
                      </span>
                    </div>

                    <p className="text-xs text-[#F5F1EA] italic leading-relaxed">
                      "{voiceTranscript}"
                    </p>
                  </div>
                )}

              </div>
            </div>
          </div>

          {/* Runner Up Recommendations */}
          {runnerUps.length > 0 && (
            <div className="space-y-3 pt-4">
              <h3 className="font-serif text-lg font-semibold text-[#F5F1EA]">
                Alternative Records Matching {selectedMood}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {runnerUps.map((runner) => (
                  <div
                    key={runner.album.id}
                    onClick={() => openAlbumDetail(runner.album)}
                    className="flex items-center gap-3 p-3 rounded-xl bg-[#181818] hover:bg-[#202020] border border-[#252525] cursor-pointer transition-colors group"
                  >
                    <img
                      src={runner.album.coverUrl}
                      alt={runner.album.title}
                      className="w-14 h-14 rounded-lg object-cover shrink-0"
                    />
                    <div className="overflow-hidden flex-1">
                      <p className="text-xs font-semibold text-[#F5F1EA] group-hover:text-[#F28C45] transition-colors truncate">
                        {runner.album.title}
                      </p>
                      <p className="text-[11px] text-[#A5A5A5] truncate">
                        {runner.album.artistName}
                      </p>
                      <span className="text-[10px] font-mono text-emerald-400">
                        {runner.matchScore}% match
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
};
