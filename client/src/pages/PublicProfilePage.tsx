import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Disc,
  FileAudio,
  Lock,
  MapPin,
  Mic2,
  Radio,
  ShoppingBag,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Artist, CollectionItem, Profile } from '../types';

interface PublicProfileResponse {
  success: boolean;
  profile: Omit<Profile, 'email'>;
  artist: Artist | null;
  collectionPrivate: boolean;
  collection?: CollectionItem[];
  error?: string;
}

export const PublicProfilePage: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const { user, accessToken } = useAuth();

  const [data, setData] = useState<PublicProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!username) {
      setError('Listener username is missing.');
      setLoading(false);
      return;
    }

    let cancelled = false;

    const loadProfile = async () => {
      setLoading(true);
      setError(null);
      try {
        const headers: HeadersInit = {};
        if (accessToken) {
          headers.Authorization = `Bearer ${accessToken}`;
        }

        const res = await fetch(`/api/profiles/${encodeURIComponent(username)}`, { headers });
        const json = await res.json().catch(() => ({}));

        if (cancelled) return;

        if (!res.ok || !json.profile) {
          setError(json.error || 'Listener profile not found.');
          setData(null);
          return;
        }

        setData(json as PublicProfileResponse);
      } catch {
        if (!cancelled) {
          setError('Unable to load listener profile right now.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [username, accessToken]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#111111] text-[#F5F1EA] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#2C2C2C] border-t-[#F28C45] rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-[#A5A5A5]">Loading listener shelf...</p>
        </div>
      </div>
    );
  }

  if (error || !data?.profile) {
    return (
      <div className="min-h-screen bg-[#111111] text-[#F5F1EA] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-[#1C1C1C] border border-[#2C2C2C] rounded-2xl p-8 text-center space-y-4">
          <h1 className="font-serif text-2xl font-semibold text-[#F5F1EA]">
            Profile Not Found
          </h1>
          <p className="text-xs text-[#A5A5A5]">
            {error || `No listener found with handle @${username}.`}
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F28C45] text-[#111111] text-xs font-semibold hover:bg-[#E07B34] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Needle</span>
          </Link>
        </div>
      </div>
    );
  }

  const { profile, artist, collectionPrivate, collection = [] } = data;
  const isOwner = Boolean(user && user.id === profile.id);
  const showPrivateNotice =
    collectionPrivate || (!profile.publicCollection && !isOwner);
  const avatarInitial = (profile.displayName || profile.username || 'N')[0].toUpperCase();

  return (
    <div className="min-h-screen bg-[#111111] text-[#F5F1EA] pb-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Catalog</span>
          </Link>

          {isOwner && (
            <Link
              to="/profile"
              className="px-3.5 py-1.5 rounded-lg bg-[#1C1C1C] hover:bg-[#252525] border border-[#2C2C2C] text-xs font-mono text-[#F28C45] transition-colors"
            >
              Edit Profile
            </Link>
          )}
        </div>

        {/* Listener Header Card */}
        <section className="bg-[#1C1C1C] border border-[#2C2C2C] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-start sm:items-center">
          <div className="w-24 h-24 rounded-full overflow-hidden bg-[#141414] border border-[#333333] flex items-center justify-center shrink-0">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-serif text-3xl font-semibold text-[#F28C45]">
                {avatarInitial}
              </span>
            )}
          </div>

          <div className="flex-1 space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-serif text-3xl font-semibold text-[#F5F1EA] truncate">
                {profile.displayName}
              </h1>
              {profile.isArtist && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F28C45]/15 border border-[#F28C45]/40 text-[11px] font-mono text-[#F28C45]">
                  <Mic2 className="w-3 h-3" />
                  <span>Artist</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-[#A5A5A5]">
              <span>@{profile.username}</span>
              {profile.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#F28C45]" />
                  <span>{profile.location}</span>
                </span>
              )}
              {profile.createdAt && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#6B6B6B]" />
                  <span>Joined {new Date(profile.createdAt).toLocaleDateString()}</span>
                </span>
              )}
            </div>

            {profile.bio && (
              <p className="text-sm text-[#D0CBC3] leading-relaxed max-w-2xl">
                {profile.bio}
              </p>
            )}

            {artist && (
              <div className="pt-1">
                <Link
                  to={`/artists/${artist.slug || artist.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-[#F28C45] hover:text-[#FF9E5C] transition-colors"
                >
                  <span>Artist Page: {artist.name}</span>
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Collection Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#242424] pb-3">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#F28C45]" />
              <h2 className="font-serif text-2xl font-semibold text-[#F5F1EA]">
                Collection
              </h2>
            </div>

            {!showPrivateNotice && (
              <span className="font-mono text-xs text-[#A5A5A5]">
                {collection.length} {collection.length === 1 ? 'release' : 'releases'}
              </span>
            )}
          </div>

          {showPrivateNotice ? (
            <div className="bg-[#1C1C1C] border border-[#2C2C2C] rounded-2xl p-10 text-center space-y-3">
              <div className="w-11 h-11 rounded-full bg-[#141414] border border-[#2C2C2C] flex items-center justify-center mx-auto text-[#A5A5A5]">
                <Lock className="w-5 h-5" />
              </div>
              <p className="font-serif text-xl text-[#F5F1EA]">
                This listener&apos;s collection is private
              </p>
              <p className="text-xs text-[#A5A5A5] max-w-md mx-auto">
                @{profile.username} keeps their record shelf private.
              </p>
            </div>
          ) : collection.length === 0 ? (
            <div className="bg-[#1C1C1C] border border-[#2C2C2C] rounded-2xl p-10 text-center space-y-2">
              <p className="font-serif text-lg text-[#F5F1EA]">No releases collected yet</p>
              <p className="text-xs text-[#A5A5A5]">
                Records supported by @{profile.username} will appear on this shelf.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {collection.map((item) => {
                const album = item.album;
                return (
                  <div
                    key={item.id}
                    className="bg-[#1C1C1C] border border-[#2C2C2C] rounded-xl overflow-hidden flex flex-col"
                  >
                    <div className="relative aspect-square bg-[#141414]">
                      {album?.coverUrl ? (
                        <img
                          src={album.coverUrl}
                          alt={album.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#6B6B6B]">
                          <Disc className="w-10 h-10" />
                        </div>
                      )}
                      <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/80 border border-[#333333] text-[10px] font-mono uppercase text-[#F28C45]">
                        {item.format === 'vinyl' && <Disc className="w-3 h-3" />}
                        {item.format === 'cassette' && <Radio className="w-3 h-3" />}
                        {item.format === 'digital' && <FileAudio className="w-3 h-3" />}
                        <span>{item.format}</span>
                      </span>
                    </div>

                    <div className="p-4 space-y-1">
                      <h3 className="font-serif text-base font-semibold text-[#F5F1EA] truncate">
                        {album?.title || item.albumId}
                      </h3>
                      <p className="text-xs text-[#A5A5A5] truncate">
                        {album?.artistName || 'Independent Artist'}
                      </p>
                      {item.purchasedAt && (
                        <p className="text-[10px] font-mono text-[#6B6B6B] pt-1">
                          Added {new Date(item.purchasedAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default PublicProfilePage;
