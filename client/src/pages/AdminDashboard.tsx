import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import {
  Shield,
  Users,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  FileText,
  DollarSign,
  Package,
  Activity,
  RefreshCw,
  Search,
  Filter,
  Check,
  Eye,
  Sliders,
} from 'lucide-react';

type AdminTab =
  | 'overview'
  | 'applications'
  | 'users'
  | 'artists'
  | 'products'
  | 'orders'
  | 'reports'
  | 'genres'
  | 'audit-logs';

export const AdminDashboard: React.FC = () => {
  const { user, accessToken } = useAuth();
  const { showToast } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [isUnauthorized, setIsUnauthorized] = useState(false);

  // Stats state
  const [stats, setStats] = useState<{
    totalUsers: number;
    totalArtists: number;
    totalOrders: number;
    totalRevenue: number;
    pendingApplications: number;
    activeProducts: number;
  }>({
    totalUsers: 0,
    totalArtists: 0,
    totalOrders: 0,
    totalRevenue: 0,
    pendingApplications: 0,
    activeProducts: 0,
  });

  // Applications state
  const [applications, setApplications] = useState<any[]>([]);
  const [selectedApp, setSelectedApp] = useState<any | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [processingAction, setProcessingAction] = useState(false);

  // Users state
  const [usersList, setUsersList] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState('');

  // Audit logs state
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Reports state
  const [reports, setReports] = useState<any[]>([]);

  // Genres state
  const [genres, setGenres] = useState<any[]>([]);
  const [newGenreName, setNewGenreName] = useState('');
  const [newGenreSlug, setNewGenreSlug] = useState('');

  const getHeaders = () => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (accessToken) {
      h['Authorization'] = `Bearer ${accessToken}`;
    } else if (user) {
      h['x-demo-user-id'] = user.id;
    }
    return h;
  };

  const fetchOverview = async () => {
    try {
      const res = await fetch('/api/admin/stats', { headers: getHeaders() });
      if (res.status === 401 || res.status === 403) {
        setIsUnauthorized(true);
        return;
      }
      const json = await res.json();
      if (json.success && json.data) {
        setIsUnauthorized(false);
        setStats(json.data);
      }
    } catch {
      // Offline fallback
    }
  };

  const fetchApplications = async () => {
    try {
      const res = await fetch('/api/applications', { headers: getHeaders() });
      if (res.status === 401 || res.status === 403) {
        setIsUnauthorized(true);
        return;
      }
      const json = await res.json();
      if (json.success && json.data) {
        setIsUnauthorized(false);
        setApplications(json.data);
      }
    } catch {
      // Error handling
    }
  };

  const fetchAuditLogs = async () => {
    try {
      const res = await fetch('/api/admin/audit-logs', { headers: getHeaders() });
      const json = await res.json();
      if (json.success && json.data) {
        setAuditLogs(json.data);
      }
    } catch {
      // Error handling
    }
  };

  const fetchReports = async () => {
    try {
      const res = await fetch('/api/admin/reports', { headers: getHeaders() });
      const json = await res.json();
      if (json.success && json.data) {
        setReports(json.data);
      }
    } catch {
      // Error handling
    }
  };

  const fetchGenres = async () => {
    try {
      const res = await fetch('/api/admin/genres', { headers: getHeaders() });
      const json = await res.json();
      if (json.success && json.data) {
        setGenres(json.data);
      }
    } catch {
      // Error handling
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch(`/api/admin/users?search=${encodeURIComponent(userSearch)}`, {
        headers: getHeaders(),
      });
      const json = await res.json();
      if (json.success && json.data) {
        setUsersList(json.data);
      }
    } catch {
      // Error handling
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await fetchOverview();
      await fetchApplications();
      setLoading(false);
    };
    loadData();
  }, [user, accessToken]);

  useEffect(() => {
    if (activeTab === 'audit-logs') fetchAuditLogs();
    if (activeTab === 'reports') fetchReports();
    if (activeTab === 'genres') fetchGenres();
    if (activeTab === 'users') fetchUsers();
  }, [activeTab]);

  const handleApprove = async (appId: string) => {
    setProcessingAction(true);
    try {
      const res = await fetch(`/api/applications/${appId}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ action: 'approve', reviewNote: reviewNote.trim() || undefined }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to approve application.');
      }
      showToast('Artist application approved.');
      setSelectedApp(null);
      setReviewNote('');
      await fetchApplications();
      await fetchOverview();
    } catch (err: any) {
      showToast(err.message || 'Error approving application.');
    } finally {
      setProcessingAction(false);
    }
  };

  const handleReject = async (appId: string) => {
    if (!reviewNote.trim()) {
      showToast('Please provide a reason for rejection.');
      return;
    }
    setProcessingAction(true);
    try {
      const res = await fetch(`/api/applications/${appId}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ action: 'reject', reviewNote: reviewNote.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to reject application.');
      }
      showToast('Artist application rejected.');
      setSelectedApp(null);
      setReviewNote('');
      await fetchApplications();
      await fetchOverview();
    } catch (err: any) {
      showToast(err.message || 'Error rejecting application.');
    } finally {
      setProcessingAction(false);
    }
  };

  const handleCreateGenre = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGenreName.trim() || !newGenreSlug.trim()) return;

    try {
      const res = await fetch('/api/admin/genres', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ name: newGenreName.trim(), slug: newGenreSlug.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast('Genre added successfully.');
      setNewGenreName('');
      setNewGenreSlug('');
      await fetchGenres();
    } catch (err: any) {
      showToast(err.message || 'Failed to add genre.');
    }
  };

  const tabs: Array<{ id: AdminTab; label: string; count?: number }> = [
    { id: 'overview', label: 'Platform Overview' },
    {
      id: 'applications',
      label: 'Artist Applications',
      count: applications.filter((a) => a.status === 'submitted' || a.status === 'under_review').length,
    },
    { id: 'users', label: 'Users' },
    { id: 'reports', label: 'Content Reports', count: reports.filter((r) => r.status === 'open').length },
    { id: 'genres', label: 'Genres & Curation' },
    { id: 'audit-logs', label: 'Audit Log' },
  ];

  if (isUnauthorized) {
    return (
      <div className="max-w-md mx-auto py-24 px-4 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-950/40 text-rose-400 flex items-center justify-center mx-auto border border-rose-800/40">
          <Shield className="w-6 h-6" />
        </div>
        <h2 className="font-serif text-2xl font-bold text-[#F5F1EA]">Admin Authorization Required</h2>
        <p className="text-xs text-[#A5A5A5] leading-relaxed">
          Access to Needle Governance & Moderation is restricted to verified administrators. Please sign in with an administrator account.
        </p>
        <div className="pt-2">
          <Link
            to="/auth"
            className="inline-block px-5 py-2.5 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-black font-semibold text-xs transition-colors"
          >
            Sign In to Needle
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 space-y-8">
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#242424] pb-6">
        <div>
          <div className="flex items-center gap-2 text-[#F28C45] text-xs font-mono uppercase tracking-[0.2em] mb-1">
            <Shield className="w-4 h-4" />
            <span>Administrative Console</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#F5F1EA]">
            Needle Governance & Moderation
          </h1>
          <p className="text-xs text-[#A5A5A5] mt-1">
            Review artist seller applications, moderate content, supervise platform catalog, and track audit trails.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-[#181818] border border-[#2E5A44] text-[#4ADE80] text-xs font-mono flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#4ADE80] animate-pulse" />
            Admin Authorized
          </span>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-[#242424] pb-1 scrollbar-none">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-lg text-xs font-mono transition-colors whitespace-nowrap flex items-center gap-2 ${
                isActive
                  ? 'bg-[#1C1C1C] text-[#F28C45] border border-[#2F2F2F] font-semibold'
                  : 'text-[#A5A5A5] hover:text-[#F5F1EA] hover:bg-[#141414]'
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#F28C45] text-black text-[10px] font-bold">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab: Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#181818] border border-[#242424] rounded-2xl p-5 space-y-2">
              <span className="text-[11px] font-mono text-[#A5A5A5] uppercase tracking-wider block">
                Total Listeners & Users
              </span>
              <div className="text-2xl font-serif font-semibold text-[#F5F1EA]">
                {stats.totalUsers.toLocaleString()}
              </div>
            </div>

            <div className="bg-[#181818] border border-[#242424] rounded-2xl p-5 space-y-2">
              <span className="text-[11px] font-mono text-[#A5A5A5] uppercase tracking-wider block">
                Approved Artists
              </span>
              <div className="text-2xl font-serif font-semibold text-[#F28C45]">
                {stats.totalArtists.toLocaleString()}
              </div>
            </div>

            <div className="bg-[#181818] border border-[#242424] rounded-2xl p-5 space-y-2">
              <span className="text-[11px] font-mono text-[#A5A5A5] uppercase tracking-wider block">
                Pending Applications
              </span>
              <div className="text-2xl font-serif font-semibold text-[#EAB308]">
                {applications.filter((a) => a.status === 'submitted' || a.status === 'under_review').length}
              </div>
            </div>

            <div className="bg-[#181818] border border-[#242424] rounded-2xl p-5 space-y-2">
              <span className="text-[11px] font-mono text-[#A5A5A5] uppercase tracking-wider block">
                Total Orders & Volume
              </span>
              <div className="text-2xl font-serif font-semibold text-[#F5F1EA]">
                ${stats.totalRevenue.toFixed(2)}
              </div>
            </div>
          </div>

          {/* Pending Applications Quick Panel */}
          <div className="bg-[#181818] border border-[#242424] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#F5F1EA]">
                Awaiting Application Review
              </h2>
              <button
                onClick={() => setActiveTab('applications')}
                className="text-xs font-mono text-[#F28C45] hover:underline"
              >
                View all ({applications.length})
              </button>
            </div>

            {applications.filter((a) => a.status === 'submitted' || a.status === 'under_review').length === 0 ? (
              <p className="text-xs text-[#7A7A7A] italic py-4">
                No pending artist applications at this moment.
              </p>
            ) : (
              <div className="divide-y divide-[#222222]">
                {applications
                  .filter((a) => a.status === 'submitted' || a.status === 'under_review')
                  .slice(0, 5)
                  .map((app) => (
                    <div
                      key={app.id}
                      className="py-3 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#F5F1EA]">
                          {app.artistName}
                        </div>
                        <div className="text-xs text-[#A5A5A5]">
                          {app.artistType} • {app.genres?.join(', ') || 'No genres'}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedApp(app);
                          setActiveTab('applications');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#242424] text-xs font-mono text-[#F5F1EA] hover:bg-[#2D2D2D] transition-colors"
                      >
                        Review
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Applications */}
      {activeTab === 'applications' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* List column */}
          <div className={`${selectedApp ? 'lg:col-span-5' : 'lg:col-span-12'} space-y-3`}>
            <div className="flex items-center justify-between pb-2">
              <span className="text-xs font-mono text-[#A5A5A5] uppercase tracking-wider">
                Applications ({applications.length})
              </span>
            </div>

            {applications.length === 0 ? (
              <div className="bg-[#181818] border border-[#242424] rounded-2xl p-8 text-center text-xs text-[#7A7A7A]">
                No artist applications found.
              </div>
            ) : (
              <div className="space-y-2">
                {applications.map((app) => {
                  const isSelected = selectedApp?.id === app.id;
                  const statusColors: Record<string, string> = {
                    submitted: 'bg-[#2A2418] text-[#EAB308] border-[#443820]',
                    under_review: 'bg-[#182333] text-[#60A5FA] border-[#223348]',
                    approved: 'bg-[#192C21] text-[#4ADE80] border-[#254633]',
                    rejected: 'bg-[#2C1919] text-[#F87171] border-[#482222]',
                  };

                  return (
                    <div
                      key={app.id}
                      onClick={() => setSelectedApp(app)}
                      className={`p-4 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#222222] border-[#F28C45]'
                          : 'bg-[#181818] border-[#242424] hover:border-[#383838]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-[#F5F1EA]">
                            {app.artistName}
                          </div>
                          <div className="text-xs text-[#A5A5A5] mt-0.5">
                            {app.artistType} • {app.location || 'Unknown origin'}
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono border uppercase tracking-wider ${
                            statusColors[app.status] || 'bg-[#202020] text-[#A5A5A5] border-[#2A2A2A]'
                          }`}
                        >
                          {app.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#8A8A8A] line-clamp-2 mt-2 leading-relaxed">
                        {app.bio}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Details / Review column */}
          {selectedApp && (
            <div className="lg:col-span-7 bg-[#181818] border border-[#242424] rounded-2xl p-6 space-y-6">
              <div className="flex items-start justify-between border-b border-[#242424] pb-4">
                <div>
                  <h2 className="text-xl font-serif font-semibold text-[#F5F1EA]">
                    {selectedApp.artistName}
                  </h2>
                  <p className="text-xs text-[#A5A5A5] mt-0.5 font-mono">
                    Type: {selectedApp.artistType} • Origin: {selectedApp.location || 'Not specified'}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedApp(null)}
                  className="text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA]"
                >
                  Close
                </button>
              </div>

              {/* Bio & Details */}
              <div className="space-y-4 text-xs">
                <div>
                  <span className="font-mono text-[#A5A5A5] uppercase tracking-wider block mb-1">
                    Biography
                  </span>
                  <p className="text-[#DDD8CE] leading-relaxed whitespace-pre-wrap bg-[#121212] p-3 rounded-lg border border-[#222222]">
                    {selectedApp.bio}
                  </p>
                </div>

                <div>
                  <span className="font-mono text-[#A5A5A5] uppercase tracking-wider block mb-1">
                    Genres
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedApp.genres?.map((g: string) => (
                      <span
                        key={g}
                        className="px-2 py-0.5 rounded bg-[#242424] text-[11px] font-mono text-[#F5F1EA]"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                </div>

                {selectedApp.reasonForJoining && (
                  <div>
                    <span className="font-mono text-[#A5A5A5] uppercase tracking-wider block mb-1">
                      Reason for Joining Needle
                    </span>
                    <p className="text-[#A5A5A5] bg-[#121212] p-3 rounded-lg border border-[#222222]">
                      {selectedApp.reasonForJoining}
                    </p>
                  </div>
                )}

                {selectedApp.musicSamples && selectedApp.musicSamples.length > 0 && (
                  <div>
                    <span className="font-mono text-[#A5A5A5] uppercase tracking-wider block mb-1">
                      Music Samples & Portfolios
                    </span>
                    <ul className="space-y-1">
                      {selectedApp.musicSamples.map((url: string, idx: number) => (
                        <li key={idx}>
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#F28C45] hover:underline font-mono text-[11px]"
                          >
                            {url}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {selectedApp.website && (
                  <div>
                    <span className="font-mono text-[#A5A5A5] uppercase tracking-wider block mb-1">
                      Website
                    </span>
                    <a
                      href={selectedApp.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#F28C45] hover:underline font-mono text-[11px]"
                    >
                      {selectedApp.website}
                    </a>
                  </div>
                )}
              </div>

              {/* Action Box */}
              <div className="border-t border-[#242424] pt-5 space-y-4">
                <label className="text-xs font-mono text-[#A5A5A5] uppercase tracking-wider block">
                  Reviewer Notes (Sent to applicant on decision)
                </label>
                <textarea
                  rows={3}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="e.g. Excellent vinyl pressing history. Welcome to Needle! Or specify reason if rejecting."
                  className="w-full bg-[#111111] border border-[#2A2A2A] rounded-xl px-4 py-2.5 text-xs text-[#F5F1EA] focus:outline-none focus:border-[#F28C45]"
                />

                <div className="flex gap-3 justify-end">
                  <button
                    disabled={processingAction}
                    onClick={() => handleReject(selectedApp.id)}
                    className="px-5 py-2.5 rounded-full bg-[#2C1919] border border-[#5A2E2E] text-[#F87171] text-xs font-semibold hover:bg-[#3E2222] transition-colors disabled:opacity-50"
                  >
                    Reject Application
                  </button>

                  <button
                    disabled={processingAction}
                    onClick={() => handleApprove(selectedApp.id)}
                    className="px-6 py-2.5 rounded-full bg-[#F28C45] text-black text-xs font-semibold hover:bg-[#ff9e5c] transition-colors disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve as Artist
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab: Users */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#A5A5A5] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchUsers()}
                placeholder="Search users by username, email, or ID..."
                className="w-full bg-[#181818] border border-[#282828] rounded-xl pl-10 pr-4 py-2.5 text-xs text-[#F5F1EA] focus:outline-none focus:border-[#F28C45]"
              />
            </div>
            <button
              onClick={fetchUsers}
              className="px-4 py-2.5 bg-[#242424] text-xs font-mono text-[#F5F1EA] rounded-xl hover:bg-[#2D2D2D]"
            >
              Search
            </button>
          </div>

          <div className="bg-[#181818] border border-[#242424] rounded-2xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#121212] border-b border-[#242424] text-[11px] font-mono text-[#A5A5A5] uppercase">
                <tr>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222222]">
                {usersList.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-[#7A7A7A]">
                      No users matched the search query.
                    </td>
                  </tr>
                ) : (
                  usersList.map((u) => (
                    <tr key={u.id} className="hover:bg-[#1C1C1C]">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-[#F5F1EA]">{u.displayName || u.username}</div>
                        <div className="text-[11px] text-[#A5A5A5] font-mono">{u.email || u.id}</div>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-[11px] text-[#A5A5A5]">
                        {u.isArtist ? 'Artist' : 'Listener'}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                            u.isSuspended
                              ? 'bg-[#331818] text-[#EF4444]'
                              : 'bg-[#18281E] text-[#4ADE80]'
                          }`}
                        >
                          {u.isSuspended ? 'Suspended' : 'Active'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <span className="text-[11px] font-mono text-[#A5A5A5]">Managed via Policy</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Genres & Curation */}
      {activeTab === 'genres' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 bg-[#181818] border border-[#242424] rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-[#F5F1EA]">Add New Curated Genre</h3>
            <form onSubmit={handleCreateGenre} className="space-y-4">
              <div>
                <label className="text-[11px] font-mono text-[#A5A5A5] uppercase tracking-wider block mb-1">
                  Genre Name
                </label>
                <input
                  type="text"
                  required
                  value={newGenreName}
                  onChange={(e) => {
                    setNewGenreName(e.target.value);
                    if (!newGenreSlug) {
                      setNewGenreSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                    }
                  }}
                  placeholder="e.g. Dream Pop"
                  className="w-full bg-[#111111] border border-[#2A2A2A] rounded-xl px-3.5 py-2 text-xs text-[#F5F1EA]"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-[#A5A5A5] uppercase tracking-wider block mb-1">
                  URL Slug
                </label>
                <input
                  type="text"
                  required
                  value={newGenreSlug}
                  onChange={(e) => setNewGenreSlug(e.target.value)}
                  placeholder="dream-pop"
                  className="w-full bg-[#111111] border border-[#2A2A2A] rounded-xl px-3.5 py-2 text-xs text-[#F5F1EA]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-full bg-[#F28C45] text-black text-xs font-semibold hover:bg-[#ff9e5c] transition-colors"
              >
                Add Genre to Platform
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 bg-[#181818] border border-[#242424] rounded-2xl p-6 space-y-3">
            <h3 className="text-sm font-semibold text-[#F5F1EA]">Platform Curated Genres</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
              {genres.map((g) => (
                <div
                  key={g.id || g.slug}
                  className="p-3 bg-[#131313] border border-[#222222] rounded-xl flex items-center justify-between"
                >
                  <span className="text-xs text-[#F5F1EA] font-medium">{g.name}</span>
                  <span className="text-[10px] font-mono text-[#7A7A7A]">/{g.slug}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Audit Logs */}
      {activeTab === 'audit-logs' && (
        <div className="bg-[#181818] border border-[#242424] rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-[#242424] flex justify-between items-center">
            <h3 className="text-sm font-semibold text-[#F5F1EA]">Administrative Audit Trail</h3>
            <button
              onClick={fetchAuditLogs}
              className="text-xs font-mono text-[#F28C45] flex items-center gap-1 hover:underline"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[#121212] border-b border-[#242424] text-[11px] font-mono text-[#A5A5A5] uppercase">
              <tr>
                <th className="px-5 py-3">Timestamp</th>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Target</th>
                <th className="px-5 py-3">Admin Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222222]">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-[#7A7A7A]">
                    No audit records logged yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#1C1C1C]">
                    <td className="px-5 py-3 font-mono text-[11px] text-[#A5A5A5]">
                      {new Date(log.created_at || log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-5 py-3 font-mono text-[11px] text-[#F28C45]">
                      {log.action}
                    </td>
                    <td className="px-5 py-3 font-mono text-[11px] text-[#DDD8CE]">
                      {log.target_type || log.targetType}: {log.target_id || log.targetId || 'N/A'}
                    </td>
                    <td className="px-5 py-3 text-xs text-[#A5A5A5] italic">
                      {log.notes || 'Routine administration'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
