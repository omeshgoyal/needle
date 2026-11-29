import React from 'react';
import { Album } from '../types';
import { AlbumCard } from './AlbumCard';
import { useStore } from '../context/StoreContext';
import { Disc3, Music2 } from 'lucide-react';

interface AlbumGridProps {
  albums: Album[];
  title?: string;
  subtitle?: string;
}

export const AlbumGrid: React.FC<AlbumGridProps> = ({ albums, title, subtitle }) => {
  const { sortBy, setSelectedGenre, setSelectedMood, setSearchQuery } = useStore();

  // Sort logic
  const sortedAlbums = [...albums].sort((a, b) => {
    switch (sortBy) {
      case 'newest':
        return new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime();
      case 'popular':
        return (b.playCount || 0) - (a.playCount || 0);
      case 'price-low':
        return a.price - b.price;
      case 'price-high':
        return b.price - a.price;
      case 'featured':
      default:
        return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
    }
  });

  if (sortedAlbums.length === 0) {
    return (
      <div className="py-16 text-center rounded-2xl bg-[#161616] border border-[#262626] p-8 max-w-lg mx-auto space-y-4">
        <div className="w-12 h-12 rounded-full bg-[#242424] text-[#A5A5A5] flex items-center justify-center mx-auto">
          <Disc3 className="w-6 h-6 animate-spin-slow" />
        </div>
        <div>
          <h3 className="font-serif text-lg font-semibold text-[#F5F1EA]">No releases found</h3>
          <p className="text-xs text-[#A5A5A5] mt-1">
            Try adjusting your search query, genre tags, or mood filters.
          </p>
        </div>
        <button
          onClick={() => {
            setSelectedGenre('All');
            setSelectedMood(null);
            setSearchQuery('');
          }}
          className="px-4 py-2 rounded-full bg-[#222222] hover:bg-[#2A2A2A] text-xs font-mono text-[#F28C45] border border-[#333333] transition-colors"
        >
          Reset All Filters
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {title && (
        <div className="flex items-baseline justify-between border-b border-[#242424] pb-2">
          <div>
            <h2 className="font-serif text-2xl font-bold tracking-tight text-[#F5F1EA]">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#A5A5A5] mt-0.5">{subtitle}</p>
            )}
          </div>
          <span className="text-xs font-mono text-[#6B6B6B]">
            {sortedAlbums.length} {sortedAlbums.length === 1 ? 'record' : 'records'}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
        {sortedAlbums.map((album) => (
          <AlbumCard key={album.id} album={album} />
        ))}
      </div>
    </div>
  );
};
