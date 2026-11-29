import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Heart,
  Play,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePlayer } from '../context/PlayerContext';

export const WishlistView: React.FC = () => {
  const {
    wishlist,
    albums,
    cart,
    cartCount,
    toggleWishlist,
    addToCart,
    isPurchased,
    showToast,
  } = useStore();
  const { playTrack } = usePlayer();

  const [addingAlbumId, setAddingAlbumId] = useState<string | null>(null);

  const wishlistedAlbums = albums.filter(
    (a) => wishlist.includes(a.id) || (a.slug && wishlist.includes(a.slug))
  );

  const isInCart = (albumId: string) =>
    cart.some((item) => item.albumId === albumId && item.format === 'digital');

  const handleAddToCart = async (albumId: string, title: string) => {
    setAddingAlbumId(albumId);
    try {
      await addToCart({ albumId, format: 'digital', quantity: 1 });
      showToast(`Added "${title}" to your cart.`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not add release to cart.', 'info');
    } finally {
      setAddingAlbumId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#262626] pb-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#F5F1EA] flex items-center gap-2.5">
            <Heart className="w-6 h-6 text-rose-400 fill-rose-400/20" />
            <span>My Wishlist</span>
          </h1>
          <p className="text-xs text-[#A5A5A5] mt-0.5">
            Saved independent releases to audition and support
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-[#F28C45]">
            {wishlistedAlbums.length} saved
          </span>
          {cartCount > 0 && (
            <Link
              to="/cart"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C1C1C] hover:bg-[#242424] border border-[#2E2E2E] text-xs font-mono text-[#F5F1EA] transition-colors"
            >
              <ShoppingCart className="w-3.5 h-3.5 text-[#F28C45]" />
              <span>View Cart ({cartCount})</span>
            </Link>
          )}
        </div>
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
          <Link
            to="/"
            className="inline-block px-5 py-2.5 rounded-full bg-[#F28C45] text-black text-xs font-semibold hover:bg-[#E07B34] transition-colors"
          >
            Explore Catalogue
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {wishlistedAlbums.map((album) => {
            const albumPath = `/album/${album.slug || album.id}`;
            const owned = isPurchased(album.id);
            const inCart = isInCart(album.id);
            const isAdding = addingAlbumId === album.id;

            return (
              <div
                key={album.id}
                className="bg-[#181818] border border-[#262626] rounded-xl overflow-hidden flex flex-col justify-between group hover:border-[#383838] transition-all"
              >
                <div className="relative aspect-square w-full overflow-hidden">
                  <Link to={albumPath} className="block w-full h-full">
                    <img
                      src={album.coverUrl}
                      alt={album.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </Link>

                  {album.tracks?.[0] && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        playTrack(album, album.tracks[0]);
                      }}
                      aria-label={`Play ${album.title}`}
                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                    >
                      <div className="w-12 h-12 rounded-full bg-[#F28C45] text-black flex items-center justify-center shadow-lg">
                        <Play className="w-5 h-5 fill-black translate-x-0.2" />
                      </div>
                    </button>
                  )}
                </div>

                <div className="p-4 space-y-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#242424] text-[#A5A5A5]">
                      {album.genre}
                    </span>
                    <Link
                      to={albumPath}
                      className="font-serif text-base font-semibold text-[#F5F1EA] hover:text-[#F28C45] block truncate mt-1 transition-colors"
                    >
                      {album.title}
                    </Link>
                    <p className="text-xs text-[#A5A5A5] truncate">
                      {album.artistName}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#242424] flex items-center justify-between gap-2">
                    {owned ? (
                      <Link
                        to="/collection"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold text-xs"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>In Collection</span>
                      </Link>
                    ) : inCart ? (
                      <Link
                        to="/cart"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#222222] border border-[#F28C45]/50 text-[#F28C45] font-semibold text-xs"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>In Cart</span>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={isAdding}
                        onClick={() => handleAddToCart(album.id, album.title)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F28C45] hover:bg-[#E07B34] disabled:opacity-60 text-black font-semibold text-xs transition-colors"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>{isAdding ? 'Adding...' : `Add $${album.price.toFixed(2)}`}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleWishlist(album.id)}
                      className="p-1.5 text-[#6B6B6B] hover:text-rose-400 transition-colors"
                      title="Remove from wishlist"
                      aria-label={`Remove ${album.title} from wishlist`}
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
