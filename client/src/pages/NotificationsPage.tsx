import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import {
  Bell,
  CheckCircle,
  Disc,
  MessageSquare,
  Package,
  Calendar,
  AlertCircle,
  Check,
  Trash2,
  Sliders,
} from 'lucide-react';

export const NotificationsPage: React.FC = () => {
  const { user, accessToken } = useAuth();
  const { showToast } = useStore();

  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'preferences'>('all');

  // Preferences state
  const [prefs, setPrefs] = useState({
    newReleases: true,
    artistAnnouncements: true,
    orderUpdates: true,
    directMessages: true,
    listeningParties: true,
    subscriptionUpdates: true,
  });

  const getHeaders = () => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (accessToken) {
      h['Authorization'] = `Bearer ${accessToken}`;
    } else if (user) {
      h['x-demo-user-id'] = user.id;
    }
    return h;
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications', { headers: getHeaders() });
      const json = await res.json();
      if (json.success && json.data) {
        setNotifications(json.data);
        setUnreadCount(json.unreadCount || 0);
      }
    } catch {
      // Offline fallback
    } finally {
      setLoading(false);
    }
  };

  const fetchPrefs = async () => {
    try {
      const res = await fetch('/api/notifications/preferences', { headers: getHeaders() });
      const json = await res.json();
      if (json.success && json.data) {
        setPrefs(json.data);
      }
    } catch {
      // Offline fallback
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
      fetchPrefs();
    } else {
      setLoading(false);
    }
  }, [user]);

  const handleMarkAllRead = async () => {
    try {
      await fetch('/api/notifications/read-all', {
        method: 'PUT',
        headers: getHeaders(),
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      showToast('All notifications marked as read.');
    } catch {
      showToast('Failed to mark all as read.');
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await fetch(`/api/notifications/${id}/read`, {
        method: 'PUT',
        headers: getHeaders(),
      });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // Ignore
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await fetch(`/api/notifications/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      showToast('Notification deleted.');
    } catch {
      showToast('Failed to delete notification.');
    }
  };

  const handleSavePrefs = async () => {
    try {
      await fetch('/api/notifications/preferences', {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(prefs),
      });
      showToast('Notification preferences updated.');
    } catch {
      showToast('Failed to update preferences.');
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'new_release':
        return <Disc className="w-4 h-4 text-[#F28C45]" />;
      case 'order_update':
        return <Package className="w-4 h-4 text-[#60A5FA]" />;
      case 'direct_message':
        return <MessageSquare className="w-4 h-4 text-[#A78BFA]" />;
      case 'listening_party':
        return <Calendar className="w-4 h-4 text-[#FBBF24]" />;
      default:
        return <Bell className="w-4 h-4 text-[#4ADE80]" />;
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-[#F5F1EA]">Notifications</h1>
        <p className="text-xs text-[#A5A5A5] leading-relaxed">
          Sign in to receive releases from followed artists, order dispatch notices, and platform announcements.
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
    <div className="max-w-4xl mx-auto py-8 px-4 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#242424] pb-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#F28C45] mb-1">
            Activity & Updates
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#F5F1EA]">
            Notifications
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="px-4 py-2 rounded-full bg-[#242424] hover:bg-[#2E2E2E] text-xs font-mono text-[#DDD8CE] transition-colors flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Mark all read</span>
            </button>
          )}

          <div className="flex rounded-full bg-[#181818] border border-[#2A2A2A] p-0.5">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-full text-xs font-mono transition-colors ${
                activeTab === 'all'
                  ? 'bg-[#F28C45] text-black font-semibold'
                  : 'text-[#A5A5A5] hover:text-[#F5F1EA]'
              }`}
            >
              Activity
            </button>
            <button
              onClick={() => setActiveTab('preferences')}
              className={`px-3 py-1.5 rounded-full text-xs font-mono transition-colors ${
                activeTab === 'preferences'
                  ? 'bg-[#F28C45] text-black font-semibold'
                  : 'text-[#A5A5A5] hover:text-[#F5F1EA]'
              }`}
            >
              Preferences
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'all' && (
        <div className="space-y-3">
          {notifications.length === 0 ? (
            <div className="bg-[#181818] border border-[#242424] rounded-2xl p-12 text-center text-xs text-[#7A7A7A] space-y-2">
              <Bell className="w-8 h-8 mx-auto text-[#333333]" />
              <p>No notifications yet.</p>
              <p className="text-[11px] text-[#555555]">
                When artists you follow release new albums or post announcements, you will see them here.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => !n.isRead && handleMarkRead(n.id)}
                  className={`p-4 rounded-xl border transition-all flex items-start justify-between gap-4 ${
                    n.isRead
                      ? 'bg-[#161616] border-[#222222]'
                      : 'bg-[#1C1C1C] border-[#F28C45]/40 shadow-sm'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#121212] border border-[#282828] flex items-center justify-center shrink-0 mt-0.5">
                      {getIcon(n.type)}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#F5F1EA]">{n.title}</span>
                        {!n.isRead && (
                          <span className="w-2 h-2 rounded-full bg-[#F28C45]" />
                        )}
                      </div>
                      <p className="text-xs text-[#A5A5A5] leading-relaxed">{n.body}</p>
                      <span className="text-[10px] font-mono text-[#666666] block pt-1">
                        {new Date(n.createdAt).toLocaleDateString()} at{' '}
                        {new Date(n.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(n.id);
                    }}
                    className="text-[#555555] hover:text-[#EF4444] p-1 transition-colors shrink-0"
                    title="Delete notification"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'preferences' && (
        <div className="bg-[#181818] border border-[#242424] rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-base font-semibold text-[#F5F1EA]">Notification Categories</h2>
            <p className="text-xs text-[#A5A5A5] mt-1">
              Choose which platform events you want to be alerted about.
            </p>
          </div>

          <div className="divide-y divide-[#242424]">
            {[
              { key: 'newReleases', label: 'New Releases from Followed Artists' },
              { key: 'artistAnnouncements', label: 'Artist Announcements & Tour Dates' },
              { key: 'orderUpdates', label: 'Order Dispatch & Tracking Updates' },
              { key: 'directMessages', label: 'Direct Messages from Artists / Fans' },
              { key: 'listeningParties', label: 'Listening Parties & Album Premieres' },
              { key: 'subscriptionUpdates', label: 'Simulated Subscription Perks & Drops' },
            ].map(({ key, label }) => (
              <div key={key} className="py-4 flex items-center justify-between">
                <span className="text-xs text-[#DDD8CE] font-medium">{label}</span>
                <input
                  type="checkbox"
                  checked={(prefs as any)[key]}
                  onChange={(e) =>
                    setPrefs((prev) => ({ ...prev, [key]: e.target.checked }))
                  }
                  className="rounded bg-[#111111] border-[#2A2A2A] text-[#F28C45] focus:ring-0 w-4 h-4"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleSavePrefs}
              className="px-6 py-2.5 rounded-full bg-[#F28C45] text-black text-xs font-semibold hover:bg-[#ff9e5c] transition-colors"
            >
              Save Preferences
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
