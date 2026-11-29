import React, { useState, useEffect } from 'react';
import {
  X,
  Play,
  Pause,
  Heart,
  ShoppingBag,
  Disc,
  Radio,
  ExternalLink,
  MapPin,
  Calendar,
  Volume2,
  Sparkles,
} from 'lucide-react';
import { Album, Artist } from '../types';
import { useStore } from '../context/StoreContext';
import { usePlayer } from '../context/PlayerContext';
import { api } from '../services/api';

interface AlbumDetailModalProps {
  album: Album | null;
  onClose: () => void;
}

export const AlbumDetailModal: React.FC<AlbumDetailModalProps> = ({ album, onClose }) => {
  const { openCheckout, toggleWishlist, isWishlisted, isPurchased, setActiveTab } = useStore();
  const { playTrack, currentTrack, isPlaying, togglePlay } = usePlayer();

  const [artist, setArtist] = useState<Artist | null>(null);
  const [activeTab, setModalTab] = useState<'tracks' | 'artist' | 'credits'>('tracks');

  useEffect(() => {
    if (album) {
      api.getArtistById(album.artistId).then(setArtist);
    }
  }, [album]);

  if (!album) return null;

  const wishlisted = isWishlisted(album.id);
  const purchased = isPurchased(album.id);

  const formatDuration = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const remainder = Math.floor(sec % 60);
    return `${mins}:${remainder.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-black/80 backdrop-blur-md animate-fadeIn">
      {/* Click outside to close */}
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative z-10 w-full max-w-4xl bg-[#181818] border border-[#2E2E2E] rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        
        {/* Header bar with close button */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#262626] bg-[#141414]">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-[#F28C45]/15 text-[#F28C45] border border-[#F28C45]/30">
              {album.genre}
            </span>
            {purchased && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                In Your Collection
              </span>
            )}
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-[#A5A5A5] hover:text-[#F5F1EA] hover:bg-[#222222] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="overflow-y-auto p-6 space-y-6">
          
          {/* Top Section: Artwork & Primary Info */}
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            
            {/* Artwork with vinyl sleeve look */}
            <div className="relative w-48 h-48 sm:w-56 sm:h-56 shrink-0 rounded-xl overflow-hidden shadow-2xl border border-[#333333] group">
              <img
                src={album.coverUrl}
                alt={album.title}
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => playTrack(album, album.tracks[0])}
                className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
              >
                <div className="w-12 h-12 rounded-full bg-[#F28C45] text-black flex items-center justify-center shadow-lg">
                  <Play className="w-5 h-5 fill-black translate-x-0.5" />
                </div>
              </button>
            </div>

            {/* Info and Actions */}
            <div className="flex-1 space-y-3">
              <div>
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#F5F1EA] leading-snug">
                  {album.title}
                </h1>
                <p className="text-base text-[#F28C45] font-medium mt-0.5">
                  by {album.artistName}
                </p>
              </div>

              {/* Meta pills */}
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#A5A5A5]">
                <span className="flex items-center gap-1 font-mono">
                  <Calendar className="w-3.5 h-3.5" />
                  {album.releaseDate}
                </span>
                <span>•</span>
                <span className="font-mono">{album.tracks.length} tracks</span>
                <span>•</span>
                <div className="flex items-center gap-1">
                  {album.moods.map((m) => (
                    <span key={m} className="px-2 py-0.5 rounded bg-[#242424] text-[10px]">
                      {m}
                    </span>
                  ))}
                </div>
              </div>

              {/* Editorial Quote block */}
              {album.editorialNote && (
                <div className="p-3 rounded-xl bg-[#1E1E1E] border-l-4 border-[#F28C45] text-xs text-[#D8D4CC] italic">
                  "{album.editorialNote}"
                </div>
              )}

              {/* Purchase & Wishlist Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <button
                  onClick={() => openCheckout(album, 'digital')}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-black font-semibold text-xs transition-all shadow-md active:scale-95"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Buy Digital ${album.price.toFixed(2)}</span>
                </button>

                {album.vinylPrice && (
                  <button
                    onClick={() => openCheckout(album, 'vinyl')}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#242424] hover:bg-[#2C2C2C] text-[#F5F1EA] font-mono text-xs border border-[#3A3A3A] transition-all"
                  >
                    <Disc className="w-3.5 h-3.5 text-[#F28C45]" />
                    <span>Vinyl 12" ${album.vinylPrice.toFixed(2)}</span>
                  </button>
                )}

                {album.cassettePrice && (
                  <button
                    onClick={() => openCheckout(album, 'cassette')}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#242424] hover:bg-[#2C2C2C] text-[#F5F1EA] font-mono text-xs border border-[#3A3A3A] transition-all"
                  >
                    <Radio className="w-3.5 h-3.5 text-amber-400" />
                    <span>Cassette ${album.cassettePrice.toFixed(2)}</span>
                  </button>
                )}

                <button
                  onClick={() => toggleWishlist(album.id)}
                  className={`p-2.5 rounded-full border transition-all ${
                    wishlisted
                      ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                      : 'bg-[#222222] text-[#A5A5A5] border-[#333333] hover:text-white'
                  }`}
                  title={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                >
                  <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-400' : ''}`} />
                </button>
              </div>
            </div>
          </div>

          {/* Tab Navigation inside modal */}
          <div className="flex items-center gap-4 border-b border-[#262626] text-xs">
            <button
              onClick={() => setModalTab('tracks')}
              className={`pb-2.5 font-medium tracking-wide transition-colors border-b-2 ${
                activeTab === 'tracks'
                  ? 'border-[#F28C45] text-[#F5F1EA]'
                  : 'border-transparent text-[#A5A5A5] hover:text-[#F5F1EA]'
              }`}
            >
              Tracklist ({album.tracks.length})
            </button>
            <button
              onClick={() => setModalTab('artist')}
              className={`pb-2.5 font-medium tracking-wide transition-colors border-b-2 ${
                activeTab === 'artist'
                  ? 'border-[#F28C45] text-[#F5F1EA]'
                  : 'border-transparent text-[#A5A5A5] hover:text-[#F5F1EA]'
              }`}
            >
              About the Artist
            </button>
            <button
              onClick={() => setModalTab('credits')}
              className={`pb-2.5 font-medium tracking-wide transition-colors border-b-2 ${
                activeTab === 'credits'
                  ? 'border-[#F28C45] text-[#F5F1EA]'
                  : 'border-transparent text-[#A5A5A5] hover:text-[#F5F1EA]'
              }`}
            >
              Album Notes & Tags
            </button>
          </div>

          {/* Tab Content: Tracks */}
          {activeTab === 'tracks' && (
            <div className="space-y-1">
              <div className="divide-y divide-[#222222]">
                {album.tracks.map((track) => {
                  const isThisTrackPlaying = isPlaying && currentTrack?.id === track.id;
                  return (
                    <div
                      key={track.id}
                      onClick={() => {
                        if (isThisTrackPlaying) {
                          togglePlay();
                        } else {
                          playTrack(album, track);
                        }
                      }}
                      className={`group flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
                        isThisTrackPlaying
                          ? 'bg-[#F28C45]/15 text-[#F5F1EA]'
                          : 'hover:bg-[#202020] text-[#A5A5A5]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <button
                          className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                            isThisTrackPlaying
                              ? 'bg-[#F28C45] text-black'
                              : 'bg-[#252525] text-[#A5A5A5] group-hover:bg-[#F28C45] group-hover:text-black'
                          }`}
                        >
                          {isThisTrackPlaying ? (
                            <Pause className="w-3.5 h-3.5 fill-black" />
                          ) : (
                            <Play className="w-3.5 h-3.5 fill-current translate-x-0.2" />
                          )}
                        </button>

                        <span className="font-mono text-xs w-5 text-center text-[#6B6B6B]">
                          {track.trackNumber}
                        </span>

                        <div>
                          <p
                            className={`text-sm font-medium ${
                              isThisTrackPlaying ? 'text-[#F28C45] font-semibold' : 'text-[#F5F1EA]'
                            }`}
                          >
                            {track.title}
                          </p>
                          {isThisTrackPlaying && (
                            <span className="flex items-center gap-1 text-[10px] font-mono text-[#F28C45]">
                              <Volume2 className="w-3 h-3 animate-pulse" />
                              <span>Now Playing Preview</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <span className="font-mono text-xs text-[#6B6B6B]">
                        {formatDuration(track.duration)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab Content: Artist */}
          {activeTab === 'artist' && (
            <div className="space-y-4">
              {artist ? (
                <div className="flex flex-col sm:flex-row gap-4 p-4 rounded-xl bg-[#1E1E1E] border border-[#282828]">
                  <img
                    src={artist.avatarUrl}
                    alt={artist.name}
                    className="w-20 h-20 rounded-full object-cover border-2 border-[#F28C45]/40 shrink-0"
                  />
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif text-lg font-bold text-[#F5F1EA]">
                        {artist.name}
                      </h3>
                      {artist.location && (
                        <span className="flex items-center gap-1 text-xs text-[#A5A5A5]">
                          <MapPin className="w-3.5 h-3.5 text-[#F28C45]" />
                          {artist.location}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#A5A5A5] leading-relaxed">
                      {artist.bio}
                    </p>
                    {artist.links && (
                      <div className="flex items-center gap-3 pt-1">
                        {artist.links.website && (
                          <a
                            href={artist.links.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-[11px] font-mono text-[#F28C45] hover:underline"
                          >
                            <span>Official Website</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {artist.links.instagram && (
                          <a
                            href={artist.links.instagram}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-[11px] font-mono text-[#A5A5A5] hover:underline"
                          >
                            <span>Instagram</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-4 text-xs text-[#A5A5A5]">Loading artist biography...</div>
              )}
            </div>
          )}

          {/* Tab Content: Credits & Tags */}
          {activeTab === 'credits' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <h4 className="text-xs font-mono uppercase tracking-wider text-[#A5A5A5]">
                  Record Description
                </h4>
                <p className="text-xs text-[#C8C4BC] leading-relaxed">
                  {album.description}
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-mono uppercase tracking-wider text-[#A5A5A5]">
                  Acoustic Tags
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {album.tags.map((t) => (
                    <span
                      key={t}
                      className="px-2.5 py-1 rounded-md bg-[#222222] text-[#A5A5A5] text-[11px] font-mono"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
