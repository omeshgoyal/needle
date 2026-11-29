import { Router, Response } from 'express';
import { SupabaseClient } from '@supabase/supabase-js';
import {
  AuthenticatedRequest,
  AuthenticatedUser,
  optionalAuth,
  requireAuth,
} from '../middleware/auth';
import {
  getSupabaseAdmin,
  getSupabaseAnon,
  getSupabaseForToken,
  isSupabaseConfigured,
} from '../lib/supabase';
import { store } from '../data/store';
import { Artist, CollectionItem, Genre, Profile } from '../types';

const USERNAME_REGEX = /^[a-z0-9_-]{3,30}$/;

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

// Offline fallback stores used ONLY when Supabase is not configured (e.g. NODE_ENV=test or local dev)
const offlineProfiles = new Map<string, Profile>();
const offlineArtistsByOwner = new Map<string, Artist>();

function sanitizeUsernameCandidate(raw: string, fallbackId: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24);
  if (USERNAME_REGEX.test(cleaned)) {
    return cleaned;
  }
  const suffix = fallbackId.replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 8) || 'user';
  return `listener_${suffix}`.slice(0, 30);
}

function slugifyArtistName(name: string, ownerId: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = ownerId.replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 6);
  return base ? `${base}-${suffix}` : `artist-${suffix}`;
}

function mapProfileRow(row: any, email?: string): Profile {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name ?? row.displayName ?? row.username,
    avatarUrl: row.avatar_url ?? row.avatarUrl ?? undefined,
    bio: row.bio ?? undefined,
    location: row.location ?? undefined,
    isArtist: Boolean(row.is_artist ?? row.isArtist ?? false),
    publicCollection: row.public_collection ?? row.publicCollection ?? true,
    email: email ?? row.email ?? undefined,
    createdAt: row.created_at ?? row.createdAt ?? new Date().toISOString(),
    updatedAt: row.updated_at ?? row.updatedAt ?? new Date().toISOString(),
  };
}

function toPublicProfile(profile: Profile): Omit<Profile, 'email'> {
  return {
    id: profile.id,
    username: profile.username,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl,
    bio: profile.bio,
    location: profile.location,
    isArtist: profile.isArtist,
    publicCollection: profile.publicCollection,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
}

function mapArtistRow(row: any): Artist {
  const rawLinks = row.links ?? row.social_links ?? row.socialLinks;
  return {
    id: row.id,
    ownerId: row.owner_id ?? row.ownerId ?? null,
    slug: row.slug ?? undefined,
    name: row.name,
    bio: row.bio ?? '',
    location: row.location ?? '',
    avatarUrl: row.avatar_url ?? row.avatarUrl ?? '',
    headerUrl: row.header_url ?? row.headerUrl ?? undefined,
    albumIds: Array.isArray(row.album_ids ?? row.albumIds) ? (row.album_ids ?? row.albumIds) : [],
    genres: Array.isArray(row.genres) ? row.genres : [],
    followerCount: typeof row.follower_count === 'number' ? row.follower_count : row.followerCount,
    isSample: Boolean(row.is_sample ?? row.isSample ?? false),
    links: rawLinks && typeof rawLinks === 'object' ? rawLinks : undefined,
    createdAt: row.created_at ?? row.createdAt ?? undefined,
  };
}

function normalizeGenres(input: unknown): Genre[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item): item is Genre => VALID_GENRES.includes(item as Genre));
}

function normalizeSocialLinks(input: unknown): Artist['links'] | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const src = input as Record<string, unknown>;
  const links: NonNullable<Artist['links']> = {};
  if (typeof src.website === 'string' && src.website.trim()) links.website = src.website.trim();
  if (typeof src.instagram === 'string' && src.instagram.trim()) links.instagram = src.instagram.trim();
  if (typeof src.twitter === 'string' && src.twitter.trim()) links.twitter = src.twitter.trim();
  if (typeof src.mastodon === 'string' && src.mastodon.trim()) links.mastodon = src.mastodon.trim();
  return Object.keys(links).length > 0 ? links : undefined;
}

function isMissingColumnError(error: any, columnName: string): boolean {
  const msg = String(error?.message || error?.details || '').toLowerCase();
  return (
    (error?.code === 'PGRST204' || error?.code === '42703' || msg.includes('column')) &&
    msg.includes(columnName.toLowerCase())
  );
}

async function ensureOfflineProfile(user: AuthenticatedUser): Promise<Profile> {
  const existing = offlineProfiles.get(user.id);
  if (existing) {
    return existing;
  }

  const emailPrefix = user.email ? user.email.split('@')[0] : user.id;
  let username = sanitizeUsernameCandidate(emailPrefix, user.id);

  // Ensure uniqueness in offline map
  const taken = Array.from(offlineProfiles.values()).some((p) => p.username === username);
  if (taken) {
    username = sanitizeUsernameCandidate(`${username}_${user.id.slice(0, 4)}`, user.id);
  }

  const now = new Date().toISOString();
  const created: Profile = {
    id: user.id,
    username,
    displayName: emailPrefix || 'Needle Listener',
    isArtist: false,
    publicCollection: true,
    email: user.email,
    createdAt: now,
    updatedAt: now,
  };
  offlineProfiles.set(user.id, created);
  return created;
}

export async function getOrCreateProfileForUser(user: AuthenticatedUser): Promise<Profile | null> {
  if (!isSupabaseConfigured()) {
    return ensureOfflineProfile(user);
  }

  const supabase = getSupabaseForToken(user.accessToken);
  if (!supabase) return null;

  const { data: existing, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Failed to fetch profile.');
  }

  if (existing) {
    return mapProfileRow(existing, user.email);
  }

  // Auto-provision profile row from Supabase auth metadata if DB trigger has not created one yet
  const { data: authData } = await supabase.auth.getUser(user.accessToken);
  const metadata = authData?.user?.user_metadata || {};
  const rawUsername =
    typeof metadata.username === 'string'
      ? metadata.username
      : user.email
      ? user.email.split('@')[0]
      : user.id;

  let candidateUsername = sanitizeUsernameCandidate(rawUsername, user.id);
  const displayName =
    typeof metadata.display_name === 'string' && metadata.display_name.trim()
      ? metadata.display_name.trim()
      : typeof metadata.displayName === 'string' && metadata.displayName.trim()
      ? metadata.displayName.trim()
      : candidateUsername;

  const insertPayload = {
    id: user.id,
    username: candidateUsername,
    display_name: displayName,
    is_artist: false,
    public_collection: false,
  };

  let { data: created, error: insertError } = await supabase
    .from('profiles')
    .insert(insertPayload)
    .select('*')
    .single();

  if (insertError?.code === '23505') {
    candidateUsername = sanitizeUsernameCandidate(
      `${candidateUsername.slice(0, 20)}_${user.id.slice(0, 6)}`,
      user.id
    );
    const retry = await supabase
      .from('profiles')
      .insert({ ...insertPayload, username: candidateUsername })
      .select('*')
      .single();
    created = retry.data;
    insertError = retry.error;
  }

  if (insertError || !created) {
    throw new Error(insertError?.message || 'Failed to initialize user profile.');
  }

  return mapProfileRow(created, user.email);
}

export async function getArtistByOwnerId(
  ownerId: string,
  accessToken?: string
): Promise<Artist | null> {
  if (!isSupabaseConfigured()) {
    return offlineArtistsByOwner.get(ownerId) || null;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAnon();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('artists')
    .select('*')
    .eq('owner_id', ownerId)
    .maybeSingle();

  if (error || !data) return null;
  return mapArtistRow(data);
}

function mapPublicAlbumRow(row: any): any {
  if (!row) return undefined;
  return {
    id: row.id,
    slug: row.slug ?? undefined,
    title: row.title,
    artistId: row.artist_id ?? row.artistId ?? '',
    artistName: row.artist?.name ?? row.artist_name ?? row.artistName ?? 'Independent Artist',
    coverUrl: row.cover_url ?? row.coverUrl ?? '',
    releaseDate: row.release_date ?? row.releaseDate ?? '',
    genre: row.genre ?? 'Ambient',
    secondaryGenres: Array.isArray(row.secondary_genres) ? row.secondary_genres : [],
    moods: Array.isArray(row.moods) ? row.moods : [],
    description: row.description ?? '',
    editorialNote: row.editorial_note ?? row.editorialNote ?? '',
    price: Number(row.price ?? 0),
    cassettePrice: row.cassette_price !== null && row.cassette_price !== undefined ? Number(row.cassette_price) : undefined,
    vinylPrice: row.vinyl_price !== null && row.vinyl_price !== undefined ? Number(row.vinyl_price) : undefined,
    tracks: Array.isArray(row.tracks) ? row.tracks : [],
    featured: Boolean(row.is_featured ?? row.featured ?? false),
    isPublished: row.is_published ?? row.isPublished ?? true,
    isSample: Boolean(row.is_sample ?? row.isSample ?? false),
    tags: Array.isArray(row.tags) ? row.tags : [],
    playCount: typeof row.play_count === 'number' ? row.play_count : undefined,
    favoriteCount: typeof row.favorite_count === 'number' ? row.favorite_count : undefined,
  };
}

async function fetchPublicCollectionItems(
  supabase: SupabaseClient,
  userId: string
): Promise<CollectionItem[]> {
  const { data, error } = await supabase
    .from('collection_items')
    .select('id, album_id, order_id, format, price_paid, acquired_at, album:albums(*, artist:artists(id, name, slug))')
    .eq('user_id', userId)
    .order('acquired_at', { ascending: false });

  if (!error && Array.isArray(data)) {
    return data.map((row: any) => ({
      id: row.id,
      albumId: row.album_id ?? row.albumId,
      album: mapPublicAlbumRow(row.album),
      orderId: row.order_id ?? row.orderId ?? undefined,
      purchasedAt: row.acquired_at ?? row.purchased_at ?? row.purchasedAt ?? row.created_at,
      format: row.format ?? 'digital',
      pricePaid: Number(row.price_paid ?? row.pricePaid ?? 0),
      currency: row.currency ?? 'USD',
    }));
  }

  return [];
}

const router = Router();

// GET /api/profiles/me (protected)
router.get('/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const profile = await getOrCreateProfileForUser(req.user);
    if (!profile) {
      return res.status(404).json({ success: false, error: 'Profile not found.' });
    }

    res.json({
      success: true,
      profile,
      data: profile,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to retrieve profile.',
    });
  }
});

// PUT /api/profiles/me (protected)
router.put('/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const { username, displayName, bio, location, avatarUrl, publicCollection } = req.body || {};

    let normalizedUsername: string | undefined;
    if (username !== undefined) {
      if (typeof username !== 'string' || !USERNAME_REGEX.test(username.trim())) {
        return res.status(400).json({
          success: false,
          error:
            'Username must be 3-30 characters and contain only lowercase letters, numbers, underscores, or hyphens.',
        });
      }
      normalizedUsername = username.trim();
    }

    if (displayName !== undefined) {
      if (typeof displayName !== 'string' || displayName.trim().length === 0 || displayName.trim().length > 80) {
        return res.status(400).json({
          success: false,
          error: 'Display name must be between 1 and 80 characters.',
        });
      }
    }

    if (bio !== undefined && (typeof bio !== 'string' || bio.length > 1000)) {
      return res.status(400).json({
        success: false,
        error: 'Bio must be a string of at most 1000 characters.',
      });
    }

    if (location !== undefined && (typeof location !== 'string' || location.length > 120)) {
      return res.status(400).json({
        success: false,
        error: 'Location must be a string of at most 120 characters.',
      });
    }

    if (avatarUrl !== undefined && typeof avatarUrl !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'avatarUrl must be a string.',
      });
    }

    if (publicCollection !== undefined && typeof publicCollection !== 'boolean') {
      return res.status(400).json({
        success: false,
        error: 'publicCollection must be a boolean.',
      });
    }

    // Ensure profile exists before updating
    const current = await getOrCreateProfileForUser(req.user);
    if (!current) {
      return res.status(404).json({ success: false, error: 'Profile not found.' });
    }

    if (!isSupabaseConfigured()) {
      if (normalizedUsername && normalizedUsername !== current.username) {
        const duplicate = Array.from(offlineProfiles.values()).some(
          (p) => p.id !== req.user!.id && p.username === normalizedUsername
        );
        if (duplicate) {
          return res.status(409).json({
            success: false,
            error: 'Username is already taken.',
          });
        }
      }

      const updated: Profile = {
        ...current,
        username: normalizedUsername ?? current.username,
        displayName: displayName !== undefined ? displayName.trim() : current.displayName,
        bio: bio !== undefined ? bio.trim() : current.bio,
        location: location !== undefined ? location.trim() : current.location,
        avatarUrl: avatarUrl !== undefined ? avatarUrl.trim() || undefined : current.avatarUrl,
        publicCollection:
          publicCollection !== undefined ? publicCollection : current.publicCollection,
        updatedAt: new Date().toISOString(),
      };
      offlineProfiles.set(req.user.id, updated);

      return res.json({
        success: true,
        profile: updated,
        data: updated,
      });
    }

    const supabase = getSupabaseForToken(req.user.accessToken);
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    if (normalizedUsername && normalizedUsername !== current.username) {
      const { data: conflict } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', normalizedUsername)
        .neq('id', req.user.id)
        .maybeSingle();

      if (conflict) {
        return res.status(409).json({
          success: false,
          error: 'Username is already taken.',
        });
      }
    }

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (normalizedUsername !== undefined) updates.username = normalizedUsername;
    if (displayName !== undefined) updates.display_name = displayName.trim();
    if (bio !== undefined) updates.bio = bio.trim();
    if (location !== undefined) updates.location = location.trim();
    if (avatarUrl !== undefined) updates.avatar_url = avatarUrl.trim() || null;
    if (publicCollection !== undefined) updates.public_collection = publicCollection;

    const { data: updatedRow, error: updateError } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', req.user.id)
      .select('*')
      .single();

    if (updateError) {
      if (updateError.code === '23505') {
        return res.status(409).json({
          success: false,
          error: 'Username is already taken.',
        });
      }
      return res.status(400).json({
        success: false,
        error: updateError.message || 'Failed to update profile.',
      });
    }

    if (publicCollection !== undefined) {
      // Keep user_collections.is_public synchronized with profiles.public_collection for RLS
      await supabase
        .from('user_collections')
        .upsert(
          { user_id: req.user.id, is_public: publicCollection },
          { onConflict: 'user_id' }
        );
    }

    const updatedProfile = mapProfileRow(updatedRow, req.user.email);
    return res.json({
      success: true,
      profile: updatedProfile,
      data: updatedProfile,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to update profile.',
    });
  }
});

// POST /api/profiles/activate-artist (protected)
router.post('/activate-artist', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const { name, bio, location, genres, avatarUrl, headerUrl, socialLinks, links } = req.body || {};

    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
      return res.status(400).json({
        success: false,
        error: 'Artist name must be between 2 and 100 characters.',
      });
    }

    const trimmedName = name.trim();
    const trimmedBio = typeof bio === 'string' ? bio.trim() : '';
    const trimmedLocation = typeof location === 'string' ? location.trim() : '';
    const normalizedGenres = normalizeGenres(genres);
    const normalizedLinks = normalizeSocialLinks(socialLinks ?? links);
    const cleanAvatarUrl = typeof avatarUrl === 'string' ? avatarUrl.trim() : '';
    const cleanHeaderUrl = typeof headerUrl === 'string' ? headerUrl.trim() : '';

    const profile = await getOrCreateProfileForUser(req.user);
    if (!profile) {
      return res.status(404).json({ success: false, error: 'Profile not found.' });
    }

    if (!isSupabaseConfigured()) {
      const now = new Date().toISOString();
      const updatedProfile: Profile = {
        ...profile,
        isArtist: true,
        updatedAt: now,
      };
      offlineProfiles.set(req.user.id, updatedProfile);

      const existingArtist = offlineArtistsByOwner.get(req.user.id);
      if (existingArtist) {
        const updatedArtist: Artist = {
          ...existingArtist,
          name: trimmedName,
          bio: trimmedBio || existingArtist.bio,
          location: trimmedLocation || existingArtist.location,
          genres: normalizedGenres.length > 0 ? normalizedGenres : existingArtist.genres,
          avatarUrl: cleanAvatarUrl || existingArtist.avatarUrl,
          headerUrl: cleanHeaderUrl || existingArtist.headerUrl,
          links: normalizedLinks ?? existingArtist.links,
        };
        offlineArtistsByOwner.set(req.user.id, updatedArtist);
        store.upsertArtist(updatedArtist);

        return res.status(200).json({
          success: true,
          alreadyActivated: true,
          profile: updatedProfile,
          artist: updatedArtist,
          data: updatedArtist,
        });
      }

      const newArtist: Artist = {
        id: `artist-${req.user.id}`,
        ownerId: req.user.id,
        slug: slugifyArtistName(trimmedName, req.user.id),
        name: trimmedName,
        bio: trimmedBio,
        location: trimmedLocation,
        avatarUrl: cleanAvatarUrl || profile.avatarUrl || '',
        headerUrl: cleanHeaderUrl || undefined,
        albumIds: [],
        genres: normalizedGenres,
        followerCount: 0,
        isSample: false,
        links: normalizedLinks,
        createdAt: now,
      };
      offlineArtistsByOwner.set(req.user.id, newArtist);
      store.upsertArtist(newArtist);

      return res.status(201).json({
        success: true,
        alreadyActivated: false,
        profile: updatedProfile,
        artist: newArtist,
        data: newArtist,
      });
    }

    const supabase = getSupabaseForToken(req.user.accessToken);
    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    // 1. Mark profile as artist
    const { data: updatedProfileRow, error: profileError } = await supabase
      .from('profiles')
      .update({
        is_artist: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', req.user.id)
      .select('*')
      .single();

    if (profileError) {
      return res.status(400).json({
        success: false,
        error: profileError.message || 'Failed to update artist activation status.',
      });
    }

    const updatedProfile = mapProfileRow(updatedProfileRow, req.user.email);

    // 2. Check for an existing artist owned by req.user.id to prevent duplicate creation
    const { data: existingArtistRow, error: lookupError } = await supabase
      .from('artists')
      .select('*')
      .eq('owner_id', req.user.id)
      .maybeSingle();

    if (lookupError) {
      return res.status(500).json({
        success: false,
        error: lookupError.message || 'Failed to check existing artist profile.',
      });
    }

    if (existingArtistRow) {
      const baseUpdate: Record<string, unknown> = {
        name: trimmedName,
        bio: trimmedBio || existingArtistRow.bio || '',
        location: trimmedLocation || existingArtistRow.location || '',
        genres: normalizedGenres.length > 0 ? normalizedGenres : existingArtistRow.genres || [],
      };
      if (cleanAvatarUrl) baseUpdate.avatar_url = cleanAvatarUrl;
      if (cleanHeaderUrl) baseUpdate.header_url = cleanHeaderUrl;

      let updatePayload: Record<string, unknown> = normalizedLinks
        ? { ...baseUpdate, social_links: normalizedLinks }
        : baseUpdate;

      let { data: updatedArtistRow, error: artistUpdateError } = await supabase
        .from('artists')
        .update(updatePayload)
        .eq('id', existingArtistRow.id)
        .eq('owner_id', req.user.id)
        .select('*')
        .single();

      if (artistUpdateError && normalizedLinks && isMissingColumnError(artistUpdateError, 'social_links')) {
        updatePayload = { ...baseUpdate, links: normalizedLinks };
        const retry = await supabase
          .from('artists')
          .update(updatePayload)
          .eq('id', existingArtistRow.id)
          .eq('owner_id', req.user.id)
          .select('*')
          .single();
        updatedArtistRow = retry.data;
        artistUpdateError = retry.error;
      }

      if (artistUpdateError || !updatedArtistRow) {
        return res.status(400).json({
          success: false,
          error: artistUpdateError?.message || 'Failed to update artist profile.',
        });
      }

      const artist = mapArtistRow(updatedArtistRow);
      return res.status(200).json({
        success: true,
        alreadyActivated: true,
        profile: updatedProfile,
        artist,
        data: artist,
      });
    }

    // 3. Create new artist row owned by req.user.id
    const baseInsert: Record<string, unknown> = {
      owner_id: req.user.id,
      slug: slugifyArtistName(trimmedName, req.user.id),
      name: trimmedName,
      bio: trimmedBio,
      location: trimmedLocation,
      genres: normalizedGenres,
      avatar_url: cleanAvatarUrl || updatedProfile.avatarUrl || '',
      header_url: cleanHeaderUrl || null,
      is_sample: false,
    };

    let insertPayload: Record<string, unknown> = normalizedLinks
      ? { ...baseInsert, social_links: normalizedLinks }
      : baseInsert;

    let { data: createdArtistRow, error: insertError } = await supabase
      .from('artists')
      .insert(insertPayload)
      .select('*')
      .single();

    if (insertError && normalizedLinks && isMissingColumnError(insertError, 'social_links')) {
      insertPayload = { ...baseInsert, links: normalizedLinks };
      const retry = await supabase
        .from('artists')
        .insert(insertPayload)
        .select('*')
        .single();
      createdArtistRow = retry.data;
      insertError = retry.error;
    }

    if (insertError || !createdArtistRow) {
      return res.status(400).json({
        success: false,
        error: insertError?.message || 'Failed to create artist profile.',
      });
    }

    const artist = mapArtistRow(createdArtistRow);
    return res.status(201).json({
      success: true,
      alreadyActivated: false,
      profile: updatedProfile,
      artist,
      data: artist,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to activate artist profile.',
    });
  }
});

// GET /api/profiles/:username (public, optionalAuth for owner check)
router.get('/:username', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const rawUsername = Array.isArray(req.params.username)
      ? req.params.username[0]
      : req.params.username;
    const username = rawUsername?.trim().toLowerCase();

    if (!username || !USERNAME_REGEX.test(username)) {
      return res.status(404).json({
        success: false,
        error: 'Profile not found.',
      });
    }

    if (!isSupabaseConfigured()) {
      const found = Array.from(offlineProfiles.values()).find(
        (p) => p.username.toLowerCase() === username
      );
      if (!found) {
        return res.status(404).json({ success: false, error: 'Profile not found.' });
      }

      const publicProfile = toPublicProfile(found);
      const isOwner = req.user?.id === found.id;
      const canViewCollection = found.publicCollection === true || isOwner;
      const artist = found.isArtist ? offlineArtistsByOwner.get(found.id) || null : null;

      const offlineCollection = canViewCollection ? store.getCollection(found.id) : undefined;
      return res.json({
        success: true,
        profile: publicProfile,
        artist,
        collectionPrivate: !canViewCollection,
        ...(canViewCollection ? { collection: offlineCollection } : {}),
      });
    }

    const supabase =
      getSupabaseAdmin() ||
      (req.user?.accessToken ? getSupabaseForToken(req.user.accessToken) : null) ||
      getSupabaseAnon();

    if (!supabase) {
      return res.status(503).json({
        success: false,
        error: 'Database client unavailable.',
      });
    }

    const { data: profileRow, error } = await supabase
      .from('profiles')
      .select('id, username, display_name, avatar_url, bio, location, is_artist, public_collection, created_at, updated_at')
      .eq('username', username)
      .maybeSingle();

    if (error) {
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to retrieve public profile.',
      });
    }

    if (!profileRow) {
      return res.status(404).json({
        success: false,
        error: 'Profile not found.',
      });
    }

    const publicProfile = toPublicProfile(mapProfileRow(profileRow));
    const isOwner = req.user?.id === publicProfile.id;
    const canViewCollection = publicProfile.publicCollection === true || isOwner;

    let artist: Artist | null = null;
    if (publicProfile.isArtist) {
      artist = await getArtistByOwnerId(publicProfile.id, req.user?.accessToken);
    }

    if (!canViewCollection) {
      return res.json({
        success: true,
        profile: publicProfile,
        artist,
        collectionPrivate: true,
      });
    }

    const collection = await fetchPublicCollectionItems(supabase, publicProfile.id);

    return res.json({
      success: true,
      profile: publicProfile,
      artist,
      collectionPrivate: false,
      collection,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to retrieve public profile.',
    });
  }
});

export default router;
