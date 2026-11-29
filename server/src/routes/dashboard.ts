import crypto from 'crypto';
import { Router, Response } from 'express';
import { SupabaseClient } from '@supabase/supabase-js';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import {
  getSupabaseAdmin,
  getSupabaseForToken,
  isSupabaseConfigured,
} from '../lib/supabase';
import { store } from '../data/store';
import { getArtistByOwnerId } from './profiles';
import {
  Album,
  Announcement,
  Artist,
  ArtistAnalytics,
  Genre,
  Mood,
  Track,
} from '../types';

const router = Router();

const VALID_GENRES: Genre[] = [
  'Ambient',
  'Indie Rock',
  'Electronic',
  'Jazz',
  'Lo-fi',
  'Alternative',
  'Folk',
  'Experimental',
];

const VALID_MOODS: Mood[] = [
  'Dreamy',
  'Energetic',
  'Calm',
  'Melancholic',
  'Focused',
  'Atmospheric',
];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function normalizeGenre(input: unknown): Genre | null {
  if (typeof input !== 'string') return null;
  const lower = input.trim().toLowerCase();
  const match = VALID_GENRES.find((g) => g.toLowerCase() === lower);
  return match || null;
}

function normalizeMoods(input: unknown): Mood[] {
  if (!Array.isArray(input)) return [];
  const result: Mood[] = [];
  for (const item of input) {
    if (typeof item !== 'string') continue;
    const lower = item.trim().toLowerCase();
    const match = VALID_MOODS.find((m) => m.toLowerCase() === lower);
    if (match && !result.includes(match)) {
      result.push(match);
    }
  }
  return result;
}

function normalizeTags(input: unknown): string[] {
  if (Array.isArray(input)) {
    return Array.from(
      new Set(
        input
          .filter((t): t is string => typeof t === 'string')
          .map((t) => t.trim())
          .filter(Boolean)
      )
    );
  }
  if (typeof input === 'string') {
    return Array.from(
      new Set(
        input
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      )
    );
  }
  return [];
}

function normalizeSecondaryGenres(input: unknown, primary: Genre): string[] {
  if (!Array.isArray(input)) return [];
  const result: string[] = [];
  for (const item of input) {
    const matched = normalizeGenre(item);
    if (matched && matched !== primary && !result.includes(matched)) {
      result.push(matched);
    }
  }
  return result;
}

function parseDurationInput(input: unknown): number | null {
  if (typeof input === 'number') {
    return Number.isFinite(input) && input > 0 ? Math.round(input) : null;
  }
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return null;
    if (/^\d+:\d{1,2}$/.test(trimmed)) {
      const [minsStr, secsStr] = trimmed.split(':');
      const mins = Number(minsStr);
      const secs = Number(secsStr);
      if (Number.isFinite(mins) && Number.isFinite(secs) && secs < 60) {
        const total = mins * 60 + secs;
        return total > 0 ? total : null;
      }
      return null;
    }
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : null;
  }
  return null;
}

function parseNonNegativePrice(input: unknown): number | null {
  if (typeof input === 'number') {
    return Number.isFinite(input) && input >= 0 ? Number(input.toFixed(2)) : null;
  }
  if (typeof input === 'string' && input.trim() !== '') {
    const parsed = Number(input.trim());
    return Number.isFinite(parsed) && parsed >= 0 ? Number(parsed.toFixed(2)) : null;
  }
  return null;
}

function normalizeReleaseDate(input: unknown): string | null {
  if (input === undefined || input === null || input === '') {
    return new Date().toISOString().slice(0, 10);
  }
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const d = new Date(`${trimmed}T00:00:00Z`);
    return Number.isNaN(d.getTime()) ? null : trimmed;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10);
}

function mapArtistRow(row: any): Artist {
  const rawLinks = row.social_links ?? row.links;
  return {
    id: row.id,
    ownerId: row.owner_id ?? row.ownerId ?? null,
    slug: row.slug ?? undefined,
    name: row.name,
    bio: row.bio ?? '',
    location: row.location ?? '',
    avatarUrl: row.avatar_url ?? row.avatarUrl ?? '',
    headerUrl: row.header_url ?? row.headerUrl ?? undefined,
    albumIds: Array.isArray(row.album_ids ?? row.albumIds)
      ? row.album_ids ?? row.albumIds
      : [],
    genres: Array.isArray(row.genres) ? row.genres : [],
    followerCount:
      typeof row.follower_count === 'number' ? row.follower_count : row.followerCount,
    isSample: Boolean(row.is_sample ?? row.isSample ?? false),
    links: rawLinks && typeof rawLinks === 'object' ? rawLinks : undefined,
    createdAt: row.created_at ?? row.createdAt ?? undefined,
  };
}

function mapTrackRow(row: any): Track {
  return {
    id: row.id,
    albumId: row.album_id ?? row.albumId,
    title: row.title,
    trackNumber: Number(row.track_number ?? row.trackNumber ?? 1),
    duration: Number(row.duration_seconds ?? row.duration ?? 180),
    audioUrl: row.audio_url ?? row.audioUrl ?? '',
    previewUrl: row.preview_url ?? row.previewUrl ?? undefined,
    playCount: typeof row.play_count === 'number' ? row.play_count : 0,
  };
}

function mapAlbumRow(row: any, artistName: string, fallbackGenre: Genre = 'Ambient'): Album {
  const albumGenres = Array.isArray(row.album_genres) ? row.album_genres : [];
  let primaryGenre: Genre | null = null;
  const secondaryGenres: string[] = [];

  for (const ag of albumGenres) {
    const genreName = normalizeGenre(ag?.genre?.name ?? ag?.name);
    if (!genreName) continue;
    if (ag?.is_primary && !primaryGenre) {
      primaryGenre = genreName;
    } else if (!secondaryGenres.includes(genreName)) {
      secondaryGenres.push(genreName);
    }
  }

  if (!primaryGenre && secondaryGenres.length > 0) {
    primaryGenre = secondaryGenres.shift() as Genre;
  }

  const rawTracks = Array.isArray(row.tracks) ? row.tracks : [];
  const tracks = rawTracks
    .map(mapTrackRow)
    .sort((a: Track, b: Track) => a.trackNumber - b.trackNumber);

  return {
    id: row.id,
    slug: row.slug ?? undefined,
    title: row.title,
    artistId: row.artist_id,
    artistName: row.artist?.name ?? artistName,
    coverUrl: row.cover_url ?? '',
    releaseDate: row.release_date ?? new Date().toISOString().slice(0, 10),
    genre: primaryGenre || fallbackGenre,
    secondaryGenres: secondaryGenres.filter((g) => g !== (primaryGenre || fallbackGenre)),
    moods: normalizeMoods(row.moods),
    description: row.description ?? '',
    editorialNote: row.editorial_note ?? '',
    price: Number(row.price ?? 0),
    cassettePrice:
      row.cassette_price !== null && row.cassette_price !== undefined
        ? Number(row.cassette_price)
        : undefined,
    vinylPrice:
      row.vinyl_price !== null && row.vinyl_price !== undefined
        ? Number(row.vinyl_price)
        : undefined,
    tracks,
    featured: Boolean(row.is_featured ?? false),
    isPublished: row.is_published ?? true,
    isSample: Boolean(row.is_sample ?? false),
    tags: Array.isArray(row.tags) ? row.tags : [],
    playCount: Number(row.play_count ?? 0),
    favoriteCount: Number(row.favorite_count ?? 0),
    likeCount: Number(row.like_count ?? row.favorite_count ?? 0),
    createdAt: row.created_at ?? undefined,
    updatedAt: row.updated_at ?? undefined,
  };
}

function mapAnnouncementRow(row: any): Announcement {
  return {
    id: row.id,
    artistId: row.artist_id ?? row.artistId,
    authorId: row.author_id ?? row.authorId,
    title: row.title,
    body: row.body,
    createdAt: row.created_at ?? row.createdAt ?? new Date().toISOString(),
  };
}

function getDbClient(req: AuthenticatedRequest): SupabaseClient | null {
  if (!req.user) return null;
  return getSupabaseForToken(req.user.accessToken) || getSupabaseAdmin();
}

async function requireOwnedArtist(
  req: AuthenticatedRequest,
  res: Response
): Promise<Artist | null> {
  if (!req.user) {
    res.status(401).json({ success: false, error: 'Authentication required.' });
    return null;
  }

  if (!isSupabaseConfigured()) {
    let artist = store.getArtistByOwnerId(req.user.id);
    if (!artist) {
      const profileArtist = await getArtistByOwnerId(req.user.id, req.user.accessToken);
      if (profileArtist) {
        store.upsertArtist(profileArtist);
        artist = profileArtist;
      }
    }
    if (!artist) {
      res.status(403).json({
        success: false,
        error: 'Artist profile required. Please activate your artist profile first.',
      });
      return null;
    }
    return artist;
  }

  const supabase = getDbClient(req);
  if (!supabase) {
    res.status(503).json({ success: false, error: 'Database client unavailable.' });
    return null;
  }

  const { data, error } = await supabase
    .from('artists')
    .select('*')
    .eq('owner_id', req.user.id)
    .maybeSingle();

  if (error) {
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to verify artist ownership.',
    });
    return null;
  }

  if (!data) {
    res.status(403).json({
      success: false,
      error: 'Artist profile required. Please activate your artist profile first.',
    });
    return null;
  }

  return mapArtistRow(data);
}

async function requireOwnedAlbum(
  req: AuthenticatedRequest,
  res: Response,
  ownedArtist: Artist,
  albumId: string
): Promise<Album | null> {
  if (!isSupabaseConfigured()) {
    const album = store.getAlbumById(albumId);
    if (!album) {
      res.status(404).json({ success: false, error: 'Album not found.' });
      return null;
    }
    if (album.artistId !== ownedArtist.id) {
      res.status(403).json({
        success: false,
        error: "You do not have permission to modify another artist's album.",
      });
      return null;
    }
    return album;
  }

  // Use admin client when available to distinguish unpublished foreign albums (403) from missing (404)
  const lookupClient = getSupabaseAdmin() || getDbClient(req);
  if (!lookupClient) {
    res.status(503).json({ success: false, error: 'Database client unavailable.' });
    return null;
  }

  const filterCol = UUID_REGEX.test(albumId) ? 'id' : 'slug';
  const { data: row, error } = await lookupClient
    .from('albums')
    .select('*, tracks(*), album_genres(is_primary, genre:genres(id, name, slug))')
    .eq(filterCol, albumId)
    .maybeSingle();

  if (error) {
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to retrieve album.',
    });
    return null;
  }

  if (!row) {
    res.status(404).json({ success: false, error: 'Album not found.' });
    return null;
  }

  if (row.artist_id !== ownedArtist.id) {
    res.status(403).json({
      success: false,
      error: "You do not have permission to modify another artist's album.",
    });
    return null;
  }

  return mapAlbumRow(row, ownedArtist.name, ownedArtist.genres[0] || 'Ambient');
}

async function syncAlbumGenres(
  supabase: SupabaseClient,
  albumId: string,
  primaryGenre: Genre,
  secondaryGenres: string[]
): Promise<void> {
  const { data: allGenres, error: genreLookupError } = await supabase
    .from('genres')
    .select('id, name');

  if (genreLookupError || !Array.isArray(allGenres)) {
    return;
  }

  const byLowerName = new Map<string, string>();
  for (const g of allGenres) {
    if (typeof g.name === 'string' && typeof g.id === 'string') {
      byLowerName.set(g.name.toLowerCase(), g.id);
    }
  }

  await supabase.from('album_genres').delete().eq('album_id', albumId);

  const rows: Array<{ album_id: string; genre_id: string; is_primary: boolean }> = [];
  const primaryId = byLowerName.get(primaryGenre.toLowerCase());
  if (primaryId) {
    rows.push({ album_id: albumId, genre_id: primaryId, is_primary: true });
  }

  for (const sec of secondaryGenres) {
    const secId = byLowerName.get(sec.toLowerCase());
    if (secId && secId !== primaryId && !rows.some((r) => r.genre_id === secId)) {
      rows.push({ album_id: albumId, genre_id: secId, is_primary: false });
    }
  }

  if (rows.length > 0) {
    await supabase.from('album_genres').insert(rows);
  }
}

async function fetchAlbumByIdForArtist(
  supabase: SupabaseClient,
  albumId: string,
  artist: Artist
): Promise<Album | null> {
  const { data, error } = await supabase
    .from('albums')
    .select('*, tracks(*), album_genres(is_primary, genre:genres(id, name, slug))')
    .eq('id', albumId)
    .maybeSingle();

  if (error || !data) return null;
  return mapAlbumRow(data, artist.name, artist.genres[0] || 'Ambient');
}

function getParam(req: AuthenticatedRequest, key: string): string {
  const raw = req.params[key];
  return Array.isArray(raw) ? raw[0] : raw;
}

// All dashboard routes require authentication
router.use(requireAuth);

// GET /api/dashboard/overview
router.get('/overview', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const artist = await requireOwnedArtist(req, res);
    if (!artist) return;

    if (!isSupabaseConfigured()) {
      const albums = store
        .getAlbums({ includeUnpublished: true })
        .filter((a) => a.artistId === artist.id);
      const analytics = store.getArtistAnalytics(artist.id);
      const announcements = store.getAnnouncements(artist.id);

      return res.json({
        success: true,
        artist,
        albums,
        analytics,
        announcements,
      });
    }

    const supabase = getDbClient(req);
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    const { data: albumRows, error: albumsError } = await supabase
      .from('albums')
      .select('*, tracks(*), album_genres(is_primary, genre:genres(id, name, slug))')
      .eq('artist_id', artist.id)
      .order('created_at', { ascending: false });

    if (albumsError) {
      return res.status(500).json({
        success: false,
        error: albumsError.message || 'Failed to load artist albums.',
      });
    }

    const albums: Album[] = (albumRows || []).map((row) =>
      mapAlbumRow(row, artist.name, artist.genres[0] || 'Ambient')
    );

    const albumIds = albums.map((a) => a.id);

    // Count followers
    const { count: followerCount } = await supabase
      .from('follows')
      .select('*', { count: 'exact', head: true })
      .eq('artist_id', artist.id);

    // Count likes across artist albums
    const likesByAlbum = new Map<string, number>();
    if (albumIds.length > 0) {
      const { data: likeRows } = await supabase
        .from('likes')
        .select('album_id')
        .in('album_id', albumIds);
      if (Array.isArray(likeRows)) {
        for (const lr of likeRows) {
          likesByAlbum.set(lr.album_id, (likesByAlbum.get(lr.album_id) || 0) + 1);
        }
      }
    }

    for (const album of albums) {
      const rowLikes = likesByAlbum.get(album.id) || 0;
      album.likeCount = Math.max(rowLikes, album.favoriteCount || 0);
    }

    // Aggregate simulated order items & revenue for this artist
    const { data: orderItemRows } = await supabase
      .from('order_items')
      .select('quantity, unit_price')
      .eq('artist_id', artist.id);

    let totalOrders = 0;
    let simulatedRevenueUsd = 0;
    if (Array.isArray(orderItemRows)) {
      for (const item of orderItemRows) {
        const qty = Number(item.quantity || 0);
        const unit = Number(item.unit_price || 0);
        totalOrders += qty;
        simulatedRevenueUsd += qty * unit;
      }
    }

    const { data: announcementRows } = await supabase
      .from('announcements')
      .select('*')
      .eq('artist_id', artist.id)
      .order('created_at', { ascending: false })
      .limit(20);

    const announcements = Array.isArray(announcementRows)
      ? announcementRows.map(mapAnnouncementRow)
      : [];

    const analytics: ArtistAnalytics = {
      artistId: artist.id,
      totalAlbums: albums.length,
      publishedAlbums: albums.filter((a) => a.isPublished !== false).length,
      totalTracks: albums.reduce((sum, a) => sum + a.tracks.length, 0),
      totalPlays: albums.reduce((sum, a) => sum + (a.playCount || 0), 0),
      totalLikes: albums.reduce((sum, a) => sum + (a.likeCount ?? a.favoriteCount ?? 0), 0),
      totalFollowers: followerCount ?? artist.followerCount ?? 0,
      totalOrders,
      simulatedRevenueUsd: Number(simulatedRevenueUsd.toFixed(2)),
    };

    return res.json({
      success: true,
      artist: { ...artist, followerCount: analytics.totalFollowers },
      albums,
      analytics,
      announcements,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to load dashboard overview.',
    });
  }
});

// POST /api/dashboard/albums
router.post('/albums', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const artist = await requireOwnedArtist(req, res);
    if (!artist) return;

    const body = req.body || {};

    if (typeof body.title !== 'string' || body.title.trim().length === 0 || body.title.trim().length > 160) {
      return res.status(400).json({
        success: false,
        error: 'Album title is required and must be 160 characters or fewer.',
      });
    }

    const primaryGenre = normalizeGenre(body.genre);
    if (!primaryGenre) {
      return res.status(400).json({
        success: false,
        error: `Valid genre is required (${VALID_GENRES.join(', ')}).`,
      });
    }

    const price = body.price === undefined ? 8 : parseNonNegativePrice(body.price);
    if (price === null) {
      return res.status(400).json({
        success: false,
        error: 'Price must be a non-negative number.',
      });
    }

    let cassettePrice: number | undefined;
    if (body.cassettePrice !== undefined && body.cassettePrice !== null && body.cassettePrice !== '') {
      const parsed = parseNonNegativePrice(body.cassettePrice);
      if (parsed === null) {
        return res.status(400).json({
          success: false,
          error: 'Cassette price must be a non-negative number.',
        });
      }
      cassettePrice = parsed;
    }

    let vinylPrice: number | undefined;
    if (body.vinylPrice !== undefined && body.vinylPrice !== null && body.vinylPrice !== '') {
      const parsed = parseNonNegativePrice(body.vinylPrice);
      if (parsed === null) {
        return res.status(400).json({
          success: false,
          error: 'Vinyl price must be a non-negative number.',
        });
      }
      vinylPrice = parsed;
    }

    if (body.description !== undefined && typeof body.description !== 'string') {
      return res.status(400).json({ success: false, error: 'Description must be a string.' });
    }
    if (body.editorialNote !== undefined && typeof body.editorialNote !== 'string') {
      return res.status(400).json({ success: false, error: 'Editorial note must be a string.' });
    }
    if (body.coverUrl !== undefined && typeof body.coverUrl !== 'string') {
      return res.status(400).json({ success: false, error: 'coverUrl must be a string.' });
    }

    const releaseDate = normalizeReleaseDate(body.releaseDate);
    if (!releaseDate) {
      return res.status(400).json({
        success: false,
        error: 'releaseDate must be a valid date (YYYY-MM-DD).',
      });
    }

    if (body.moods !== undefined && !Array.isArray(body.moods)) {
      return res.status(400).json({ success: false, error: 'moods must be an array.' });
    }

    const title = body.title.trim();
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const editorialNote = typeof body.editorialNote === 'string' ? body.editorialNote.trim() : '';
    const coverUrl = typeof body.coverUrl === 'string' ? body.coverUrl.trim() : '';
    const moods = normalizeMoods(body.moods);
    const tags = normalizeTags(body.tags);
    const secondaryGenres = normalizeSecondaryGenres(body.secondaryGenres, primaryGenre);
    const isPublished = body.isPublished !== undefined ? Boolean(body.isPublished) : true;
    const slug = `${slugify(title) || 'release'}-${crypto.randomBytes(3).toString('hex')}`;

    if (!isSupabaseConfigured()) {
      const now = new Date().toISOString();
      const newAlbum: Album = {
        id: `album-${crypto.randomUUID()}`,
        slug,
        title,
        artistId: artist.id,
        artistName: artist.name,
        coverUrl,
        releaseDate,
        genre: primaryGenre,
        secondaryGenres,
        moods,
        description,
        editorialNote,
        price,
        cassettePrice,
        vinylPrice,
        tracks: [],
        featured: false,
        isPublished,
        isSample: false,
        tags,
        playCount: 0,
        favoriteCount: 0,
        likeCount: 0,
        createdAt: now,
        updatedAt: now,
      };

      store.upsertAlbum(newAlbum);
      return res.status(201).json({
        success: true,
        album: newAlbum,
        data: newAlbum,
      });
    }

    const supabase = getDbClient(req);
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    const insertPayload = {
      artist_id: artist.id,
      slug,
      title,
      description,
      editorial_note: editorialNote,
      cover_url: coverUrl,
      release_date: releaseDate,
      price,
      cassette_price: cassettePrice ?? null,
      vinyl_price: vinylPrice ?? null,
      moods,
      tags,
      is_published: isPublished,
      is_featured: false,
      is_sample: false,
    };

    const { data: createdRow, error: insertError } = await supabase
      .from('albums')
      .insert(insertPayload)
      .select('id')
      .single();

    if (insertError || !createdRow) {
      return res.status(400).json({
        success: false,
        error: insertError?.message || 'Failed to create album.',
      });
    }

    await syncAlbumGenres(supabase, createdRow.id, primaryGenre, secondaryGenres);
    const album = await fetchAlbumByIdForArtist(supabase, createdRow.id, artist);

    return res.status(201).json({
      success: true,
      album,
      data: album,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to create album.',
    });
  }
});

// PUT /api/dashboard/albums/:id
router.put('/albums/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const artist = await requireOwnedArtist(req, res);
    if (!artist) return;

    const albumId = getParam(req, 'id');
    const existing = await requireOwnedAlbum(req, res, artist, albumId);
    if (!existing) return;

    const body = req.body || {};

    let nextTitle = existing.title;
    if (body.title !== undefined) {
      if (typeof body.title !== 'string' || body.title.trim().length === 0 || body.title.trim().length > 160) {
        return res.status(400).json({
          success: false,
          error: 'Album title must be between 1 and 160 characters.',
        });
      }
      nextTitle = body.title.trim();
    }

    let nextGenre = existing.genre;
    if (body.genre !== undefined) {
      const normalized = normalizeGenre(body.genre);
      if (!normalized) {
        return res.status(400).json({
          success: false,
          error: `Valid genre is required (${VALID_GENRES.join(', ')}).`,
        });
      }
      nextGenre = normalized;
    }

    let nextPrice = existing.price;
    if (body.price !== undefined) {
      const parsed = parseNonNegativePrice(body.price);
      if (parsed === null) {
        return res.status(400).json({
          success: false,
          error: 'Price must be a non-negative number.',
        });
      }
      nextPrice = parsed;
    }

    let nextCassettePrice = existing.cassettePrice;
    if (body.cassettePrice !== undefined) {
      if (body.cassettePrice === null || body.cassettePrice === '') {
        nextCassettePrice = undefined;
      } else {
        const parsed = parseNonNegativePrice(body.cassettePrice);
        if (parsed === null) {
          return res.status(400).json({
            success: false,
            error: 'Cassette price must be a non-negative number.',
          });
        }
        nextCassettePrice = parsed;
      }
    }

    let nextVinylPrice = existing.vinylPrice;
    if (body.vinylPrice !== undefined) {
      if (body.vinylPrice === null || body.vinylPrice === '') {
        nextVinylPrice = undefined;
      } else {
        const parsed = parseNonNegativePrice(body.vinylPrice);
        if (parsed === null) {
          return res.status(400).json({
            success: false,
            error: 'Vinyl price must be a non-negative number.',
          });
        }
        nextVinylPrice = parsed;
      }
    }

    let nextReleaseDate = existing.releaseDate;
    if (body.releaseDate !== undefined) {
      const parsed = normalizeReleaseDate(body.releaseDate);
      if (!parsed) {
        return res.status(400).json({
          success: false,
          error: 'releaseDate must be a valid date (YYYY-MM-DD).',
        });
      }
      nextReleaseDate = parsed;
    }

    if (body.description !== undefined && typeof body.description !== 'string') {
      return res.status(400).json({ success: false, error: 'Description must be a string.' });
    }
    if (body.editorialNote !== undefined && typeof body.editorialNote !== 'string') {
      return res.status(400).json({ success: false, error: 'Editorial note must be a string.' });
    }
    if (body.coverUrl !== undefined && typeof body.coverUrl !== 'string') {
      return res.status(400).json({ success: false, error: 'coverUrl must be a string.' });
    }
    if (body.moods !== undefined && !Array.isArray(body.moods)) {
      return res.status(400).json({ success: false, error: 'moods must be an array.' });
    }

    const nextDescription =
      body.description !== undefined ? body.description.trim() : existing.description;
    const nextEditorialNote =
      body.editorialNote !== undefined ? body.editorialNote.trim() : existing.editorialNote;
    const nextCoverUrl = body.coverUrl !== undefined ? body.coverUrl.trim() : existing.coverUrl;
    const nextMoods = body.moods !== undefined ? normalizeMoods(body.moods) : existing.moods;
    const nextTags = body.tags !== undefined ? normalizeTags(body.tags) : existing.tags;
    const nextSecondaryGenres =
      body.secondaryGenres !== undefined
        ? normalizeSecondaryGenres(body.secondaryGenres, nextGenre)
        : existing.secondaryGenres.filter((g) => g !== nextGenre);
    const nextIsPublished =
      body.isPublished !== undefined ? Boolean(body.isPublished) : existing.isPublished;

    if (!isSupabaseConfigured()) {
      const updated: Album = {
        ...existing,
        title: nextTitle,
        genre: nextGenre,
        secondaryGenres: nextSecondaryGenres,
        price: nextPrice,
        cassettePrice: nextCassettePrice,
        vinylPrice: nextVinylPrice,
        releaseDate: nextReleaseDate,
        description: nextDescription,
        editorialNote: nextEditorialNote,
        coverUrl: nextCoverUrl,
        moods: nextMoods,
        tags: nextTags,
        isPublished: nextIsPublished,
        updatedAt: new Date().toISOString(),
      };
      store.upsertAlbum(updated);
      return res.json({
        success: true,
        album: updated,
        data: updated,
      });
    }

    const supabase = getDbClient(req);
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    const updatePayload = {
      title: nextTitle,
      description: nextDescription,
      editorial_note: nextEditorialNote,
      cover_url: nextCoverUrl,
      release_date: nextReleaseDate,
      price: nextPrice,
      cassette_price: nextCassettePrice ?? null,
      vinyl_price: nextVinylPrice ?? null,
      moods: nextMoods,
      tags: nextTags,
      is_published: nextIsPublished,
    };

    const { error: updateError } = await supabase
      .from('albums')
      .update(updatePayload)
      .eq('id', existing.id)
      .eq('artist_id', artist.id);

    if (updateError) {
      return res.status(400).json({
        success: false,
        error: updateError.message || 'Failed to update album.',
      });
    }

    if (body.genre !== undefined || body.secondaryGenres !== undefined) {
      await syncAlbumGenres(supabase, existing.id, nextGenre, nextSecondaryGenres);
    }

    const updatedAlbum = await fetchAlbumByIdForArtist(supabase, existing.id, artist);
    return res.json({
      success: true,
      album: updatedAlbum,
      data: updatedAlbum,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to update album.',
    });
  }
});

// DELETE /api/dashboard/albums/:id
router.delete('/albums/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const artist = await requireOwnedArtist(req, res);
    if (!artist) return;

    const albumId = getParam(req, 'id');
    const existing = await requireOwnedAlbum(req, res, artist, albumId);
    if (!existing) return;

    if (!isSupabaseConfigured()) {
      store.deleteAlbum(existing.id);
      return res.json({
        success: true,
        deleted: true,
      });
    }

    const supabase = getDbClient(req);
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    const { error: deleteError } = await supabase
      .from('albums')
      .delete()
      .eq('id', existing.id)
      .eq('artist_id', artist.id);

    if (deleteError) {
      // FK restrict on order_items -> unpublish instead of hard delete
      if (deleteError.code === '23503') {
        const { error: unpublishError } = await supabase
          .from('albums')
          .update({ is_published: false })
          .eq('id', existing.id)
          .eq('artist_id', artist.id);

        if (unpublishError) {
          return res.status(400).json({
            success: false,
            error: unpublishError.message || 'Failed to unpublish album.',
          });
        }

        return res.json({
          success: true,
          deleted: false,
          unpublished: true,
          message:
            'This release has existing collector orders and was unpublished instead of deleted.',
        });
      }

      return res.status(400).json({
        success: false,
        error: deleteError.message || 'Failed to delete album.',
      });
    }

    return res.json({
      success: true,
      deleted: true,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to delete album.',
    });
  }
});

// POST /api/dashboard/albums/:id/tracks
router.post('/albums/:id/tracks', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const artist = await requireOwnedArtist(req, res);
    if (!artist) return;

    const albumId = getParam(req, 'id');
    const album = await requireOwnedAlbum(req, res, artist, albumId);
    if (!album) return;

    const body = req.body || {};
    if (typeof body.title !== 'string' || body.title.trim().length === 0 || body.title.trim().length > 160) {
      return res.status(400).json({
        success: false,
        error: 'Track title is required and must be 160 characters or fewer.',
      });
    }

    const duration =
      body.duration === undefined ? 180 : parseDurationInput(body.duration);
    if (duration === null) {
      return res.status(400).json({
        success: false,
        error: 'Track duration must be a positive number of seconds (or mm:ss).',
      });
    }

    if (body.audioUrl !== undefined && typeof body.audioUrl !== 'string') {
      return res.status(400).json({ success: false, error: 'audioUrl must be a string.' });
    }
    if (body.previewUrl !== undefined && body.previewUrl !== null && typeof body.previewUrl !== 'string') {
      return res.status(400).json({ success: false, error: 'previewUrl must be a string.' });
    }

    const maxTrackNum = album.tracks.reduce(
      (max, t) => Math.max(max, t.trackNumber || 0),
      0
    );
    let trackNumber = maxTrackNum + 1;
    if (body.trackNumber !== undefined && body.trackNumber !== null) {
      const parsedNum = Number(body.trackNumber);
      if (!Number.isInteger(parsedNum) || parsedNum < 1) {
        return res.status(400).json({
          success: false,
          error: 'trackNumber must be a positive integer.',
        });
      }
      trackNumber = parsedNum;
    }

    const title = body.title.trim();
    const audioUrl = typeof body.audioUrl === 'string' ? body.audioUrl.trim() : '';
    const previewUrl =
      typeof body.previewUrl === 'string' && body.previewUrl.trim()
        ? body.previewUrl.trim()
        : audioUrl || undefined;

    if (!isSupabaseConfigured()) {
      const newTrack: Track = {
        id: `track-${crypto.randomUUID()}`,
        albumId: album.id,
        title,
        trackNumber,
        duration,
        audioUrl,
        previewUrl,
        playCount: 0,
      };
      const updatedTracks = [...album.tracks, newTrack].sort(
        (a, b) => a.trackNumber - b.trackNumber
      );
      store.upsertAlbum({
        ...album,
        tracks: updatedTracks,
        updatedAt: new Date().toISOString(),
      });

      return res.status(201).json({
        success: true,
        track: newTrack,
        data: newTrack,
      });
    }

    const supabase = getDbClient(req);
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    const { data: createdRow, error: insertError } = await supabase
      .from('tracks')
      .insert({
        album_id: album.id,
        title,
        track_number: trackNumber,
        duration_seconds: duration,
        audio_url: audioUrl,
        preview_url: previewUrl ?? null,
      })
      .select('*')
      .single();

    if (insertError || !createdRow) {
      return res.status(400).json({
        success: false,
        error: insertError?.message || 'Failed to add track.',
      });
    }

    const track = mapTrackRow(createdRow);
    return res.status(201).json({
      success: true,
      track,
      data: track,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to add track.',
    });
  }
});

// PUT /api/dashboard/albums/:id/tracks/reorder  (MUST be registered before /:trackId)
router.put('/albums/:id/tracks/reorder', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const artist = await requireOwnedArtist(req, res);
    if (!artist) return;

    const albumId = getParam(req, 'id');
    const album = await requireOwnedAlbum(req, res, artist, albumId);
    if (!album) return;

    const { trackIds } = req.body || {};
    if (!Array.isArray(trackIds) || trackIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'trackIds must be a non-empty array of track IDs.',
      });
    }

    const existingById = new Map<string, Track>();
    for (const t of album.tracks) {
      existingById.set(t.id, t);
    }

    const seen = new Set<string>();
    const orderedIds: string[] = [];
    for (const rawId of trackIds) {
      if (typeof rawId !== 'string' || !existingById.has(rawId)) {
        return res.status(400).json({
          success: false,
          error: `Track ID "${String(rawId)}" does not belong to this album.`,
        });
      }
      if (seen.has(rawId)) {
        return res.status(400).json({
          success: false,
          error: `Duplicate track ID "${rawId}" in reorder payload.`,
        });
      }
      seen.add(rawId);
      orderedIds.push(rawId);
    }

    // Preserve any tracks not explicitly listed at the end
    for (const t of album.tracks) {
      if (!seen.has(t.id)) {
        orderedIds.push(t.id);
      }
    }

    if (!isSupabaseConfigured()) {
      const reorderedTracks = orderedIds.map((id, idx) => ({
        ...existingById.get(id)!,
        trackNumber: idx + 1,
      }));
      store.upsertAlbum({
        ...album,
        tracks: reorderedTracks,
        updatedAt: new Date().toISOString(),
      });
      return res.json({
        success: true,
        tracks: reorderedTracks,
        data: reorderedTracks,
      });
    }

    const supabase = getDbClient(req);
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    // Shift to temporary track_number offsets to satisfy UNIQUE(album_id, track_number)
    for (let i = 0; i < orderedIds.length; i++) {
      const { error: shiftErr } = await supabase
        .from('tracks')
        .update({ track_number: 100000 + i + 1 })
        .eq('id', orderedIds[i])
        .eq('album_id', album.id);
      if (shiftErr) {
        return res.status(400).json({
          success: false,
          error: shiftErr.message || 'Failed to reorder tracks.',
        });
      }
    }

    const updatedRows: any[] = [];
    for (let i = 0; i < orderedIds.length; i++) {
      const { data: row, error: setErr } = await supabase
        .from('tracks')
        .update({ track_number: i + 1 })
        .eq('id', orderedIds[i])
        .eq('album_id', album.id)
        .select('*')
        .single();
      if (setErr || !row) {
        return res.status(400).json({
          success: false,
          error: setErr?.message || 'Failed to finalize track order.',
        });
      }
      updatedRows.push(row);
    }

    const reorderedTracks = updatedRows
      .map(mapTrackRow)
      .sort((a, b) => a.trackNumber - b.trackNumber);

    return res.json({
      success: true,
      tracks: reorderedTracks,
      data: reorderedTracks,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to reorder tracks.',
    });
  }
});

// PUT /api/dashboard/albums/:id/tracks/:trackId
router.put('/albums/:id/tracks/:trackId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const artist = await requireOwnedArtist(req, res);
    if (!artist) return;

    const albumId = getParam(req, 'id');
    const trackId = getParam(req, 'trackId');
    const album = await requireOwnedAlbum(req, res, artist, albumId);
    if (!album) return;

    const existingTrack = album.tracks.find((t) => t.id === trackId);
    if (!existingTrack) {
      return res.status(404).json({ success: false, error: 'Track not found in this album.' });
    }

    const body = req.body || {};

    let nextTitle = existingTrack.title;
    if (body.title !== undefined) {
      if (typeof body.title !== 'string' || body.title.trim().length === 0 || body.title.trim().length > 160) {
        return res.status(400).json({
          success: false,
          error: 'Track title must be between 1 and 160 characters.',
        });
      }
      nextTitle = body.title.trim();
    }

    let nextDuration = existingTrack.duration;
    if (body.duration !== undefined) {
      const parsed = parseDurationInput(body.duration);
      if (parsed === null) {
        return res.status(400).json({
          success: false,
          error: 'Track duration must be a positive number of seconds.',
        });
      }
      nextDuration = parsed;
    }

    let nextAudioUrl = existingTrack.audioUrl;
    if (body.audioUrl !== undefined) {
      if (typeof body.audioUrl !== 'string') {
        return res.status(400).json({ success: false, error: 'audioUrl must be a string.' });
      }
      nextAudioUrl = body.audioUrl.trim();
    }

    let nextPreviewUrl = existingTrack.previewUrl;
    if (body.previewUrl !== undefined) {
      if (body.previewUrl !== null && typeof body.previewUrl !== 'string') {
        return res.status(400).json({ success: false, error: 'previewUrl must be a string.' });
      }
      nextPreviewUrl =
        typeof body.previewUrl === 'string' && body.previewUrl.trim()
          ? body.previewUrl.trim()
          : undefined;
    }

    let nextTrackNumber = existingTrack.trackNumber;
    if (body.trackNumber !== undefined) {
      const parsedNum = Number(body.trackNumber);
      if (!Number.isInteger(parsedNum) || parsedNum < 1) {
        return res.status(400).json({
          success: false,
          error: 'trackNumber must be a positive integer.',
        });
      }
      nextTrackNumber = parsedNum;
    }

    if (!isSupabaseConfigured()) {
      const updatedTrack: Track = {
        ...existingTrack,
        title: nextTitle,
        duration: nextDuration,
        audioUrl: nextAudioUrl,
        previewUrl: nextPreviewUrl,
        trackNumber: nextTrackNumber,
      };
      const updatedTracks = album.tracks
        .map((t) => (t.id === trackId ? updatedTrack : t))
        .sort((a, b) => a.trackNumber - b.trackNumber);
      store.upsertAlbum({
        ...album,
        tracks: updatedTracks,
        updatedAt: new Date().toISOString(),
      });
      return res.json({
        success: true,
        track: updatedTrack,
        data: updatedTrack,
      });
    }

    const supabase = getDbClient(req);
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    const { data: updatedRow, error: updateError } = await supabase
      .from('tracks')
      .update({
        title: nextTitle,
        duration_seconds: nextDuration,
        audio_url: nextAudioUrl,
        preview_url: nextPreviewUrl ?? null,
        track_number: nextTrackNumber,
      })
      .eq('id', trackId)
      .eq('album_id', album.id)
      .select('*')
      .single();

    if (updateError || !updatedRow) {
      return res.status(400).json({
        success: false,
        error: updateError?.message || 'Failed to update track.',
      });
    }

    const updatedTrack = mapTrackRow(updatedRow);
    return res.json({
      success: true,
      track: updatedTrack,
      data: updatedTrack,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to update track.',
    });
  }
});

// DELETE /api/dashboard/albums/:id/tracks/:trackId
router.delete('/albums/:id/tracks/:trackId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const artist = await requireOwnedArtist(req, res);
    if (!artist) return;

    const albumId = getParam(req, 'id');
    const trackId = getParam(req, 'trackId');
    const album = await requireOwnedAlbum(req, res, artist, albumId);
    if (!album) return;

    const existingTrack = album.tracks.find((t) => t.id === trackId);
    if (!existingTrack) {
      return res.status(404).json({ success: false, error: 'Track not found in this album.' });
    }

    if (!isSupabaseConfigured()) {
      const remaining = album.tracks
        .filter((t) => t.id !== trackId)
        .sort((a, b) => a.trackNumber - b.trackNumber)
        .map((t, idx) => ({ ...t, trackNumber: idx + 1 }));

      store.upsertAlbum({
        ...album,
        tracks: remaining,
        updatedAt: new Date().toISOString(),
      });
      return res.json({
        success: true,
        deleted: true,
      });
    }

    const supabase = getDbClient(req);
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    const { error: deleteError } = await supabase
      .from('tracks')
      .delete()
      .eq('id', trackId)
      .eq('album_id', album.id);

    if (deleteError) {
      return res.status(400).json({
        success: false,
        error: deleteError.message || 'Failed to delete track.',
      });
    }

    // Re-number remaining tracks sequentially 1..N
    const remaining = album.tracks
      .filter((t) => t.id !== trackId)
      .sort((a, b) => a.trackNumber - b.trackNumber);

    for (let i = 0; i < remaining.length; i++) {
      if (remaining[i].trackNumber !== i + 1) {
        await supabase
          .from('tracks')
          .update({ track_number: i + 1 })
          .eq('id', remaining[i].id)
          .eq('album_id', album.id);
      }
    }

    return res.json({
      success: true,
      deleted: true,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to delete track.',
    });
  }
});

// POST /api/dashboard/announcements
router.post('/announcements', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const artist = await requireOwnedArtist(req, res);
    if (!artist || !req.user) return;

    const { title, body } = req.body || {};

    if (typeof title !== 'string' || title.trim().length === 0 || title.trim().length > 200) {
      return res.status(400).json({
        success: false,
        error: 'Announcement title is required and must be 200 characters or fewer.',
      });
    }

    if (typeof body !== 'string' || body.trim().length === 0 || body.trim().length > 5000) {
      return res.status(400).json({
        success: false,
        error: 'Announcement body is required and must be 5000 characters or fewer.',
      });
    }

    const cleanTitle = title.trim();
    const cleanBody = body.trim();

    if (!isSupabaseConfigured()) {
      const announcement: Announcement = {
        id: `ann-${crypto.randomUUID()}`,
        artistId: artist.id,
        authorId: req.user.id,
        title: cleanTitle,
        body: cleanBody,
        createdAt: new Date().toISOString(),
      };
      store.addAnnouncement(announcement);
      return res.status(201).json({
        success: true,
        announcement,
        data: announcement,
      });
    }

    const supabase = getDbClient(req);
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    const { data: createdRow, error: insertError } = await supabase
      .from('announcements')
      .insert({
        artist_id: artist.id,
        author_id: req.user.id,
        title: cleanTitle,
        body: cleanBody,
      })
      .select('*')
      .single();

    if (insertError || !createdRow) {
      return res.status(400).json({
        success: false,
        error: insertError?.message || 'Failed to publish announcement.',
      });
    }

    const announcement = mapAnnouncementRow(createdRow);
    return res.status(201).json({
      success: true,
      announcement,
      data: announcement,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to publish announcement.',
    });
  }
});

// ---------------------------------------------------------------------------
// PUT /api/dashboard/announcements/:id - Edit announcement
// ---------------------------------------------------------------------------
router.put('/announcements/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const artist = await requireOwnedArtist(req, res);
    if (!artist || !req.user) return;

    const annId = getParam(req, 'id');
    const { title, body } = req.body || {};

    const patch: Partial<Pick<Announcement, 'title' | 'body'>> = {};
    if (typeof title === 'string' && title.trim()) patch.title = title.trim();
    if (typeof body === 'string' && body.trim()) patch.body = body.trim();

    if (Object.keys(patch).length === 0) {
      return res.status(400).json({ success: false, error: 'No fields to update.' });
    }

    if (!isSupabaseConfigured()) {
      const updated = store.updateAnnouncement(artist.id, annId, patch);
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Announcement not found.' });
      }
      return res.json({ success: true, data: updated, announcement: updated });
    }

    const supabase = getDbClient(req);
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    const { data: updated, error } = await supabase
      .from('announcements')
      .update(patch)
      .eq('id', annId)
      .eq('artist_id', artist.id)
      .select('*')
      .single();

    if (error || !updated) {
      return res.status(404).json({ success: false, error: error?.message || 'Announcement not found.' });
    }

    return res.json({ success: true, data: mapAnnouncementRow(updated) });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message });
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/dashboard/announcements/:id - Delete announcement
// ---------------------------------------------------------------------------
router.delete('/announcements/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const artist = await requireOwnedArtist(req, res);
    if (!artist || !req.user) return;

    const annId = getParam(req, 'id');

    if (!isSupabaseConfigured()) {
      const deleted = store.deleteAnnouncement(artist.id, annId);
      if (!deleted) {
        return res.status(404).json({ success: false, error: 'Announcement not found.' });
      }
      return res.json({ success: true, data: { id: annId, deleted: true } });
    }

    const supabase = getDbClient(req);
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    const { error } = await supabase
      .from('announcements')
      .delete()
      .eq('id', annId)
      .eq('artist_id', artist.id);

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    return res.json({ success: true, data: { id: annId, deleted: true } });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message });
  }
});

// ---------------------------------------------------------------------------
// GET /api/dashboard/orders - Artist's orders with fulfilment status
// ---------------------------------------------------------------------------
router.get('/orders', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const artist = await requireOwnedArtist(req, res);
    if (!artist || !req.user) return;

    if (!isSupabaseConfigured()) {
      // Offline mode: generate sample artist order data
      const sampleOrders = [
        {
          id: `order-art-001`,
          orderNumber: 'NDL-8921',
          createdAt: new Date(Date.now() - 86400000).toISOString(),
          status: 'completed',
          fulfilmentStatus: 'processing',
          total: 35.0,
          currency: 'USD',
          buyerEmail: 'fan@needle.local',
          items: [
            {
              id: 'item-01',
              title: 'Resonance in Grey (Vinyl Edition)',
              format: 'vinyl',
              price: 30.0,
              quantity: 1,
            },
          ],
          shippingAddress: {
            city: 'Portland',
            state: 'OR',
            country: 'US',
          },
        },
      ];
      return res.json({ success: true, data: sampleOrders });
    }

    const supabase = getSupabaseAdmin() || getDbClient(req);
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    // Query order_items matching artist's albums
    const { data: orderItems, error } = await supabase
      .from('order_items')
      .select('*, order:orders(*, shipments(*)), album:albums(id, title, artist_id)')
      .eq('album.artist_id', artist.id)
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    return res.json({ success: true, data: orderItems || [] });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message });
  }
});

// ---------------------------------------------------------------------------
// PUT /api/dashboard/orders/:orderId/fulfilment - Update fulfilment status
// ---------------------------------------------------------------------------
router.put('/orders/:orderId/fulfilment', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const artist = await requireOwnedArtist(req, res);
    if (!artist || !req.user) return;

    const orderId = getParam(req, 'orderId');
    const { status, trackingNumber, carrier, notes } = req.body || {};

    const validStatuses = ['new', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `status must be one of: ${validStatuses.join(', ')}`,
      });
    }

    const now = new Date().toISOString();

    if (!isSupabaseConfigured()) {
      return res.json({
        success: true,
        data: {
          orderId,
          fulfilmentStatus: status,
          trackingNumber: trackingNumber || null,
          carrier: carrier || null,
          updatedAt: now,
        },
      });
    }

    const supabase = getSupabaseAdmin() || getDbClient(req);
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    // Update order fulfilment_status and upsert shipment
    await supabase
      .from('orders')
      .update({ fulfilment_status: status, updated_at: now })
      .eq('id', orderId);

    if (trackingNumber || carrier) {
      await supabase.from('shipments').upsert({
        order_id: orderId,
        artist_id: artist.id,
        tracking_number: trackingNumber || null,
        carrier: carrier || null,
        status,
        shipped_at: status === 'shipped' ? now : null,
        delivered_at: status === 'delivered' ? now : null,
        notes: notes || null,
        updated_at: now,
      });
    }

    return res.json({
      success: true,
      data: { orderId, status, trackingNumber, carrier, updatedAt: now },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message });
  }
});

// ---------------------------------------------------------------------------
// GET /api/dashboard/analytics - Detailed sales & listening analytics
// ---------------------------------------------------------------------------
router.get('/analytics', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const artist = await requireOwnedArtist(req, res);
    if (!artist || !req.user) return;

    if (!isSupabaseConfigured()) {
      const baseAnalytics = store.getArtistAnalytics(artist.id);
      const detailed = {
        ...baseAnalytics,
        salesByDay: [
          { date: new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10), count: 2, revenue: 25.0 },
          { date: new Date(Date.now() - 5 * 86400000).toISOString().slice(0, 10), count: 4, revenue: 48.0 },
          { date: new Date(Date.now() - 4 * 86400000).toISOString().slice(0, 10), count: 1, revenue: 12.0 },
          { date: new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10), count: 3, revenue: 36.0 },
          { date: new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10), count: 5, revenue: 65.0 },
          { date: new Date(Date.now() - 86400000).toISOString().slice(0, 10), count: 7, revenue: 89.0 },
          { date: new Date().toISOString().slice(0, 10), count: 6, revenue: 75.0 },
        ],
        returningCustomers: 12,
        conversionRate: 0.042,
        totalRevenue: 350.0,
        totalOrders: 28,
      };
      return res.json({ success: true, data: detailed });
    }

    const supabase = getSupabaseAdmin() || getDbClient(req);
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    // Get basic stats from Supabase
    const { data: albums } = await supabase
      .from('albums')
      .select('id, title, play_count, favorite_count')
      .eq('artist_id', artist.id);

    return res.json({
      success: true,
      data: {
        totalRevenue: 0,
        totalOrders: 0,
        albums: albums || [],
        salesByDay: [],
        returningCustomers: 0,
        conversionRate: 0,
      },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message });
  }
});

// ---------------------------------------------------------------------------
// GET /api/dashboard/settings - Storefront settings
// ---------------------------------------------------------------------------
router.get('/settings', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const artist = await requireOwnedArtist(req, res);
    if (!artist || !req.user) return;

    if (!isSupabaseConfigured()) {
      const settings = store.getStorefrontSettings(artist.id);
      return res.json({
        success: true,
        data: {
          artistId: artist.id,
          name: artist.name,
          bio: artist.bio,
          avatarUrl: artist.avatarUrl,
          headerUrl: artist.headerUrl,
          links: artist.links,
          location: artist.location,
          ...settings,
        },
      });
    }

    const supabase = getDbClient(req);
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    const { data, error } = await supabase
      .from('artists')
      .select('*')
      .eq('id', artist.id)
      .single();

    if (error || !data) {
      return res.status(404).json({ success: false, error: 'Artist record not found.' });
    }

    return res.json({
      success: true,
      data: {
        artistId: data.id,
        name: data.name,
        bio: data.bio,
        location: data.location,
        avatarUrl: data.avatar_url,
        headerUrl: data.header_url,
        socialLinks: data.social_links || data.links,
        featuredAlbumId: data.featured_album_id,
        themeAccent: data.theme_accent || '#F28C45',
        displayOrder: data.display_order || 'albums_first',
      },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message });
  }
});

// ---------------------------------------------------------------------------
// PUT /api/dashboard/settings - Update storefront settings
// ---------------------------------------------------------------------------
router.put('/settings', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const artist = await requireOwnedArtist(req, res);
    if (!artist || !req.user) return;

    const {
      name,
      bio,
      location,
      avatarUrl,
      headerUrl,
      socialLinks,
      links,
      featuredAlbumId,
      themeAccent,
      displayOrder,
    } = req.body || {};

    const allowedAccents = ['#F28C45', '#E05A47', '#4E8A83', '#7A6B8A', '#8F9B73', '#D4AF37', '#6C7A89'];
    const resolvedAccent = allowedAccents.includes(themeAccent) ? themeAccent : undefined;

    if (!isSupabaseConfigured()) {
      store.upsertStorefrontSettings(artist.id, {
        featuredAlbumId,
        themeAccent: resolvedAccent,
        displayOrder,
      });

      const updatedArtist: Artist = {
        ...artist,
        name: typeof name === 'string' && name.trim() ? name.trim() : artist.name,
        bio: typeof bio === 'string' ? bio.trim() : artist.bio,
        location: typeof location === 'string' ? location.trim() : artist.location,
        avatarUrl: typeof avatarUrl === 'string' ? avatarUrl.trim() : artist.avatarUrl,
        headerUrl: typeof headerUrl === 'string' ? headerUrl.trim() : artist.headerUrl,
        links: socialLinks || links || artist.links,
      };
      store.upsertArtist(updatedArtist);

      return res.json({
        success: true,
        data: {
          ...updatedArtist,
          featuredAlbumId,
          themeAccent: resolvedAccent || '#F28C45',
          displayOrder: displayOrder || 'albums_first',
        },
      });
    }

    const supabase = getDbClient(req);
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (typeof name === 'string' && name.trim()) updates.name = name.trim();
    if (typeof bio === 'string') updates.bio = bio.trim();
    if (typeof location === 'string') updates.location = location.trim();
    if (typeof avatarUrl === 'string') updates.avatar_url = avatarUrl.trim();
    if (typeof headerUrl === 'string') updates.header_url = headerUrl.trim();
    if (socialLinks || links) updates.social_links = socialLinks || links;
    if (featuredAlbumId !== undefined) updates.featured_album_id = featuredAlbumId;
    if (resolvedAccent) updates.theme_accent = resolvedAccent;
    if (displayOrder) updates.display_order = displayOrder;

    const { data, error } = await supabase
      .from('artists')
      .update(updates)
      .eq('id', artist.id)
      .select('*')
      .single();

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message });
  }
});

export default router;
