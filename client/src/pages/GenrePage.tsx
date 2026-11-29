import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Disc3,
  Heart,
  Pause,
  Play,
  ShoppingBag,
  SlidersHorizontal,
} from 'lucide-react';
import { Album, GenreInfo, Mood } from '../types';
import { SortOption, useStore } from '../context/StoreContext';
import { usePlayer } from '../context/PlayerContext';
import { INITIAL_ALBUMS, INITIAL_GENRES } from '../services/mockData';

const PAGE_SIZE = 12;
const MOODS: Mood[] = [
  'Dreamy',
  'Energetic',
  'Calm',
  'Melancholic',
  'Focused',
  'Atmospheric',
];

export const GenrePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { toggleWishlist, isWishlisted, isPurchased, openCheckout } = useStore();
  const { playTrack, currentTrack, isPlaying, togglePlay } = usePlayer();

  const [genre, setGenre] = useState<GenreInfo | null>(null);
  const [allGenres, setAllGenres] = useState<GenreInfo[]>(INITIAL_GENRES);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [sort, setSort] = useState<SortOption>('featured');
  const [selectedMood, setSelectedMood] = useState<Mood | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    fetch('/api/genres')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const list = json?.genres || json?.data;
        if (Array.isArray(list) && list.length > 0) setAllGenres(list);
      })
      .catch(() => {});
  }, []);

  const loadGenrePage = useCallback(
    async (offsetVal: number, append: boolean) => {
      if (!slug) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      if (append) setLoadingMore(true);
      else setLoading(true);
      setNotFound(false);

      try {
        const params = new URLSearchParams();
        params.set('sort', sort);
        params.set('limit', String(PAGE_SIZE));
        params.set('offset', String(offsetVal));
        if (selectedMood) params.set('mood', selectedMood);

        const res = await fetch(`/api/genres/${encodeURIComponent(slug)}?${params.toString()}`);
        if (res.status === 404) {
          setNotFound(true);
          setGenre(null);
          setAlbums([]);
          return;
        }
        if (res.ok) {
          const json = await res.json();
          const gInfo: GenreInfo | undefined = json.genre;
          const list: Album[] = json.albums || [];
          if (gInfo) setGenre(gInfo);
          setAlbums((prev) => (append ? [...prev, ...list] : list));
          setTotal(typeof json.total === 'number' ? json.total : list.length);
          setHasMore(Boolean(json.hasMore));
          return;
        }
      } catch {
        // Fallback to local mock data below
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }

      const cleanSlug = slug.toLowerCase();
      const matched = INITIAL_GENRES.find(
        (g) => g.slug.toLowerCase() === cleanSlug || g.name.toLowerCase() === cleanSlug
      );
      if (!matched) {
        setNotFound(true);
        setGenre(null);
        setAlbums([]);
        return;
      }

      setGenre(matched);
      let local = INITIAL_ALBUMS.filter(
        (a) =>
          a.genre.toLowerCase() === matched.name.toLowerCase() ||
          a.secondaryGenres.some((sg) => sg.toLowerCase() === matched.name.toLowerCase())
      );
      if (selectedMood) {
        local = local.filter((a) => a.moods.includes(selectedMood));
      }
      local.sort((a, b) => {
        switch (sort) {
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

      const sliced = local.slice(offsetVal, offsetVal + PAGE_SIZE);
      setAlbums((prev) => (append ? [...prev, ...sliced] : sliced));
      setTotal(local.length);
      setHasMore(offsetVal + sliced.length < local.length);
    },
    [slug, sort, selectedMood]
  );

  useEffect(() => {
    loadGenrePage(0, false);
  }, [loadGenrePage]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#2C2C2C] border-t-[#F28C45] rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-[#A5A5A5]">Loading genre shelf...</p>
        </div>
      </div>
    );
  }

  if (notFound || !genre) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-[#1C1C1C] border border-[#2C2C2C] rounded-2xl p-8 text-center space-y-4">
          <h1 className="font-serif text-2xl font-semibold text-[#F5F1EA]">Genre Not Found</h1>
          <p className="text-xs text-[#A5A5A5]">
            We couldn&apos;t find a genre matching &ldquo;{slug}&rdquo;.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F28C45] text-black text-xs font-semibold hover:bg-[#E07B34] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Discover</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Discover</span>
        </Link>

        <span className="text-xs font-mono text-[#6B6B6B]">
          {total} {total === 1 ? 'release' : 'releases'}
        </span>
      </div>

      {/* Genre Editorial Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1D1D1D] via-[#171717] to-[#121212] border border-[#2B2B2B] p-6 sm:p-8 space-y-4">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-[#F28C45]/10 rounded-full blur-3xl pointer-events-none" />
        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-[#F28C45]/15 text-[#F28C45] border border-[#F28C45]/30">
          Genre Archive
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F5F1EA]">
          {genre.name}
        </h1>
        <p className="text-sm text-[#A5A5A5] max-w-2xl leading-relaxed">
          {genre.description}
        </p>

        {/* Controls */}
        <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#262626]">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#6B6B6B] shrink-0">
              Mood:
            </span>
            {MOODS.map((mood) => {
              const active = selectedMood === mood;
              return (
                <button
                  key={mood}
                  type="button"
                  onClick={() => setSelectedMood(active ? null : mood)}
                  className={`px-3 py-1 rounded-full text-xs transition-all shrink-0 ${
                    active
                      ? 'bg-[#F5F1EA] text-black font-semibold'
                      : 'bg-[#141414] text-[#A5A5A5] hover:text-[#F5F1EA] border border-[#282828]'
                  }`}
                >
                  {mood}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#A5A5A5]" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              aria-label="Sort genre releases"
              className="bg-[#141414] border border-[#2C2C2C] text-[#F5F1EA] text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-[#F28C45] cursor-pointer"
            >
              <option value="featured">Sort: Curated Picks</option>
              <option value="newest">Sort: New Releases</option>
              <option value="popular">Sort: Most Listened</option>
              <option value="price-low">Sort: Price (Low → High)</option>
              <option value="price-high">Sort: Price (High → Low)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Album Grid */}
      {albums.length === 0 ? (
        <div className="py-16 text-center rounded-2xl bg-[#161616] border border-[#262626] p-8 max-w-lg mx-auto space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#242424] text-[#A5A5A5] flex items-center justify-center mx-auto">
            <Disc3 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#F5F1EA]">
              No matching {genre.name} releases
            </h2>
            <p className="text-xs text-[#A5A5A5] mt-1">
              Try clearing the mood filter to view all {genre.name} albums.
            </p>
          </div>
          {selectedMood && (
            <button
              type="button"
              onClick={() => setSelectedMood(null)}
              className="px-4 py-2 rounded-full bg-[#222222] text-xs font-mono text-[#F28C45] border border-[#333333]"
            >
              Clear Mood Filter
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
            {albums.map((album) => {
              const isCurrentPlaying =
                isPlaying && currentTrack && album.tracks.some((t) => t.id === currentTrack.id);
              const wishlisted = isWishlisted(album.id);
              const purchased = isPurchased(album.id);

              return (
                <div
                  key={album.id}
                  onClick={() => navigate(`/album/${album.slug || album.id}`)}
                  className="group relative flex flex-col bg-[#181818] hover:bg-[#1E1E1E] rounded-xl overflow-hidden border border-[#262626] hover:border-[#383838] transition-all duration-300 cursor-pointer shadow-lg hover:-translate-y-1"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-[#121212]">
                    <img
                      src={album.coverUrl}
                      alt={album.title}
                      loading="lazy"
                      className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isCurrentPlaying) togglePlay();
                          else if (album.tracks[0]) playTrack(album, album.tracks[0]);
                        }}
                        className="w-12 h-12 rounded-full bg-[#F28C45] text-black flex items-center justify-center shadow-xl"
                      >
                        {isCurrentPlaying ? (
                          <Pause className="w-5 h-5 fill-black" />
                        ) : (
                          <Play className="w-5 h-5 fill-black translate-x-0.5" />
                        )}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleWishlist(album.id);
                      }}
                      className={`absolute top-2.5 right-2.5 p-2 rounded-full backdrop-blur-md transition-all ${
                        wishlisted
                          ? 'bg-rose-500/80 text-white'
                          : 'bg-black/60 text-[#A5A5A5] hover:text-white'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-white' : ''}`} />
                    </button>
                    {purchased && (
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/90 text-black text-[10px] font-mono font-bold">
                        <Check className="w-3 h-3 stroke-[3]" />
                        <span>OWNED</span>
                      </div>
                    )}
                    <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-black/80 text-xs font-mono text-[#F5F1EA] border border-white/10">
                      ${album.price.toFixed(2)}
                    </div>
                  </div>

                  <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#242424] text-[#A5A5A5]">
                          {album.genre}
                        </span>
                        {album.moods[0] && (
                          <span className="text-[10px] font-mono text-[#F28C45]/80">
                            • {album.moods[0]}
                          </span>
                        )}
                      </div>
                      <h3 className="font-serif text-base font-semibold text-[#F5F1EA] group-hover:text-[#F28C45] line-clamp-1">
                        {album.title}
                      </h3>
                      <Link
                        to={`/artist/${album.artistId}`}
                        onClick={(e: React.MouseEvent) => e.stopPropagation()}
                        className="text-xs text-[#A5A5A5] hover:text-[#F28C45] line-clamp-1 mt-0.5 inline-block"
                      >
                        {album.artistName}
                      </Link>
                    </div>

                    <div className="pt-2 border-t border-[#242424] flex items-center justify-between text-xs text-[#6B6B6B]">
                      <span className="text-[11px] font-mono">{album.tracks.length} tracks</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openCheckout(album, 'digital');
                        }}
                        className="flex items-center gap-1 text-[11px] font-mono text-[#F28C45] hover:text-[#E07B34] font-medium"
                      >
                        <ShoppingBag className="w-3 h-3" />
                        <span>Buy</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => loadGenrePage(albums.length, true)}
                className="px-6 py-2.5 rounded-full bg-[#1C1C1C] hover:bg-[#252525] border border-[#333333] hover:border-[#F28C45] text-xs font-mono text-[#F5F1EA] disabled:opacity-50 transition-all"
              >
                {loadingMore ? 'Loading...' : `Load More (${total - albums.length} remaining)`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Other Genres Navigation */}
      <section className="pt-6 border-t border-[#222222] space-y-3">
        <h2 className="text-xs font-mono uppercase tracking-wider text-[#A5A5A5]">
          Explore Other Genres
        </h2>
        <div className="flex flex-wrap gap-2">
          {allGenres.map((g) => (
            <Link
              key={g.id}
              to={`/genre/${g.slug}`}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors border ${
                g.slug === genre.slug
                  ? 'bg-[#F28C45] text-black border-[#F28C45] font-semibold'
                  : 'bg-[#181818] text-[#A5A5A5] border-[#2A2A2A] hover:text-[#F5F1EA] hover:border-[#3A3A3A]'
              }`}
            >
              {g.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};

export default GenrePage;
