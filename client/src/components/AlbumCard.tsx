import React from 'react';
import { useInRouterContext, useNavigate } from 'react-router-dom';
import { Play, Pause, Heart, Check, ShoppingBag } from 'lucide-react';
import { Album } from '../types';
import { usePlayer } from '../context/PlayerContext';
import { useStore } from '../context/StoreContext';

interface AlbumCardProps {
  album: Album;
}

interface AlbumCardContentProps extends AlbumCardProps {
  navigate: ((to: string) => void) | null;
}

const AlbumCardContent: React.FC<AlbumCardContentProps> = ({ album, navigate }) => {
  const { playTrack, currentTrack, isPlaying, togglePlay } = usePlayer();
  const { openAlbumDetail, toggleWishlist, isWishlisted, isPurchased, openCheckout } = useStore();

  const isCurrentPlaying = isPlaying && currentTrack && album.tracks.some(t => t.id === currentTrack.id);
  const wishlisted = isWishlisted(album.id);
  const purchased = isPurchased(album.id);

  const handleCardClick = () => {
    if (navigate) {
      navigate(`/album/${album.slug || album.id}`);
    } else {
      openAlbumDetail(album);
    }
  };

  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCurrentPlaying) {
      togglePlay();
    } else {
      playTrack(album, album.tracks[0]);
    }
  };

  const handleWishlistClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(album.id);
  };

  const handleBuyClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    openCheckout(album, 'digital');
  };

  return (
    <div
      onClick={handleCardClick}
      className="group relative flex flex-col bg-[#181818] hover:bg-[#1E1E1E] rounded-xl overflow-hidden border border-[#262626] hover:border-[#383838] transition-all duration-300 cursor-pointer shadow-lg hover:shadow-2xl hover:-translate-y-1"
    >
      {/* Artwork Container */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#121212]">
        
        {/* Vinyl disc peek on hover */}
        <div
          className={`absolute top-2 right-2 w-11/12 h-11/12 rounded-full bg-[#0D0D0D] border-2 border-[#222222] transition-transform duration-500 pointer-events-none ${
            isCurrentPlaying
              ? 'translate-x-8 rotate-90'
              : 'group-hover:translate-x-6'
          }`}
        >
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-8 h-8 rounded-full bg-[#F28C45]/80" />
          </div>
        </div>

        {/* Cover Image */}
        <img
          src={album.coverUrl}
          alt={album.title}
          loading="lazy"
          className="relative z-10 w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
        />

        {/* Dark Vignette Overlay on Hover */}
        <div className="absolute inset-0 z-10 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          {/* Quick Play Button */}
          <button
            onClick={handlePlayClick}
            className="w-12 h-12 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-black flex items-center justify-center shadow-xl transform scale-90 group-hover:scale-100 transition-transform active:scale-95"
            title={isCurrentPlaying ? 'Pause' : 'Play preview'}
          >
            {isCurrentPlaying ? (
              <Pause className="w-5 h-5 fill-black" />
            ) : (
              <Play className="w-5 h-5 fill-black translate-x-0.5" />
            )}
          </button>
        </div>

        {/* Wishlist Toggle Button (Top Right) */}
        <button
          onClick={handleWishlistClick}
          className={`absolute top-2.5 right-2.5 z-20 p-2 rounded-full backdrop-blur-md transition-all ${
            wishlisted
              ? 'bg-rose-500/80 text-white shadow-md'
              : 'bg-black/60 text-[#A5A5A5] hover:text-white hover:bg-black/90'
          }`}
          title={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-white' : ''}`} />
        </button>

        {/* Purchased Badge if user owns this record */}
        {purchased && (
          <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/90 text-black text-[10px] font-mono font-bold shadow-md">
            <Check className="w-3 h-3 stroke-[3]" />
            <span>OWNED</span>
          </div>
        )}

        {/* Price Tag (Bottom Right) */}
        <div className="absolute bottom-2.5 right-2.5 z-20 px-2 py-0.5 rounded bg-black/80 backdrop-blur-md text-xs font-mono font-medium text-[#F5F1EA] border border-white/10">
          ${album.price.toFixed(2)}
        </div>
      </div>

      {/* Album Metadata */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#242424] text-[#A5A5A5]">
              {album.genre}
            </span>
            {album.moods[0] && (
              <span className="text-[10px] font-mono text-[#F28C45]/80">
                • {album.moods[0]}
              </span>
            )}
          </div>

          <h3 className="font-serif text-base font-semibold text-[#F5F1EA] group-hover:text-[#F28C45] transition-colors line-clamp-1">
            {album.title}
          </h3>
          <p className="text-xs text-[#A5A5A5] line-clamp-1 mt-0.5">
            {album.artistName}
          </p>
        </div>

        {/* Card Footer with Quick Buy */}
        <div className="pt-2 border-t border-[#242424] flex items-center justify-between text-xs text-[#6B6B6B]">
          <span className="text-[11px] font-mono">
            {album.tracks.length} tracks
          </span>
          <button
            onClick={handleBuyClick}
            className="flex items-center gap-1 text-[11px] font-mono text-[#F28C45] hover:text-[#E07B34] font-medium"
          >
            <ShoppingBag className="w-3 h-3" />
            <span>Buy</span>
          </button>
        </div>
      </div>
    </div>
  );
};

const AlbumCardWithRouter: React.FC<AlbumCardProps> = ({ album }) => {
  const navigate = useNavigate();
  return <AlbumCardContent album={album} navigate={navigate} />;
};

export const AlbumCard: React.FC<AlbumCardProps> = ({ album }) => {
  const inRouter = useInRouterContext();
  if (inRouter) {
    return <AlbumCardWithRouter album={album} />;
  }
  return <AlbumCardContent album={album} navigate={null} />;
};
