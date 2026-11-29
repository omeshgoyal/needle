import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Compass,
  Disc3,
  Heart,
  History,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Album, Artist, FairDiscoveryResponse, Genre, GenreInfo, Mood } from '../types';
import { SortOption, useStore } from '../context/StoreContext';
import { usePlayer } from '../context/PlayerContext';
import { useAuth } from '../context/AuthContext';
import { SearchBar } from '../components/SearchBar';
import { INITIAL_ALBUMS, INITIAL_ARTISTS, INITIAL_GENRES } from '../services/mockData';
import { api } from '../services/api';

const GENRE_FILTERS: Array<Genre | 'All'> = [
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

const MOOD_FILTERS: Mood[] = [
  'Dreamy',
  'Energetic',
  'Calm',
  'Melancholic',
  'Focused',
  'Atmospheric',
];

const PAGE_SIZE = 12;
const RECENTLY_VIEWED_KEY = 'needle_recently_viewed';

interface GenreWithCount extends GenreInfo {
  albumCount?: number;
}

function readLocalRecentlyViewed(): Album[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(RECENTLY_VIEWED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Album => Boolean(item && typeof item === 'object' && 'id' in item && 'title' in item)
    );
  } catch {
    return [];
  }
}

export const DiscoverPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { accessToken } = useAuth();
  const {
    searchQuery,
    setSearchQuery,
    selectedGenre,
    setSelectedGenre,
    selectedMood,
    setSelectedMood,
    sortBy,
    setSortBy,
    toggleWishlist,
    isWishlisted,
    isPurchased,
    openCheckout,
  } = useStore();
  const { playTrack, currentTrack, isPlaying, togglePlay } = usePlayer();

  // Editorial sections
  const [featuredAlbum, setFeaturedAlbum] = useState<Album | null>(
    () => INITIAL_ALBUMS.find((a) => a.featured) || INITIAL_ALBUMS[0]
  );
  const [newReleases, setNewReleases] = useState<Album[]>([]);
  const [popularReleases, setPopularReleases] = useState<Album[]>([]);
  const [recommendedReleases, setRecommendedReleases] = useState<Album[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<Album[]>(() => readLocalRecentlyViewed());
  const [genres, setGenres] = useState<GenreWithCount[]>(INITIAL_GENRES);
  const [artists, setArtists] = useState<Artist[]>(INITIAL_ARTISTS);
  const [fairDiscovery, setFairDiscovery] = useState<FairDiscoveryResponse | null>(null);
  const [loadingFairDiscovery, setLoadingFairDiscovery] = useState<boolean>(true);

  // Load Needle Fair Discovery recommendations
  const loadFairDiscovery = useCallback(async () => {
    try {
      const res = await api.getFairDiscovery(accessToken || undefined);
      if (res) {
        setFairDiscovery(res);
      }
    } catch {
      // Non-blocking
    } finally {
      setLoadingFairDiscovery(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadFairDiscovery();
  }, [loadFairDiscovery]);

  // Browse / filter paginated catalogue
  const [catalogueAlbums, setCatalogueAlbums] = useState<Album[]>([]);
  const [totalCount, setTotalCount] = useState<number>(INITIAL_ALBUMS.length);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [loadingCatalogue, setLoadingCatalogue] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);

  // Sync ?q= from URL on mount/navigation
  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null && qParam !== searchQuery) {
      setSearchQuery(qParam);
    }
  }, [searchParams]);

  // Listen for history updates from player or album page
  useEffect(() => {
    const refreshRecent = () => {
      setRecentlyViewed(readLocalRecentlyViewed());
      loadFairDiscovery();
    };
    window.addEventListener('needle:history-updated', refreshRecent);
    window.addEventListener('storage', refreshRecent);
    return () => {
      window.removeEventListener('needle:history-updated', refreshRecent);
      window.removeEventListener('storage', refreshRecent);
    };
  }, [loadFairDiscovery]);

  // Load authenticated history into recently viewed if available
  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    fetch('/api/social/history', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json) return;
        const entries = Array.isArray(json.history) ? json.history : [];
        const fromHistory: Album[] = [];
        const seen = new Set<string>();
        for (const entry of entries) {
          if (entry?.album && !seen.has(entry.album.id)) {
            seen.add(entry.album.id);
            fromHistory.push(entry.album);
          }
        }
        if (fromHistory.length > 0) {
          setRecentlyViewed((prev) => {
            const merged = [...prev];
            for (const alb of fromHistory) {
              if (!merged.some((m) => m.id === alb.id)) {
                merged.push(alb);
              }
            }
            return merged.slice(0, 12);
          });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  // Fetch editorial strips, genres, and spotlight artists
  useEffect(() => {
    let cancelled = false;
    const headers: HeadersInit = accessToken
      ? { Authorization: `Bearer ${accessToken}` }
      : {};

    const loadEditorialData = async () => {
      try {
        const [featRes, newRes, popRes, recRes, genreRes, artRes] = await Promise.all([
          fetch('/api/albums?section=featured&limit=1'),
          fetch('/api/albums?section=new&limit=4'),
          fetch('/api/albums?section=popular&limit=4'),
          fetch('/api/albums?section=recommended&limit=4', { headers }),
          fetch('/api/genres'),
          fetch('/api/artists'),
        ]);

        if (cancelled) return;

        if (featRes.ok) {
          const j = await featRes.json();
          const list = j.albums || j.data;
          if (Array.isArray(list) && list.length > 0) setFeaturedAlbum(list[0]);
        }
        if (newRes.ok) {
          const j = await newRes.json();
          const list = j.albums || j.data;
          if (Array.isArray(list)) setNewReleases(list);
        }
        if (popRes.ok) {
          const j = await popRes.json();
          const list = j.albums || j.data;
          if (Array.isArray(list)) setPopularReleases(list);
        }
        if (recRes.ok) {
          const j = await recRes.json();
          const list = j.albums || j.data;
          if (Array.isArray(list)) setRecommendedReleases(list);
        }
        if (genreRes.ok) {
          const j = await genreRes.json();
          const list = j.genres || j.data;
          if (Array.isArray(list) && list.length > 0) setGenres(list);
        }
        if (artRes.ok) {
          const j = await artRes.json();
          const list = j.artists || j.data;
          if (Array.isArray(list) && list.length > 0) setArtists(list);
        }
      } catch {
        // Local fallbacks already initialized / computed below
        if (!cancelled) {
          setNewReleases(
            [...INITIAL_ALBUMS]
              .sort((a, b) => new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime())
              .slice(0, 4)
          );
          setPopularReleases(
            [...INITIAL_ALBUMS]
              .sort((a, b) => (b.playCount || 0) - (a.playCount || 0))
              .slice(0, 4)
          );
          setRecommendedReleases(INITIAL_ALBUMS.filter((a) => a.featured).slice(0, 4));
        }
      }
    };

    loadEditorialData();
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  const fetchCataloguePage = useCallback(
    async (offsetVal: number, append: boolean) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoadingCatalogue(true);
      }

      try {
        const params = new URLSearchParams();
        if (searchQuery.trim()) params.set('query', searchQuery.trim());
        if (selectedGenre !== 'All') params.set('genre', selectedGenre);
        if (selectedMood) params.set('mood', selectedMood);
        if (sortBy) params.set('sort', sortBy);
        params.set('limit', String(PAGE_SIZE));
        params.set('offset', String(offsetVal));

        const res = await fetch(`/api/albums?${params.toString()}`);
        if (res.ok) {
          const json = await res.json();
          const list: Album[] = json.albums || json.data || [];
          const total = typeof json.total === 'number' ? json.total : list.length;
          const more = Boolean(json.hasMore);

          setCatalogueAlbums((prev) => (append ? [...prev, ...list] : list));
          setTotalCount(total);
          setHasMore(more);
          return;
        }
      } catch {
        // Fallback to local filtering
      } finally {
        setLoadingCatalogue(false);
        setLoadingMore(false);
      }

      // Offline fallback
      let local = [...INITIAL_ALBUMS];
      if (selectedGenre !== 'All') {
        local = local.filter(
          (a) =>
            a.genre === selectedGenre ||
            a.secondaryGenres.some((sg) => sg.toLowerCase() === selectedGenre.toLowerCase())
        );
      }
      if (selectedMood) {
        local = local.filter((a) => a.moods.includes(selectedMood as Mood));
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        local = local.filter(
          (a) =>
            a.title.toLowerCase().includes(q) ||
            a.artistName.toLowerCase().includes(q) ||
            a.genre.toLowerCase().includes(q) ||
            a.tags.some((t) => t.toLowerCase().includes(q)) ||
            a.tracks.some((t) => t.title.toLowerCase().includes(q))
        );
      }
      local.sort((a, b) => {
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

      const sliced = local.slice(offsetVal, offsetVal + PAGE_SIZE);
      setCatalogueAlbums((prev) => (append ? [...prev, ...sliced] : sliced));
      setTotalCount(local.length);
      setHasMore(offsetVal + sliced.length < local.length);
    },
    [searchQuery, selectedGenre, selectedMood, sortBy]
  );

  useEffect(() => {
    fetchCataloguePage(0, false);
  }, [fetchCataloguePage]);

  const isFiltering = useMemo(
    () =>
      searchQuery.trim().length > 0 ||
      selectedGenre !== 'All' ||
      selectedMood !== null ||
      sortBy !== 'featured',
    [searchQuery, selectedGenre, selectedMood, sortBy]
  );

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedGenre('All');
    setSelectedMood(null);
    setSortBy('featured');
    if (searchParams.has('q')) {
      setSearchParams({});
    }
  };

  const renderAlbumCard = (album: Album) => {
    const isCurrentPlaying =
      isPlaying && currentTrack && album.tracks.some((t) => t.id === currentTrack.id);
    const wishlisted = isWishlisted(album.id);
    const purchased = isPurchased(album.id);
    const albumPath = `/album/${album.slug || album.id}`;

    return (
      <div
        key={album.id}
        onClick={() => navigate(albumPath)}
        className="group relative flex flex-col bg-[#181818] hover:bg-[#1E1E1E] rounded-xl overflow-hidden border border-[#262626] hover:border-[#383838] transition-all duration-300 cursor-pointer shadow-lg hover:shadow-2xl hover:-translate-y-1"
      >
        <div className="relative aspect-square w-full overflow-hidden bg-[#121212]">
          <div
            className={`absolute top-2 right-2 w-11/12 h-11/12 rounded-full bg-[#0D0D0D] border-2 border-[#222222] transition-transform duration-500 pointer-events-none ${
              isCurrentPlaying ? 'translate-x-8 rotate-90' : 'group-hover:translate-x-6'
            }`}
          >
            <div className="w-full h-full flex items-center justify-center">
              <div className="w-8 h-8 rounded-full bg-[#F28C45]/80" />
            </div>
          </div>

          <img
            src={album.coverUrl}
            alt={album.title}
            loading="lazy"
            className="relative z-10 w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
          />

          <div className="absolute inset-0 z-10 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (isCurrentPlaying) togglePlay();
                else if (album.tracks[0]) playTrack(album, album.tracks[0]);
              }}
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

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(album.id);
            }}
            className={`absolute top-2.5 right-2.5 z-20 p-2 rounded-full backdrop-blur-md transition-all ${
              wishlisted
                ? 'bg-rose-500/80 text-white shadow-md'
                : 'bg-black/60 text-[#A5A5A5] hover:text-white hover:bg-black/90'
            }`}
            title={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          >
            <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-white' : ''}`} />
          </button>

          {purchased && (
            <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/90 text-black text-[10px] font-mono font-bold shadow-md">
              <Check className="w-3 h-3 stroke-[3]" />
              <span>OWNED</span>
            </div>
          )}

          <div className="absolute bottom-2.5 right-2.5 z-20 px-2 py-0.5 rounded bg-black/80 backdrop-blur-md text-xs font-mono font-medium text-[#F5F1EA] border border-white/10">
            ${album.price.toFixed(2)}
          </div>
        </div>

        <div className="p-4 flex flex-col flex-1 justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 mb-1 flex-wrap">
              <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#242424] text-[#A5A5A5]">
                {album.genre}
              </span>
              {(album as any).isEmerging && (
                <span className="text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800/40">
                  Emerging Artist
                </span>
              )}
              {album.moods[0] && (
                <span className="text-[10px] font-mono text-[#F28C45]/80">
                  • {album.moods[0]}
                </span>
              )}
            </div>

            <h3 className="font-serif text-base font-semibold text-[#F5F1EA] group-hover:text-[#F28C45] transition-colors line-clamp-1">
              {album.title}
            </h3>
            <Link
              to={`/artist/${album.artistId}`}
              onClick={(e: React.MouseEvent) => e.stopPropagation()}
              className="text-xs text-[#A5A5A5] hover:text-[#F28C45] line-clamp-1 mt-0.5 inline-block transition-colors"
            >
              {album.artistName}
            </Link>

            {(album as any).explanation && (
              <p className="text-[11px] font-mono text-[#A5A5A5] mt-1.5 line-clamp-1 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#F28C45] shrink-0" />
                <span className="truncate">{(album as any).explanation}</span>
              </p>
            )}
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
  };

  const heroIsPlaying = Boolean(
    featuredAlbum &&
      isPlaying &&
      currentTrack &&
      featuredAlbum.tracks.some((t) => t.id === currentTrack.id)
  );
  const heroWishlisted = featuredAlbum ? isWishlisted(featuredAlbum.id) : false;

  return (
    <div className="space-y-10 pb-10">
      {/* Search Bar & Filter Controls */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
          <div className="flex-1 max-w-xl">
            <SearchBar
              onSearchSubmit={(q) => {
                setSearchQuery(q);
                setSearchParams(q ? { q } : {});
              }}
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#A5A5A5]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort releases"
              className="bg-[#181818] border border-[#2C2C2C] text-[#F5F1EA] text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-[#F28C45] cursor-pointer"
            >
              <option value="featured">Sort: Curated Picks</option>
              <option value="newest">Sort: New Releases</option>
              <option value="popular">Sort: Most Listened</option>
              <option value="price-low">Sort: Price (Low → High)</option>
              <option value="price-high">Sort: Price (High → Low)</option>
            </select>

            {isFiltering && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#222222] text-xs font-mono text-[#A5A5A5] hover:text-[#F28C45] transition-colors"
                title="Reset filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Genre & Mood Filter Chips */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            {GENRE_FILTERS.map((genre) => {
              const active = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => setSelectedGenre(genre)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                    active
                      ? 'bg-[#F28C45] text-black font-semibold shadow-md shadow-[#F28C45]/20'
                      : 'bg-[#1A1A1A] text-[#A5A5A5] hover:text-[#F5F1EA] hover:bg-[#222222] border border-[#2B2B2B]'
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#6B6B6B] shrink-0">
              Mood:
            </span>
            {MOOD_FILTERS.map((mood) => {
              const active = selectedMood === mood;
              return (
                <button
                  key={mood}
                  type="button"
                  onClick={() => setSelectedMood(active ? null : mood)}
                  className={`px-3 py-1 rounded-full text-xs transition-all flex items-center gap-1.5 shrink-0 ${
                    active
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
      </section>

      {/* Hero Editorial Pick (hidden when actively filtering) */}
      {!isFiltering && featuredAlbum && (
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1C1C1C] via-[#161616] to-[#121212] border border-[#2B2B2B] shadow-2xl">
          <div className="absolute -top-32 -right-32 w-96 h-96 bg-[#F28C45]/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-32 -left-32 w-80 h-80 bg-[#B794F4]/5 rounded-full blur-3xl pointer-events-none" />

          <div className="relative p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row items-center gap-8 justify-between">
            <div className="flex-1 max-w-2xl space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono tracking-wider uppercase bg-[#F28C45]/15 text-[#F28C45] border border-[#F28C45]/30">
                  Needle Editorial Pick
                </span>
                <Link
                  to={`/genre/${featuredAlbum.genre.toLowerCase().replace(/\s+/g, '-')}`}
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-mono text-[#A5A5A5] hover:text-[#F5F1EA] bg-[#222222]"
                >
                  {featuredAlbum.genre}
                </Link>
                {featuredAlbum.moods.slice(0, 2).map((m) => (
                  <span
                    key={m}
                    className="px-2 py-0.5 rounded-full text-[10px] text-[#A5A5A5] bg-[#1E1E1E]"
                  >
                    {m}
                  </span>
                ))}
              </div>

              <div>
                <h1
                  onClick={() => navigate(`/album/${featuredAlbum.slug || featuredAlbum.id}`)}
                  className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#F5F1EA] leading-tight cursor-pointer hover:text-[#F28C45] transition-colors"
                >
                  {featuredAlbum.title}
                </h1>
                <p className="text-base sm:text-lg text-[#F28C45] font-medium mt-1">
                  by{' '}
                  <Link
                    to={`/artist/${featuredAlbum.artistId}`}
                    className="hover:underline underline-offset-4"
                  >
                    {featuredAlbum.artistName}
                  </Link>
                </p>
              </div>

              <p className="text-sm sm:text-base text-[#A5A5A5] leading-relaxed line-clamp-2 sm:line-clamp-3">
                {featuredAlbum.editorialNote || featuredAlbum.description}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (heroIsPlaying) togglePlay();
                    else if (featuredAlbum.tracks[0]) playTrack(featuredAlbum, featuredAlbum.tracks[0]);
                  }}
                  className="flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-black font-semibold text-sm transition-all shadow-lg shadow-[#F28C45]/25 active:scale-95"
                >
                  {heroIsPlaying ? (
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

                <Link
                  to={`/album/${featuredAlbum.slug || featuredAlbum.id}`}
                  className="flex items-center gap-2 px-5 py-3 rounded-full bg-[#242424] hover:bg-[#2C2C2C] text-[#F5F1EA] text-sm font-medium border border-[#383838] transition-all"
                >
                  <Compass className="w-4 h-4 text-[#A5A5A5]" />
                  <span>Explore Record</span>
                </Link>

                <button
                  type="button"
                  onClick={() => openCheckout(featuredAlbum, 'digital')}
                  className="px-4 py-3 rounded-full bg-[#1A1A1A] hover:bg-[#222222] text-[#F5F1EA] text-sm font-mono border border-[#303030] transition-all"
                >
                  Buy ${featuredAlbum.price.toFixed(2)}
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(featuredAlbum.id)}
                  className={`p-3 rounded-full border transition-all ${
                    heroWishlisted
                      ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                      : 'bg-[#1E1E1E] text-[#A5A5A5] border-[#303030] hover:text-white'
                  }`}
                  title={heroWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                >
                  <Heart className={`w-4 h-4 ${heroWishlisted ? 'fill-rose-400' : ''}`} />
                </button>
              </div>

              {/* Subtle optional link to /mood-discovery */}
              <div className="pt-2">
                <Link
                  to="/mood-discovery"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#161616]/80 hover:bg-[#1E1E1E] border border-[#2A2A2A] hover:border-[#F28C45]/40 text-xs text-[#A5A5A5] hover:text-[#F5F1EA] transition-all"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#F28C45]" />
                  <span>Looking for something atmospheric? Try AI Mood Discovery</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#F28C45]" />
                </Link>
              </div>
            </div>

            <div
              onClick={() => navigate(`/album/${featuredAlbum.slug || featuredAlbum.id}`)}
              className="relative group cursor-pointer"
            >
              <div className="relative w-56 h-56 sm:w-64 sm:h-64 lg:w-72 lg:h-72">
                <div
                  className={`absolute top-0 right-0 w-full h-full rounded-full bg-[#0D0D0D] border-4 border-[#222222] shadow-2xl transition-transform duration-500 flex items-center justify-center ${
                    heroIsPlaying ? 'translate-x-14 sm:translate-x-20 rotate-180' : 'group-hover:translate-x-12'
                  }`}
                >
                  <div className="w-5/6 h-5/6 rounded-full border border-[#202020] flex items-center justify-center">
                    <div className="w-4/6 h-4/6 rounded-full border border-[#252525] flex items-center justify-center">
                      <div className="w-16 h-16 rounded-full bg-[#F28C45] flex items-center justify-center border-2 border-[#111111]">
                        <div className="w-4 h-4 rounded-full bg-[#111111]" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="relative z-10 w-full h-full rounded-xl overflow-hidden shadow-2xl border border-[#333333] bg-[#161616]">
                  <img
                    src={featuredAlbum.coverUrl}
                    alt={featuredAlbum.title}
                    className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-black/80 backdrop-blur-md text-xs font-mono font-semibold text-[#F5F1EA] border border-white/10">
                    ${featuredAlbum.price.toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Editorial Discovery Rows (when not actively filtering) */}
      {!isFiltering && (
        <>
          {/* Recently Viewed */}
          {recentlyViewed.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-[#242424] pb-2">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-[#F28C45]" />
                  <h2 className="font-serif text-2xl font-bold text-[#F5F1EA]">
                    Recently Viewed
                  </h2>
                </div>
                <span className="text-xs font-mono text-[#6B6B6B]">
                  {recentlyViewed.slice(0, 4).length} recent
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {recentlyViewed.slice(0, 4).map(renderAlbumCard)}
              </div>
            </section>
          )}

          {/* Needle Fair Discovery (The Beat Point: 5 Algorithmic Sections) */}
          {fairDiscovery ? (
            <div className="space-y-10">
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#181818] via-[#141414] to-[#181818] border border-[#262626] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-[#F28C45]/15 text-[#F28C45] border border-[#F28C45]/30">
                      Beat Point
                    </span>
                    <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#F5F1EA]">
                      Needle Fair Discovery
                    </h2>
                  </div>
                  <p className="text-xs text-[#A5A5A5]">
                    {fairDiscovery.isPersonalized
                      ? `Algorithmic recommendations balancing your listening activity with independent emerging artist exposure.`
                      : `Transparent algorithmic curation elevating independent artists and essential catalog releases.`}
                  </p>
                </div>
                {fairDiscovery.isPersonalized && (
                  <div className="flex items-center gap-2 text-xs font-mono text-[#F28C45] bg-[#1E1E1E] px-3 py-1.5 rounded-full border border-[#303030] shrink-0 self-start sm:self-auto">
                    <span className="w-2 h-2 rounded-full bg-[#F28C45] animate-pulse" />
                    <span>Personalized Affinity Mix</span>
                  </div>
                )}
              </div>

              {[
                fairDiscovery.sections.forYou,
                fairDiscovery.sections.becauseYouListenTo,
                fairDiscovery.sections.emergingArtists,
                fairDiscovery.sections.exploreBeyond,
                fairDiscovery.sections.recentlyAdded,
              ]
                .filter(Boolean)
                .map((sec) => (
                  <section key={sec.id} className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-[#242424] pb-2 gap-1">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="font-serif text-2xl font-bold text-[#F5F1EA]">
                            {sec.title}
                          </h2>
                          <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-[#242424] text-[#A5A5A5] border border-[#303030]">
                            {sec.badge}
                          </span>
                        </div>
                        <p className="text-xs text-[#A5A5A5] mt-0.5">
                          {sec.subtitle}
                        </p>
                      </div>
                      <span className="text-xs font-mono text-[#6B6B6B] shrink-0">
                        {sec.explanation}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                      {sec.albums.map(renderAlbumCard)}
                    </div>
                  </section>
                ))}
            </div>
          ) : (
            <>
              {/* Fallback while loading */}
              {newReleases.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-baseline justify-between border-b border-[#242424] pb-2">
                    <div>
                      <h2 className="font-serif text-2xl font-bold text-[#F5F1EA]">
                        New Releases
                      </h2>
                      <p className="text-xs text-[#A5A5A5] mt-0.5">
                        Fresh pressings and direct digital drops from independent labels
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {newReleases.map(renderAlbumCard)}
                  </div>
                </section>
              )}
            </>
          )}

          {/* Genre Browse Cards */}
          <section className="space-y-4">
            <div className="flex items-baseline justify-between border-b border-[#242424] pb-2">
              <div>
                <h2 className="font-serif text-2xl font-bold text-[#F5F1EA]">
                  Browse by Genre
                </h2>
                <p className="text-xs text-[#A5A5A5] mt-0.5">
                  Explore 8 sonic territories curated by independent artists
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {genres.map((genre) => (
                <Link
                  key={genre.id}
                  to={`/genre/${genre.slug}`}
                  className="group p-4 rounded-xl bg-[#181818] hover:bg-[#1F1F1F] border border-[#262626] hover:border-[#F28C45]/50 transition-all flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif text-lg font-semibold text-[#F5F1EA] group-hover:text-[#F28C45] transition-colors">
                        {genre.name}
                      </h3>
                      {typeof genre.albumCount === 'number' && (
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#222222] text-[#A5A5A5]">
                          {genre.albumCount}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#A5A5A5] line-clamp-2 leading-relaxed">
                      {genre.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#F28C45] group-hover:translate-x-0.5 transition-transform">
                    <span>Explore {genre.name}</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* Artist Spotlight Strip */}
          {artists.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-[#242424] pb-2">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#F28C45]" />
                  <div>
                    <h2 className="font-serif text-2xl font-bold text-[#F5F1EA]">
                      Artist Spotlight
                    </h2>
                    <p className="text-xs text-[#A5A5A5] mt-0.5">
                      Independent musicians, tape archivists, and studio collectives
                    </p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {artists.slice(0, 6).map((artist) => (
                  <Link
                    key={artist.id}
                    to={`/artist/${artist.slug || artist.id}`}
                    className="group p-4 rounded-xl bg-[#181818] hover:bg-[#1F1F1F] border border-[#262626] hover:border-[#F28C45]/50 transition-all text-center flex flex-col items-center gap-2.5"
                  >
                    <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#2C2C2C] group-hover:border-[#F28C45] transition-colors bg-[#141414]">
                      {artist.avatarUrl ? (
                        <img
                          src={artist.avatarUrl}
                          alt={artist.name}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-serif text-xl text-[#F28C45]">
                          {artist.name[0]}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 w-full">
                      <h3 className="font-serif text-sm font-semibold text-[#F5F1EA] group-hover:text-[#F28C45] truncate transition-colors">
                        {artist.name}
                      </h3>
                      {artist.location && (
                        <p className="text-[11px] text-[#A5A5A5] truncate flex items-center justify-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-[#6B6B6B] shrink-0" />
                          <span className="truncate">{artist.location}</span>
                        </p>
                      )}
                      {artist.genres[0] && (
                        <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full bg-[#222222] text-[10px] font-mono text-[#A5A5A5]">
                          {artist.genres[0]}
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Paginated Full / Filtered Catalogue Grid */}
      <section className="space-y-5">
        <div className="flex items-baseline justify-between border-b border-[#242424] pb-2">
          <div>
            <h2 className="font-serif text-2xl font-bold tracking-tight text-[#F5F1EA]">
              {isFiltering ? 'Search & Filter Results' : 'Complete Independent Catalogue'}
            </h2>
            <p className="text-xs text-[#A5A5A5] mt-0.5">
              {isFiltering
                ? `Showing ${catalogueAlbums.length} of ${totalCount} matching releases`
                : `Browsing ${catalogueAlbums.length} of ${totalCount} independent releases`}
            </p>
          </div>
          <span className="text-xs font-mono text-[#6B6B6B]">
            {totalCount} {totalCount === 1 ? 'record' : 'records'}
          </span>
        </div>

        {loadingCatalogue ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-72 rounded-xl bg-[#181818] border border-[#242424] animate-pulse"
              />
            ))}
          </div>
        ) : catalogueAlbums.length === 0 ? (
          <div className="py-16 text-center rounded-2xl bg-[#161616] border border-[#262626] p-8 max-w-lg mx-auto space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#242424] text-[#A5A5A5] flex items-center justify-center mx-auto">
              <Disc3 className="w-6 h-6 animate-spin-slow" />
            </div>
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#F5F1EA]">
                No releases found
              </h3>
              <p className="text-xs text-[#A5A5A5] mt-1">
                Try adjusting your search query, genre filter, or mood selection.
              </p>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-full bg-[#222222] hover:bg-[#2A2A2A] text-xs font-mono text-[#F28C45] border border-[#333333] transition-colors"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
              {catalogueAlbums.map(renderAlbumCard)}
            </div>

            {hasMore && (
              <div className="pt-4 flex justify-center">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => fetchCataloguePage(catalogueAlbums.length, true)}
                  className="px-6 py-2.5 rounded-full bg-[#1C1C1C] hover:bg-[#252525] border border-[#333333] hover:border-[#F28C45] text-xs font-mono text-[#F5F1EA] disabled:opacity-50 transition-all"
                >
                  {loadingMore
                    ? 'Loading more releases...'
                    : `Load More (${totalCount - catalogueAlbums.length} remaining)`}
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};

export default DiscoverPage;
