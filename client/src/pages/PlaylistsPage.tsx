import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { usePlayer } from '../context/PlayerContext';
import {
  ListMusic,
  Plus,
  Play,
  Trash2,
  Lock,
  Globe,
  Clock,
  Music,
} from 'lucide-react';

export const PlaylistsPage: React.FC = () => {
  const { user, accessToken } = useAuth();
  const { showToast, albums } = useStore();
  const { playTrack } = usePlayer();

  const [playlists, setPlaylists] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlaylist, setSelectedPlaylist] = useState<any | null>(null);

  // New playlist modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [isPublic, setIsPublic] = useState(true);

  const getHeaders = () => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (accessToken) {
      h['Authorization'] = `Bearer ${accessToken}`;
    } else if (user) {
      h['x-demo-user-id'] = user.id;
    }
    return h;
  };

  const fetchPlaylists = async () => {
    try {
      const res = await fetch('/api/playlists', { headers: getHeaders() });
      const json = await res.json();
      if (json.success && json.data) {
        setPlaylists(json.data);
        if (json.data.length > 0 && !selectedPlaylist) {
          setSelectedPlaylist(json.data[0]);
        }
      }
    } catch {
      // Offline fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchPlaylists();
    } else {
      setLoading(false);
    }
  }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    try {
      const res = await fetch('/api/playlists', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          title: newTitle.trim(),
          description: newDesc.trim(),
          isPublic,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Failed to create playlist.');

      showToast('Playlist created.');
      setNewTitle('');
      setNewDesc('');
      setShowCreateModal(false);
      await fetchPlaylists();
      setSelectedPlaylist(json.data);
    } catch (err: any) {
      showToast(err.message);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await fetch(`/api/playlists/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      showToast('Playlist deleted.');
      if (selectedPlaylist?.id === id) {
        setSelectedPlaylist(null);
      }
      await fetchPlaylists();
    } catch {
      showToast('Failed to delete playlist.');
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-[#F5F1EA]">Curate Playlists</h1>
        <p className="text-xs text-[#A5A5A5] leading-relaxed">
          Sign in to create personal tracklists, organize listening queues, and share collections with other listeners.
        </p>
        <Link
          to="/auth"
          className="inline-block px-6 py-2.5 rounded-full bg-[#F28C45] text-black font-semibold text-xs hover:bg-[#ff9e5c]"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#242424] pb-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#F28C45] mb-1">
            Personal Curation
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#F5F1EA]">
            Listener Playlists
          </h1>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="px-5 py-2.5 rounded-full bg-[#F28C45] text-black text-xs font-semibold hover:bg-[#ff9e5c] transition-colors flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>New Playlist</span>
        </button>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Playlists sidebar */}
        <div className="lg:col-span-4 space-y-3">
          <span className="text-xs font-mono text-[#A5A5A5] uppercase tracking-wider block mb-2">
            Your Playlists ({playlists.length})
          </span>

          {playlists.length === 0 ? (
            <div className="bg-[#181818] border border-[#242424] rounded-2xl p-8 text-center text-xs text-[#7A7A7A]">
              No playlists yet. Create one to organize your favorite tracks.
            </div>
          ) : (
            <div className="space-y-2">
              {playlists.map((pl) => {
                const isSelected = selectedPlaylist?.id === pl.id;
                return (
                  <div
                    key={pl.id}
                    onClick={() => setSelectedPlaylist(pl)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-[#222222] border-[#F28C45]'
                        : 'bg-[#181818] border-[#242424] hover:border-[#383838]'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold text-[#F5F1EA]">{pl.title}</div>
                      <div className="text-xs text-[#A5A5A5] flex items-center gap-2 mt-1">
                        <span>{pl.trackCount || pl.tracks?.length || 0} tracks</span>
                        <span>•</span>
                        <span className="flex items-center gap-1 font-mono text-[10px]">
                          {pl.isPublic ? (
                            <>
                              <Globe className="w-3 h-3 text-[#4ADE80]" /> Public
                            </>
                          ) : (
                            <>
                              <Lock className="w-3 h-3 text-[#A5A5A5]" /> Private
                            </>
                          )}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(pl.id);
                      }}
                      className="text-[#666666] hover:text-[#EF4444] p-1.5 transition-colors"
                      title="Delete playlist"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected playlist tracks */}
        <div className="lg:col-span-8">
          {selectedPlaylist ? (
            <div className="bg-[#181818] border border-[#242424] rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex items-start justify-between border-b border-[#242424] pb-5">
                <div>
                  <div className="text-xs font-mono text-[#F28C45] uppercase tracking-wider mb-1">
                    Playlist
                  </div>
                  <h2 className="text-2xl font-serif font-semibold text-[#F5F1EA]">
                    {selectedPlaylist.title}
                  </h2>
                  {selectedPlaylist.description && (
                    <p className="text-xs text-[#A5A5A5] mt-1.5 leading-relaxed">
                      {selectedPlaylist.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Tracks Table */}
              <div className="space-y-2">
                {!selectedPlaylist.tracks || selectedPlaylist.tracks.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#7A7A7A] space-y-2">
                    <Music className="w-8 h-8 mx-auto text-[#333333]" />
                    <p>This playlist has no tracks yet.</p>
                    <p className="text-[11px] text-[#555555]">
                      Browse albums and click "Add to Playlist" on any track.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#222222]">
                    {selectedPlaylist.tracks.map((item: any, idx: number) => {
                      const track = item.track || item;
                      return (
                        <div
                          key={item.id || idx}
                          className="py-3 px-2 flex items-center justify-between hover:bg-[#1E1E1E] rounded-lg transition-colors group"
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-6 text-center text-xs font-mono text-[#666666]">
                              {idx + 1}
                            </span>
                            <button
                              onClick={() => {
                                const parentAlbum = item.album || albums.find((a) => a.id === item.albumId) || albums[0];
                                if (track && parentAlbum) playTrack(parentAlbum, track);
                              }}
                              className="w-8 h-8 rounded-full bg-[#242424] group-hover:bg-[#F28C45] text-[#F5F1EA] group-hover:text-black flex items-center justify-center transition-colors shrink-0"
                            >
                              <Play className="w-3.5 h-3.5 ml-0.5" />
                            </button>
                            <div>
                              <div className="text-sm font-medium text-[#F5F1EA]">
                                {track.title || `Track ${idx + 1}`}
                              </div>
                              <div className="text-xs text-[#8A8A8A]">
                                {track.artistName || 'Independent Artist'}
                              </div>
                            </div>
                          </div>

                          <div className="text-xs font-mono text-[#666666]">
                            {track.durationFormatted || '3:45'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-[#181818] border border-[#242424] rounded-2xl p-12 text-center text-xs text-[#7A7A7A]">
              Select a playlist from the left or create a new one.
            </div>
          )}
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-2xl max-w-md w-full p-6 space-y-5">
            <h3 className="text-lg font-serif font-semibold text-[#F5F1EA]">Create Playlist</h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="text-[11px] font-mono text-[#A5A5A5] uppercase tracking-wider block mb-1">
                  Playlist Title *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Ambient Night Drives"
                  className="w-full bg-[#111111] border border-[#2A2A2A] rounded-xl px-4 py-2.5 text-xs text-[#F5F1EA] focus:outline-none focus:border-[#F28C45]"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-[#A5A5A5] uppercase tracking-wider block mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Brief summary of the mood or track selection..."
                  className="w-full bg-[#111111] border border-[#2A2A2A] rounded-xl px-4 py-2.5 text-xs text-[#F5F1EA] focus:outline-none focus:border-[#F28C45]"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="isPublicCheck"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="rounded bg-[#111111] border-[#2A2A2A] text-[#F28C45] focus:ring-0"
                />
                <label htmlFor="isPublicCheck" className="text-xs text-[#DDD8CE]">
                  Make this playlist public on my listener profile
                </label>
              </div>

              <div className="flex gap-2.5 justify-end pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-full bg-[#242424] text-xs font-semibold text-[#A5A5A5] hover:text-[#F5F1EA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#F28C45] text-black text-xs font-semibold hover:bg-[#ff9e5c]"
                >
                  Create Playlist
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
