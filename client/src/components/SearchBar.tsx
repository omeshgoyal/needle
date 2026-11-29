import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Disc, Music, Search, User, X } from 'lucide-react';
import { Album, Artist, Track } from '../types';
import { useStore } from '../context/StoreContext';
import { INITIAL_ALBUMS, INITIAL_ARTISTS } from '../services/mockData';

interface SearchBarProps {
  className?: string;
  placeholder?: string;
  autoFocus?: boolean;
  onSearchSubmit?: (query: string) => void;
}

interface TrackMatch {
  track: Track;
  album: Album;
}

function formatDuration(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  className = '',
  placeholder = 'Search albums, artists, genres, or tracks...',
  autoFocus = false,
  onSearchSubmit,
}) => {
  const navigate = useNavigate();
  const { searchQuery, setSearchQuery } = useStore();

  const [inputValue, setInputValue] = useState(searchQuery);
  const [isOpen, setIsOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [albumResults, setAlbumResults] = useState<Album[]>([]);
  const [artistResults, setArtistResults] = useState<Artist[]>([]);
  const [trackResults, setTrackResults] = useState<TrackMatch[]>([]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const requestIdRef = useRef(0);

  // Sync external searchQuery resets
  useEffect(() => {
    setInputValue(searchQuery);
  }, [searchQuery]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced live search
  useEffect(() => {
    const trimmed = inputValue.trim();
    if (!trimmed) {
      setAlbumResults([]);
      setArtistResults([]);
      setTrackResults([]);
      setIsSearching(false);
      return;
    }

    const currentReqId = ++requestIdRef.current;
    setIsSearching(true);

    const timer = window.setTimeout(async () => {
      const q = trimmed.toLowerCase();
      let albums: Album[] = [];
      let artists: Artist[] = [];

      try {
        const [albRes, artRes] = await Promise.all([
          fetch(`/api/albums?query=${encodeURIComponent(trimmed)}&limit=12`),
          fetch(`/api/artists?query=${encodeURIComponent(trimmed)}`),
        ]);

        if (albRes.ok) {
          const albJson = await albRes.json();
          const list = albJson.albums || albJson.data;
          if (Array.isArray(list)) albums = list;
        }
        if (artRes.ok) {
          const artJson = await artRes.json();
          const list = artJson.artists || artJson.data;
          if (Array.isArray(list)) artists = list;
        }
      } catch {
        // Fallback to local catalogue below
      }

      if (albums.length === 0 && artists.length === 0) {
        albums = INITIAL_ALBUMS.filter(
          (a) =>
            a.title.toLowerCase().includes(q) ||
            a.artistName.toLowerCase().includes(q) ||
            a.genre.toLowerCase().includes(q) ||
            a.tags.some((t) => t.toLowerCase().includes(q)) ||
            a.tracks.some((t) => t.title.toLowerCase().includes(q))
        );
        artists = INITIAL_ARTISTS.filter(
          (ar) =>
            ar.name.toLowerCase().includes(q) ||
            ar.location.toLowerCase().includes(q) ||
            ar.genres.some((g) => g.toLowerCase().includes(q))
        );
      }

      if (requestIdRef.current !== currentReqId) return;

      const matchedTracks: TrackMatch[] = [];
      for (const alb of albums) {
        for (const tr of alb.tracks || []) {
          if (tr.title.toLowerCase().includes(q)) {
            matchedTracks.push({ track: tr, album: alb });
          }
        }
      }
      if (matchedTracks.length === 0) {
        for (const alb of INITIAL_ALBUMS) {
          for (const tr of alb.tracks || []) {
            if (tr.title.toLowerCase().includes(q)) {
              matchedTracks.push({ track: tr, album: alb });
            }
          }
        }
      }

      setAlbumResults(albums.slice(0, 4));
      setArtistResults(artists.slice(0, 4));
      setTrackResults(matchedTracks.slice(0, 4));
      setIsSearching(false);
    }, 220);

    return () => clearTimeout(timer);
  }, [inputValue]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    setSearchQuery(trimmed);
    setIsOpen(false);
    if (onSearchSubmit) {
      onSearchSubmit(trimmed);
    } else {
      navigate(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : '/');
    }
  };

  const handleClear = () => {
    setInputValue('');
    setSearchQuery('');
    setAlbumResults([]);
    setArtistResults([]);
    setTrackResults([]);
    setIsOpen(false);
    onSearchSubmit?.('');
  };

  const hasAnyResults =
    albumResults.length > 0 || artistResults.length > 0 || trackResults.length > 0;

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <form onSubmit={handleSubmit} className="relative w-full">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A5A5A5] pointer-events-none" />
        <input
          type="text"
          value={inputValue}
          autoFocus={autoFocus}
          onFocus={() => {
            if (inputValue.trim().length > 0) setIsOpen(true);
          }}
          onChange={(e) => {
            const next = e.target.value;
            setInputValue(next);
            setIsOpen(next.trim().length > 0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setIsOpen(false);
          }}
          placeholder={placeholder}
          aria-label="Search Needle catalogue"
          className="w-full bg-[#181818] border border-[#2C2C2C] focus:border-[#F28C45] rounded-full pl-10 pr-9 py-2.5 text-sm text-[#F5F1EA] placeholder-[#6B6B6B] focus:outline-none transition-all shadow-inner"
        />
        {inputValue && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </form>

      {/* Live Preview Dropdown */}
      {isOpen && inputValue.trim().length > 0 && (
        <div className="absolute left-0 right-0 mt-2 z-50 bg-[#1A1A1A] border border-[#2E2E2E] rounded-2xl shadow-2xl overflow-hidden max-h-[70vh] overflow-y-auto">
          {isSearching ? (
            <div className="px-4 py-5 text-xs font-mono text-[#A5A5A5] text-center">
              Searching Needle catalogue...
            </div>
          ) : !hasAnyResults ? (
            <div className="px-4 py-5 text-center space-y-1">
              <p className="text-xs text-[#F5F1EA]">No instant matches for &ldquo;{inputValue}&rdquo;</p>
              <p className="text-[11px] font-mono text-[#6B6B6B]">
                Press Enter to filter the full catalogue
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#242424]">
              {/* Albums */}
              {albumResults.length > 0 && (
                <div className="p-2">
                  <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[#6B6B6B] flex items-center gap-1.5">
                    <Disc className="w-3 h-3 text-[#F28C45]" />
                    <span>Albums</span>
                  </div>
                  {albumResults.map((album) => (
                    <button
                      key={album.id}
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        navigate(`/album/${album.slug || album.id}`);
                      }}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-[#242424] transition-colors text-left"
                    >
                      <img
                        src={album.coverUrl}
                        alt={album.title}
                        className="w-9 h-9 rounded-md object-cover border border-[#303030] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#F5F1EA] truncate">
                          {album.title}
                        </p>
                        <p className="text-[11px] text-[#A5A5A5] truncate">
                          {album.artistName} • {album.genre}
                        </p>
                      </div>
                      <span className="text-[11px] font-mono text-[#F28C45] shrink-0">
                        ${album.price.toFixed(2)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Artists */}
              {artistResults.length > 0 && (
                <div className="p-2">
                  <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[#6B6B6B] flex items-center gap-1.5">
                    <User className="w-3 h-3 text-[#F28C45]" />
                    <span>Artists</span>
                  </div>
                  {artistResults.map((artist) => (
                    <button
                      key={artist.id}
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        navigate(`/artist/${artist.slug || artist.id}`);
                      }}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-[#242424] transition-colors text-left"
                    >
                      {artist.avatarUrl ? (
                        <img
                          src={artist.avatarUrl}
                          alt={artist.name}
                          className="w-9 h-9 rounded-full object-cover border border-[#303030] shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-[#242424] flex items-center justify-center text-xs font-serif text-[#F28C45] shrink-0">
                          {artist.name[0]}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#F5F1EA] truncate">
                          {artist.name}
                        </p>
                        <p className="text-[11px] text-[#A5A5A5] truncate">
                          {artist.location || artist.genres.join(', ')}
                        </p>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#222222] text-[#A5A5A5] shrink-0">
                        {artist.genres[0] || 'Artist'}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Tracks */}
              {trackResults.length > 0 && (
                <div className="p-2">
                  <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[#6B6B6B] flex items-center gap-1.5">
                    <Music className="w-3 h-3 text-[#F28C45]" />
                    <span>Tracks</span>
                  </div>
                  {trackResults.map(({ track, album }) => (
                    <button
                      key={`${album.id}-${track.id}`}
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        navigate(`/album/${album.slug || album.id}`);
                      }}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-[#242424] transition-colors text-left"
                    >
                      <img
                        src={album.coverUrl}
                        alt={album.title}
                        className="w-8 h-8 rounded object-cover border border-[#303030] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[#F5F1EA] truncate">
                          {track.title}
                        </p>
                        <p className="text-[11px] text-[#A5A5A5] truncate">
                          {album.title} — {album.artistName}
                        </p>
                      </div>
                      <span className="text-[11px] font-mono text-[#6B6B6B] shrink-0">
                        {formatDuration(track.duration)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Enter footer */}
              <button
                type="button"
                onClick={handleSubmit}
                className="w-full px-4 py-2.5 text-center text-xs font-mono text-[#F28C45] hover:bg-[#222222] transition-colors"
              >
                View all catalogue results for &ldquo;{inputValue.trim()}&rdquo; →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchBar;
