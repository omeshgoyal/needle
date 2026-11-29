import React from 'react';
import { useInRouterContext, useNavigate } from 'react-router-dom';
import { Play, Pause, Compass, Sparkles, Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePlayer } from '../context/PlayerContext';

interface HeroBannerContentProps {
  navigate: ((to: string) => void) | null;
}

const HeroBannerContent: React.FC<HeroBannerContentProps> = ({ navigate }) => {
  const { albums, openAlbumDetail, openCheckout, toggleWishlist, isWishlisted, setActiveTab } = useStore();
  const { currentTrack, isPlaying, playTrack, togglePlay } = usePlayer();

  const featuredAlbum = albums.find(a => a.featured) || albums[0];
  if (!featuredAlbum) return null;

  const isCurrentPlaying = isPlaying && currentTrack && featuredAlbum.tracks.some(t => t.id === currentTrack.id);
  const wishlisted = isWishlisted(featuredAlbum.id);

  const handlePlayHero = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCurrentPlaying) {
      togglePlay();
    } else {
      playTrack(featuredAlbum, featuredAlbum.tracks[0]);
    }
  };

  const handleExploreRecord = () => {
    if (navigate) {
      navigate(`/album/${featuredAlbum.slug || featuredAlbum.id}`);
    } else {
      openAlbumDetail(featuredAlbum);
    }
  };

  const handleTryMoodEngine = () => {
    if (navigate) {
      navigate('/mood-discovery');
    } else {
      setActiveTab('mood-engine');
    }
  };

  return (
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1C1C1C] via-[#161616] to-[#121212] border border-[#2B2B2B] shadow-2xl mb-8">
      {/* Ambient background glow */}
      <div className="absolute -top-32 -right-32 w-96 h-96 bg-[#F28C45]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-80 h-80 bg-[#B794F4]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="relative p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row items-center gap-8 justify-between">
        
        {/* Left Editorial Info */}
        <div className="flex-1 max-w-2xl space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono tracking-wider uppercase bg-[#F28C45]/15 text-[#F28C45] border border-[#F28C45]/30">
              Needle Editorial Pick
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono text-[#A5A5A5] bg-[#222222]">
              {featuredAlbum.genre}
            </span>
            {featuredAlbum.moods.slice(0, 2).map(m => (
              <span key={m} className="px-2 py-0.5 rounded-full text-[10px] text-[#A5A5A5] bg-[#1E1E1E]">
                {m}
              </span>
            ))}
          </div>

          <div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#F5F1EA] leading-tight">
              {featuredAlbum.title}
            </h1>
            <p className="text-base sm:text-lg text-[#F28C45] font-medium mt-1">
              by {featuredAlbum.artistName}
            </p>
          </div>

          <p className="text-sm sm:text-base text-[#A5A5A5] leading-relaxed line-clamp-2 sm:line-clamp-3">
            {featuredAlbum.editorialNote || featuredAlbum.description}
          </p>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={handlePlayHero}
              className="flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-black font-semibold text-sm transition-all shadow-lg shadow-[#F28C45]/25 active:scale-95"
            >
              {isCurrentPlaying ? (
                <>
                  <Pause className="w-4 h-4 fill-black" />
                  <span>Pause Preview</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-black" />
                  <span>Listen Album</span>
                </>
              )}
            </button>

            <button
              onClick={handleExploreRecord}
              className="flex items-center gap-2 px-5 py-3 rounded-full bg-[#242424] hover:bg-[#2C2C2C] text-[#F5F1EA] text-sm font-medium border border-[#383838] transition-all"
            >
              <Compass className="w-4 h-4 text-[#A5A5A5]" />
              <span>Explore Record</span>
            </button>

            <button
              onClick={() => openCheckout(featuredAlbum, 'digital')}
              className="px-4 py-3 rounded-full bg-[#1A1A1A] hover:bg-[#222222] text-[#F5F1EA] text-sm font-mono border border-[#303030] transition-all"
            >
              Buy ${featuredAlbum.price.toFixed(2)}
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleWishlist(featuredAlbum.id);
              }}
              className={`p-3 rounded-full border transition-all ${
                wishlisted
                  ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                  : 'bg-[#1E1E1E] text-[#A5A5A5] border-[#303030] hover:text-white'
              }`}
              title={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            >
              <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-400' : ''}`} />
            </button>
          </div>

          {/* Discover by Mood Prompt Banner */}
          <div
            onClick={handleTryMoodEngine}
            className="cursor-pointer group flex items-center justify-between p-3 rounded-xl bg-[#161616]/80 hover:bg-[#1E1E1E] border border-[#2A2A2A] hover:border-[#F28C45]/40 transition-all mt-3"
          >
            <div className="flex items-center gap-2.5">
              <span className="p-1.5 rounded-lg bg-[#F28C45]/15 text-[#F28C45]">
                <Sparkles className="w-4 h-4" />
              </span>
              <div>
                <p className="text-xs font-semibold text-[#F5F1EA] group-hover:text-[#F28C45] transition-colors">
                  Needle Mood Discovery Engine
                </p>
                <p className="text-[11px] text-[#A5A5A5]">
                  Select your current atmosphere & hear ElevenLabs voice rationale
                </p>
              </div>
            </div>
            <span className="text-xs font-mono text-[#F28C45] underline underline-offset-4 group-hover:translate-x-0.5 transition-transform">
              Try Engine →
            </span>
          </div>
        </div>

        {/* Right Artwork with Vinyl Sleeve Peek effect */}
        <div className="relative group cursor-pointer" onClick={handleExploreRecord}>
          <div className="relative w-56 h-56 sm:w-64 sm:h-64 lg:w-72 lg:h-72">
            
            {/* Spinning Vinyl Record (sliding out on hover or active play) */}
            <div
              className={`absolute top-0 right-0 w-full h-full rounded-full bg-[#0D0D0D] border-4 border-[#222222] shadow-2xl transition-transform duration-500 flex items-center justify-center ${
                isCurrentPlaying
                  ? 'translate-x-14 sm:translate-x-20 rotate-180 animate-spin-slow'
                  : 'group-hover:translate-x-12'
              }`}
              style={{ animationDuration: '8s' }}
            >
              {/* Grooves */}
              <div className="w-5/6 h-5/6 rounded-full border border-[#202020] flex items-center justify-center">
                <div className="w-4/6 h-4/6 rounded-full border border-[#252525] flex items-center justify-center">
                  {/* Center Label */}
                  <div className="w-16 h-16 rounded-full bg-[#F28C45] flex items-center justify-center border-2 border-[#111111]">
                    <div className="w-4 h-4 rounded-full bg-[#111111]" />
                  </div>
                </div>
              </div>
            </div>

            {/* Album Jacket Sleeve */}
            <div className="relative z-10 w-full h-full rounded-xl overflow-hidden shadow-2xl border border-[#333333] bg-[#161616]">
              <img
                src={featuredAlbum.coverUrl}
                alt={featuredAlbum.title}
                className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60" />
              
              {/* Play Overlay */}
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="w-14 h-14 rounded-full bg-[#F28C45] text-black flex items-center justify-center shadow-xl transform scale-90 group-hover:scale-100 transition-transform">
                  {isCurrentPlaying ? (
                    <Pause className="w-6 h-6 fill-black" />
                  ) : (
                    <Play className="w-6 h-6 fill-black translate-x-0.5" />
                  )}
                </div>
              </div>

              {/* Price badge */}
              <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-black/80 backdrop-blur-md text-xs font-mono font-semibold text-[#F5F1EA] border border-white/10">
                ${featuredAlbum.price.toFixed(2)}
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};

const HeroBannerWithRouter: React.FC = () => {
  const navigate = useNavigate();
  return <HeroBannerContent navigate={navigate} />;
};

export const HeroBanner: React.FC = () => {
  const inRouter = useInRouterContext();
  if (inRouter) {
    return <HeroBannerWithRouter />;
  }
  return <HeroBannerContent navigate={null} />;
};
