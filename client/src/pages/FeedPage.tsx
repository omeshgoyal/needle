import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import {
  Rss,
  Disc,
  Radio,
  Calendar,
  Sparkles,
  ArrowRight,
  Play,
  Heart,
  Volume2,
} from 'lucide-react';

export const FeedPage: React.FC = () => {
  const { user, accessToken } = useAuth();
  const { albums, showToast } = useStore();

  const [feedItems, setFeedItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const getHeaders = () => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (accessToken) {
      h['Authorization'] = `Bearer ${accessToken}`;
    } else if (user) {
      h['x-demo-user-id'] = user.id;
    }
    return h;
  };

  useEffect(() => {
    const fetchFeed = async () => {
      try {
        const res = await fetch('/api/social/feed', { headers: getHeaders() });
        const json = await res.json();
        if (json.success && json.items) {
          setFeedItems(json.items);
        } else {
          // Curate sample feed items from current store albums
          const sample = albums.slice(0, 8).map((album) => ({
            type: 'new_release',
            id: `feed-${album.id}`,
            albumId: album.id,
            title: album.title,
            artistName: album.artistName,
            coverUrl: album.coverUrl,
            releaseDate: album.releaseDate,
            price: album.price,
            genre: album.genre,
            description: album.description,
          }));
          setFeedItems(sample);
        }
      } catch {
        // Fallback
        const sample = albums.slice(0, 8).map((album) => ({
          type: 'new_release',
          id: `feed-${album.id}`,
          albumId: album.id,
          title: album.title,
          artistName: album.artistName,
          coverUrl: album.coverUrl,
          releaseDate: album.releaseDate,
          price: album.price,
          genre: album.genre,
          description: album.description,
        }));
        setFeedItems(sample);
      } finally {
        setLoading(false);
      }
    };

    fetchFeed();
  }, [user, albums]);

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 space-y-8">
      {/* Header */}
      <div className="border-b border-[#242424] pb-6 space-y-2">
        <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#F28C45]">
          Curated Stream
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F5F1EA]">
          Your Music Feed
        </h1>
        <p className="text-xs text-[#A5A5A5] leading-relaxed max-w-xl">
          Fresh releases, announcements, and direct dispatches from independent artists in your sphere.
        </p>
      </div>

      {/* Feed Stream */}
      <div className="space-y-6">
        {feedItems.length === 0 ? (
          <div className="bg-[#181818] border border-[#242424] rounded-2xl p-12 text-center text-xs text-[#7A7A7A] space-y-3">
            <Rss className="w-8 h-8 mx-auto text-[#333333]" />
            <p>Your feed is quiet right now.</p>
            <p className="text-[11px] text-[#555555]">
              Follow artists across the catalogue to receive their latest pressings and dispatches here.
            </p>
            <div className="pt-2">
              <Link
                to="/discover"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#F28C45] text-black text-xs font-semibold hover:bg-[#ff9e5c]"
              >
                Explore Artists
              </Link>
            </div>
          </div>
        ) : (
          feedItems.map((item) => (
            <div
              key={item.id}
              className="bg-[#181818] border border-[#242424] rounded-2xl p-6 sm:p-7 space-y-4 hover:border-[#333333] transition-colors"
            >
              {/* Event Badge */}
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#F28C45]">
                  <Disc className="w-3.5 h-3.5" />
                  New Release Dispatch
                </span>
                <span className="text-[10px] font-mono text-[#666666]">
                  {item.releaseDate ? new Date(item.releaseDate).toLocaleDateString() : 'Recent'}
                </span>
              </div>

              {/* Album Card */}
              <div className="flex flex-col sm:flex-row gap-5">
                <Link
                  to={`/album/${item.albumId}`}
                  className="w-full sm:w-36 h-36 rounded-xl overflow-hidden bg-[#121212] border border-[#2A2A2A] shrink-0 group relative block"
                >
                  <img
                    src={item.coverUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Play className="w-8 h-8 text-white fill-white" />
                  </div>
                </Link>

                <div className="flex-1 space-y-2">
                  <div>
                    <Link
                      to={`/album/${item.albumId}`}
                      className="font-serif text-lg font-semibold text-[#F5F1EA] hover:text-[#F28C45] transition-colors"
                    >
                      {item.title}
                    </Link>
                    <div className="text-xs text-[#A5A5A5] mt-0.5">
                      by <span className="text-[#DDD8CE] font-medium">{item.artistName}</span>
                    </div>
                  </div>

                  {item.description && (
                    <p className="text-xs text-[#8A8A8A] line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  )}

                  <div className="pt-2 flex items-center justify-between">
                    <span className="text-xs font-mono text-[#DDD8CE]">
                      ${Number(item.price || 0).toFixed(2)} USD
                    </span>

                    <Link
                      to={`/album/${item.albumId}`}
                      className="inline-flex items-center gap-1 text-xs font-mono text-[#F28C45] hover:text-[#ff9e5c]"
                    >
                      <span>Listen & Purchase</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
