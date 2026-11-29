import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  Disc3,
  ExternalLink,
  KeyRound,
  LogOut,
  MapPin,
  Mic2,
  Settings,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Genre } from '../types';

type ProfileTab = 'profile' | 'account' | 'artist';

const ALL_GENRES: Genre[] = [
  'Ambient',
  'Indie Rock',
  'Electronic',
  'Jazz',
  'Lo-fi',
  'Alternative',
  'Folk',
  'Experimental',
];

const USERNAME_REGEX = /^[a-z0-9_-]{3,30}$/;

export const ProfilePage: React.FC = () => {
  const {
    user,
    profile,
    artistProfile,
    loading,
    updateProfile,
    uploadAvatar,
    updatePassword,
    activateArtistProfile,
    signOut,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<ProfileTab>('profile');

  // Profile form state
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [publicCollection, setPublicCollection] = useState(true);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  // Account settings state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  // Artist activation state
  const [artistName, setArtistName] = useState('');
  const [artistLocation, setArtistLocation] = useState('');
  const [artistBio, setArtistBio] = useState('');
  const [artistGenres, setArtistGenres] = useState<Genre[]>(['Ambient']);
  const [artistWebsite, setArtistWebsite] = useState('');
  const [artistInstagram, setArtistInstagram] = useState('');
  const [savingArtist, setSavingArtist] = useState(false);
  const [artistError, setArtistError] = useState<string | null>(null);
  const [artistSuccess, setArtistSuccess] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (profile) {
      setUsername(profile.username || '');
      setDisplayName(profile.displayName || '');
      setBio(profile.bio || '');
      setLocation(profile.location || '');
      setAvatarUrl(profile.avatarUrl || '');
      setPublicCollection(profile.publicCollection ?? true);
    }
  }, [profile]);

  useEffect(() => {
    if (artistProfile) {
      setArtistName(artistProfile.name || '');
      setArtistLocation(artistProfile.location || '');
      setArtistBio(artistProfile.bio || '');
      setArtistGenres(
        artistProfile.genres && artistProfile.genres.length > 0
          ? artistProfile.genres
          : ['Ambient']
      );
      setArtistWebsite(artistProfile.links?.website || '');
      setArtistInstagram(artistProfile.links?.instagram || '');
    } else if (profile && !artistName) {
      setArtistName(profile.displayName || '');
      setArtistLocation(profile.location || '');
    }
  }, [artistProfile, profile]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#111111] text-[#F5F1EA] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#2C2C2C] border-t-[#F28C45] rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-[#A5A5A5]">Loading your account...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProfileError(null);
    setProfileSuccess(null);
    setUploadingAvatar(true);

    try {
      const uploadedUrl = await uploadAvatar(file);
      setAvatarUrl(uploadedUrl);
      await updateProfile({ avatarUrl: uploadedUrl });
      setProfileSuccess('Avatar uploaded and saved to your profile.');
    } catch (err: any) {
      setProfileError(err?.message || 'Failed to upload avatar image.');
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    const normalizedUsername = username.trim().toLowerCase();
    if (!USERNAME_REGEX.test(normalizedUsername)) {
      setProfileError(
        'Username must be 3-30 characters using lowercase letters, numbers, underscores, or hyphens.'
      );
      return;
    }

    if (!displayName.trim()) {
      setProfileError('Display name is required.');
      return;
    }

    setSavingProfile(true);
    try {
      await updateProfile({
        username: normalizedUsername,
        displayName: displayName.trim(),
        bio: bio.trim(),
        location: location.trim(),
        avatarUrl: avatarUrl.trim(),
        publicCollection,
      });
      setProfileSuccess('Profile updated.');
    } catch (err: any) {
      setProfileError(err?.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess('Your password has been updated.');
    } catch (err: any) {
      setPasswordError(err?.message || 'Failed to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const toggleGenre = (genre: Genre) => {
    setArtistGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const handleActivateArtist = async (e: React.FormEvent) => {
    e.preventDefault();
    setArtistError(null);
    setArtistSuccess(null);

    if (artistName.trim().length < 2) {
      setArtistError('Artist name must be at least 2 characters.');
      return;
    }

    setSavingArtist(true);
    try {
      const socialLinks: Record<string, string> = {};
      if (artistWebsite.trim()) socialLinks.website = artistWebsite.trim();
      if (artistInstagram.trim()) socialLinks.instagram = artistInstagram.trim();

      const wasArtist = Boolean(profile?.isArtist || artistProfile);
      await activateArtistProfile({
        name: artistName.trim(),
        location: artistLocation.trim(),
        bio: artistBio.trim(),
        genres: artistGenres,
        avatarUrl: avatarUrl.trim() || undefined,
        socialLinks: Object.keys(socialLinks).length > 0 ? socialLinks : undefined,
      });

      setArtistSuccess(
        wasArtist
          ? 'Artist profile details updated.'
          : 'Artist Studio activated! You can now publish releases in your dashboard.'
      );
    } catch (err: any) {
      setArtistError(err?.message || 'Failed to activate artist profile.');
    } finally {
      setSavingArtist(false);
    }
  };

  const isArtistActivated = Boolean(profile?.isArtist || artistProfile);
  const avatarInitial = (profile?.displayName || user.email || 'N')[0].toUpperCase();

  return (
    <div className="min-h-screen bg-[#111111] text-[#F5F1EA] pb-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#242424] pb-5">
          <div className="space-y-1">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Needle</span>
            </Link>
            <h1 className="font-serif text-3xl font-semibold text-[#F5F1EA]">
              Account & Profile
            </h1>
            <p className="text-xs text-[#A5A5A5]">
              Manage your listener identity, privacy preferences, and artist studio access.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {profile?.username && (
              <Link
                to={`/u/${profile.username}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1C1C] hover:bg-[#252525] border border-[#2C2C2C] text-xs font-mono text-[#F5F1EA] transition-colors"
              >
                <span>Public Profile</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#F28C45]" />
              </Link>
            )}
            {isArtistActivated && (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F28C45] hover:bg-[#E07B34] text-xs font-semibold text-[#111111] transition-colors"
              >
                <Disc3 className="w-3.5 h-3.5" />
                <span>Artist Dashboard</span>
              </Link>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border transition-colors ${
              activeTab === 'profile'
                ? 'bg-[#1C1C1C] text-[#F5F1EA] border-[#F28C45]'
                : 'bg-[#161616] text-[#A5A5A5] border-[#262626] hover:text-[#F5F1EA]'
            }`}
          >
            <UserIcon className="w-3.5 h-3.5 text-[#F28C45]" />
            <span>Edit Profile</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('account')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border transition-colors ${
              activeTab === 'account'
                ? 'bg-[#1C1C1C] text-[#F5F1EA] border-[#F28C45]'
                : 'bg-[#161616] text-[#A5A5A5] border-[#262626] hover:text-[#F5F1EA]'
            }`}
          >
            <Settings className="w-3.5 h-3.5 text-[#F28C45]" />
            <span>Account Settings</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('artist')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border transition-colors ${
              activeTab === 'artist'
                ? 'bg-[#1C1C1C] text-[#F5F1EA] border-[#F28C45]'
                : 'bg-[#161616] text-[#A5A5A5] border-[#262626] hover:text-[#F5F1EA]'
            }`}
          >
            <Mic2 className="w-3.5 h-3.5 text-[#F28C45]" />
            <span>{isArtistActivated ? 'Artist Studio' : 'Become an Artist'}</span>
          </button>
        </div>

        {/* TAB 1: Edit Profile */}
        {activeTab === 'profile' && (
          <div className="bg-[#1C1C1C] border border-[#2C2C2C] rounded-2xl p-6 sm:p-8 space-y-6">
            {/* Avatar Section */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-[#262626]">
              <div className="relative w-20 h-20 rounded-full overflow-hidden bg-[#141414] border border-[#333333] flex items-center justify-center shrink-0">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName || username}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="font-serif text-2xl font-semibold text-[#F28C45]">
                    {avatarInitial}
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleAvatarFileChange}
                    className="hidden"
                    id="avatar-file-input"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingAvatar}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#252525] hover:bg-[#2F2F2F] border border-[#3A3A3A] text-xs font-medium text-[#F5F1EA] disabled:opacity-50 transition-colors"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#F28C45]" />
                    <span>{uploadingAvatar ? 'Uploading...' : 'Upload Avatar'}</span>
                  </button>
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setAvatarUrl('')}
                      className="text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#A5A5A5]">
                  PNG, JPG, WebP, or GIF up to 5 MB. Stored via Needle Uploads or Supabase Storage.
                </p>
              </div>
            </div>

            {profileError && (
              <div
                role="alert"
                className="rounded-xl bg-red-950/40 border border-red-500/40 px-4 py-3 flex items-start gap-2.5 text-xs text-red-200"
              >
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{profileError}</span>
              </div>
            )}

            {profileSuccess && (
              <div
                role="status"
                className="rounded-xl bg-emerald-950/40 border border-emerald-500/40 px-4 py-3 flex items-start gap-2.5 text-xs text-emerald-200"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{profileSuccess}</span>
              </div>
            )}

            <form onSubmit={handleProfileSave} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-username"
                    className="block text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]"
                  >
                    Username
                  </label>
                  <input
                    id="profile-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase())}
                    placeholder="listener_handle"
                    className="w-full bg-[#141414] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3.5 py-2.5 text-sm text-[#F5F1EA] focus:outline-none transition-colors"
                  />
                  <p className="text-[10px] font-mono text-[#6B6B6B]">
                    Public URL: /u/{username || 'username'}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-display-name"
                    className="block text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]"
                  >
                    Display Name
                  </label>
                  <input
                    id="profile-display-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your display name"
                    className="w-full bg-[#141414] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3.5 py-2.5 text-sm text-[#F5F1EA] focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-location"
                  className="block text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]"
                >
                  Location
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-[#6B6B6B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="profile-location"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Tokyo, Berlin, Portland..."
                    className="w-full bg-[#141414] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg pl-9 pr-3.5 py-2.5 text-sm text-[#F5F1EA] focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-bio"
                  className="block text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]"
                >
                  Bio
                </label>
                <textarea
                  id="profile-bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Share the sounds, formats, or labels you collect..."
                  className="w-full bg-[#141414] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3.5 py-2.5 text-sm text-[#F5F1EA] focus:outline-none transition-colors resize-none"
                />
              </div>

              {/* Public Collection Toggle */}
              <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#141414] border border-[#262626]">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-[#F5F1EA]">Public Collection</p>
                  <p className="text-xs text-[#A5A5A5]">
                    Allow other listeners to view your purchased releases on your public profile page.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={publicCollection}
                  onClick={() => setPublicCollection((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    publicCollection ? 'bg-[#F28C45]' : 'bg-[#2C2C2C]'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-[#111111] transition-transform ${
                      publicCollection ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2.5 rounded-lg bg-[#F28C45] hover:bg-[#E07B34] disabled:opacity-50 text-[#111111] font-semibold text-sm transition-colors"
                >
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 2: Account Settings */}
        {activeTab === 'account' && (
          <div className="space-y-6">
            <div className="bg-[#1C1C1C] border border-[#2C2C2C] rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between border-b border-[#262626] pb-4">
                <div className="flex items-center gap-2.5">
                  <Shield className="w-4 h-4 text-[#F28C45]" />
                  <h2 className="font-serif text-xl font-semibold text-[#F5F1EA]">
                    Account Identity
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-[#252525] border border-[#333333] font-mono text-[11px] text-[#D0CBC3]">
                  {isArtistActivated ? 'Listener + Artist' : 'Listener'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#141414] border border-[#262626] space-y-1">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]">
                    Email Address
                  </p>
                  <p className="text-sm text-[#F5F1EA] font-mono break-all">
                    {user.email || 'Not available'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#141414] border border-[#262626] space-y-1">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]">
                    Account Handle
                  </p>
                  <p className="text-sm text-[#F5F1EA] font-mono">
                    @{profile?.username || 'pending'}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-[#1C1C1C] border border-[#2C2C2C] rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center gap-2.5 border-b border-[#262626] pb-4">
                <KeyRound className="w-4 h-4 text-[#F28C45]" />
                <h2 className="font-serif text-xl font-semibold text-[#F5F1EA]">
                  Update Password
                </h2>
              </div>

              {passwordError && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-950/40 border border-red-500/40 px-4 py-3 flex items-start gap-2.5 text-xs text-red-200"
                >
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{passwordError}</span>
                </div>
              )}

              {passwordSuccess && (
                <div
                  role="status"
                  className="rounded-xl bg-emerald-950/40 border border-emerald-500/40 px-4 py-3 flex items-start gap-2.5 text-xs text-emerald-200"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{passwordSuccess}</span>
                </div>
              )}

              <form onSubmit={handlePasswordSave} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="account-new-password"
                      className="block text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]"
                    >
                      New Password
                    </label>
                    <input
                      id="account-new-password"
                      type="password"
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full bg-[#141414] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3.5 py-2.5 text-sm text-[#F5F1EA] focus:outline-none transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="account-confirm-password"
                      className="block text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]"
                    >
                      Confirm New Password
                    </label>
                    <input
                      id="account-confirm-password"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="w-full bg-[#141414] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3.5 py-2.5 text-sm text-[#F5F1EA] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => signOut()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#141414] hover:bg-[#222222] border border-[#2C2C2C] text-xs font-mono text-[#D0CBC3] transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>

                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="px-5 py-2.5 rounded-lg bg-[#F28C45] hover:bg-[#E07B34] disabled:opacity-50 text-[#111111] font-semibold text-sm transition-colors"
                  >
                    {savingPassword ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* TAB 3: Listener-to-Artist Activation */}
        {activeTab === 'artist' && (
          <div className="bg-[#1C1C1C] border border-[#2C2C2C] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#262626] pb-5">
              <div className="space-y-1">
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#F28C45]">
                  Direct-to-Fan Studio
                </span>
                <h2 className="font-serif text-2xl font-semibold text-[#F5F1EA]">
                  {isArtistActivated ? 'Your Artist Profile' : 'Activate Your Artist Studio'}
                </h2>
                <p className="text-xs text-[#A5A5A5]">
                  {isArtistActivated
                    ? 'Your artist studio is active. Update your public artist details or open your dashboard.'
                    : 'Publish albums, upload tracks, and receive direct support from listeners on Needle.'}
                </p>
              </div>

              {isArtistActivated && (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F28C45] hover:bg-[#E07B34] text-xs font-semibold text-[#111111] shrink-0 transition-colors"
                >
                  <span>Go to /dashboard</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              )}
            </div>

            {artistError && (
              <div
                role="alert"
                className="rounded-xl bg-red-950/40 border border-red-500/40 px-4 py-3 flex items-start gap-2.5 text-xs text-red-200"
              >
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{artistError}</span>
              </div>
            )}

            {artistSuccess && (
              <div
                role="status"
                className="rounded-xl bg-emerald-950/40 border border-emerald-500/40 px-4 py-3 flex items-center justify-between gap-3 text-xs text-emerald-200"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{artistSuccess}</span>
                </div>
                <Link
                  to="/dashboard"
                  className="font-mono font-semibold text-[#F28C45] hover:underline shrink-0"
                >
                  Open Dashboard
                </Link>
              </div>
            )}

            <form onSubmit={handleActivateArtist} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="artist-name"
                    className="block text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]"
                  >
                    Artist Name
                  </label>
                  <input
                    id="artist-name"
                    type="text"
                    required
                    value={artistName}
                    onChange={(e) => setArtistName(e.target.value)}
                    placeholder="e.g. Sora & The Drift"
                    className="w-full bg-[#141414] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3.5 py-2.5 text-sm text-[#F5F1EA] focus:outline-none transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="artist-location"
                    className="block text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]"
                  >
                    Location
                  </label>
                  <input
                    id="artist-location"
                    type="text"
                    value={artistLocation}
                    onChange={(e) => setArtistLocation(e.target.value)}
                    placeholder="e.g. Kyoto, Japan"
                    className="w-full bg-[#141414] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3.5 py-2.5 text-sm text-[#F5F1EA] focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]">
                  Genres
                </span>
                <div className="flex flex-wrap gap-2">
                  {ALL_GENRES.map((genre) => {
                    const selected = artistGenres.includes(genre);
                    return (
                      <button
                        key={genre}
                        type="button"
                        onClick={() => toggleGenre(genre)}
                        className={`px-3 py-1.5 rounded-full text-xs font-mono border transition-colors ${
                          selected
                            ? 'bg-[#F28C45]/15 text-[#F28C45] border-[#F28C45]/60'
                            : 'bg-[#141414] text-[#A5A5A5] border-[#2C2C2C] hover:text-[#F5F1EA]'
                        }`}
                      >
                        {genre}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="artist-bio"
                  className="block text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]"
                >
                  Bio
                </label>
                <textarea
                  id="artist-bio"
                  rows={4}
                  value={artistBio}
                  onChange={(e) => setArtistBio(e.target.value)}
                  placeholder="Describe your instrumentation, tape aesthetic, or label ethos..."
                  className="w-full bg-[#141414] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3.5 py-2.5 text-sm text-[#F5F1EA] focus:outline-none transition-colors resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="artist-website"
                    className="block text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]"
                  >
                    Website (Optional)
                  </label>
                  <input
                    id="artist-website"
                    type="url"
                    value={artistWebsite}
                    onChange={(e) => setArtistWebsite(e.target.value)}
                    placeholder="https://yoursite.audio"
                    className="w-full bg-[#141414] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3.5 py-2.5 text-sm text-[#F5F1EA] focus:outline-none transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="artist-instagram"
                    className="block text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]"
                  >
                    Instagram (Optional)
                  </label>
                  <input
                    id="artist-instagram"
                    type="text"
                    value={artistInstagram}
                    onChange={(e) => setArtistInstagram(e.target.value)}
                    placeholder="@artist_handle"
                    className="w-full bg-[#141414] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3.5 py-2.5 text-sm text-[#F5F1EA] focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="submit"
                  disabled={savingArtist}
                  className="px-5 py-2.5 rounded-lg bg-[#F28C45] hover:bg-[#E07B34] disabled:opacity-50 text-[#111111] font-semibold text-sm transition-colors"
                >
                  {savingArtist
                    ? 'Saving...'
                    : isArtistActivated
                    ? 'Update Artist Profile'
                    : 'Activate Artist Profile'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
