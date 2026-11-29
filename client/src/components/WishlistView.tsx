import React from 'react';
import { Heart, Play, ShoppingBag, Trash2, Disc } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePlayer } from '../context/PlayerContext';

export const WishlistView: React.FC = () => {
  const { wishlist, albums, toggleWishlist, openAlbumDetail, openCheckout, setActiveTab } = useStore();
  const { playTrack, currentTrack, isPlaying } = usePlayer();

  const wishlistedAlbums = albums.filter(a => wishlist.includes(a.id));

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-baseline justify-between border-b border-[#262626] pb-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#F5F1EA] flex items-center gap-2.5">
            <Heart className="w-6 h-6 text-rose-400 fill-rose-400/20" />
            <span>My Wishlist</span>
          </h1>
          <p className="text-xs text-[#A5A5A5] mt-0.5">
            Saved independent releases to audition and support
          </p>
        </div>
        <span className="font-mono text-xs text-[#F28C45]">
          {wishlistedAlbums.length} saved
        </span>
      </div>

      {wishlistedAlbums.length === 0 ? (
        <div className="py-20 text-center rounded-2xl bg-[#161616] border border-[#262626] p-8 max-w-md mx-auto space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#222222] text-rose-400 flex items-center justify-center mx-auto">
            <Heart className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="font-serif text-lg font-semibold text-[#F5F1EA]">
              Your wishlist is empty
            </h3>
            <p className="text-xs text-[#A5A5A5]">
              Tap the heart on any album card or player bar to save records here.
            </p>
          </div>
          <button
            onClick={() => setActiveTab('discover')}
            className="px-5 py-2.5 rounded-full bg-[#F28C45] text-black text-xs font-semibold hover:bg-[#E07B34] transition-colors"
          >
            Explore Catalogue
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {wishlistedAlbums.map((album) => {
            const isThisPlaying = isPlaying && currentTrack && album.tracks.some(t => t.id === currentTrack.id);
            return (
              <div
                key={album.id}
                className="bg-[#181818] border border-[#262626] rounded-xl overflow-hidden flex flex-col justify-between group hover:border-[#383838] transition-all"
              >
                <div
                  onClick={() => openAlbumDetail(album)}
                  className="relative aspect-square w-full cursor-pointer overflow-hidden"
                >
                  <img
                    src={album.coverUrl}
                    alt={album.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      playTrack(album, album.tracks[0]);
                    }}
                    className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                  >
                    <div className="w-12 h-12 rounded-full bg-[#F28C45] text-black flex items-center justify-center shadow-lg">
                      <Play className="w-5 h-5 fill-black translate-x-0.2" />
                    </div>
                  </button>
                </div>

                <div className="p-4 space-y-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#242424] text-[#A5A5A5]">
                      {album.genre}
                    </span>
                    <h3
                      onClick={() => openAlbumDetail(album)}
                      className="font-serif text-base font-semibold text-[#F5F1EA] hover:text-[#F28C45] cursor-pointer truncate mt-1"
                    >
                      {album.title}
                    </h3>
                    <p className="text-xs text-[#A5A5A5] truncate">
                      {album.artistName}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#242424] flex items-center justify-between">
                    <button
                      onClick={() => openCheckout(album, 'digital')}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F28C45] hover:bg-[#E07B34] text-black font-semibold text-xs"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Buy ${album.price.toFixed(2)}</span>
                    </button>

                    <button
                      onClick={() => toggleWishlist(album.id)}
                      className="p-1.5 text-[#6B6B6B] hover:text-rose-400 transition-colors"
                      title="Remove from wishlist"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
