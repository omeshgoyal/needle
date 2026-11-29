import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Disc3,
  ExternalLink,
  Heart,
  MapPin,
  Megaphone,
  Pause,
  Play,
  ShoppingBag,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { Album, Announcement, Artist } from '../types';
import { useStore } from '../context/StoreContext';
import { usePlayer } from '../context/PlayerContext';
import { useAuth } from '../context/AuthContext';
import { INITIAL_ALBUMS, INITIAL_ANNOUNCEMENTS, INITIAL_ARTISTS } from '../services/mockData';

export const ArtistPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toggleWishlist, isWishlisted, isPurchased, openCheckout, showToast } = useStore();
  const { playTrack, currentTrack, isPlaying, togglePlay } = usePlayer();
  const { accessToken } = useAuth();

  const [artist, setArtist] = useState<Artist | null>(null);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [followerCount, setFollowerCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [togglingFollow, setTogglingFollow] = useState(false);

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    const loadArtist = async () => {
      try {
        const headers: HeadersInit = accessToken
          ? { Authorization: `Bearer ${accessToken}` }
          : {};
        const res = await fetch(`/api/artists/${encodeURIComponent(id)}`, { headers });

        if (res.status === 404) {
          if (!cancelled) {
            setNotFound(true);
            setArtist(null);
          }
          return;
        }

        if (res.ok) {
          const json = await res.json();
          const detailArtist: Artist | undefined = json.artist || json.data;
          if (!cancelled && detailArtist && detailArtist.id) {
            setArtist(detailArtist);
            setAlbums(
              Array.isArray(json.albums)
                ? json.albums
                : Array.isArray(json.data?.albums)
                ? json.data.albums
                : []
            );
            setAnnouncements(
              Array.isArray(json.announcements)
                ? json.announcements
                : Array.isArray(json.data?.announcements)
                ? json.data.announcements
                : []
            );
            setFollowerCount(
              typeof json.followerCount === 'number'
                ? json.followerCount
                : detailArtist.followerCount ?? 0
            );
            setIsFollowing(Boolean(json.isFollowing));
            return;
          }
        }
      } catch {
        // Fallback to local mock data below
      } finally {
        if (!cancelled) setLoading(false);
      }

      const localArtist = INITIAL_ARTISTS.find((a) => a.id === id || a.slug === id);
      if (!cancelled) {
        if (!localArtist) {
          setNotFound(true);
          setArtist(null);
        } else {
          setArtist(localArtist);
          setAlbums(
            INITIAL_ALBUMS.filter(
              (alb) => alb.artistId === localArtist.id || localArtist.albumIds.includes(alb.id)
            )
          );
          setAnnouncements(
            INITIAL_ANNOUNCEMENTS.filter((ann) => ann.artistId === localArtist.id)
          );
          setFollowerCount(localArtist.followerCount ?? 0);
          setIsFollowing(false);
        }
      }
    };

    loadArtist();
    return () => {
      cancelled = true;
    };
  }, [id, accessToken]);

  const handleToggleFollow = async () => {
    if (!artist) return;
    if (!accessToken) {
      showToast('Sign in to follow independent artists', 'info');
      navigate('/auth');
      return;
    }

    setTogglingFollow(true);
    try {
      const res = await fetch(`/api/social/follow/${encodeURIComponent(artist.id)}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (res.ok) {
        const json = await res.json();
        setIsFollowing(Boolean(json.isFollowing));
        if (typeof json.followerCount === 'number') {
          setFollowerCount(json.followerCount);
        }
        showToast(
          json.isFollowing
            ? `Following ${artist.name}`
            : `Unfollowed ${artist.name}`,
          json.isFollowing ? 'success' : 'info'
        );
      }
    } catch {
      showToast('Unable to update follow status right now', 'info');
    } finally {
      setTogglingFollow(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#2C2C2C] border-t-[#F28C45] rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-[#A5A5A5]">Loading artist studio...</p>
        </div>
      </div>
    );
  }

  if (notFound || !artist) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-[#1C1C1C] border border-[#2C2C2C] rounded-2xl p-8 text-center space-y-4">
          <h1 className="font-serif text-2xl font-semibold text-[#F5F1EA]">Artist Not Found</h1>
          <p className="text-xs text-[#A5A5A5]">
            We couldn&apos;t find an artist profile matching &ldquo;{id}&rdquo;.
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

  const avatarInitial = (artist.name || 'A')[0].toUpperCase();

  return (
    <div className="space-y-10 pb-14">
      <div className="flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Discover</span>
        </Link>
      </div>

      {/* Artist Header Banner + Identity Card */}
      <section className="rounded-2xl overflow-hidden bg-[#181818] border border-[#2A2A2A] shadow-2xl">
        <div className="relative h-44 sm:h-60 w-full bg-[#121212] overflow-hidden">
          {artist.headerUrl ? (
            <img
              src={artist.headerUrl}
              alt={`${artist.name} banner`}
              className="w-full h-full object-cover opacity-75"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#241812] via-[#171717] to-[#111111]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-[#181818]/40 to-transparent" />
        </div>

        <div className="relative px-6 sm:px-8 pb-8 -mt-14 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-end gap-5">
            <div className="w-28 h-28 rounded-2xl overflow-hidden bg-[#141414] border-4 border-[#181818] shadow-2xl shrink-0 flex items-center justify-center">
              {artist.avatarUrl ? (
                <img
                  src={artist.avatarUrl}
                  alt={artist.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-serif text-3xl font-bold text-[#F28C45]">
                  {avatarInitial}
                </span>
              )}
            </div>

            <div className="space-y-2 pt-2 sm:pt-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F5F1EA]">
                  {artist.name}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[#A5A5A5]">
                {artist.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#F28C45]" />
                    <span>{artist.location}</span>
                  </span>
                )}
                <span>•</span>
                <span>{followerCount.toLocaleString()} followers</span>
                <span>•</span>
                <span>
                  {albums.length} {albums.length === 1 ? 'release' : 'releases'}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {artist.genres.map((genre) => (
                  <Link
                    key={genre}
                    to={`/genre/${genre.toLowerCase().replace(/\s+/g, '-')}`}
                    className="px-2.5 py-0.5 rounded-full bg-[#222222] hover:bg-[#2C2C2C] border border-[#303030] text-[11px] font-mono text-[#F28C45] transition-colors"
                  >
                    {genre}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={togglingFollow}
              onClick={handleToggleFollow}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold transition-all disabled:opacity-50 ${
                isFollowing
                  ? 'bg-[#242424] hover:bg-[#2E2E2E] text-[#F5F1EA] border border-[#F28C45]/50'
                  : 'bg-[#F28C45] hover:bg-[#E07B34] text-black shadow-lg shadow-[#F28C45]/20'
              }`}
            >
              {isFollowing ? (
                <>
                  <UserCheck className="w-4 h-4 text-[#F28C45]" />
                  <span>Following</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Follow Artist</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Bio & Social Links */}
        <div className="px-6 sm:px-8 pb-6 pt-2 border-t border-[#242424] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <p className="text-sm text-[#D0CBC3] leading-relaxed max-w-3xl">
            {artist.bio || 'Independent artist publishing directly to listeners on Needle.'}
          </p>

          {artist.links && Object.keys(artist.links).length > 0 && (
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {artist.links.website && (
                <a
                  href={artist.links.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-mono text-[#F28C45] hover:underline"
                >
                  <span>Website</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {artist.links.instagram && (
                <a
                  href={artist.links.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA]"
                >
                  <span>Instagram</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {artist.links.twitter && (
                <a
                  href={artist.links.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA]"
                >
                  <span>Twitter</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {artist.links.mastodon && (
                <a
                  href={artist.links.mastodon}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA]"
                >
                  <span>Mastodon</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Published Discography */}
      <section className="space-y-5">
        <div className="flex items-baseline justify-between border-b border-[#242424] pb-2">
          <h2 className="font-serif text-2xl font-bold text-[#F5F1EA]">Discography</h2>
          <span className="text-xs font-mono text-[#6B6B6B]">
            {albums.length} {albums.length === 1 ? 'release' : 'releases'}
          </span>
        </div>

        {albums.length === 0 ? (
          <div className="p-10 text-center rounded-2xl bg-[#161616] border border-[#262626] space-y-2">
            <Disc3 className="w-8 h-8 text-[#6B6B6B] mx-auto" />
            <p className="font-serif text-lg text-[#F5F1EA]">No published releases yet</p>
            <p className="text-xs text-[#A5A5A5]">
              Follow {artist.name} to be notified when their next pressing arrives.
            </p>
          </div>
        ) : (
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
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#242424] text-[#A5A5A5]">
                          {album.genre}
                        </span>
                        <span className="text-[10px] font-mono text-[#6B6B6B]">
                          {album.releaseDate}
                        </span>
                      </div>
                      <h3 className="font-serif text-base font-semibold text-[#F5F1EA] group-hover:text-[#F28C45] line-clamp-1">
                        {album.title}
                      </h3>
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
        )}
      </section>

      {/* Artist Announcements */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 border-b border-[#242424] pb-2">
          <Megaphone className="w-5 h-5 text-[#F28C45]" />
          <h2 className="font-serif text-2xl font-bold text-[#F5F1EA]">
            Studio Dispatches &amp; Announcements
          </h2>
        </div>

        {announcements.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[#161616] border border-[#242424] text-xs text-[#A5A5A5]">
            No studio dispatches posted yet.
          </div>
        ) : (
          <div className="space-y-3">
            {announcements.map((ann) => (
              <article
                key={ann.id}
                className="p-5 rounded-2xl bg-[#181818] border border-[#262626] space-y-2"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-serif text-lg font-semibold text-[#F5F1EA]">
                    {ann.title}
                  </h3>
                  <time className="text-[11px] font-mono text-[#6B6B6B]">
                    {new Date(ann.createdAt).toLocaleDateString()}
                  </time>
                </div>
                <p className="text-sm text-[#D0CBC3] leading-relaxed whitespace-pre-wrap">
                  {ann.body}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default ArtistPage;
