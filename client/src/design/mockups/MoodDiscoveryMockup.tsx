import React, { useState } from 'react';
import { Sparkles, Play, Pause, Compass, Volume2, ArrowRight } from 'lucide-react';
import { Mood, Genre, DiscoveryResult } from '../../types';
import { colors, MoodKey } from '../tokens';
import { MoodIcon, AudioWaveformVisualizer } from '../icons';

interface MoodDiscoveryProps {
  onDiscover?: (mood: Mood, genre?: Genre) => Promise<DiscoveryResult | void> | void;
  result?: DiscoveryResult | null;
  isLoading?: boolean;
  onPlayTrack?: (album: any, track: any) => void;
  onTriggerVoice?: (text: string, albumId: string) => void;
  isVoicePlaying?: boolean;
}

const availableMoods: MoodKey[] = [
  'Dreamy',
  'Energetic',
  'Calm',
  'Melancholic',
  'Focused',
  'Atmospheric',
];

const availableGenres: Genre[] = [
  'Ambient',
  'Indie Rock',
  'Electronic',
  'Jazz',
  'Lo-fi',
  'Alternative',
  'Folk',
  'Experimental',
];

export const MoodDiscoveryMockup: React.FC<MoodDiscoveryProps> = ({
  onDiscover,
  result,
  isLoading = false,
  onPlayTrack,
  onTriggerVoice,
  isVoicePlaying = false,
}) => {
  const [selectedMood, setSelectedMood] = useState<MoodKey>('Dreamy');
  const [selectedGenre, setSelectedGenre] = useState<Genre | undefined>(undefined);
  const [showVoiceTranscript, setShowVoiceTranscript] = useState(false);

  const activeMoodConfig = colors.moods[selectedMood];

  const handleDiscover = () => {
    onDiscover?.(selectedMood as Mood, selectedGenre);
  };

  return (
    <section className="relative w-full rounded-2xl bg-gradient-to-b from-[#1C1C1C] to-[#161616] border border-[#2C2C2C] p-6 sm:p-8 md:p-10 shadow-2xl overflow-hidden">
      {/* Subtle Atmospheric Background Glow from active mood */}
      <div
        className="absolute -top-32 -right-32 w-96 h-96 rounded-full blur-[120px] pointer-events-none opacity-20 transition-all duration-700"
        style={{ backgroundColor: activeMoodConfig.color }}
      />

      {/* Editorial Header */}
      <div className="max-w-2xl mb-8 relative z-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#262626] border border-[#333333] text-xs font-semibold uppercase tracking-wider text-[#F28C45] mb-3">
          <Compass size={13} />
          <span>Needle Mood Engine — Curated Discovery</span>
        </div>
        <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F5F1EA] tracking-tight leading-tight">
          How do you want to feel right now?
        </h2>
        <p className="text-sm sm:text-base text-[#A5A5A5] mt-2 font-sans leading-relaxed">
          Step outside algorithmic repetition. Select your psychological headspace and let our curation algorithm pair you with direct-to-artist independent releases.
        </p>
      </div>

      {/* 1. Mood Selection Pills */}
      <div className="mb-6 relative z-10">
        <label className="block text-xs font-semibold uppercase tracking-widest text-[#A5A5A5] mb-3">
          1. Select Headspace
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
          {availableMoods.map((mood) => {
            const config = colors.moods[mood];
            const isSelected = selectedMood === mood;

            return (
              <button
                key={mood}
                type="button"
                onClick={() => setSelectedMood(mood)}
                className={`relative flex flex-col items-center justify-center p-3 sm:p-4 rounded-xl border text-center transition-all duration-200 group ${
                  isSelected
                    ? 'border-current shadow-lg scale-[1.02]'
                    : 'border-[#2A2A2A] bg-[#181818] hover:border-[#3A3A3A] hover:bg-[#202020]'
                }`}
                style={{
                  backgroundColor: isSelected ? config.bg : undefined,
                  borderColor: isSelected ? config.border : undefined,
                  color: isSelected ? config.color : '#F5F1EA',
                }}
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center mb-2 transition-transform group-hover:scale-110"
                  style={{
                    backgroundColor: isSelected ? 'rgba(0,0,0,0.3)' : '#242424',
                    color: config.color,
                  }}
                >
                  <MoodIcon mood={mood} size={18} />
                </div>
                <span className="font-sans font-semibold text-xs sm:text-sm">
                  {mood}
                </span>
                <span className="text-[10px] text-[#A5A5A5] mt-0.5 line-clamp-1 opacity-80">
                  {config.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Genre Filter Chips */}
      <div className="mb-8 relative z-10">
        <label className="block text-xs font-semibold uppercase tracking-widest text-[#A5A5A5] mb-2.5">
          2. Genre Flavor (Optional)
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedGenre(undefined)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              selectedGenre === undefined
                ? 'bg-[#F28C45] text-black font-semibold'
                : 'bg-[#222222] text-[#A5A5A5] hover:text-[#F5F1EA] hover:bg-[#2A2A2A]'
            }`}
          >
            All Genres
          </button>
          {availableGenres.map((genre) => (
            <button
              key={genre}
              type="button"
              onClick={() => setSelectedGenre(selectedGenre === genre ? undefined : genre)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                selectedGenre === genre
                  ? 'bg-[#F28C45] text-black font-semibold shadow-[0_0_12px_rgba(242,140,69,0.3)]'
                  : 'bg-[#222222] text-[#A5A5A5] hover:text-[#F5F1EA] hover:bg-[#2A2A2A]'
              }`}
            >
              {genre}
            </button>
          ))}
        </div>
      </div>

      {/* Primary Discovery Action CTA */}
      <div className="flex items-center gap-4 relative z-10 mb-8">
        <button
          type="button"
          onClick={handleDiscover}
          disabled={isLoading}
          className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#F28C45] hover:bg-[#FF9E5C] text-black font-semibold text-sm transition-all shadow-[0_0_25px_rgba(242,140,69,0.35)] hover:shadow-[0_0_35px_rgba(242,140,69,0.5)] active:scale-95 disabled:opacity-50"
        >
          {isLoading ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-full border-2 border-black border-t-transparent animate-spin" />
              <span>Digging Crate...</span>
            </span>
          ) : (
            <>
              <Sparkles size={16} />
              <span>Discover Sound for {selectedMood}</span>
              <ArrowRight size={16} />
            </>
          )}
        </button>

        <span className="text-xs text-[#A5A5A5] hidden sm:inline-block">
          Deterministic ranking • Never repeats previous picks
        </span>
      </div>

      {/* 3. Discovery Recommendation Showcase (When result is present) */}
      {result && (
        <div className="relative z-10 mt-6 pt-6 border-t border-[#2A2A2A] bg-[#141414]/80 backdrop-blur-md rounded-xl p-6 border border-[#333333]">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            {/* Album Cover & Info */}
            <div className="flex items-center gap-5 min-w-0">
              <img
                src={result.album.coverUrl}
                alt={result.album.title}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg object-cover border border-[#2E2E2E] shadow-xl shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded-full bg-[#F28C45]/20 border border-[#F28C45]/40 text-[#FDBA74] text-[11px] font-bold">
                    {result.matchScore}% Match
                  </span>
                  <span className="text-xs text-[#A5A5A5]">• {result.album.genre}</span>
                </div>
                <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#F5F1EA] truncate">
                  {result.album.title}
                </h3>
                <p className="text-xs uppercase tracking-wider text-[#A5A5A5] mt-0.5">
                  by {result.album.artistName}
                </p>
                <p className="text-xs text-[#D0CBC3] mt-2 line-clamp-2 max-w-xl font-sans">
                  {result.explanation}
                </p>
              </div>
            </div>

            {/* Quick Actions & ElevenLabs Voice Guide */}
            <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end gap-3 shrink-0 w-full lg:w-auto">
              {/* ElevenLabs Narration Button */}
              <button
                type="button"
                onClick={() => {
                  setShowVoiceTranscript(!showVoiceTranscript);
                  onTriggerVoice?.(result.explanation, result.album.id);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#242424] hover:bg-[#2C2C2C] border border-[#3A3A3A] text-xs font-medium text-[#F5F1EA] transition-all group"
              >
                <Volume2 size={15} className="text-[#F28C45] group-hover:scale-110 transition-transform" />
                <span>Hear why this fits</span>
                {isVoicePlaying && (
                  <AudioWaveformVisualizer isPlaying={true} barCount={4} color="#F28C45" />
                )}
              </button>

              {/* Play Highlight Track CTA */}
              {result.recommendedTrack && (
                <button
                  type="button"
                  onClick={() => onPlayTrack?.(result.album, result.recommendedTrack)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F28C45] text-black font-semibold text-xs hover:bg-[#FF9E5C] transition-all shadow-[0_0_15px_rgba(242,140,69,0.4)]"
                >
                  <Play size={14} className="fill-current ml-0.5" />
                  <span>Play Highlight: &ldquo;{result.recommendedTrack.title}&rdquo;</span>
                </button>
              )}
            </div>
          </div>

          {/* Expandable Voice Narration Transcript */}
          {showVoiceTranscript && (
            <div className="mt-4 pt-4 border-t border-[#262626] flex items-start gap-3 text-xs bg-[#1A1A1A] p-3.5 rounded-lg border border-[#2E2E2E]">
              <Sparkles size={16} className="text-[#F28C45] shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-[#FDBA74] block mb-1">
                  Needle Voice Guide (ElevenLabs Curation Narration):
                </span>
                <p className="text-[#D0CBC3] leading-relaxed italic">
                  &ldquo;{result.explanation}&rdquo;
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default MoodDiscoveryMockup;
