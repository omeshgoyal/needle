import React from 'react';
import { Play, Download, Disc, ArrowRight, Library } from 'lucide-react';
import { CollectionItem, Album } from '../../types';
import { VinylRecordIcon } from '../icons';

interface CollectionGridProps {
  items: CollectionItem[];
  onPlayAlbum?: (album: Album) => void;
  onSelectAlbum?: (album: Album) => void;
  onExplore?: () => void;
}

export const CollectionGridMockup: React.FC<CollectionGridProps> = ({
  items,
  onPlayAlbum,
  onSelectAlbum,
  onExplore,
}) => {
  const hasItems = items && items.length > 0;

  return (
    <div className="w-full">
      {/* Editorial Collection Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#262626] mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#202020] text-xs font-semibold uppercase tracking-wider text-[#F28C45] mb-2 border border-[#2E2E2E]">
            <Library size={13} />
            <span>Permanent Library</span>
          </div>
          <h2 className="font-serif text-3xl font-semibold text-[#F5F1EA]">
            My Collection
          </h2>
          <p className="text-sm text-[#A5A5A5] mt-1 font-sans">
            Records you own forever. Direct-to-artist support that never expires.
          </p>
        </div>

        {hasItems && (
          <div className="flex items-center gap-2 text-xs font-mono text-[#A5A5A5] bg-[#181818] px-3.5 py-2 rounded-xl border border-[#282828]">
            <span className="text-[#F28C45] font-semibold">{items.length}</span>
            <span>{items.length === 1 ? 'Release Owned' : 'Releases Owned'}</span>
          </div>
        )}
      </div>

      {/* Grid of Owned Vinyl & Digital Albums */}
      {hasItems ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {items.map(({ id, album, format, purchasedAt, pricePaid }) => (
            <div
              key={id}
              className="group relative flex flex-col bg-[#1C1C1C] hover:bg-[#222222] border border-[#2C2C2C] hover:border-[#383838] rounded-xl overflow-hidden transition-all duration-300 shadow-md hover:shadow-2xl cursor-pointer"
              onClick={() => onSelectAlbum?.(album)}
            >
              {/* Cover Art with Format Badge */}
              <div className="relative aspect-square w-full overflow-hidden bg-[#141414]">
                <img
                  src={album.coverUrl}
                  alt={album.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />

                {/* Format Pill (Top-Left) */}
                <div className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 rounded-full bg-black/80 backdrop-blur-md border border-white/10 text-[10px] font-semibold uppercase tracking-wider text-[#F5F1EA]">
                  {format === 'vinyl' ? '12" Vinyl' : format === 'cassette' ? 'Cassette' : 'Digital FLAC'}
                </div>

                {/* Play Trigger Overlay */}
                <div className="absolute inset-0 z-20 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPlayAlbum?.(album);
                    }}
                    aria-label="Play whole album"
                    className="w-11 h-11 rounded-full bg-[#F28C45] hover:bg-[#FF9E5C] text-black flex items-center justify-center shadow-lg transition-transform hover:scale-110 active:scale-95"
                  >
                    <Play size={20} className="fill-current ml-0.5" />
                  </button>
                  <a
                    href={album.tracks[0]?.audioUrl || '#'}
                    download={`${album.title}.zip`}
                    onClick={(e) => e.stopPropagation()}
                    aria-label="Download files"
                    className="w-10 h-10 rounded-full bg-[#2A2A2A] hover:bg-[#353535] text-[#F5F1EA] flex items-center justify-center border border-white/10 transition-transform hover:scale-105"
                  >
                    <Download size={16} />
                  </a>
                </div>
              </div>

              {/* Album Details */}
              <div className="p-3.5 flex flex-col justify-between flex-1 gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A5A5A5] truncate">
                    {album.artistName}
                  </p>
                  <h3 className="font-serif text-sm font-semibold text-[#F5F1EA] group-hover:text-[#F28C45] transition-colors truncate mt-0.5">
                    {album.title}
                  </h3>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#6E6E6E] pt-2 border-t border-[#262626]">
                  <span>{new Date(purchasedAt).toLocaleDateString()}</span>
                  <span className="font-mono text-[#A5A5A5]">${pricePaid.toFixed(2)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="py-20 text-center flex flex-col items-center justify-center bg-[#181818] border border-[#262626] rounded-2xl p-8">
          <div className="w-20 h-20 rounded-full bg-[#222222] border border-[#2E2E2E] flex items-center justify-center mb-5 text-[#F28C45]">
            <VinylRecordIcon size={44} />
          </div>
          <h3 className="font-serif text-2xl font-semibold text-[#F5F1EA]">
            Your collection shelf is empty
          </h3>
          <p className="text-sm text-[#A5A5A5] max-w-md mt-2 mb-6 font-sans leading-relaxed">
            Unlike streaming algorithms that revoke songs when licenses lapse, every record you purchase on Needle belongs to you with lossless digital downloads.
          </p>
          <button
            type="button"
            onClick={onExplore}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F28C45] hover:bg-[#FF9E5C] text-black font-semibold text-xs transition-all shadow-[0_0_15px_rgba(242,140,69,0.35)]"
          >
            <span>Explore Independent Albums</span>
            <ArrowRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
};

export default CollectionGridMockup;
