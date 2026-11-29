import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  Disc,
  Heart,
  ListPlus,
  MessageSquare,
  Pause,
  Play,
  Radio,
  ShoppingBag,
  ShoppingCart,
  Star,
  ThumbsUp,
  Trash2,
  Volume2,
} from 'lucide-react';
import { Album, Artist, CartItem, Comment, ReleaseFormat } from '../types';
import { useStore } from '../context/StoreContext';
import { usePlayer } from '../context/PlayerContext';
import { useAuth } from '../context/AuthContext';
import { INITIAL_ALBUMS, INITIAL_ARTISTS } from '../services/mockData';

const RECENTLY_VIEWED_KEY = 'needle_recently_viewed';
const CART_STORAGE_KEY = 'needle_cart';
const MAX_RECENTLY_VIEWED = 20;

function formatDuration(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

function recordAlbumView(album: Album): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const raw = window.localStorage.getItem(RECENTLY_VIEWED_KEY);
    const parsed: unknown[] = raw ? JSON.parse(raw) : [];
    const safe = Array.isArray(parsed) ? parsed : [];
    const filtered = safe.filter((item) => {
      if (typeof item === 'string') return item !== album.id;
      if (item && typeof item === 'object' && 'id' in item) {
        return (item as { id?: string }).id !== album.id;
      }
      return true;
    });
    const updated = [album, ...filtered].slice(0, MAX_RECENTLY_VIEWED);
    window.localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('needle:history-updated', { detail: { album } }));
  } catch {
    // Ignore storage errors
  }
}

function persistLocalCartItem(album: Album, format: ReleaseFormat, unitPrice: number): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    const current: CartItem[] = raw ? JSON.parse(raw) : [];
    const safe = Array.isArray(current) ? current : [];
    const existing = safe.find((i) => i.albumId === album.id && i.format === format);
    if (existing) {
      existing.quantity = format === 'digital' ? 1 : existing.quantity + 1;
      existing.unitPrice = unitPrice;
    } else {
      safe.push({
        id: `ci-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        albumId: album.id,
        album,
        format,
        quantity: 1,
        unitPrice,
        addedAt: new Date().toISOString(),
      });
    }
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(safe));
    window.dispatchEvent(new CustomEvent('needle:cart-updated', { detail: { items: safe } }));
  } catch {
    // Ignore storage errors
  }
}

export const AlbumPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const storeCtx = useStore();
  const { toggleWishlist, isWishlisted, isPurchased, openCheckout, showToast } = storeCtx;
  const { playTrack, playAlbum, addToQueue, addAlbumToQueue, currentTrack, isPlaying, togglePlay } =
    usePlayer();
  const { user, accessToken } = useAuth();

  const [album, setAlbum] = useState<Album | null>(null);
  const [artist, setArtist] = useState<Artist | null>(null);
  const [otherReleases, setOtherReleases] = useState<Album[]>([]);
  const [relatedAlbums, setRelatedAlbums] = useState<Album[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [likeCount, setLikeCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);

  const [selectedFormat, setSelectedFormat] = useState<ReleaseFormat>('digital');
  const [addingToCart, setAddingToCart] = useState(false);
  const [togglingLike, setTogglingLike] = useState(false);

  // Comment composer state
  const [commentText, setCommentText] = useState('');
  const [commentRating, setCommentRating] = useState<number | undefined>(undefined);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);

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

    const loadAlbum = async () => {
      try {
        const headers: HeadersInit = accessToken
          ? { Authorization: `Bearer ${accessToken}` }
          : {};
        const res = await fetch(`/api/albums/${encodeURIComponent(id)}`, { headers });

        if (res.status === 404) {
          if (!cancelled) {
            setNotFound(true);
            setAlbum(null);
          }
          return;
        }

        if (res.ok) {
          const json = await res.json();
          const detail = json.data || json.album;
          if (!cancelled && detail && detail.id) {
            setAlbum(detail);
            setArtist(detail.artist || null);
            setOtherReleases(Array.isArray(detail.otherReleases) ? detail.otherReleases : []);
            setRelatedAlbums(Array.isArray(detail.relatedAlbums) ? detail.relatedAlbums : []);
            setComments(Array.isArray(detail.comments) ? detail.comments : []);
            setLikeCount(
              typeof detail.likeCount === 'number'
                ? detail.likeCount
                : detail.favoriteCount || 0
            );
            setIsLiked(Boolean(detail.isLiked));
            setSelectedFormat('digital');
            recordAlbumView(detail);
            return;
          }
        }
      } catch {
        // Fallback to local mock data below
      } finally {
        if (!cancelled) setLoading(false);
      }

      const localAlbum = INITIAL_ALBUMS.find((a) => a.id === id || a.slug === id);
      if (!cancelled) {
        if (!localAlbum) {
          setNotFound(true);
          setAlbum(null);
        } else {
          setAlbum(localAlbum);
          setArtist(INITIAL_ARTISTS.find((ar) => ar.id === localAlbum.artistId) || null);
          setOtherReleases(
            INITIAL_ALBUMS.filter(
              (a) => a.artistId === localAlbum.artistId && a.id !== localAlbum.id
            )
          );
          setRelatedAlbums(
            INITIAL_ALBUMS.filter(
              (a) =>
                a.id !== localAlbum.id &&
                a.artistId !== localAlbum.artistId &&
                (a.genre === localAlbum.genre ||
                  a.moods.some((m) => localAlbum.moods.includes(m)))
            ).slice(0, 4)
          );
          setComments([]);
          setLikeCount(localAlbum.likeCount ?? localAlbum.favoriteCount ?? 0);
          setIsLiked(false);
          setSelectedFormat('digital');
          recordAlbumView(localAlbum);
        }
      }
    };

    loadAlbum();
    return () => {
      cancelled = true;
    };
  }, [id, accessToken]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#2C2C2C] border-t-[#F28C45] rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-[#A5A5A5]">Loading album details...</p>
        </div>
      </div>
    );
  }

  if (notFound || !album) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-[#1C1C1C] border border-[#2C2C2C] rounded-2xl p-8 text-center space-y-4">
          <h1 className="font-serif text-2xl font-semibold text-[#F5F1EA]">Album Not Found</h1>
          <p className="text-xs text-[#A5A5A5]">
            This release could not be found or is no longer published.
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

  const wishlisted = isWishlisted(album.id);
  const purchased = isPurchased(album.id);
  const isAlbumPlaying =
    isPlaying && currentTrack && album.tracks.some((t) => t.id === currentTrack.id);

  const formats: Array<{ key: ReleaseFormat; label: string; price: number }> = [
    { key: 'digital', label: 'Digital Lossless', price: album.price },
  ];
  if (album.vinylPrice) {
    formats.push({ key: 'vinyl', label: 'Vinyl 12" LP', price: album.vinylPrice });
  }
  if (album.cassettePrice) {
    formats.push({ key: 'cassette', label: 'Cassette Tape', price: album.cassettePrice });
  }
  const activeFormatObj = formats.find((f) => f.key === selectedFormat) || formats[0];

  const handleAddToCart = async () => {
    setAddingToCart(true);
    try {
      const storeAddToCart = (storeCtx as unknown as {
        addToCart?: (album: Album, format: ReleaseFormat, quantity?: number) => Promise<void>;
      }).addToCart;

      if (typeof storeAddToCart === 'function') {
        await storeAddToCart(album, activeFormatObj.key, 1);
      } else {
        persistLocalCartItem(album, activeFormatObj.key, activeFormatObj.price);
        if (accessToken) {
          await fetch('/api/cart', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
              albumId: album.id,
              format: activeFormatObj.key,
              quantity: 1,
            }),
          }).catch(() => {});
        }
        showToast(
          `Added "${album.title}" (${activeFormatObj.label}) to cart`,
          'success'
        );
      }
    } finally {
      setAddingToCart(false);
    }
  };

  const handleToggleLike = async () => {
    if (!accessToken) {
      showToast('Sign in to like releases and save favorites', 'info');
      navigate('/auth');
      return;
    }

    setTogglingLike(true);
    try {
      const res = await fetch(`/api/social/like/${encodeURIComponent(album.id)}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (res.ok) {
        const json = await res.json();
        setIsLiked(Boolean(json.isLiked));
        if (typeof json.likeCount === 'number') setLikeCount(json.likeCount);
        showToast(json.isLiked ? `Liked "${album.title}"` : `Removed like from "${album.title}"`, 'info');
      }
    } catch {
      showToast('Unable to update like right now', 'info');
    } finally {
      setTogglingLike(false);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCommentError(null);

    if (!accessToken) {
      navigate('/auth');
      return;
    }

    const trimmed = commentText.trim();
    if (trimmed.length < 1 || trimmed.length > 2000) {
      setCommentError('Review must be between 1 and 2000 characters.');
      return;
    }

    setSubmittingComment(true);
    try {
      const res = await fetch(`/api/social/comments/${encodeURIComponent(album.id)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          content: trimmed,
          ...(commentRating ? { rating: commentRating } : {}),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setCommentError(json.error || 'Failed to post review.');
        return;
      }
      const created: Comment | undefined = json.comment || json.data;
      if (created) {
        setComments((prev) => [created, ...prev]);
      }
      setCommentText('');
      setCommentRating(undefined);
      showToast('Review posted', 'success');
    } catch {
      setCommentError('Network error while posting review.');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!accessToken) return;
    setDeletingCommentId(commentId);
    try {
      const res = await fetch(
        `/api/social/comments/${encodeURIComponent(album.id)}/${encodeURIComponent(commentId)}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
      if (res.ok) {
        setComments((prev) => prev.filter((c) => c.id !== commentId));
        showToast('Comment deleted', 'info');
      } else {
        const json = await res.json().catch(() => ({}));
        showToast(json.error || 'Unable to delete comment', 'info');
      }
    } finally {
      setDeletingCommentId(null);
    }
  };

  const renderMiniAlbumCard = (item: Album) => (
    <Link
      key={item.id}
      to={`/album/${item.slug || item.id}`}
      className="group bg-[#181818] hover:bg-[#1F1F1F] border border-[#262626] hover:border-[#3A3A3A] rounded-xl overflow-hidden transition-all flex flex-col"
    >
      <div className="relative aspect-square bg-[#121212] overflow-hidden">
        <img
          src={item.coverUrl}
          alt={item.title}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-[11px] font-mono text-[#F5F1EA]">
          ${item.price.toFixed(2)}
        </span>
      </div>
      <div className="p-3 space-y-0.5">
        <h3 className="font-serif text-sm font-semibold text-[#F5F1EA] group-hover:text-[#F28C45] truncate">
          {item.title}
        </h3>
        <p className="text-xs text-[#A5A5A5] truncate">{item.artistName}</p>
      </div>
    </Link>
  );

  return (
    <div className="space-y-12 pb-14">
      <div className="flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Discover</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            to={`/genre/${album.genre.toLowerCase().replace(/\s+/g, '-')}`}
            className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-[#1C1C1C] border border-[#2C2C2C] text-[#F28C45] hover:border-[#F28C45]"
          >
            {album.genre}
          </Link>
          {purchased && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <Check className="w-3 h-3" />
              <span>In Collection</span>
            </span>
          )}
        </div>
      </div>

      {/* Main Bandcamp-inspired Two-Column Album Layout */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Info, Tracklist, Notes */}
        <div className="lg:col-span-7 space-y-6 order-2 lg:order-1">
          <div className="space-y-2">
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F5F1EA] leading-tight">
              {album.title}
            </h1>
            <p className="text-base sm:text-lg text-[#A5A5A5]">
              by{' '}
              <Link
                to={`/artist/${artist?.slug || album.artistId}`}
                className="text-[#F28C45] hover:text-[#FF9E5C] font-semibold hover:underline underline-offset-4"
              >
                {album.artistName}
              </Link>
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-mono text-[#A5A5A5]">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#F28C45]" />
                <span>Released {album.releaseDate}</span>
              </span>
              <span>•</span>
              <span>{album.tracks.length} tracks</span>
              {typeof album.playCount === 'number' && album.playCount > 0 && (
                <>
                  <span>•</span>
                  <span>{album.playCount.toLocaleString()} plays</span>
                </>
              )}
            </div>
          </div>

          {album.editorialNote && (
            <div className="p-4 rounded-xl bg-[#181818] border-l-4 border-[#F28C45] text-sm text-[#D8D4CC] italic leading-relaxed">
              &ldquo;{album.editorialNote}&rdquo;
            </div>
          )}

          <p className="text-sm text-[#C8C4BC] leading-relaxed">{album.description}</p>

          {/* Moods & Tags */}
          <div className="flex flex-wrap items-center gap-2">
            {album.moods.map((mood) => (
              <span
                key={mood}
                className="px-2.5 py-1 rounded-full bg-[#1C1C1C] border border-[#2C2C2C] text-[11px] font-mono text-[#F28C45]"
              >
                {mood}
              </span>
            ))}
            {album.tags.map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-1 rounded-md bg-[#161616] border border-[#242424] text-[11px] font-mono text-[#A5A5A5]"
              >
                #{tag}
              </span>
            ))}
          </div>

          {/* Tracklist */}
          <div className="bg-[#161616] border border-[#262626] rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#242424] flex items-center justify-between gap-3 bg-[#141414]">
              <h2 className="font-serif text-lg font-semibold text-[#F5F1EA]">Tracklist</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (isAlbumPlaying) togglePlay();
                    else playAlbum(album, 0);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-black text-xs font-semibold transition-colors"
                >
                  {isAlbumPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-black" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-black" />
                      <span>Play All</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    addAlbumToQueue(album);
                    showToast(`Queued all ${album.tracks.length} tracks from "${album.title}"`, 'info');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#222222] hover:bg-[#2A2A2A] text-[#F5F1EA] text-xs font-mono border border-[#333333] transition-colors"
                >
                  <ListPlus className="w-3.5 h-3.5 text-[#F28C45]" />
                  <span>Queue Album</span>
                </button>
              </div>
            </div>

            <div className="divide-y divide-[#202020]">
              {album.tracks.map((track) => {
                const isThisPlaying = isPlaying && currentTrack?.id === track.id;
                return (
                  <div
                    key={track.id}
                    className={`group flex items-center justify-between gap-3 px-4 py-3 transition-colors ${
                      isThisPlaying ? 'bg-[#F28C45]/10' : 'hover:bg-[#1D1D1D]'
                    }`}
                  >
                    <div
                      onClick={() => {
                        if (isThisPlaying) togglePlay();
                        else playTrack(album, track);
                      }}
                      className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                    >
                      <button
                        type="button"
                        aria-label={isThisPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          isThisPlaying
                            ? 'bg-[#F28C45] text-black'
                            : 'bg-[#242424] text-[#A5A5A5] group-hover:bg-[#F28C45] group-hover:text-black'
                        }`}
                      >
                        {isThisPlaying ? (
                          <Pause className="w-3.5 h-3.5 fill-black" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-current translate-x-0.5" />
                        )}
                      </button>

                      <span className="font-mono text-xs w-5 text-center text-[#6B6B6B] shrink-0">
                        {track.trackNumber}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm truncate ${
                            isThisPlaying
                              ? 'text-[#F28C45] font-semibold'
                              : 'text-[#F5F1EA] font-medium'
                          }`}
                        >
                          {track.title}
                        </p>
                        {isThisPlaying && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#F28C45]">
                            <Volume2 className="w-3 h-3 animate-pulse" />
                            <span>Now Playing</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-xs text-[#6B6B6B]">
                        {formatDuration(track.duration)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          addToQueue(album, track);
                          showToast(`Added "${track.title}" to queue`, 'info');
                        }}
                        className="px-2.5 py-1 rounded-md bg-[#222222] hover:bg-[#2C2C2C] text-[11px] font-mono text-[#A5A5A5] hover:text-[#F5F1EA] border border-[#2E2E2E] transition-colors inline-flex items-center gap-1"
                        title="Add to Queue"
                      >
                        <ListPlus className="w-3 h-3 text-[#F28C45]" />
                        <span className="hidden sm:inline">Add to Queue</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Cover Art, Format Selector, Buy/Cart/Wishlist/Like */}
        <div className="lg:col-span-5 space-y-5 order-1 lg:order-2">
          <div className="relative rounded-2xl overflow-hidden border border-[#2E2E2E] bg-[#161616] shadow-2xl aspect-square group">
            <img
              src={album.coverUrl}
              alt={album.title}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => {
                if (isAlbumPlaying) togglePlay();
                else if (album.tracks[0]) playTrack(album, album.tracks[0]);
              }}
              className="absolute bottom-4 right-4 w-12 h-12 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-black flex items-center justify-center shadow-xl transition-transform hover:scale-105"
              title={isAlbumPlaying ? 'Pause' : 'Listen'}
            >
              {isAlbumPlaying ? (
                <Pause className="w-5 h-5 fill-black" />
              ) : (
                <Play className="w-5 h-5 fill-black translate-x-0.5" />
              )}
            </button>
          </div>

          {/* Purchase & Format Card */}
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-2xl p-5 space-y-4">
            <div className="space-y-2">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]">
                Select Release Format
              </p>
              <div className="grid grid-cols-1 gap-2">
                {formats.map((fmt) => {
                  const active = activeFormatObj.key === fmt.key;
                  return (
                    <button
                      key={fmt.key}
                      type="button"
                      onClick={() => setSelectedFormat(fmt.key)}
                      className={`flex items-center justify-between px-4 py-2.5 rounded-xl border text-xs transition-all ${
                        active
                          ? 'bg-[#F28C45]/15 border-[#F28C45] text-[#F5F1EA]'
                          : 'bg-[#141414] border-[#282828] text-[#A5A5A5] hover:text-[#F5F1EA]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 font-medium">
                        {fmt.key === 'vinyl' && <Disc className="w-4 h-4 text-[#F28C45]" />}
                        {fmt.key === 'cassette' && <Radio className="w-4 h-4 text-amber-400" />}
                        {fmt.key === 'digital' && <ShoppingBag className="w-4 h-4 text-[#F28C45]" />}
                        <span>{fmt.label}</span>
                      </span>
                      <span className="font-mono font-semibold text-[#F5F1EA]">
                        ${fmt.price.toFixed(2)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={addingToCart}
                onClick={handleAddToCart}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#242424] hover:bg-[#2E2E2E] text-[#F5F1EA] border border-[#383838] text-xs font-semibold transition-all disabled:opacity-50"
              >
                <ShoppingCart className="w-4 h-4 text-[#F28C45]" />
                <span>{addingToCart ? 'Adding...' : 'Add to Cart'}</span>
              </button>

              <button
                type="button"
                onClick={() => openCheckout(album, activeFormatObj.key)}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#F28C45] hover:bg-[#E07B34] text-black text-xs font-semibold transition-all shadow-lg shadow-[#F28C45]/20"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Buy Now ${activeFormatObj.price.toFixed(2)}</span>
              </button>
            </div>

            {/* Social Actions: Wishlist + Like */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => toggleWishlist(album.id)}
                className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-medium transition-all ${
                  wishlisted
                    ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                    : 'bg-[#141414] border-[#2A2A2A] text-[#A5A5A5] hover:text-[#F5F1EA]'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-rose-400 text-rose-400' : ''}`} />
                <span>{wishlisted ? 'Wishlisted' : 'Wishlist'}</span>
              </button>

              <button
                type="button"
                disabled={togglingLike}
                onClick={handleToggleLike}
                className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-medium transition-all disabled:opacity-50 ${
                  isLiked
                    ? 'bg-[#F28C45]/20 border-[#F28C45]/50 text-[#F28C45]'
                    : 'bg-[#141414] border-[#2A2A2A] text-[#A5A5A5] hover:text-[#F5F1EA]'
                }`}
              >
                <ThumbsUp className={`w-3.5 h-3.5 ${isLiked ? 'fill-[#F28C45]' : ''}`} />
                <span>
                  {isLiked ? 'Liked' : 'Like'} ({likeCount})
                </span>
              </button>
            </div>
          </div>

          {/* Artist Mini Card */}
          {artist && (
            <Link
              to={`/artist/${artist.slug || artist.id}`}
              className="flex items-center gap-4 p-4 rounded-2xl bg-[#181818] hover:bg-[#1E1E1E] border border-[#2A2A2A] transition-colors"
            >
              <img
                src={artist.avatarUrl}
                alt={artist.name}
                className="w-12 h-12 rounded-full object-cover border border-[#383838] shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#F28C45]">
                  Artist Profile
                </p>
                <p className="font-serif text-base font-semibold text-[#F5F1EA] truncate">
                  {artist.name}
                </p>
                {artist.location && (
                  <p className="text-xs text-[#A5A5A5] truncate">{artist.location}</p>
                )}
              </div>
              <span className="text-xs font-mono text-[#F28C45]">Visit →</span>
            </Link>
          )}
        </div>
      </section>

      {/* Other Releases by Artist */}
      {otherReleases.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between border-b border-[#242424] pb-2">
            <h2 className="font-serif text-2xl font-bold text-[#F5F1EA]">
              Other Releases by {album.artistName}
            </h2>
            <Link
              to={`/artist/${artist?.slug || album.artistId}`}
              className="text-xs font-mono text-[#F28C45] hover:underline"
            >
              Full Discography →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {otherReleases.map(renderMiniAlbumCard)}
          </div>
        </section>
      )}

      {/* Related Albums */}
      {relatedAlbums.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between border-b border-[#242424] pb-2">
            <h2 className="font-serif text-2xl font-bold text-[#F5F1EA]">Related Albums</h2>
            <Link
              to={`/genre/${album.genre.toLowerCase().replace(/\s+/g, '-')}`}
              className="text-xs font-mono text-[#F28C45] hover:underline"
            >
              More {album.genre} →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {relatedAlbums.slice(0, 4).map(renderMiniAlbumCard)}
          </div>
        </section>
      )}

      {/* Comments & Listener Reviews */}
      <section className="space-y-5 pt-4 border-t border-[#242424]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-[#F28C45]" />
            <h2 className="font-serif text-2xl font-bold text-[#F5F1EA]">
              Listener Notes &amp; Reviews
            </h2>
          </div>
          <span className="text-xs font-mono text-[#6B6B6B]">
            {comments.length} {comments.length === 1 ? 'review' : 'reviews'}
          </span>
        </div>

        {/* Add Comment Form */}
        {accessToken ? (
          <form
            onSubmit={handleCommentSubmit}
            className="bg-[#181818] border border-[#2A2A2A] rounded-2xl p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="album-comment-input"
                className="text-xs font-mono uppercase tracking-wider text-[#A5A5A5]"
              >
                Share your listening notes
              </label>

              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-mono text-[#6B6B6B] mr-1">Rating:</span>
                {[1, 2, 3, 4, 5].map((star) => {
                  const selected = commentRating !== undefined && star <= commentRating;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() =>
                        setCommentRating((prev) => (prev === star ? undefined : star))
                      }
                      aria-label={`Rate ${star} out of 5`}
                      className="p-0.5 text-[#F28C45] transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          selected ? 'fill-[#F28C45] text-[#F28C45]' : 'text-[#444444]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {commentError && (
              <p className="text-xs text-red-400 font-mono">{commentError}</p>
            )}

            <textarea
              id="album-comment-input"
              rows={3}
              maxLength={2000}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a review or favorite moment from this pressing..."
              className="w-full bg-[#121212] border border-[#2C2C2C] focus:border-[#F28C45] rounded-xl px-4 py-3 text-sm text-[#F5F1EA] placeholder-[#6B6B6B] focus:outline-none resize-none"
            />

            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono text-[#6B6B6B]">
                {commentText.length}/2000
              </span>
              <button
                type="submit"
                disabled={submittingComment || commentText.trim().length === 0}
                className="px-5 py-2 rounded-full bg-[#F28C45] hover:bg-[#E07B34] disabled:opacity-50 text-black text-xs font-semibold transition-colors"
              >
                {submittingComment ? 'Posting...' : 'Post Review'}
              </button>
            </div>
          </form>
        ) : (
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#F5F1EA]">
                Want to leave a review for {album.title}?
              </p>
              <p className="text-xs text-[#A5A5A5]">
                Sign in to share listener notes, star ratings, and support independent artists.
              </p>
            </div>
            <Link
              to="/auth"
              className="px-4 py-2 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-black text-xs font-semibold shrink-0 transition-colors"
            >
              Sign In to Comment
            </Link>
          </div>
        )}

        {/* Comments List */}
        {comments.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-[#151515] border border-[#242424] text-xs text-[#A5A5A5]">
            No listener reviews yet. Be the first to share your thoughts on this record.
          </div>
        ) : (
          <div className="space-y-3">
            {comments.map((comment) => {
              const isOwn = Boolean(user && comment.userId === user.id);
              const initial = (comment.displayName || comment.username || 'L')[0].toUpperCase();
              return (
                <div
                  key={comment.id}
                  className="p-4 rounded-xl bg-[#181818] border border-[#262626] flex gap-3.5 items-start"
                >
                  <div className="w-9 h-9 rounded-full overflow-hidden bg-[#121212] border border-[#303030] flex items-center justify-center shrink-0">
                    {comment.avatarUrl ? (
                      <img
                        src={comment.avatarUrl}
                        alt={comment.displayName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-serif text-sm text-[#F28C45]">{initial}</span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/u/${comment.username}`}
                          className="text-sm font-semibold text-[#F5F1EA] hover:text-[#F28C45] transition-colors"
                        >
                          {comment.displayName}
                        </Link>
                        <span className="text-xs font-mono text-[#6B6B6B]">
                          @{comment.username}
                        </span>
                        {comment.rating && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F28C45]/15 text-[#F28C45] text-[10px] font-mono">
                            <Star className="w-3 h-3 fill-[#F28C45]" />
                            <span>{comment.rating}/5</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono text-[#6B6B6B]">
                          {new Date(comment.createdAt).toLocaleDateString()}
                        </span>
                        {isOwn && (
                          <button
                            type="button"
                            disabled={deletingCommentId === comment.id}
                            onClick={() => handleDeleteComment(comment.id)}
                            title="Delete your comment"
                            className="p-1 rounded text-[#A5A5A5] hover:text-red-400 transition-colors disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-sm text-[#D0CBC3] leading-relaxed whitespace-pre-wrap">
                      {comment.content}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default AlbumPage;
