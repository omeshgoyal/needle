import React from 'react';
import { Heart, Trash2, ShoppingBag, Play, ArrowRight } from 'lucide-react';
import { Album, WishlistItem } from '../../types';
import { StylusNeedleIcon } from '../icons';

interface WishlistMockupProps {
  items: WishlistItem[];
  onPlay?: (album: Album) => void;
  onRemove?: (albumId: string) => void;
  onCheckout?: (album: Album) => void;
  onExplore?: () => void;
}

export const WishlistMockup: React.FC<WishlistMockupProps> = ({
  items,
  onPlay,
  onRemove,
  onCheckout,
  onExplore,
}) => {
  const hasItems = items && items.length > 0;

  return (
    <div className="w-full bg-[#181818] border border-[#282828] rounded-2xl p-6 sm:p-8 shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between pb-5 border-b border-[#262626] mb-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#F28C45]/15 flex items-center justify-center text-[#F28C45]">
            <Heart size={18} className="fill-current" />
          </div>
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#F5F1EA]">
              Your Saved Crate
            </h2>
            <p className="text-xs text-[#A5A5A5] mt-0.5">
              {items.length} {items.length === 1 ? 'record' : 'records'} saved for listening and collecting
            </p>
          </div>
        </div>
      </div>

      {/* Items List */}
      {hasItems ? (
        <div className="divide-y divide-[#242424]">
          {items.map(({ albumId, album, addedAt }) => {
            if (!album) return null;

            return (
              <div
                key={albumId}
                className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group hover:bg-[#1E1E1E] -mx-3 px-3 rounded-xl transition-colors"
              >
                {/* Album Cover & Titles */}
                <div className="flex items-center gap-4 min-w-0">
                  <div className="relative w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-[#2E2E2E] bg-[#141414]">
                    <img
                      src={album.coverUrl}
                      alt={album.title}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => onPlay?.(album)}
                      aria-label="Play album preview"
                      className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[#F28C45]"
                    >
                      <Play size={22} className="fill-current ml-0.5" />
                    </button>
                  </div>

                  <div className="min-w-0">
                    <h3 className="font-serif text-base font-semibold text-[#F5F1EA] truncate">
                      {album.title}
                    </h3>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#A5A5A5] truncate mt-0.5">
                      {album.artistName}
                    </p>
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-[#6E6E6E]">
                      <span>{album.genre}</span>
                      <span>•</span>
                      <span>Saved {new Date(addedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>

                {/* Pricing & Actions */}
                <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                  <span className="font-mono text-sm font-semibold text-[#F5F1EA]">
                    ${album.price.toFixed(2)}
                  </span>

                  <button
                    type="button"
                    onClick={() => onCheckout?.(album)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F28C45] hover:bg-[#FF9E5C] text-black font-semibold text-xs transition-all shadow-[0_0_12px_rgba(242,140,69,0.3)] active:scale-95"
                  >
                    <ShoppingBag size={13} />
                    <span>Buy Record</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemove?.(albumId)}
                    aria-label="Remove from crate"
                    className="p-1.5 text-[#6E6E6E] hover:text-[#E53E3E] transition-colors rounded-lg"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Empty State */
        <div className="py-16 text-center flex flex-col items-center justify-center">
          <div className="w-16 h-16 rounded-2xl bg-[#222222] border border-[#2E2E2E] flex items-center justify-center mb-4 text-[#F28C45]">
            <StylusNeedleIcon size={32} />
          </div>
          <h3 className="font-serif text-xl font-semibold text-[#F5F1EA]">
            Your crate is waiting for sound
          </h3>
          <p className="text-sm text-[#A5A5A5] max-w-sm mt-1 mb-6 font-sans">
            Drop the needle on albums in our independent collection and save the records that speak to your soul.
          </p>
          <button
            type="button"
            onClick={onExplore}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#252525] hover:bg-[#303030] border border-[#3A3A3A] text-xs font-semibold text-[#F5F1EA] transition-all"
          >
            <span>Explore Catalogue</span>
            <ArrowRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
};

export default WishlistMockup;
