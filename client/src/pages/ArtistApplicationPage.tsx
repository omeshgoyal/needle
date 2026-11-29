import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import {
  CheckCircle,
  Clock,
  AlertCircle,
  ArrowRight,
  Music,
  Globe,
  Mail,
  Send,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';

interface ApplicationData {
  id?: string;
  artistName: string;
  artistType: 'individual' | 'band' | 'label' | 'other';
  bio: string;
  location: string;
  genres: string[];
  website?: string;
  socialLinks: Record<string, string>;
  musicSamples: string[];
  contactEmail?: string;
  reasonForJoining?: string;
  supportingInfo?: string;
  status?: 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected' | 'suspended';
  reviewNote?: string;
  submittedAt?: string;
  reviewedAt?: string;
}

const GENRE_OPTIONS = [
  'Ambient',
  'Indie Rock',
  'Electronic',
  'Jazz',
  'Lo-fi',
  'Alternative',
  'Folk',
  'Experimental',
  'Post-Rock',
  'Modern Classical',
  'Synthwave',
  'Shoegaze',
];

export const ArtistApplicationPage: React.FC = () => {
  const { user, accessToken } = useAuth();
  const { showToast } = useStore();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [existingApp, setExistingApp] = useState<ApplicationData | null>(null);

  // Form state
  const [artistName, setArtistName] = useState('');
  const [artistType, setArtistType] = useState<'individual' | 'band' | 'label' | 'other'>('individual');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [website, setWebsite] = useState('');
  const [instagram, setInstagram] = useState('');
  const [twitter, setTwitter] = useState('');
  const [mastodon, setMastodon] = useState('');
  const [musicSample1, setMusicSample1] = useState('');
  const [musicSample2, setMusicSample2] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [reasonForJoining, setReasonForJoining] = useState('');
  const [supportingInfo, setSupportingInfo] = useState('');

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
    if (!user) {
      setLoading(false);
      return;
    }

    const fetchApplication = async () => {
      try {
        const res = await fetch('/api/applications/me', { headers: getHeaders() });
        const json = await res.json();
        if (json.success && json.data) {
          const app = json.data;
          setExistingApp(app);
          setArtistName(app.artistName || '');
          setArtistType(app.artistType || 'individual');
          setBio(app.bio || '');
          setLocation(app.location || '');
          setSelectedGenres(app.genres || []);
          setWebsite(app.website || '');
          setInstagram(app.socialLinks?.instagram || '');
          setTwitter(app.socialLinks?.twitter || '');
          setMastodon(app.socialLinks?.mastodon || '');
          setContactEmail(app.contactEmail || user.email || '');
          setReasonForJoining(app.reasonForJoining || '');
          setSupportingInfo(app.supportingInfo || '');
          if (app.musicSamples && app.musicSamples.length > 0) {
            setMusicSample1(app.musicSamples[0] || '');
            setMusicSample2(app.musicSamples[1] || '');
          }
        } else {
          setContactEmail(user.email || '');
        }
      } catch {
        // Unconfigured or no app yet
      } finally {
        setLoading(false);
      }
    };

    fetchApplication();
  }, [user, accessToken]);

  const toggleGenre = (genre: string) => {
    setSelectedGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!artistName.trim()) {
      showToast('Artist or band name is required.');
      return;
    }
    if (!bio.trim()) {
      showToast('Biography is required.');
      return;
    }
    if (selectedGenres.length === 0) {
      showToast('Please select at least one genre.');
      return;
    }

    setSubmitting(true);

    const payload: Partial<ApplicationData> = {
      artistName: artistName.trim(),
      artistType,
      bio: bio.trim(),
      location: location.trim(),
      genres: selectedGenres,
      website: website.trim() || undefined,
      socialLinks: {
        ...(instagram.trim() ? { instagram: instagram.trim() } : {}),
        ...(twitter.trim() ? { twitter: twitter.trim() } : {}),
        ...(mastodon.trim() ? { mastodon: mastodon.trim() } : {}),
      },
      musicSamples: [musicSample1.trim(), musicSample2.trim()].filter(Boolean),
      contactEmail: contactEmail.trim() || undefined,
      reasonForJoining: reasonForJoining.trim() || undefined,
      supportingInfo: supportingInfo.trim() || undefined,
    };

    try {
      const isResubmit = existingApp && existingApp.status === 'rejected';
      const endpoint = isResubmit ? '/api/applications/me' : '/api/applications';
      const method = isResubmit ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to submit application.');
      }

      setExistingApp(json.data);
      showToast('Application submitted successfully.');
    } catch (err: any) {
      showToast(err.message || 'Error submitting application.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center space-y-6">
        <h1 className="font-serif text-3xl font-semibold text-[#F5F1EA]">
          Apply for Seller Access
        </h1>
        <p className="text-sm text-[#A5A5A5] leading-relaxed">
          Needle connects independent musicians with listeners who value depth, physical pressings, and authentic releases. Sign in to your Needle account to begin your artist application.
        </p>
        <Link
          to="/auth"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F28C45] text-black font-semibold text-sm hover:bg-[#ff9e5c] transition-colors"
        >
          Sign In to Apply
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <RefreshCw className="w-6 h-6 animate-spin text-[#F28C45]" />
      </div>
    );
  }

  // Approved state
  if (existingApp?.status === 'approved') {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4 space-y-6">
        <div className="bg-[#181818] border border-[#2E5A44] rounded-2xl p-8 space-y-5 text-center">
          <div className="w-16 h-16 rounded-full bg-[#1A3326] text-[#4ADE80] flex items-center justify-center mx-auto">
            <CheckCircle className="w-8 h-8" />
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#F5F1EA]">
            Artist Account Approved
          </h1>
          <p className="text-sm text-[#A5A5A5] max-w-lg mx-auto leading-relaxed">
            Welcome to Needle. Your artist application for <strong className="text-[#F5F1EA]">{existingApp.artistName}</strong> has been approved. You now have full access to storefront customization, album and track uploads, physical merchandise inventory, and order fulfilment.
          </p>
          {existingApp.reviewNote && (
            <div className="bg-[#141414] border border-[#242424] rounded-xl p-4 text-left max-w-md mx-auto">
              <span className="text-[11px] font-mono uppercase text-[#A5A5A5] tracking-wider block mb-1">
                Note from Curation Lead
              </span>
              <p className="text-xs text-[#DDD8CE] italic">{existingApp.reviewNote}</p>
            </div>
          )}
          <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => navigate('/dashboard')}
              className="px-6 py-3 rounded-full bg-[#F28C45] text-black font-semibold text-sm hover:bg-[#ff9e5c] transition-colors flex items-center justify-center gap-2"
            >
              Open Artist Studio
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Pending / Under Review State
  if (existingApp?.status === 'submitted' || existingApp?.status === 'under_review') {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4 space-y-6">
        <div className="bg-[#181818] border border-[#2A2A2A] rounded-2xl p-8 space-y-5 text-center">
          <div className="w-16 h-16 rounded-full bg-[#2A2418] text-[#F28C45] flex items-center justify-center mx-auto">
            <Clock className="w-8 h-8" />
          </div>
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#F28C45]">
            Application Status: {existingApp.status === 'under_review' ? 'Under Review' : 'Submitted'}
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#F5F1EA]">
            Application Under Curation Review
          </h1>
          <p className="text-sm text-[#A5A5A5] max-w-lg mx-auto leading-relaxed">
            Your application for <strong className="text-[#F5F1EA]">{existingApp.artistName}</strong> was received and is currently being reviewed by Needle platform administrators. We verify that all artists meet our editorial quality standards.
          </p>
          <div className="bg-[#141414] border border-[#222222] rounded-xl p-4 text-left max-w-md mx-auto text-xs space-y-2 text-[#A5A5A5]">
            <div className="flex justify-between">
              <span>Submitted:</span>
              <span className="text-[#F5F1EA] font-mono">
                {existingApp.submittedAt
                  ? new Date(existingApp.submittedAt).toLocaleDateString()
                  : 'Recent'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Genres:</span>
              <span className="text-[#F5F1EA]">{existingApp.genres?.join(', ') || 'None specified'}</span>
            </div>
            <div className="flex justify-between">
              <span>Expected turnaround:</span>
              <span className="text-[#F5F1EA]">1 - 3 business days</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Suspended state
  if (existingApp?.status === 'suspended') {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4 space-y-6">
        <div className="bg-[#181818] border border-[#5A2E2E] rounded-2xl p-8 space-y-5 text-center">
          <div className="w-16 h-16 rounded-full bg-[#331A1A] text-[#EF4444] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#F5F1EA]">
            Account Suspended
          </h1>
          <p className="text-sm text-[#A5A5A5] max-w-lg mx-auto leading-relaxed">
            This artist account is currently suspended due to moderation review. Please contact Needle platform support for further details.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-10 px-4 space-y-8">
      {/* Header */}
      <div className="border-b border-[#242424] pb-6 space-y-2">
        <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#F28C45]">
          Seller Access
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F5F1EA]">
          Apply as an Artist or Label
        </h1>
        <p className="text-sm text-[#A5A5A5] leading-relaxed max-w-2xl">
          Sell digital releases, vinyl records, cassettes, and tour merchandise directly to listeners. All applications are reviewed by our platform administrators to maintain Needle's editorial focus.
        </p>
      </div>

      {/* Rejection Notice if applicable */}
      {existingApp?.status === 'rejected' && (
        <div className="bg-[#221616] border border-[#5A2E2E] rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-[#EF4444]">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <h3 className="font-semibold text-sm">Previous Application Declined</h3>
          </div>
          {existingApp.reviewNote && (
            <p className="text-xs text-[#E5A8A8] bg-[#1A1111] p-3 rounded-lg leading-relaxed">
              <strong>Admin Note:</strong> {existingApp.reviewNote}
            </p>
          )}
          <p className="text-xs text-[#A5A5A5]">
            You can update your information below and resubmit for reconsideration.
          </p>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Section 1: Basic Identity */}
        <div className="bg-[#181818] border border-[#242424] rounded-2xl p-6 sm:p-8 space-y-6">
          <h2 className="text-base font-semibold text-[#F5F1EA] flex items-center gap-2">
            <Music className="w-4 h-4 text-[#F28C45]" />
            Artist Identity
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-mono text-[#A5A5A5] uppercase tracking-wider block">
                Artist / Band / Label Name *
              </label>
              <input
                type="text"
                required
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                placeholder="e.g. Sora & The Drift"
                className="w-full bg-[#111111] border border-[#2A2A2A] rounded-xl px-4 py-2.5 text-sm text-[#F5F1EA] focus:outline-none focus:border-[#F28C45] transition-colors"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-mono text-[#A5A5A5] uppercase tracking-wider block">
                Artist Type *
              </label>
              <select
                value={artistType}
                onChange={(e) => setArtistType(e.target.value as any)}
                className="w-full bg-[#111111] border border-[#2A2A2A] rounded-xl px-4 py-2.5 text-sm text-[#F5F1EA] focus:outline-none focus:border-[#F28C45] transition-colors"
              >
                <option value="individual">Solo Artist / Producer</option>
                <option value="band">Band / Ensemble</option>
                <option value="label">Independent Label</option>
                <option value="other">Curator / Collective</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-mono text-[#A5A5A5] uppercase tracking-wider block">
              Biography & Sound Description *
            </label>
            <textarea
              required
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell us about your musical history, sound philosophy, and instrumentation..."
              className="w-full bg-[#111111] border border-[#2A2A2A] rounded-xl px-4 py-2.5 text-sm text-[#F5F1EA] focus:outline-none focus:border-[#F28C45] transition-colors leading-relaxed"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-mono text-[#A5A5A5] uppercase tracking-wider block">
              Origin / Location
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Reykjavik, Iceland or Portland, OR"
              className="w-full bg-[#111111] border border-[#2A2A2A] rounded-xl px-4 py-2.5 text-sm text-[#F5F1EA] focus:outline-none focus:border-[#F28C45] transition-colors"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-mono text-[#A5A5A5] uppercase tracking-wider block">
              Genres * (Select all that fit)
            </label>
            <div className="flex flex-wrap gap-2 pt-1">
              {GENRE_OPTIONS.map((g) => {
                const selected = selectedGenres.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleGenre(g)}
                    className={`px-3 py-1.5 rounded-full text-xs font-mono transition-colors ${
                      selected
                        ? 'bg-[#F28C45] text-black font-semibold'
                        : 'bg-[#141414] text-[#A5A5A5] border border-[#262626] hover:border-[#3E3E3E]'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Section 2: Online Presence & Music Samples */}
        <div className="bg-[#181818] border border-[#242424] rounded-2xl p-6 sm:p-8 space-y-6">
          <h2 className="text-base font-semibold text-[#F5F1EA] flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#F28C45]" />
            Online Presence & Music Samples
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-mono text-[#A5A5A5] uppercase tracking-wider block">
                Official Website / Portfolio
              </label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://yourartistwebsite.com"
                className="w-full bg-[#111111] border border-[#2A2A2A] rounded-xl px-4 py-2.5 text-sm text-[#F5F1EA] focus:outline-none focus:border-[#F28C45] transition-colors"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-mono text-[#A5A5A5] uppercase tracking-wider block">
                Instagram Profile
              </label>
              <input
                type="text"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="@yourhandle"
                className="w-full bg-[#111111] border border-[#2A2A2A] rounded-xl px-4 py-2.5 text-sm text-[#F5F1EA] focus:outline-none focus:border-[#F28C45] transition-colors"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-mono text-[#A5A5A5] uppercase tracking-wider block">
                Twitter / X
              </label>
              <input
                type="text"
                value={twitter}
                onChange={(e) => setTwitter(e.target.value)}
                placeholder="@yourhandle"
                className="w-full bg-[#111111] border border-[#2A2A2A] rounded-xl px-4 py-2.5 text-sm text-[#F5F1EA] focus:outline-none focus:border-[#F28C45] transition-colors"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-mono text-[#A5A5A5] uppercase tracking-wider block">
                Mastodon / Fediverse
              </label>
              <input
                type="text"
                value={mastodon}
                onChange={(e) => setMastodon(e.target.value)}
                placeholder="@handle@instance.social"
                className="w-full bg-[#111111] border border-[#2A2A2A] rounded-xl px-4 py-2.5 text-sm text-[#F5F1EA] focus:outline-none focus:border-[#F28C45] transition-colors"
              />
            </div>
          </div>

          <div className="space-y-4 pt-2">
            <label className="text-xs font-mono text-[#A5A5A5] uppercase tracking-wider block">
              Music Portfolio Links (SoundCloud, Bandcamp, Spotify, or unreleased private stream)
            </label>
            <input
              type="url"
              value={musicSample1}
              onChange={(e) => setMusicSample1(e.target.value)}
              placeholder="https://soundcloud.com/artist/sample-track"
              className="w-full bg-[#111111] border border-[#2A2A2A] rounded-xl px-4 py-2.5 text-sm text-[#F5F1EA] focus:outline-none focus:border-[#F28C45] transition-colors"
            />
            <input
              type="url"
              value={musicSample2}
              onChange={(e) => setMusicSample2(e.target.value)}
              placeholder="https://artist.bandcamp.com or other audio stream"
              className="w-full bg-[#111111] border border-[#2A2A2A] rounded-xl px-4 py-2.5 text-sm text-[#F5F1EA] focus:outline-none focus:border-[#F28C45] transition-colors"
            />
          </div>
        </div>

        {/* Section 3: Contact & Motivation */}
        <div className="bg-[#181818] border border-[#242424] rounded-2xl p-6 sm:p-8 space-y-6">
          <h2 className="text-base font-semibold text-[#F5F1EA] flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#F28C45]" />
            Direct Communication
          </h2>

          <div className="space-y-2">
            <label className="text-xs font-mono text-[#A5A5A5] uppercase tracking-wider block">
              Primary Contact Email *
            </label>
            <input
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="artist@needle.fm"
              className="w-full bg-[#111111] border border-[#2A2A2A] rounded-xl px-4 py-2.5 text-sm text-[#F5F1EA] focus:outline-none focus:border-[#F28C45] transition-colors"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-mono text-[#A5A5A5] uppercase tracking-wider block">
              Why do you want to release on Needle?
            </label>
            <textarea
              rows={3}
              value={reasonForJoining}
              onChange={(e) => setReasonForJoining(e.target.value)}
              placeholder="What attracts you to Needle? (e.g., selling vinyl editions, pay-what-you-want digital, direct fan relationships)"
              className="w-full bg-[#111111] border border-[#2A2A2A] rounded-xl px-4 py-2.5 text-sm text-[#F5F1EA] focus:outline-none focus:border-[#F28C45] transition-colors leading-relaxed"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-mono text-[#A5A5A5] uppercase tracking-wider block">
              Optional Supporting Information
            </label>
            <textarea
              rows={2}
              value={supportingInfo}
              onChange={(e) => setSupportingInfo(e.target.value)}
              placeholder="Press quotes, distributor details, or upcoming tour dates..."
              className="w-full bg-[#111111] border border-[#2A2A2A] rounded-xl px-4 py-2.5 text-sm text-[#F5F1EA] focus:outline-none focus:border-[#F28C45] transition-colors leading-relaxed"
            />
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="px-8 py-3.5 rounded-full bg-[#F28C45] text-black font-semibold text-sm hover:bg-[#ff9e5c] disabled:opacity-50 transition-colors flex items-center gap-2 shadow-lg"
          >
            {submitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Submitting Application...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Submit Application for Review
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
