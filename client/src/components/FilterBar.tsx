import React from 'react';
import { SlidersHorizontal, RotateCcw } from 'lucide-react';
import { useStore, SortOption } from '../context/StoreContext';
import { Genre, Mood } from '../types';

const GENRES: Array<Genre | 'All'> = [
  'All',
  'Ambient',
  'Indie Rock',
  'Electronic',
  'Jazz',
  'Lo-fi',
  'Alternative',
  'Folk',
  'Experimental',
];

const MOODS: Mood[] = [
  'Dreamy',
  'Energetic',
  'Calm',
  'Melancholic',
  'Focused',
  'Atmospheric',
];

export const FilterBar: React.FC = () => {
  const {
    selectedGenre,
    setSelectedGenre,
    selectedMood,
    setSelectedMood,
    sortBy,
    setSortBy,
  } = useStore();

  const hasActiveFilters = selectedGenre !== 'All' || selectedMood !== null || sortBy !== 'featured';

  const resetFilters = () => {
    setSelectedGenre('All');
    setSelectedMood(null);
    setSortBy('featured');
  };

  return (
    <div className="space-y-3 mb-8">
      {/* Genre Chips */}
      <div className="flex items-center justify-between gap-3 overflow-x-auto pb-1 scrollbar-none">
        <div className="flex items-center gap-1.5 flex-wrap">
          {GENRES.map((genre) => {
            const isSelected = selectedGenre === genre;
            return (
              <button
                key={genre}
                onClick={() => setSelectedGenre(genre)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                  isSelected
                    ? 'bg-[#F28C45] text-black font-semibold shadow-md shadow-[#F28C45]/20'
                    : 'bg-[#1A1A1A] text-[#A5A5A5] hover:text-[#F5F1EA] hover:bg-[#222222] border border-[#2B2B2B]'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>

        {/* Sort Selector */}
        <div className="flex items-center gap-2 shrink-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#A5A5A5]" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="bg-[#181818] border border-[#2C2C2C] text-[#F5F1EA] text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#F28C45] cursor-pointer"
          >
            <option value="featured">Sort: Curated Picks</option>
            <option value="newest">Sort: New Releases</option>
            <option value="popular">Sort: Most Listened</option>
            <option value="price-low">Sort: Price (Low → High)</option>
            <option value="price-high">Sort: Price (High → Low)</option>
          </select>

          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="p-1.5 rounded-lg bg-[#222222] text-[#A5A5A5] hover:text-[#F28C45] hover:bg-[#2A2A2A] transition-colors"
              title="Reset filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Mood Quick Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="text-[11px] font-mono uppercase tracking-wider text-[#6B6B6B] shrink-0">
          Mood Vibe:
        </span>
        {MOODS.map((mood) => {
          const isSelected = selectedMood === mood;
          return (
            <button
              key={mood}
              onClick={() => setSelectedMood(isSelected ? null : mood)}
              className={`px-3 py-1 rounded-full text-xs transition-all flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-[#F5F1EA] text-black font-semibold'
                  : 'bg-[#151515] text-[#A5A5A5] hover:text-[#F5F1EA] border border-[#252525]'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#F28C45]" />
              <span>{mood}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
