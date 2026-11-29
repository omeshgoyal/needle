import React, { useState } from 'react';
import { Heart, Play, Pause, Disc } from 'lucide-react';
import { Album } from '../../types';
import { colors } from '../tokens';
import { VinylRecordIcon } from '../icons';

interface AlbumCardProps {
  album: Album;
  isPlaying?: boolean;
  isWishlisted?: boolean;
  onPlay?: (album: Album) => void;
  onToggleWishlist?: (album: Album) => void;
  onSelect?: (album: Album) => void;
}

export const AlbumCardMockup: React.FC<AlbumCardProps> = ({
  album,
  isPlaying = false,
  isWishlisted = false,
  onPlay,
  onToggleWishlist,
  onSelect,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const primaryMood = album.moods?.[0];
  const moodConfig = primaryMood ? colors.moods[primaryMood] : null;

  return (
    <div
      className="group relative flex flex-col bg-[#1C1C1C] hover:bg-[#222222] border border-[#2A2A2A] hover:border-[#383838] rounded-xl overflow-hidden transition-all duration-300 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.6)] hover:shadow-[0_12px_32px_-4px_rgba(0,0,0,0.8),0_0_20px_rgba(242,140,69,0.12)] cursor-pointer"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onSelect?.(album)}
    >
      {/* Vinyl Jacket & Disc Peek Area */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#141414]">
        {/* Physical Vinyl Disc peeking out on hover */}
        <div
          className={`absolute top-2 right-2 bottom-2 w-full transition-transform duration-500 ease-out z-0 flex items-center justify-end pr-2 ${
            isHovered || isPlaying ? 'translate-x-6' : 'translate-x-0 opacity-40'
          }`}
        >
          <VinylRecordIcon
            size={160}
            spinning={isPlaying}
            color={moodConfig ? moodConfig.color : '#F28C45'}
            className="drop-shadow-2xl opacity-90"
          />
        </div>

        {/* Album Artwork Cover */}
        <img
          src={album.coverUrl}
          alt={album.title}
          className="relative z-10 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          loading="lazy"
        />

        {/* Subtle Dark Vignette on Cover */}
        <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />

        {/* Top-Right Wishlist Floating Button */}
        <button
          type="button"
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist?.(album);
          }}
          className={`absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 backdrop-blur-md ${
            isWishlisted
              ? 'bg-[#F28C45] text-black shadow-[0_0_12px_rgba(242,140,69,0.5)]'
              : 'bg-black/60 text-[#F5F1EA] hover:bg-black/80 hover:text-[#F28C45]'
          }`}
        >
          <Heart size={16} fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>

        {/* Center Quick-Play Trigger Button */}
        <div
          className={`absolute inset-0 z-20 flex items-center justify-center transition-opacity duration-300 ${
            isHovered || isPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <button
            type="button"
            aria-label={isPlaying ? 'Pause' : 'Play preview'}
            onClick={(e) => {
              e.stopPropagation();
              onPlay?.(album);
            }}
            className="w-12 h-12 rounded-full bg-[#F28C45] hover:bg-[#FF9E5C] text-black flex items-center justify-center shadow-[0_0_20px_rgba(242,140,69,0.6)] transform transition-transform duration-200 hover:scale-110 active:scale-95"
          >
            {isPlaying ? (
              <Pause size={22} className="fill-current" />
            ) : (
              <Play size={22} className="fill-current ml-0.5" />
            )}
          </button>
        </div>

        {/* Format availability pill (Bottom-left overlay) */}
        {album.vinylPrice && (
          <div className="absolute bottom-2.5 left-2.5 z-20 flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/75 backdrop-blur-md border border-white/10 text-[10px] font-medium text-[#F5F1EA]">
            <Disc size={11} className="text-[#F28C45]" />
            <span>Vinyl Available</span>
          </div>
        )}
      </div>

      {/* Meta Information Block */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-2.5">
        <div>
          {/* Artist Name */}
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A5A5A5] truncate">
            {album.artistName}
          </p>
          {/* Album Title */}
          <h3 className="font-serif text-base font-semibold text-[#F5F1EA] group-hover:text-[#F28C45] transition-colors truncate mt-0.5">
            {album.title}
          </h3>
        </div>

        {/* Tags, Mood & Price Footer */}
        <div className="flex items-center justify-between text-xs pt-2 border-t border-[#262626]">
          <div className="flex items-center gap-1.5 truncate">
            <span className="text-[#A5A5A5] text-[11px] truncate">
              {album.genre}
            </span>
            {primaryMood && moodConfig && (
              <span
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border"
                style={{
                  backgroundColor: moodConfig.bg,
                  borderColor: moodConfig.border,
                  color: moodConfig.color,
                }}
              >
                <span className="w-1 h-1 rounded-full bg-current" />
                {primaryMood}
              </span>
            )}
          </div>

          <span className="font-mono font-medium text-xs text-[#F5F1EA] bg-[#222222] px-2 py-0.5 rounded border border-[#2E2E2E]">
            ${album.price.toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default AlbumCardMockup;
