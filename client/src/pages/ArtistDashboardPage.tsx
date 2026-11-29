import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle2,
  Disc3,
  DollarSign,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Heart,
  Image as ImageIcon,
  ListMusic,
  Loader2,
  Megaphone,
  Mic2,
  Music,
  Pause,
  Play,
  Plus,
  Send,
  ShoppingBag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NeedleLogo } from '../design/Logo';
import type {
  Album,
  Announcement,
  Artist,
  ArtistAnalytics,
  Genre,
  Mood,
  Track,
} from '../types';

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

const ALL_MOODS: Mood[] = [
  'Dreamy',
  'Energetic',
  'Calm',
  'Melancholic',
  'Focused',
  'Atmospheric',
];

interface AlbumFormState {
  title: string;
  genre: Genre;
  moods: Mood[];
  tagsInput: string;
  price: string;
  cassettePrice: string;
  vinylPrice: string;
  releaseDate: string;
  description: string;
  editorialNote: string;
  coverUrl: string;
  isPublished: boolean;
}

interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}

const EMPTY_ANALYTICS: ArtistAnalytics = {
  artistId: '',
  totalAlbums: 0,
  publishedAlbums: 0,
  totalTracks: 0,
  totalPlays: 0,
  totalLikes: 0,
  totalFollowers: 0,
  totalOrders: 0,
  simulatedRevenueUsd: 0,
};

function createEmptyAlbumForm(): AlbumFormState {
  return {
    title: '',
    genre: 'Ambient',
    moods: ['Atmospheric'],
    tagsInput: '',
    price: '8.00',
    cassettePrice: '',
    vinylPrice: '',
    releaseDate: new Date().toISOString().slice(0, 10),
    description: '',
    editorialNote: '',
    coverUrl: '',
    isPublished: true,
  };
}

function albumToFormState(album: Album): AlbumFormState {
  return {
    title: album.title,
    genre: album.genre,
    moods: album.moods || [],
    tagsInput: (album.tags || []).join(', '),
    price: String(album.price ?? 0),
    cassettePrice: album.cassettePrice !== undefined ? String(album.cassettePrice) : '',
    vinylPrice: album.vinylPrice !== undefined ? String(album.vinylPrice) : '',
    releaseDate: album.releaseDate ? album.releaseDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
    description: album.description || '',
    editorialNote: album.editorialNote || '',
    coverUrl: album.coverUrl || '',
    isPublished: album.isPublished !== false,
  };
}

function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function parseDurationInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d+:\d{1,2}$/.test(trimmed)) {
    const [mStr, sStr] = trimmed.split(':');
    const mins = Number(mStr);
    const secs = Number(sStr);
    if (Number.isFinite(mins) && Number.isFinite(secs) && secs < 60) {
      const total = mins * 60 + secs;
      return total > 0 ? total : null;
    }
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : null;
}

export const ArtistDashboardPage: React.FC = () => {
  const { user, artistProfile, accessToken, loading: authLoading } = useAuth();

  const [artist, setArtist] = useState<Artist | null>(artistProfile);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [analytics, setAnalytics] = useState<ArtistAnalytics>(EMPTY_ANALYTICS);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>('');

  const [loadingOverview, setLoadingOverview] = useState<boolean>(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);

  // Album modal state
  const [albumModalOpen, setAlbumModalOpen] = useState<boolean>(false);
  const [editingAlbum, setEditingAlbum] = useState<Album | null>(null);
  const [albumForm, setAlbumForm] = useState<AlbumFormState>(createEmptyAlbumForm);
  const [savingAlbum, setSavingAlbum] = useState<boolean>(false);
  const [albumFormError, setAlbumFormError] = useState<string | null>(null);
  const [uploadingArtwork, setUploadingArtwork] = useState<boolean>(false);
  const [artworkDragActive, setArtworkDragActive] = useState<boolean>(false);
  const artworkInputRef = useRef<HTMLInputElement | null>(null);

  // Track manager state
  const [newTrackTitle, setNewTrackTitle] = useState<string>('');
  const [newTrackDuration, setNewTrackDuration] = useState<string>('3:20');
  const [newTrackAudioUrl, setNewTrackAudioUrl] = useState<string>('');
  const [uploadingAudio, setUploadingAudio] = useState<boolean>(false);
  const [uploadedAudioName, setUploadedAudioName] = useState<string>('');
  const [addingTrack, setAddingTrack] = useState<boolean>(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  // Inline track editing & preview playback
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [editingTrackTitle, setEditingTrackTitle] = useState<string>('');
  const [savingTrackId, setSavingTrackId] = useState<string | null>(null);
  const [reorderingTracks, setReorderingTracks] = useState<boolean>(false);
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  // Announcements state
  const [annTitle, setAnnTitle] = useState<string>('');
  const [annBody, setAnnBody] = useState<string>('');
  const [postingAnnouncement, setPostingAnnouncement] = useState<boolean>(false);
  const [annError, setAnnError] = useState<string | null>(null);

  // Confirmation dialog state
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState<boolean>(false);

  const authHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }
    return headers;
  }, [accessToken]);

  const showSuccess = useCallback((message: string) => {
    setBannerError(null);
    setBannerSuccess(message);
  }, []);

  const loadOverview = useCallback(async () => {
    if (!user || !artistProfile) return;
    setLoadingOverview(true);
    setBannerError(null);

    try {
      const res = await fetch('/api/dashboard/overview', {
        headers: authHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Failed to load Artist Studio overview.');
      }

      const loadedAlbums: Album[] = Array.isArray(json.albums) ? json.albums : [];
      setArtist(json.artist || artistProfile);
      setAlbums(loadedAlbums);
      setAnalytics(json.analytics || EMPTY_ANALYTICS);
      setAnnouncements(Array.isArray(json.announcements) ? json.announcements : []);

      setSelectedAlbumId((prev) => {
        if (prev && loadedAlbums.some((a) => a.id === prev)) return prev;
        return loadedAlbums[0]?.id || '';
      });
    } catch (err: any) {
      setBannerError(err?.message || 'Unable to load dashboard overview.');
    } finally {
      setLoadingOverview(false);
    }
  }, [user, artistProfile, authHeaders]);

  useEffect(() => {
    if (user && artistProfile) {
      loadOverview();
    }
  }, [user, artistProfile, loadOverview]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmDialog && !confirmBusy) {
          setConfirmDialog(null);
        } else if (albumModalOpen && !savingAlbum) {
          setAlbumModalOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmDialog, confirmBusy, albumModalOpen, savingAlbum]);

  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
    };
  }, []);

  const selectedAlbum = useMemo(
    () => albums.find((a) => a.id === selectedAlbumId) || null,
    [albums, selectedAlbumId]
  );

  const sortedTracks = useMemo(() => {
    if (!selectedAlbum) return [];
    return [...(selectedAlbum.tracks || [])].sort(
      (a, b) => (a.trackNumber || 0) - (b.trackNumber || 0)
    );
  }, [selectedAlbum]);

  // --- Artwork Upload ---
  const handleArtworkFile = async (file: File) => {
    setAlbumFormError(null);
    if (!file.type.startsWith('image/')) {
      setAlbumFormError('Please select a valid image file (JPEG, PNG, WebP, or GIF).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAlbumFormError('Artwork image must be 5 MB or smaller.');
      return;
    }

    setUploadingArtwork(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/uploads/image?bucket=album-artwork', {
        method: 'POST',
        headers: authHeaders(),
        body: formData,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.url) {
        throw new Error(json.error || 'Artwork upload failed.');
      }

      setAlbumForm((prev) => ({ ...prev, coverUrl: json.url }));
    } catch (err: any) {
      setAlbumFormError(err?.message || 'Failed to upload artwork image.');
    } finally {
      setUploadingArtwork(false);
      if (artworkInputRef.current) {
        artworkInputRef.current.value = '';
      }
    }
  };

  // --- Album Create / Edit ---
  const openCreateAlbumModal = () => {
    setEditingAlbum(null);
    setAlbumForm(createEmptyAlbumForm());
    setAlbumFormError(null);
    setAlbumModalOpen(true);
  };

  const openEditAlbumModal = (album: Album) => {
    setEditingAlbum(album);
    setAlbumForm(albumToFormState(album));
    setAlbumFormError(null);
    setAlbumModalOpen(true);
  };

  const toggleMoodSelection = (mood: Mood) => {
    setAlbumForm((prev) => {
      const exists = prev.moods.includes(mood);
      return {
        ...prev,
        moods: exists ? prev.moods.filter((m) => m !== mood) : [...prev.moods, mood],
      };
    });
  };

  const handleSaveAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlbumFormError(null);

    const cleanTitle = albumForm.title.trim();
    if (!cleanTitle) {
      setAlbumFormError('Release title is required.');
      return;
    }

    const priceNum = Number(albumForm.price);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setAlbumFormError('Digital price must be a non-negative number.');
      return;
    }

    const cassetteNum =
      albumForm.cassettePrice.trim() !== '' ? Number(albumForm.cassettePrice) : undefined;
    if (cassetteNum !== undefined && (!Number.isFinite(cassetteNum) || cassetteNum < 0)) {
      setAlbumFormError('Cassette price must be a non-negative number.');
      return;
    }

    const vinylNum =
      albumForm.vinylPrice.trim() !== '' ? Number(albumForm.vinylPrice) : undefined;
    if (vinylNum !== undefined && (!Number.isFinite(vinylNum) || vinylNum < 0)) {
      setAlbumFormError('Vinyl price must be a non-negative number.');
      return;
    }

    const payload = {
      title: cleanTitle,
      genre: albumForm.genre,
      moods: albumForm.moods,
      tags: albumForm.tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      price: priceNum,
      cassettePrice: cassetteNum,
      vinylPrice: vinylNum,
      releaseDate: albumForm.releaseDate || new Date().toISOString().slice(0, 10),
      description: albumForm.description.trim(),
      editorialNote: albumForm.editorialNote.trim(),
      coverUrl: albumForm.coverUrl.trim(),
      isPublished: albumForm.isPublished,
    };

    setSavingAlbum(true);
    try {
      const url = editingAlbum
        ? `/api/dashboard/albums/${editingAlbum.id}`
        : '/api/dashboard/albums';
      const method = editingAlbum ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.album) {
        throw new Error(json.error || 'Failed to save release.');
      }

      setAlbumModalOpen(false);
      await loadOverview();
      setSelectedAlbumId(json.album.id);
      showSuccess(
        editingAlbum
          ? `Updated "${json.album.title}".`
          : `Created "${json.album.title}". Add tracks below to complete your release.`
      );
    } catch (err: any) {
      setAlbumFormError(err?.message || 'Failed to save release.');
    } finally {
      setSavingAlbum(false);
    }
  };

  const handleTogglePublish = async (album: Album) => {
    const nextPublished = album.isPublished === false;
    setBannerError(null);

    try {
      const res = await fetch(`/api/dashboard/albums/${album.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({ isPublished: nextPublished }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Failed to update publish status.');
      }

      await loadOverview();
      showSuccess(
        nextPublished
          ? `"${album.title}" is now published in the Needle catalogue.`
          : `"${album.title}" moved to drafts.`
      );
    } catch (err: any) {
      setBannerError(err?.message || 'Failed to update publish status.');
    }
  };

  const requestDeleteAlbum = (album: Album) => {
    setConfirmDialog({
      title: 'Delete Release',
      message: `Are you sure you want to delete "${album.title}"? This will remove the release and its tracklist permanently (or unpublish it if collectors already ordered it).`,
      confirmLabel: 'Delete Release',
      onConfirm: async () => {
        const res = await fetch(`/api/dashboard/albums/${album.id}`, {
          method: 'DELETE',
          headers: authHeaders(),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json.error || 'Failed to delete release.');
        }

        await loadOverview();
        if (json.unpublished) {
          showSuccess(
            json.message ||
              `"${album.title}" has existing collector orders and was unpublished instead.`
          );
        } else {
          showSuccess(`Deleted "${album.title}".`);
        }
      },
    });
  };

  // --- Audio Upload & Track Management ---
  const handleAudioFile = async (file: File) => {
    setTrackError(null);
    if (!file.type.startsWith('audio/')) {
      setTrackError('Please choose a valid audio file (MP3, WAV, OGG, FLAC, AAC, MP4, or WebM).');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setTrackError('Audio file must be 25 MB or smaller.');
      return;
    }

    setUploadingAudio(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/uploads/audio', {
        method: 'POST',
        headers: authHeaders(),
        body: formData,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.url) {
        throw new Error(json.error || 'Audio upload failed.');
      }

      setNewTrackAudioUrl(json.url);
      setUploadedAudioName(file.name);
      if (!newTrackTitle.trim()) {
        const inferredTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
        setNewTrackTitle(inferredTitle);
      }
    } catch (err: any) {
      setTrackError(err?.message || 'Failed to upload audio file.');
    } finally {
      setUploadingAudio(false);
      if (audioInputRef.current) {
        audioInputRef.current.value = '';
      }
    }
  };

  const handleAddTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAlbum) return;
    setTrackError(null);

    const cleanTitle = newTrackTitle.trim();
    if (!cleanTitle) {
      setTrackError('Track title is required.');
      return;
    }

    const durationSeconds = parseDurationInput(newTrackDuration);
    if (!durationSeconds) {
      setTrackError('Enter duration in mm:ss (e.g. 3:45) or positive seconds.');
      return;
    }

    setAddingTrack(true);
    try {
      const res = await fetch(`/api/dashboard/albums/${selectedAlbum.id}/tracks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({
          title: cleanTitle,
          duration: durationSeconds,
          audioUrl: newTrackAudioUrl.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Failed to add track.');
      }

      setNewTrackTitle('');
      setNewTrackDuration('3:20');
      setNewTrackAudioUrl('');
      setUploadedAudioName('');
      await loadOverview();
      showSuccess(`Added track "${cleanTitle}" to "${selectedAlbum.title}".`);
    } catch (err: any) {
      setTrackError(err?.message || 'Failed to add track.');
    } finally {
      setAddingTrack(false);
    }
  };

  const handleSaveTrackTitle = async (track: Track) => {
    if (!selectedAlbum) return;
    const clean = editingTrackTitle.trim();
    if (!clean) {
      setTrackError('Track title cannot be empty.');
      return;
    }

    setSavingTrackId(track.id);
    setTrackError(null);
    try {
      const res = await fetch(
        `/api/dashboard/albums/${selectedAlbum.id}/tracks/${track.id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders(),
          },
          body: JSON.stringify({ title: clean }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Failed to update track.');
      }

      setEditingTrackId(null);
      setEditingTrackTitle('');
      await loadOverview();
      showSuccess(`Renamed track to "${clean}".`);
    } catch (err: any) {
      setTrackError(err?.message || 'Failed to update track.');
    } finally {
      setSavingTrackId(null);
    }
  };

  const handleMoveTrack = async (index: number, direction: -1 | 1) => {
    if (!selectedAlbum) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sortedTracks.length) return;

    const reordered = [...sortedTracks];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const trackIds = reordered.map((t) => t.id);
    setReorderingTracks(true);
    setTrackError(null);

    try {
      const res = await fetch(
        `/api/dashboard/albums/${selectedAlbum.id}/tracks/reorder`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders(),
          },
          body: JSON.stringify({ trackIds }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Failed to reorder tracks.');
      }
      await loadOverview();
    } catch (err: any) {
      setTrackError(err?.message || 'Failed to reorder tracks.');
    } finally {
      setReorderingTracks(false);
    }
  };

  const requestDeleteTrack = (track: Track) => {
    if (!selectedAlbum) return;
    const albumId = selectedAlbum.id;

    setConfirmDialog({
      title: 'Delete Track',
      message: `Remove "${track.title}" from "${selectedAlbum.title}"? Remaining tracks will be renumbered sequentially.`,
      confirmLabel: 'Delete Track',
      onConfirm: async () => {
        const res = await fetch(`/api/dashboard/albums/${albumId}/tracks/${track.id}`, {
          method: 'DELETE',
          headers: authHeaders(),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json.error || 'Failed to delete track.');
        }
        if (playingTrackId === track.id && previewAudioRef.current) {
          previewAudioRef.current.pause();
          setPlayingTrackId(null);
        }
        await loadOverview();
        showSuccess(`Removed "${track.title}".`);
      },
    });
  };

  const handleTogglePreviewPlay = (track: Track) => {
    const src = track.audioUrl || track.previewUrl;
    if (!src) return;

    if (playingTrackId === track.id && previewAudioRef.current) {
      previewAudioRef.current.pause();
      setPlayingTrackId(null);
      return;
    }

    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }

    const audio = new Audio(src);
    previewAudioRef.current = audio;
    audio.onended = () => setPlayingTrackId(null);
    audio.onerror = () => {
      setPlayingTrackId(null);
      setTrackError('Could not play audio preview in browser.');
    };
    audio.play().catch(() => {
      setPlayingTrackId(null);
    });
    setPlayingTrackId(track.id);
  };

  // --- Announcements ---
  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnnError(null);

    if (!annTitle.trim() || !annBody.trim()) {
      setAnnError('Both headline and message body are required.');
      return;
    }

    setPostingAnnouncement(true);
    try {
      const res = await fetch('/api/dashboard/announcements', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({
          title: annTitle.trim(),
          body: annBody.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.announcement) {
        throw new Error(json.error || 'Failed to publish announcement.');
      }

      setAnnTitle('');
      setAnnBody('');
      await loadOverview();
      showSuccess('Announcement published to your followers.');
    } catch (err: any) {
      setAnnError(err?.message || 'Failed to publish announcement.');
    } finally {
      setPostingAnnouncement(false);
    }
  };

  const executeConfirmDialog = async () => {
    if (!confirmDialog) return;
    setConfirmBusy(true);
    try {
      await confirmDialog.onConfirm();
      setConfirmDialog(null);
    } catch (err: any) {
      setBannerError(err?.message || 'Action failed.');
      setConfirmDialog(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  // --- Guard States ---
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#111111] text-[#F5F1EA] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#2C2C2C] border-t-[#F28C45] rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-[#A5A5A5]">Opening Artist Studio...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#111111] text-[#F5F1EA] flex flex-col">
        <header className="border-b border-[#242424] px-6 py-4 flex items-center justify-between">
          <Link to="/">
            <NeedleLogo size="sm" showSubtitle={false} />
          </Link>
          <Link
            to="/"
            className="text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA] flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Discover
          </Link>
        </header>
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="max-w-md w-full bg-[#1C1C1C] border border-[#2C2C2C] rounded-2xl p-8 text-center space-y-5 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-[#F28C45]/15 border border-[#F28C45]/30 flex items-center justify-center mx-auto">
              <Mic2 className="w-6 h-6 text-[#F28C45]" />
            </div>
            <div className="space-y-2">
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#F28C45]">
                Needle Artist Studio
              </p>
              <h1 className="text-2xl font-serif text-[#F5F1EA]">
                Sign in to manage your releases
              </h1>
              <p className="text-sm text-[#A5A5A5] leading-relaxed">
                Upload artwork and audio masters, curate tracklists, track listener plays, and publish dispatches directly to supporters.
              </p>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                to="/auth"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#F28C45] hover:bg-[#FF9E5C] text-[#111111] font-semibold text-sm transition-colors"
              >
                Sign In to Studio
              </Link>
              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-[#333333] hover:border-[#4A4A4A] text-[#F5F1EA] text-sm transition-colors"
              >
                Browse Catalogue
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!artistProfile) {
    return (
      <div className="min-h-screen bg-[#111111] text-[#F5F1EA] flex flex-col">
        <header className="border-b border-[#242424] px-6 py-4 flex items-center justify-between">
          <Link to="/">
            <NeedleLogo size="sm" showSubtitle={false} />
          </Link>
          <Link
            to="/profile"
            className="text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA] flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Account & Profile
          </Link>
        </header>
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="max-w-lg w-full bg-[#1C1C1C] border border-[#2C2C2C] rounded-2xl p-8 text-center space-y-5 shadow-2xl">
            <div className="w-14 h-14 rounded-full bg-[#F28C45]/15 border border-[#F28C45]/30 flex items-center justify-center mx-auto">
              <Disc3 className="w-7 h-7 text-[#F28C45]" />
            </div>
            <div className="space-y-2">
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#F28C45]">
                Artist Onboarding
              </p>
              <h1 className="text-2xl font-serif text-[#F5F1EA]">
                Activate your Artist Profile first
              </h1>
              <p className="text-sm text-[#A5A5A5] leading-relaxed">
                Your Needle account is currently a listener profile. Claim your artist name, bio, and genre tags in Profile Settings to unlock the Artist Studio.
              </p>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                to="/profile?tab=artist"
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#F28C45] hover:bg-[#FF9E5C] text-[#111111] font-semibold text-sm transition-colors"
              >
                <Mic2 className="w-4 h-4" />
                Activate Artist Profile
              </Link>
              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-[#333333] hover:border-[#4A4A4A] text-[#F5F1EA] text-sm transition-colors"
              >
                Return to Discover
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const activeArtist = artist || artistProfile;

  return (
    <div className="min-h-screen bg-[#111111] text-[#F5F1EA] flex flex-col pb-24">
      {/* Studio Top Bar */}
      <header className="sticky top-0 z-30 bg-[#111111]/95 backdrop-blur-md border-b border-[#242424] px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to="/" className="shrink-0">
              <NeedleLogo size="sm" showSubtitle={false} />
            </Link>
            <div className="h-5 w-px bg-[#2C2C2C] hidden sm:block" />
            <div className="hidden sm:flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-[#F28C45]/15 border border-[#F28C45]/30 text-[#F28C45] text-[10px] font-mono uppercase tracking-wider">
                Artist Studio
              </span>
              <span className="text-sm font-medium text-[#F5F1EA] truncate max-w-[200px]">
                {activeArtist.name}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to={`/artist/${activeArtist.slug || activeArtist.id}`}
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#2C2C2C] hover:border-[#3A3A3A] text-xs font-mono text-[#D0CBC3] hover:text-[#F5F1EA] transition-colors"
            >
              Public Page
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/profile?tab=artist"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#2C2C2C] hover:border-[#3A3A3A] text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors"
            >
              Artist Settings
            </Link>
            <button
              type="button"
              onClick={openCreateAlbumModal}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#F28C45] hover:bg-[#FF9E5C] text-[#111111] font-semibold text-xs transition-colors shadow-lg shadow-[#F28C45]/15"
            >
              <Plus className="w-3.5 h-3.5" />
              New Release
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Studio Hero Header */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#222222] pb-6">
          <div className="flex items-center gap-4">
            {activeArtist.avatarUrl ? (
              <img
                src={activeArtist.avatarUrl}
                alt={activeArtist.name}
                className="w-16 h-16 rounded-xl object-cover border border-[#2C2C2C] bg-[#1C1C1C]"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-[#1C1C1C] border border-[#2C2C2C] flex items-center justify-center">
                <Mic2 className="w-7 h-7 text-[#F28C45]" />
              </div>
            )}
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#F28C45]">
                Direct-to-Fan Label Console
              </p>
              <h1 className="text-2xl sm:text-3xl font-serif text-[#F5F1EA]">
                {activeArtist.name}
              </h1>
              <p className="text-xs font-mono text-[#A5A5A5] mt-0.5">
                {activeArtist.location || 'Independent'}
                {activeArtist.genres?.length ? ` • ${activeArtist.genres.join(' · ')}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadOverview}
            disabled={loadingOverview}
            className="self-start md:self-auto inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#1C1C1C] border border-[#2C2C2C] hover:border-[#3A3A3A] text-xs font-mono text-[#D0CBC3] disabled:opacity-50"
          >
            {loadingOverview && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F28C45]" />}
            Refresh Studio
          </button>
        </section>

        {/* Feedback Banners */}
        {bannerError && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 bg-rose-950/40 border border-rose-500/40 text-rose-200 rounded-xl px-4 py-3 text-sm"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 text-rose-400 shrink-0" />
              <span>{bannerError}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              aria-label="Dismiss error"
              className="text-rose-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {bannerSuccess && (
          <div
            role="status"
            className="flex items-start justify-between gap-3 bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 rounded-xl px-4 py-3 text-sm"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-400 shrink-0" />
              <span>{bannerSuccess}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerSuccess(null)}
              aria-label="Dismiss notification"
              className="text-emerald-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 1. Analytics Summary Strip */}
        <section aria-label="Artist analytics summary">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            <div className="bg-[#1C1C1C] border border-[#2C2C2C] rounded-xl p-4 space-y-1.5">
              <div className="flex items-center justify-between text-[#A5A5A5]">
                <span className="text-[11px] font-mono uppercase tracking-wider">Published</span>
                <Disc3 className="w-4 h-4 text-[#F28C45]" />
              </div>
              <p className="text-2xl font-semibold text-[#F5F1EA]">
                {analytics.publishedAlbums}
                <span className="text-xs font-mono text-[#6B6B6B] ml-1">
                  / {analytics.totalAlbums}
                </span>
              </p>
            </div>

            <div className="bg-[#1C1C1C] border border-[#2C2C2C] rounded-xl p-4 space-y-1.5">
              <div className="flex items-center justify-between text-[#A5A5A5]">
                <span className="text-[11px] font-mono uppercase tracking-wider">Tracks</span>
                <ListMusic className="w-4 h-4 text-[#F28C45]" />
              </div>
              <p className="text-2xl font-semibold text-[#F5F1EA]">{analytics.totalTracks}</p>
            </div>

            <div className="bg-[#1C1C1C] border border-[#2C2C2C] rounded-xl p-4 space-y-1.5">
              <div className="flex items-center justify-between text-[#A5A5A5]">
                <span className="text-[11px] font-mono uppercase tracking-wider">Plays</span>
                <Play className="w-4 h-4 text-[#F28C45]" />
              </div>
              <p className="text-2xl font-semibold text-[#F5F1EA]">
                {analytics.totalPlays.toLocaleString()}
              </p>
            </div>

            <div className="bg-[#1C1C1C] border border-[#2C2C2C] rounded-xl p-4 space-y-1.5">
              <div className="flex items-center justify-between text-[#A5A5A5]">
                <span className="text-[11px] font-mono uppercase tracking-wider">Likes</span>
                <Heart className="w-4 h-4 text-[#F28C45]" />
              </div>
              <p className="text-2xl font-semibold text-[#F5F1EA]">
                {analytics.totalLikes.toLocaleString()}
              </p>
            </div>

            <div className="bg-[#1C1C1C] border border-[#2C2C2C] rounded-xl p-4 space-y-1.5">
              <div className="flex items-center justify-between text-[#A5A5A5]">
                <span className="text-[11px] font-mono uppercase tracking-wider">Followers</span>
                <Users className="w-4 h-4 text-[#F28C45]" />
              </div>
              <p className="text-2xl font-semibold text-[#F5F1EA]">
                {analytics.totalFollowers.toLocaleString()}
              </p>
            </div>

            <div className="bg-[#1C1C1C] border border-[#F28C45]/30 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center justify-between text-[#A5A5A5]">
                <span className="text-[11px] font-mono uppercase tracking-wider">
                  Simulated Sales
                </span>
                <DollarSign className="w-4 h-4 text-[#F28C45]" />
              </div>
              <p className="text-2xl font-semibold text-[#F5F1EA]">
                ${analytics.simulatedRevenueUsd.toFixed(2)}
              </p>
              <p className="text-[11px] font-mono text-[#A5A5A5] flex items-center gap-1">
                <ShoppingBag className="w-3 h-3 text-[#F28C45]" />
                {analytics.totalOrders} {analytics.totalOrders === 1 ? 'order' : 'orders'}
              </p>
            </div>
          </div>
        </section>

        {/* 2. Catalogue Management */}
        <section className="bg-[#1C1C1C] border border-[#2C2C2C] rounded-2xl overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-[#262626] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-serif text-[#F5F1EA]">Catalogue Releases</h2>
              <p className="text-xs text-[#A5A5A5]">
                Manage published albums, private drafts, pricing, and artwork.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateAlbumModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F28C45] hover:bg-[#FF9E5C] text-[#111111] font-semibold text-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Create Release
            </button>
          </div>

          {loadingOverview && albums.length === 0 ? (
            <div className="p-12 text-center text-sm text-[#A5A5A5] flex flex-col items-center gap-3">
              <Loader2 className="w-6 h-6 animate-spin text-[#F28C45]" />
              <span>Loading your catalogue...</span>
            </div>
          ) : albums.length === 0 ? (
            <div className="p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#242424] border border-[#333333] flex items-center justify-center mx-auto">
                <Disc3 className="w-6 h-6 text-[#F28C45]" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-medium text-[#F5F1EA]">No releases yet</h3>
                <p className="text-xs text-[#A5A5A5] max-w-sm mx-auto">
                  Create your first EP, LP, or single to upload artwork and audio tracks.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateAlbumModal}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#F28C45] hover:bg-[#FF9E5C] text-[#111111] font-semibold text-xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Your First Release
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#252525]">
              {albums.map((album) => {
                const isPublished = album.isPublished !== false;
                const isSelected = album.id === selectedAlbumId;

                return (
                  <div
                    key={album.id}
                    className={`p-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors ${
                      isSelected ? 'bg-[#22201E]' : 'hover:bg-[#202020]'
                    }`}
                  >
                    <div className="flex items-start sm:items-center gap-4 min-w-0">
                      {album.coverUrl ? (
                        <img
                          src={album.coverUrl}
                          alt={album.title}
                          className="w-16 h-16 rounded-lg object-cover border border-[#333333] shrink-0 bg-[#111111]"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-lg bg-[#141414] border border-[#2C2C2C] flex items-center justify-center shrink-0">
                          <Disc3 className="w-6 h-6 text-[#6B6B6B]" />
                        </div>
                      )}

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-[#F5F1EA] truncate">
                            {album.title}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider border ${
                              isPublished
                                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                : 'bg-zinc-700/30 text-[#A5A5A5] border-[#3A3A3A]'
                            }`}
                          >
                            {isPublished ? 'Published' : 'Draft'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#141414] border border-[#2C2C2C] text-[10px] font-mono text-[#D0CBC3]">
                            {album.genre}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-[#A5A5A5]">
                          <span>${Number(album.price ?? 0).toFixed(2)} Digital</span>
                          <span>{album.tracks?.length || 0} tracks</span>
                          <span>{(album.playCount || 0).toLocaleString()} plays</span>
                          <span>
                            {(album.likeCount ?? album.favoriteCount ?? 0).toLocaleString()} likes
                          </span>
                          {album.releaseDate && <span>{album.releaseDate.slice(0, 10)}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSelectedAlbumId(album.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                          isSelected
                            ? 'bg-[#F28C45]/15 border-[#F28C45]/50 text-[#F28C45]'
                            : 'bg-[#141414] border-[#2C2C2C] text-[#D0CBC3] hover:border-[#3A3A3A]'
                        }`}
                      >
                        <ListMusic className="w-3.5 h-3.5" />
                        Tracks
                      </button>

                      <button
                        type="button"
                        onClick={() => handleTogglePublish(album)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141414] border border-[#2C2C2C] hover:border-[#3A3A3A] text-xs font-mono text-[#D0CBC3] transition-colors"
                      >
                        {isPublished ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5 text-[#A5A5A5]" />
                            Unpublish
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5 text-emerald-400" />
                            Publish
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditAlbumModal(album)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141414] border border-[#2C2C2C] hover:border-[#3A3A3A] text-xs font-mono text-[#F5F1EA] transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>

                      <Link
                        to={`/album/${album.slug || album.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141414] border border-[#2C2C2C] hover:border-[#3A3A3A] text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors"
                      >
                        Public
                        <ExternalLink className="w-3 h-3" />
                      </Link>

                      <button
                        type="button"
                        onClick={() => requestDeleteAlbum(album)}
                        aria-label={`Delete ${album.title}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-950/30 border border-rose-500/30 hover:bg-rose-950/60 text-xs font-mono text-rose-300 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 3. Tracklist Manager & Announcements Two-Column Studio Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Tracklist Manager (7 cols) */}
          <section className="lg:col-span-7 bg-[#1C1C1C] border border-[#2C2C2C] rounded-2xl overflow-hidden flex flex-col">
            <div className="px-5 sm:px-6 py-4 border-b border-[#262626] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-serif text-[#F5F1EA]">Tracklist Manager</h2>
                <p className="text-xs text-[#A5A5A5]">
                  Upload masters, edit track titles, and reorder sequence.
                </p>
              </div>

              {albums.length > 0 && (
                <select
                  aria-label="Select release for tracklist"
                  value={selectedAlbumId}
                  onChange={(e) => {
                    setSelectedAlbumId(e.target.value);
                    setEditingTrackId(null);
                    setTrackError(null);
                  }}
                  className="bg-[#141414] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-1.5 text-xs text-[#F5F1EA] focus:outline-none max-w-[220px]"
                >
                  {albums.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title} ({a.tracks?.length || 0})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {!selectedAlbum ? (
              <div className="p-10 text-center text-xs font-mono text-[#A5A5A5]">
                Create or select a release above to manage its tracklist.
              </div>
            ) : (
              <div className="p-5 sm:p-6 space-y-6">
                {trackError && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 bg-rose-950/40 border border-rose-500/40 text-rose-200 rounded-lg px-3 py-2 text-xs"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{trackError}</span>
                  </div>
                )}

                {/* Add Track Form */}
                <form
                  onSubmit={handleAddTrack}
                  className="bg-[#151515] border border-[#282828] rounded-xl p-4 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-mono uppercase tracking-wider text-[#F28C45]">
                      Add Track to "{selectedAlbum.title}"
                    </h3>
                    <span className="text-[11px] font-mono text-[#6B6B6B]">
                      Track #{sortedTracks.length + 1}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-mono text-[#A5A5A5] mb-1">
                        Track Title *
                      </label>
                      <input
                        type="text"
                        value={newTrackTitle}
                        onChange={(e) => setNewTrackTitle(e.target.value)}
                        placeholder="e.g. Tape Echoes at Dawn"
                        className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-2 text-sm text-[#F5F1EA] placeholder-[#555555] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-mono text-[#A5A5A5] mb-1">
                        Duration (mm:ss or sec)
                      </label>
                      <input
                        type="text"
                        value={newTrackDuration}
                        onChange={(e) => setNewTrackDuration(e.target.value)}
                        placeholder="3:45"
                        className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-2 text-sm font-mono text-[#F5F1EA] placeholder-[#555555] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[11px] font-mono text-[#A5A5A5]">
                      Audio File Upload (MP3, WAV, FLAC, OGG, max 25 MB) or URL
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        ref={audioInputRef}
                        type="file"
                        accept="audio/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleAudioFile(file);
                        }}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => audioInputRef.current?.click()}
                        disabled={uploadingAudio}
                        className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-[#1F1F1F] border border-[#333333] hover:border-[#F28C45] text-xs font-mono text-[#F5F1EA] transition-colors shrink-0 disabled:opacity-50"
                      >
                        {uploadingAudio ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F28C45]" />
                        ) : (
                          <Upload className="w-3.5 h-3.5 text-[#F28C45]" />
                        )}
                        {uploadingAudio ? 'Uploading...' : 'Upload Audio'}
                      </button>

                      <input
                        type="text"
                        value={newTrackAudioUrl}
                        onChange={(e) => setNewTrackAudioUrl(e.target.value)}
                        placeholder="https://... or upload audio file"
                        className="flex-1 bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-2 text-xs font-mono text-[#F5F1EA] placeholder-[#555555] focus:outline-none"
                      />
                    </div>
                    {uploadedAudioName && (
                      <p className="text-[11px] font-mono text-emerald-400 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Uploaded: {uploadedAudioName}
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={addingTrack || uploadingAudio}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F28C45] hover:bg-[#FF9E5C] text-[#111111] font-semibold text-xs transition-colors disabled:opacity-50"
                    >
                      {addingTrack ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      Add Track
                    </button>
                  </div>
                </form>

                {/* Existing Tracks */}
                <div className="space-y-2">
                  {sortedTracks.length === 0 ? (
                    <div className="py-8 text-center border border-dashed border-[#2C2C2C] rounded-xl text-xs font-mono text-[#6B6B6B]">
                      <Music className="w-5 h-5 text-[#555555] mx-auto mb-2" />
                      No tracks in this release yet. Add track #1 above.
                    </div>
                  ) : (
                    sortedTracks.map((track, idx) => {
                      const isEditing = editingTrackId === track.id;
                      const isPlaying = playingTrackId === track.id;
                      const hasAudio = Boolean(track.audioUrl || track.previewUrl);

                      return (
                        <div
                          key={track.id}
                          className="flex items-center justify-between gap-3 bg-[#141414] border border-[#262626] rounded-xl px-3.5 py-2.5"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <span className="text-xs font-mono text-[#6B6B6B] w-6 shrink-0">
                              {String(track.trackNumber || idx + 1).padStart(2, '0')}
                            </span>

                            <button
                              type="button"
                              disabled={!hasAudio}
                              onClick={() => handleTogglePreviewPlay(track)}
                              aria-label={isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                              className="w-7 h-7 rounded-full bg-[#1F1F1F] border border-[#303030] hover:border-[#F28C45] flex items-center justify-center text-[#F5F1EA] disabled:opacity-30 shrink-0"
                            >
                              {isPlaying ? (
                                <Pause className="w-3.5 h-3.5 text-[#F28C45]" />
                              ) : (
                                <Play className="w-3.5 h-3.5 ml-0.5" />
                              )}
                            </button>

                            {isEditing ? (
                              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                                <input
                                  type="text"
                                  value={editingTrackTitle}
                                  onChange={(e) => setEditingTrackTitle(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleSaveTrackTitle(track);
                                    } else if (e.key === 'Escape') {
                                      setEditingTrackId(null);
                                    }
                                  }}
                                  autoFocus
                                  className="flex-1 min-w-0 bg-[#111111] border border-[#F28C45] rounded px-2.5 py-1 text-sm text-[#F5F1EA] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveTrackTitle(track)}
                                  disabled={savingTrackId === track.id}
                                  aria-label="Save track title"
                                  className="p-1.5 rounded bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingTrackId(null)}
                                  aria-label="Cancel track edit"
                                  className="p-1.5 rounded bg-[#242424] text-[#A5A5A5] hover:text-[#F5F1EA]"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="min-w-0 flex-1">
                                <p className="text-sm text-[#F5F1EA] truncate font-medium">
                                  {track.title}
                                </p>
                                <p className="text-[11px] font-mono text-[#6B6B6B] flex items-center gap-2">
                                  <span>{formatDuration(track.duration)}</span>
                                  {!hasAudio && (
                                    <span className="text-amber-400/80">No audio URL</span>
                                  )}
                                </p>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleMoveTrack(idx, -1)}
                              disabled={idx === 0 || reorderingTracks}
                              aria-label={`Move ${track.title} up`}
                              className="p-1.5 rounded-lg text-[#A5A5A5] hover:text-[#F5F1EA] hover:bg-[#222222] disabled:opacity-25"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveTrack(idx, 1)}
                              disabled={idx === sortedTracks.length - 1 || reorderingTracks}
                              aria-label={`Move ${track.title} down`}
                              className="p-1.5 rounded-lg text-[#A5A5A5] hover:text-[#F5F1EA] hover:bg-[#222222] disabled:opacity-25"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTrackId(track.id);
                                setEditingTrackTitle(track.title);
                              }}
                              aria-label={`Edit ${track.title}`}
                              className="p-1.5 rounded-lg text-[#A5A5A5] hover:text-[#F28C45] hover:bg-[#222222]"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => requestDeleteTrack(track)}
                              aria-label={`Delete ${track.title}`}
                              className="p-1.5 rounded-lg text-rose-400/80 hover:text-rose-300 hover:bg-rose-950/40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Artist Announcements Panel (5 cols) */}
          <section className="lg:col-span-5 bg-[#1C1C1C] border border-[#2C2C2C] rounded-2xl overflow-hidden flex flex-col">
            <div className="px-5 sm:px-6 py-4 border-b border-[#262626] flex items-center justify-between">
              <div>
                <h2 className="text-lg font-serif text-[#F5F1EA] flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-[#F28C45]" />
                  Follower Dispatches
                </h2>
                <p className="text-xs text-[#A5A5A5]">
                  Share tour dates, vinyl pressings, or studio notes.
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              <form onSubmit={handlePostAnnouncement} className="space-y-3">
                {annError && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 bg-rose-950/40 border border-rose-500/40 text-rose-200 rounded-lg px-3 py-2 text-xs"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{annError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-mono text-[#A5A5A5] mb-1">
                    Headline *
                  </label>
                  <input
                    type="text"
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="e.g. Limited 180g Vinyl Pre-Order Live"
                    maxLength={200}
                    className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-2 text-sm text-[#F5F1EA] placeholder-[#555555] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#A5A5A5] mb-1">
                    Message to Followers *
                  </label>
                  <textarea
                    rows={4}
                    value={annBody}
                    onChange={(e) => setAnnBody(e.target.value)}
                    placeholder="Write an update about your upcoming release, listening session, or merch..."
                    maxLength={5000}
                    className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-2 text-sm text-[#F5F1EA] placeholder-[#555555] focus:outline-none resize-y"
                  />
                </div>

                <button
                  type="submit"
                  disabled={postingAnnouncement}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#F28C45] hover:bg-[#FF9E5C] text-[#111111] font-semibold text-xs transition-colors disabled:opacity-50"
                >
                  {postingAnnouncement ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  Publish Announcement
                </button>
              </form>

              <div className="border-t border-[#262626] pt-4 space-y-3">
                <h3 className="text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]">
                  Recent Dispatches ({announcements.length})
                </h3>

                {announcements.length === 0 ? (
                  <p className="text-xs font-mono text-[#6B6B6B] py-4 text-center">
                    No announcements published yet.
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                    {announcements.map((ann) => (
                      <article
                        key={ann.id}
                        className="bg-[#141414] border border-[#262626] rounded-xl p-3.5 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-semibold text-[#F5F1EA]">{ann.title}</h4>
                          <span className="text-[10px] font-mono text-[#6B6B6B] shrink-0">
                            {new Date(ann.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-xs text-[#D0CBC3] leading-relaxed whitespace-pre-line">
                          {ann.body}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Create / Edit Album Modal */}
      {albumModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="album-modal-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingAlbum) {
              setAlbumModalOpen(false);
            }
          }}
        >
          <div className="bg-[#181818] border border-[#2E2E2E] rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 bg-[#181818]/95 backdrop-blur px-6 py-4 border-b border-[#282828] flex items-center justify-between">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#F28C45]">
                  {editingAlbum ? 'Edit Release' : 'New Release'}
                </p>
                <h2 id="album-modal-title" className="text-xl font-serif text-[#F5F1EA]">
                  {editingAlbum ? editingAlbum.title : 'Create Album or EP'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => !savingAlbum && setAlbumModalOpen(false)}
                aria-label="Close release modal"
                className="p-2 rounded-full text-[#A5A5A5] hover:text-[#F5F1EA] hover:bg-[#242424]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAlbum} className="p-6 space-y-5">
              {albumFormError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 bg-rose-950/40 border border-rose-500/40 text-rose-200 rounded-lg px-3.5 py-2.5 text-xs"
                >
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{albumFormError}</span>
                </div>
              )}

              {/* Artwork Uploader + Preview */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
                <div className="sm:col-span-1">
                  <div className="aspect-square rounded-xl bg-[#111111] border border-[#2C2C2C] overflow-hidden flex items-center justify-center">
                    {albumForm.coverUrl ? (
                      <img
                        src={albumForm.coverUrl}
                        alt="Album cover preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center p-4 space-y-1.5">
                        <ImageIcon className="w-7 h-7 text-[#555555] mx-auto" />
                        <p className="text-[10px] font-mono text-[#6B6B6B]">Artwork Preview</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="sm:col-span-2 space-y-2.5">
                  <label className="block text-xs font-mono text-[#D0CBC3]">
                    Album Artwork (JPG, PNG, WebP, GIF · max 5 MB)
                  </label>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setArtworkDragActive(true);
                    }}
                    onDragLeave={() => setArtworkDragActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setArtworkDragActive(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) handleArtworkFile(file);
                    }}
                    className={`border border-dashed rounded-xl p-4 text-center transition-colors ${
                      artworkDragActive
                        ? 'border-[#F28C45] bg-[#F28C45]/10'
                        : 'border-[#333333] bg-[#131313] hover:border-[#4A4A4A]'
                    }`}
                  >
                    <input
                      ref={artworkInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleArtworkFile(file);
                      }}
                      className="hidden"
                    />
                    <div className="space-y-2">
                      <p className="text-xs text-[#A5A5A5]">
                        Drag and drop square cover art here, or
                      </p>
                      <button
                        type="button"
                        onClick={() => artworkInputRef.current?.click()}
                        disabled={uploadingArtwork}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#242424] hover:bg-[#2F2F2F] text-xs font-mono text-[#F5F1EA] border border-[#383838] disabled:opacity-50"
                      >
                        {uploadingArtwork ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F28C45]" />
                        ) : (
                          <Upload className="w-3.5 h-3.5 text-[#F28C45]" />
                        )}
                        {uploadingArtwork ? 'Uploading Artwork...' : 'Select Cover Image'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono text-[#6B6B6B] mb-1">
                      Or paste artwork URL
                    </label>
                    <input
                      type="text"
                      value={albumForm.coverUrl}
                      onChange={(e) =>
                        setAlbumForm((prev) => ({ ...prev, coverUrl: e.target.value }))
                      }
                      placeholder="https://images.unsplash.com/..."
                      className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-1.5 text-xs font-mono text-[#F5F1EA] placeholder-[#555555] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Title & Genre */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono text-[#D0CBC3] mb-1">
                    Release Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={albumForm.title}
                    onChange={(e) => setAlbumForm((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g. Midnight Tape Studies"
                    className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-2 text-sm text-[#F5F1EA] placeholder-[#555555] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-[#D0CBC3] mb-1">
                    Primary Genre *
                  </label>
                  <select
                    value={albumForm.genre}
                    onChange={(e) =>
                      setAlbumForm((prev) => ({ ...prev, genre: e.target.value as Genre }))
                    }
                    className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-2 text-sm text-[#F5F1EA] focus:outline-none"
                  >
                    {ALL_GENRES.map((genre) => (
                      <option key={genre} value={genre}>
                        {genre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Pricing & Release Date */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-mono text-[#D0CBC3] mb-1">
                    Digital (USD) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={albumForm.price}
                    onChange={(e) => setAlbumForm((prev) => ({ ...prev, price: e.target.value }))}
                    className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-2 text-sm font-mono text-[#F5F1EA] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-[#D0CBC3] mb-1">
                    Cassette (USD)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={albumForm.cassettePrice}
                    onChange={(e) =>
                      setAlbumForm((prev) => ({ ...prev, cassettePrice: e.target.value }))
                    }
                    placeholder="Optional"
                    className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-2 text-sm font-mono text-[#F5F1EA] placeholder-[#555555] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-[#D0CBC3] mb-1">
                    Vinyl (USD)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={albumForm.vinylPrice}
                    onChange={(e) =>
                      setAlbumForm((prev) => ({ ...prev, vinylPrice: e.target.value }))
                    }
                    placeholder="Optional"
                    className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-2 text-sm font-mono text-[#F5F1EA] placeholder-[#555555] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-[#D0CBC3] mb-1">
                    Release Date
                  </label>
                  <input
                    type="date"
                    value={albumForm.releaseDate}
                    onChange={(e) =>
                      setAlbumForm((prev) => ({ ...prev, releaseDate: e.target.value }))
                    }
                    className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-2 text-sm font-mono text-[#F5F1EA] focus:outline-none"
                  />
                </div>
              </div>

              {/* Moods Checkboxes */}
              <div>
                <span className="block text-xs font-mono text-[#D0CBC3] mb-2">
                  Mood Affinities
                </span>
                <div className="flex flex-wrap gap-2">
                  {ALL_MOODS.map((mood) => {
                    const checked = albumForm.moods.includes(mood);
                    return (
                      <label
                        key={mood}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono cursor-pointer border transition-colors ${
                          checked
                            ? 'bg-[#F28C45]/20 border-[#F28C45] text-[#F28C45]'
                            : 'bg-[#111111] border-[#2C2C2C] text-[#A5A5A5] hover:border-[#3A3A3A]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleMoodSelection(mood)}
                          className="sr-only"
                        />
                        {mood}
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Tags */}
              <div>
                <label className="block text-xs font-mono text-[#D0CBC3] mb-1">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={albumForm.tagsInput}
                  onChange={(e) => setAlbumForm((prev) => ({ ...prev, tagsInput: e.target.value }))}
                  placeholder="tape-loop, analog-synth, late-night"
                  className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-2 text-sm text-[#F5F1EA] placeholder-[#555555] focus:outline-none"
                />
              </div>

              {/* Description & Editorial Note */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono text-[#D0CBC3] mb-1">
                    Liner Description
                  </label>
                  <textarea
                    rows={3}
                    value={albumForm.description}
                    onChange={(e) =>
                      setAlbumForm((prev) => ({ ...prev, description: e.target.value }))
                    }
                    placeholder="Recording equipment, studio story, and sonic palette..."
                    className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-2 text-sm text-[#F5F1EA] placeholder-[#555555] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-[#D0CBC3] mb-1">
                    Editorial / Curator Note
                  </label>
                  <textarea
                    rows={3}
                    value={albumForm.editorialNote}
                    onChange={(e) =>
                      setAlbumForm((prev) => ({ ...prev, editorialNote: e.target.value }))
                    }
                    placeholder="Short pull-quote for Mood Engine & editorial spotlights..."
                    className="w-full bg-[#111111] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-2 text-sm text-[#F5F1EA] placeholder-[#555555] focus:outline-none"
                  />
                </div>
              </div>

              {/* Published Toggle */}
              <label className="flex items-center justify-between bg-[#131313] border border-[#282828] rounded-xl px-4 py-3 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-[#F5F1EA]">Publish to Needle Catalogue</p>
                  <p className="text-xs text-[#A5A5A5]">
                    Uncheck to save as a private draft only visible in your Studio.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={albumForm.isPublished}
                  onChange={(e) =>
                    setAlbumForm((prev) => ({ ...prev, isPublished: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#F28C45]"
                />
              </label>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#262626]">
                <button
                  type="button"
                  onClick={() => setAlbumModalOpen(false)}
                  disabled={savingAlbum}
                  className="px-4 py-2 rounded-full border border-[#333333] hover:border-[#4A4A4A] text-xs font-mono text-[#D0CBC3]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAlbum || uploadingArtwork}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#F28C45] hover:bg-[#FF9E5C] text-[#111111] font-semibold text-xs transition-colors disabled:opacity-50"
                >
                  {savingAlbum && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingAlbum ? 'Save Changes' : 'Create Release'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Accessible Confirmation Dialog */}
      {confirmDialog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !confirmBusy) {
              setConfirmDialog(null);
            }
          }}
        >
          <div className="bg-[#1C1C1C] border border-[#333333] rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="space-y-2">
              <h2 id="confirm-dialog-title" className="text-lg font-serif text-[#F5F1EA]">
                {confirmDialog.title}
              </h2>
              <p className="text-sm text-[#A5A5A5] leading-relaxed">{confirmDialog.message}</p>
            </div>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                disabled={confirmBusy}
                className="px-4 py-2 rounded-full border border-[#333333] hover:border-[#4A4A4A] text-xs font-mono text-[#D0CBC3]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeConfirmDialog}
                disabled={confirmBusy}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition-colors disabled:opacity-50"
              >
                {confirmBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ArtistDashboardPage;
