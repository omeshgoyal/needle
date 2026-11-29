import { SupabaseClient } from '@supabase/supabase-js';
import {
  getSupabaseAdmin,
  getSupabaseAnon,
  getSupabaseForToken,
  isSupabaseConfigured,
} from '../lib/supabase';
import { DEFAULT_DEMO_USER_ID, store } from '../data/store';
import { AuthenticatedUser } from '../middleware/auth';
import {
  Album,
  Announcement,
  Artist,
  Comment,
  Genre,
  GenreInfo,
  ListeningHistoryEntry,
  Mood,
  Track,
} from '../types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type AlbumSortOption = 'featured' | 'newest' | 'popular' | 'price-low' | 'price-high';
export type AlbumSectionOption = 'featured' | 'new' | 'popular' | 'recent' | 'recommended';

export interface AlbumListParams {
  query?: string;
  genre?: string;
  mood?: string;
  sort?: string;
  section?: string;
  limit?: number;
  offset?: number;
}

export interface AlbumListResult {
  albums: Album[];
  total: number;
  hasMore: boolean;
}

export interface AlbumDetailResult {
  album: Album;
  artist: Artist | null;
  otherReleases: Album[];
  relatedAlbums: Album[];
  comments: Comment[];
  likeCount: number;
  isLiked: boolean;
}

export interface ArtistDetailResult {
  artist: Artist;
  albums: Album[];
  announcements: Announcement[];
  followerCount: number;
  isFollowing: boolean;
}

function isUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getReadClient(user?: AuthenticatedUser): SupabaseClient | null {
  if (user?.accessToken) {
    const scoped = getSupabaseForToken(user.accessToken);
    if (scoped) return scoped;
  }
  return getSupabaseAnon();
}

function getPublicMetaClient(user?: AuthenticatedUser): SupabaseClient | null {
  return getSupabaseAdmin() || getReadClient(user);
}

function mapTrackRow(row: any): Track {
  return {
    id: row.id,
    albumId: row.album_id ?? row.albumId,
    title: row.title,
    trackNumber: Number(row.track_number ?? row.trackNumber ?? 1),
    duration: Number(row.duration_seconds ?? row.duration ?? 180),
    audioUrl: row.audio_url ?? row.audioUrl ?? '',
    previewUrl: row.preview_url ?? row.previewUrl ?? row.audio_url ?? row.audioUrl ?? '',
    playCount: Number(row.play_count ?? row.playCount ?? 0),
  };
}

function mapArtistRow(
  row: any,
  opts?: { albumIds?: string[]; followerCount?: number }
): Artist {
  const rawLinks = row.social_links ?? row.links ?? row.socialLinks;
  return {
    id: row.id,
    ownerId: row.owner_id ?? row.ownerId ?? null,
    slug: row.slug ?? undefined,
    name: row.name,
    bio: row.bio ?? '',
    location: row.location ?? '',
    avatarUrl: row.avatar_url ?? row.avatarUrl ?? '',
    headerUrl: row.header_url ?? row.headerUrl ?? undefined,
    albumIds:
      opts?.albumIds ??
      (Array.isArray(row.album_ids ?? row.albumIds) ? row.album_ids ?? row.albumIds : []),
    genres: Array.isArray(row.genres) ? (row.genres as Genre[]) : [],
    followerCount:
      opts?.followerCount ??
      (typeof row.follower_count === 'number'
        ? row.follower_count
        : typeof row.followerCount === 'number'
        ? row.followerCount
        : 0),
    isSample: Boolean(row.is_sample ?? row.isSample ?? false),
    links: rawLinks && typeof rawLinks === 'object' ? rawLinks : undefined,
    createdAt: row.created_at ?? row.createdAt ?? undefined,
  };
}

function mapAlbumRow(row: any, likeCountOverride?: number): Album {
  const rawAlbumGenres = Array.isArray(row.album_genres) ? row.album_genres : [];
  const primaryEntry = rawAlbumGenres.find((ag: any) => ag?.is_primary && ag?.genre?.name);
  const firstEntry = rawAlbumGenres.find((ag: any) => ag?.genre?.name);
  const artistGenres: string[] = Array.isArray(row.artist?.genres) ? row.artist.genres : [];

  const primaryGenre = (
    primaryEntry?.genre?.name ||
    firstEntry?.genre?.name ||
    row.genre ||
    artistGenres[0] ||
    'Ambient'
  ) as Genre;

  const secondaryGenres: string[] = [];
  for (const ag of rawAlbumGenres) {
    const gName = ag?.genre?.name;
    if (gName && gName !== primaryGenre && !secondaryGenres.includes(gName)) {
      secondaryGenres.push(gName);
    }
  }
  if (secondaryGenres.length === 0 && Array.isArray(row.secondary_genres)) {
    for (const sg of row.secondary_genres) {
      if (typeof sg === 'string' && sg !== primaryGenre && !secondaryGenres.includes(sg)) {
        secondaryGenres.push(sg);
      }
    }
  }

  const tracks = Array.isArray(row.tracks)
    ? [...row.tracks]
        .sort(
          (a, b) =>
            Number(a.track_number ?? a.trackNumber ?? 0) -
            Number(b.track_number ?? b.trackNumber ?? 0)
        )
        .map(mapTrackRow)
    : [];

  const favoriteCount = Number(row.favorite_count ?? row.favoriteCount ?? 0);
  const resolvedLikeCount =
    typeof likeCountOverride === 'number'
      ? likeCountOverride
      : typeof row.like_count === 'number'
      ? row.like_count
      : favoriteCount;

  return {
    id: row.id,
    slug: row.slug ?? undefined,
    title: row.title,
    artistId: row.artist_id ?? row.artistId ?? row.artist?.id ?? '',
    artistName: row.artist?.name ?? row.artist_name ?? row.artistName ?? 'Independent Artist',
    coverUrl: row.cover_url ?? row.coverUrl ?? '',
    releaseDate: row.release_date ?? row.releaseDate ?? '',
    genre: primaryGenre,
    secondaryGenres,
    moods: Array.isArray(row.moods) ? (row.moods as Mood[]) : [],
    description: row.description ?? '',
    editorialNote: row.editorial_note ?? row.editorialNote ?? '',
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
    featured: Boolean(row.is_featured ?? row.featured ?? false),
    isPublished: row.is_published ?? row.isPublished ?? true,
    isSample: Boolean(row.is_sample ?? row.isSample ?? false),
    tags: Array.isArray(row.tags) ? row.tags : [],
    playCount: Number(row.play_count ?? row.playCount ?? 0),
    favoriteCount,
    likeCount: resolvedLikeCount,
    createdAt: row.created_at ?? row.createdAt ?? undefined,
    updatedAt: row.updated_at ?? row.updatedAt ?? undefined,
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

function mapCommentRow(row: any, profileRow?: any): Comment {
  const prof = profileRow ?? row.profile;
  return {
    id: row.id,
    userId: row.user_id ?? row.userId,
    albumId: row.album_id ?? row.albumId,
    username: prof?.username ?? 'listener',
    displayName: prof?.display_name ?? prof?.displayName ?? prof?.username ?? 'Needle Listener',
    avatarUrl: prof?.avatar_url ?? prof?.avatarUrl ?? undefined,
    content: row.content,
    rating: typeof row.rating === 'number' ? row.rating : undefined,
    createdAt: row.created_at ?? row.createdAt ?? new Date().toISOString(),
  };
}

function matchesGenreFilter(album: Album, genreFilter: string): boolean {
  const normalized = genreFilter.trim().toLowerCase();
  const slugified = toSlug(genreFilter);
  if (!normalized || normalized === 'all') return true;

  if (album.genre.toLowerCase() === normalized || toSlug(album.genre) === slugified) {
    return true;
  }
  return (album.secondaryGenres || []).some(
    (sg) => sg.toLowerCase() === normalized || toSlug(sg) === slugified
  );
}

function matchesQueryFilter(album: Album, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  if (album.title.toLowerCase().includes(q)) return true;
  if (album.artistName.toLowerCase().includes(q)) return true;
  if (album.genre.toLowerCase().includes(q)) return true;
  if ((album.secondaryGenres || []).some((sg) => sg.toLowerCase().includes(q))) return true;
  if ((album.description || '').toLowerCase().includes(q)) return true;
  if ((album.tags || []).some((tag) => tag.toLowerCase().includes(q))) return true;
  if ((album.tracks || []).some((t) => t.title.toLowerCase().includes(q))) return true;

  return false;
}

function applyFilterSortPaginate(
  albums: Album[],
  params: AlbumListParams,
  preferredGenres?: Set<string>,
  preferredMoods?: Set<string>
): AlbumListResult {
  let filtered = albums.filter((a) => a.isPublished !== false);

  if (params.genre && params.genre.trim().toLowerCase() !== 'all') {
    filtered = filtered.filter((a) => matchesGenreFilter(a, params.genre!));
  }

  if (params.mood && params.mood.trim().toLowerCase() !== 'all') {
    const m = params.mood.trim().toLowerCase();
    filtered = filtered.filter((a) => a.moods.some((mood) => mood.toLowerCase() === m));
  }

  if (params.query && params.query.trim().length > 0) {
    filtered = filtered.filter((a) => matchesQueryFilter(a, params.query!));
  }

  const section = params.section?.trim().toLowerCase() as AlbumSectionOption | undefined;
  if (section === 'featured') {
    const featuredOnly = filtered.filter((a) => a.featured);
    if (featuredOnly.length > 0) {
      filtered = featuredOnly;
    }
  }

  const explicitSort = params.sort?.trim().toLowerCase() as AlbumSortOption | undefined;
  const effectiveSort =
    explicitSort ||
    (section === 'new' || section === 'recent'
      ? 'newest'
      : section === 'popular'
      ? 'popular'
      : section === 'featured'
      ? 'featured'
      : undefined);

  const sorted = [...filtered];
  if (section === 'recommended' && !explicitSort) {
    sorted.sort((a, b) => {
      const scoreAlbum = (alb: Album) => {
        let score = (alb.featured ? 40 : 0) + (alb.favoriteCount || 0) * 0.05 + (alb.playCount || 0) * 0.01;
        if (preferredGenres?.has(alb.genre.toLowerCase())) score += 35;
        for (const m of alb.moods) {
          if (preferredMoods?.has(m.toLowerCase())) score += 20;
        }
        return score;
      };
      return scoreAlbum(b) - scoreAlbum(a);
    });
  } else {
    sorted.sort((a, b) => {
      switch (effectiveSort) {
        case 'newest': {
          const da = new Date(a.releaseDate || a.createdAt || 0).getTime();
          const db = new Date(b.releaseDate || b.createdAt || 0).getTime();
          return db - da;
        }
        case 'popular':
          return (b.playCount || 0) - (a.playCount || 0) || (b.favoriteCount || 0) - (a.favoriteCount || 0);
        case 'price-low':
          return a.price - b.price;
        case 'price-high':
          return b.price - a.price;
        case 'featured':
        default:
          if (effectiveSort === 'featured') {
            return (
              (b.featured ? 1 : 0) - (a.featured ? 1 : 0) ||
              (b.playCount || 0) - (a.playCount || 0)
            );
          }
          // Default order: featured first, then newest releaseDate
          return (
            (b.featured ? 1 : 0) - (a.featured ? 1 : 0) ||
            new Date(b.releaseDate || 0).getTime() - new Date(a.releaseDate || 0).getTime()
          );
      }
    });
  }

  const total = sorted.length;
  const offset =
    typeof params.offset === 'number' && Number.isFinite(params.offset) && params.offset > 0
      ? Math.floor(params.offset)
      : 0;
  const limit =
    typeof params.limit === 'number' && Number.isFinite(params.limit) && params.limit > 0
      ? Math.min(100, Math.floor(params.limit))
      : undefined;

  const paged =
    limit !== undefined ? sorted.slice(offset, offset + limit) : offset > 0 ? sorted.slice(offset) : sorted;

  return {
    albums: paged,
    total,
    hasMore: offset + paged.length < total,
  };
}

const ALBUM_SELECT_QUERY =
  '*, artist:artists(*), tracks(*), album_genres(is_primary, genre:genres(id, name, slug, description))';

async function fetchLikeCountsMap(
  supabase: SupabaseClient,
  albumIds: string[]
): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (albumIds.length === 0) return map;
  const { data, error } = await supabase
    .from('likes')
    .select('album_id')
    .in('album_id', albumIds);
  if (!error && Array.isArray(data)) {
    for (const row of data) {
      const aid = row.album_id;
      map.set(aid, (map.get(aid) || 0) + 1);
    }
  }
  return map;
}

async function fetchFollowerCountsMap(
  supabase: SupabaseClient,
  artistIds: string[]
): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (artistIds.length === 0) return map;
  const { data, error } = await supabase
    .from('follows')
    .select('artist_id')
    .in('artist_id', artistIds);
  if (!error && Array.isArray(data)) {
    for (const row of data) {
      const id = row.artist_id;
      map.set(id, (map.get(id) || 0) + 1);
    }
  }
  return map;
}

async function resolveSupabaseAlbumRow(
  supabase: SupabaseClient,
  idOrSlug: string
): Promise<any | null> {
  const query = supabase.from('albums').select(ALBUM_SELECT_QUERY);
  const { data, error } = isUuid(idOrSlug)
    ? await query.eq('id', idOrSlug.trim()).maybeSingle()
    : await query.eq('slug', idOrSlug.trim()).maybeSingle();
  if (error || !data) return null;
  return data;
}

async function resolveSupabaseArtistRow(
  supabase: SupabaseClient,
  idOrSlug: string
): Promise<any | null> {
  const query = supabase.from('artists').select('*');
  const { data, error } = isUuid(idOrSlug)
    ? await query.eq('id', idOrSlug.trim()).maybeSingle()
    : await query.eq('slug', idOrSlug.trim()).maybeSingle();
  if (error || !data) return null;
  return data;
}

async function enrichCommentsWithProfiles(
  rows: any[],
  user?: AuthenticatedUser
): Promise<Comment[]> {
  if (rows.length === 0) return [];
  const userIds = Array.from(new Set(rows.map((r) => r.user_id).filter(Boolean)));
  const profileMap = new Map<string, any>();

  const client = getPublicMetaClient(user);
  if (client && userIds.length > 0) {
    const { data: profiles } = await client
      .from('profiles')
      .select('id, username, display_name, avatar_url')
      .in('id', userIds);
    if (Array.isArray(profiles)) {
      for (const p of profiles) {
        profileMap.set(p.id, p);
      }
    }
  }

  return rows.map((row) => mapCommentRow(row, profileMap.get(row.user_id)));
}

export const catalogueService = {
  // ---------------------------------------------------------------------------
  // Albums
  // ---------------------------------------------------------------------------
  async listAlbums(
    params: AlbumListParams,
    user?: AuthenticatedUser
  ): Promise<AlbumListResult> {
    if (!isSupabaseConfigured()) {
      const all = store.getAlbums({ includeUnpublished: false }).map((a) => ({
        ...a,
        likeCount: a.likeCount ?? a.favoriteCount ?? 0,
      }));
      const preferredGenres = new Set<string>();
      const preferredMoods = new Set<string>();
      if (params.section === 'recommended' && user?.id) {
        for (const h of store.getListeningHistory(user.id)) {
          if (h.album) {
            preferredGenres.add(h.album.genre.toLowerCase());
            h.album.moods.forEach((m) => preferredMoods.add(m.toLowerCase()));
          }
        }
        for (const lid of store.getLikedAlbumIds(user.id)) {
          const alb = store.getAlbumById(lid);
          if (alb) {
            preferredGenres.add(alb.genre.toLowerCase());
            alb.moods.forEach((m) => preferredMoods.add(m.toLowerCase()));
          }
        }
      }
      return applyFilterSortPaginate(all, params, preferredGenres, preferredMoods);
    }

    const supabase = getReadClient(user);
    if (!supabase) {
      return applyFilterSortPaginate(store.getAlbums(), params);
    }

    const { data: rows, error } = await supabase
      .from('albums')
      .select(ALBUM_SELECT_QUERY)
      .eq('is_published', true);

    if (error || !Array.isArray(rows)) {
      throw new Error(error?.message || 'Failed to fetch albums from Supabase.');
    }

    const albumIds = rows.map((r) => r.id);
    const likeCounts = await fetchLikeCountsMap(supabase, albumIds);
    const mapped = rows.map((row) => mapAlbumRow(row, likeCounts.get(row.id)));

    const preferredGenres = new Set<string>();
    const preferredMoods = new Set<string>();
    if (params.section === 'recommended' && user?.id) {
      const [{ data: histRows }, { data: likeRows }] = await Promise.all([
        supabase
          .from('listening_history')
          .select('album_id')
          .eq('user_id', user.id)
          .limit(20),
        supabase.from('likes').select('album_id').eq('user_id', user.id),
      ]);
      const signalIds = new Set<string>();
      (histRows || []).forEach((r: any) => signalIds.add(r.album_id));
      (likeRows || []).forEach((r: any) => signalIds.add(r.album_id));
      for (const alb of mapped) {
        if (signalIds.has(alb.id)) {
          preferredGenres.add(alb.genre.toLowerCase());
          alb.moods.forEach((m) => preferredMoods.add(m.toLowerCase()));
        }
      }
    }

    return applyFilterSortPaginate(mapped, params, preferredGenres, preferredMoods);
  },

  async getAlbumDetail(
    idOrSlug: string,
    user?: AuthenticatedUser
  ): Promise<AlbumDetailResult | null> {
    if (!isSupabaseConfigured()) {
      const album = store.getAlbumById(idOrSlug);
      if (!album) return null;
      const artistFull = store.getArtistById(album.artistId);
      const isOwner = Boolean(user?.id && artistFull?.ownerId === user.id);
      if (album.isPublished === false && !isOwner) return null;

      const publishedAlbums = store.getAlbums({ includeUnpublished: false });
      const otherReleases = publishedAlbums.filter(
        (a) => a.artistId === album.artistId && a.id !== album.id
      );
      const relatedAlbums = publishedAlbums
        .filter(
          (a) =>
            a.id !== album.id &&
            a.artistId !== album.artistId &&
            (a.genre === album.genre ||
              a.moods.some((m) => album.moods.includes(m)) ||
              a.secondaryGenres.some((sg) => sg === album.genre))
        )
        .slice(0, 6);

      const comments = store.getComments(album.id);
      const likeCount = album.likeCount ?? album.favoriteCount ?? 0;
      const isLiked = user?.id ? store.getLikedAlbumIds(user.id).includes(album.id) : false;

      const artist: Artist | null = artistFull
        ? {
            id: artistFull.id,
            ownerId: artistFull.ownerId,
            slug: artistFull.slug,
            name: artistFull.name,
            bio: artistFull.bio,
            location: artistFull.location,
            avatarUrl: artistFull.avatarUrl,
            headerUrl: artistFull.headerUrl,
            albumIds: artistFull.albumIds,
            genres: artistFull.genres,
            followerCount: artistFull.followerCount,
            isSample: artistFull.isSample,
            links: artistFull.links,
            createdAt: artistFull.createdAt,
          }
        : null;

      return {
        album: { ...album, likeCount },
        artist,
        otherReleases,
        relatedAlbums,
        comments,
        likeCount,
        isLiked,
      };
    }

    const supabase = getReadClient(user);
    if (!supabase) return null;

    const row = await resolveSupabaseAlbumRow(supabase, idOrSlug);
    if (!row) return null;

    const isOwner = Boolean(user?.id && row.artist?.owner_id === user.id);
    if (row.is_published === false && !isOwner) {
      return null;
    }

    const [likeCountRes, isLikedRes, otherRowsRes, allPublishedRes, commentRowsRes] =
      await Promise.all([
        supabase
          .from('likes')
          .select('*', { count: 'exact', head: true })
          .eq('album_id', row.id),
        user?.id
          ? supabase
              .from('likes')
              .select('id')
              .eq('album_id', row.id)
              .eq('user_id', user.id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
        supabase
          .from('albums')
          .select(ALBUM_SELECT_QUERY)
          .eq('artist_id', row.artist_id)
          .eq('is_published', true)
          .neq('id', row.id)
          .order('release_date', { ascending: false })
          .limit(6),
        supabase
          .from('albums')
          .select(ALBUM_SELECT_QUERY)
          .eq('is_published', true)
          .neq('artist_id', row.artist_id)
          .limit(24),
        supabase
          .from('comments')
          .select('*')
          .eq('album_id', row.id)
          .order('created_at', { ascending: false }),
      ]);

    const likeCount = likeCountRes.count ?? 0;
    const isLiked = Boolean(isLikedRes.data);
    const album = mapAlbumRow(row, likeCount);

    const otherReleases = (otherRowsRes.data || []).map((r: any) => mapAlbumRow(r));
    const relatedCandidates = (allPublishedRes.data || []).map((r: any) => mapAlbumRow(r));
    const relatedAlbums = relatedCandidates
      .filter(
        (cand) =>
          cand.id !== album.id &&
          (cand.genre === album.genre ||
            cand.moods.some((m) => album.moods.includes(m)) ||
            cand.secondaryGenres.includes(album.genre))
      )
      .slice(0, 6);

    const comments = await enrichCommentsWithProfiles(commentRowsRes.data || [], user);

    let artist: Artist | null = null;
    if (row.artist) {
      const followerRes = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('artist_id', row.artist.id);
      artist = mapArtistRow(row.artist, {
        followerCount: followerRes.count ?? 0,
      });
    }

    return {
      album,
      artist,
      otherReleases,
      relatedAlbums,
      comments,
      likeCount,
      isLiked,
    };
  },

  // ---------------------------------------------------------------------------
  // Artists
  // ---------------------------------------------------------------------------
  async listArtists(
    params?: { query?: string; genre?: string },
    user?: AuthenticatedUser
  ): Promise<Artist[]> {
    let artists: Artist[];

    if (!isSupabaseConfigured()) {
      artists = store.getArtists();
    } else {
      const supabase = getReadClient(user);
      if (!supabase) {
        artists = store.getArtists();
      } else {
        const { data: rows, error } = await supabase
          .from('artists')
          .select('*')
          .order('name', { ascending: true });
        if (error || !Array.isArray(rows)) {
          throw new Error(error?.message || 'Failed to fetch artists.');
        }

        const artistIds = rows.map((r) => r.id);
        const [followerMap, albumRowsRes] = await Promise.all([
          fetchFollowerCountsMap(supabase, artistIds),
          supabase
            .from('albums')
            .select('id, artist_id')
            .eq('is_published', true)
            .in('artist_id', artistIds),
        ]);

        const albumsByArtist = new Map<string, string[]>();
        for (const al of albumRowsRes.data || []) {
          const list = albumsByArtist.get(al.artist_id) || [];
          list.push(al.id);
          albumsByArtist.set(al.artist_id, list);
        }

        artists = rows.map((r) =>
          mapArtistRow(r, {
            albumIds: albumsByArtist.get(r.id) || [],
            followerCount: followerMap.get(r.id) ?? 0,
          })
        );
      }
    }

    let result = artists;
    if (params?.genre && params.genre.trim().toLowerCase() !== 'all') {
      const gLower = params.genre.trim().toLowerCase();
      const gSlug = toSlug(params.genre);
      result = result.filter((a) =>
        a.genres.some((g) => g.toLowerCase() === gLower || toSlug(g) === gSlug)
      );
    }

    if (params?.query && params.query.trim().length > 0) {
      const q = params.query.trim().toLowerCase();
      result = result.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.bio.toLowerCase().includes(q) ||
          a.location.toLowerCase().includes(q) ||
          a.genres.some((g) => g.toLowerCase().includes(q))
      );
    }

    return result;
  },

  async getArtistDetail(
    idOrSlug: string,
    user?: AuthenticatedUser
  ): Promise<ArtistDetailResult | null> {
    if (!isSupabaseConfigured()) {
      const found = store.getArtistById(idOrSlug);
      if (!found) return null;

      const isOwner = Boolean(user?.id && found.ownerId === user.id);
      const albums = store
        .getAlbums({ includeUnpublished: isOwner })
        .filter((a) => a.artistId === found.id || found.albumIds.includes(a.id));
      const announcements = store.getAnnouncements(found.id);
      const followerCount = found.followerCount ?? 0;
      const isFollowing = user?.id
        ? store.getFollowedArtistIds(user.id).includes(found.id)
        : false;

      const artist: Artist = {
        id: found.id,
        ownerId: found.ownerId,
        slug: found.slug,
        name: found.name,
        bio: found.bio,
        location: found.location,
        avatarUrl: found.avatarUrl,
        headerUrl: found.headerUrl,
        albumIds: albums.map((a) => a.id),
        genres: found.genres,
        followerCount,
        isSample: found.isSample,
        links: found.links,
        createdAt: found.createdAt,
      };

      return {
        artist,
        albums,
        announcements,
        followerCount,
        isFollowing,
      };
    }

    const supabase = getReadClient(user);
    if (!supabase) return null;

    const artistRow = await resolveSupabaseArtistRow(supabase, idOrSlug);
    if (!artistRow) return null;

    const isOwner = Boolean(user?.id && artistRow.owner_id === user.id);
    let albumsQuery = supabase
      .from('albums')
      .select(ALBUM_SELECT_QUERY)
      .eq('artist_id', artistRow.id)
      .order('release_date', { ascending: false });

    if (!isOwner) {
      albumsQuery = albumsQuery.eq('is_published', true);
    }

    const [albumsRes, announcementsRes, followerCountRes, isFollowingRes] = await Promise.all([
      albumsQuery,
      supabase
        .from('announcements')
        .select('*')
        .eq('artist_id', artistRow.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('artist_id', artistRow.id),
      user?.id
        ? supabase
            .from('follows')
            .select('id')
            .eq('artist_id', artistRow.id)
            .eq('follower_id', user.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    const rawAlbumRows = albumsRes.data || [];
    const likeCounts = await fetchLikeCountsMap(
      supabase,
      rawAlbumRows.map((a: any) => a.id)
    );
    const albums = rawAlbumRows.map((r: any) => mapAlbumRow(r, likeCounts.get(r.id)));
    const announcements = (announcementsRes.data || []).map(mapAnnouncementRow);
    const followerCount = followerCountRes.count ?? 0;
    const isFollowing = Boolean(isFollowingRes.data);

    const artist = mapArtistRow(artistRow, {
      albumIds: albums.map((a) => a.id),
      followerCount,
    });

    return {
      artist,
      albums,
      announcements,
      followerCount,
      isFollowing,
    };
  },

  // ---------------------------------------------------------------------------
  // Genres
  // ---------------------------------------------------------------------------
  async listGenres(
    user?: AuthenticatedUser
  ): Promise<Array<GenreInfo & { albumCount: number }>> {
    if (!isSupabaseConfigured()) {
      const genres = store.getGenres();
      const albums = store.getAlbums({ includeUnpublished: false });
      return genres.map((g) => ({
        ...g,
        albumCount: albums.filter((a) => matchesGenreFilter(a, g.name)).length,
      }));
    }

    const supabase = getReadClient(user);
    if (!supabase) {
      const genres = store.getGenres();
      const albums = store.getAlbums({ includeUnpublished: false });
      return genres.map((g) => ({
        ...g,
        albumCount: albums.filter((a) => matchesGenreFilter(a, g.name)).length,
      }));
    }

    const [{ data: genreRows, error: gErr }, { albums }] = await Promise.all([
      supabase.from('genres').select('*').order('name', { ascending: true }),
      this.listAlbums({}, user),
    ]);

    if (gErr || !Array.isArray(genreRows) || genreRows.length === 0) {
      const fallbackGenres = store.getGenres();
      return fallbackGenres.map((g) => ({
        ...g,
        albumCount: albums.filter((a) => matchesGenreFilter(a, g.name)).length,
      }));
    }

    return genreRows.map((row: any) => {
      const info: GenreInfo = {
        id: row.id,
        name: row.name as Genre,
        slug: row.slug,
        description: row.description ?? '',
      };
      return {
        ...info,
        albumCount: albums.filter((a) => matchesGenreFilter(a, info.name)).length,
      };
    });
  },

  async getGenreDetail(
    slug: string,
    params: { sort?: string; limit?: number; offset?: number; mood?: string; query?: string },
    user?: AuthenticatedUser
  ): Promise<{ genre: GenreInfo; albums: Album[]; total: number; hasMore: boolean } | null> {
    const cleanSlug = slug.trim().toLowerCase();
    const genres = await this.listGenres(user);
    const matched = genres.find(
      (g) => g.slug.toLowerCase() === cleanSlug || toSlug(g.name) === cleanSlug
    );
    if (!matched) return null;

    const { albums, total, hasMore } = await this.listAlbums(
      {
        genre: matched.name,
        sort: params.sort,
        limit: params.limit,
        offset: params.offset,
        mood: params.mood,
        query: params.query,
      },
      user
    );

    const genre: GenreInfo = {
      id: matched.id,
      name: matched.name,
      slug: matched.slug,
      description: matched.description,
    };

    return {
      genre,
      albums,
      total,
      hasMore,
    };
  },

  // ---------------------------------------------------------------------------
  // Social: Follows, Likes, Comments, Listening History
  // ---------------------------------------------------------------------------
  async toggleFollow(
    user: AuthenticatedUser,
    artistIdOrSlug: string
  ): Promise<{ isFollowing: boolean; followerCount: number; artistId: string } | null> {
    if (!isSupabaseConfigured()) {
      const artist = store.getArtistById(artistIdOrSlug);
      if (!artist) return null;
      const result = store.toggleFollow(user.id, artist.id);
      return {
        ...result,
        artistId: artist.id,
      };
    }

    const supabase = getSupabaseForToken(user.accessToken);
    if (!supabase) throw new Error('Database client unavailable.');

    const artistRow = await resolveSupabaseArtistRow(supabase, artistIdOrSlug);
    if (!artistRow) return null;

    const { data: existing, error: lookupError } = await supabase
      .from('follows')
      .select('id')
      .eq('follower_id', user.id)
      .eq('artist_id', artistRow.id)
      .maybeSingle();

    if (lookupError) {
      throw new Error(lookupError.message || 'Failed to check follow state.');
    }

    let isFollowing: boolean;
    if (existing) {
      const { error: delError } = await supabase
        .from('follows')
        .delete()
        .eq('id', existing.id)
        .eq('follower_id', user.id);
      if (delError) throw new Error(delError.message || 'Failed to unfollow artist.');
      isFollowing = false;
    } else {
      const { error: insError } = await supabase
        .from('follows')
        .insert({ follower_id: user.id, artist_id: artistRow.id });
      if (insError) throw new Error(insError.message || 'Failed to follow artist.');
      isFollowing = true;
    }

    const { count } = await supabase
      .from('follows')
      .select('*', { count: 'exact', head: true })
      .eq('artist_id', artistRow.id);

    return {
      isFollowing,
      followerCount: count ?? 0,
      artistId: artistRow.id,
    };
  },

  async getFollowedArtists(
    user: AuthenticatedUser
  ): Promise<{ artistIds: string[]; artists: Artist[] }> {
    if (!isSupabaseConfigured()) {
      const artistIds = store.getFollowedArtistIds(user.id);
      const artists = artistIds
        .map((id) => store.getArtistById(id))
        .filter((a): a is Artist & { albums: Album[] } => Boolean(a))
        .map(({ albums: _albums, ...artist }) => artist);
      return { artistIds, artists };
    }

    const supabase = getSupabaseForToken(user.accessToken);
    if (!supabase) throw new Error('Database client unavailable.');

    const { data: followRows, error } = await supabase
      .from('follows')
      .select('artist_id, artist:artists(*)')
      .eq('follower_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message || 'Failed to fetch followed artists.');
    }

    const artistIds: string[] = [];
    const artists: Artist[] = [];
    for (const row of followRows || []) {
      if (row.artist_id) artistIds.push(row.artist_id);
      if (row.artist) {
        artists.push(mapArtistRow(row.artist));
      }
    }

    return { artistIds, artists };
  },

  async toggleLike(
    user: AuthenticatedUser,
    albumIdOrSlug: string
  ): Promise<{ isLiked: boolean; likeCount: number; albumId: string } | null> {
    if (!isSupabaseConfigured()) {
      const album = store.getAlbumById(albumIdOrSlug);
      if (!album) return null;
      const result = store.toggleLike(user.id, album.id);
      return {
        ...result,
        albumId: album.id,
      };
    }

    const supabase = getSupabaseForToken(user.accessToken);
    if (!supabase) throw new Error('Database client unavailable.');

    const albumRow = await resolveSupabaseAlbumRow(supabase, albumIdOrSlug);
    if (!albumRow) return null;

    const { data: existing, error: lookupError } = await supabase
      .from('likes')
      .select('id')
      .eq('user_id', user.id)
      .eq('album_id', albumRow.id)
      .maybeSingle();

    if (lookupError) {
      throw new Error(lookupError.message || 'Failed to check like state.');
    }

    let isLiked: boolean;
    if (existing) {
      const { error: delError } = await supabase
        .from('likes')
        .delete()
        .eq('id', existing.id)
        .eq('user_id', user.id);
      if (delError) throw new Error(delError.message || 'Failed to unlike album.');
      isLiked = false;
    } else {
      const { error: insError } = await supabase
        .from('likes')
        .insert({ user_id: user.id, album_id: albumRow.id });
      if (insError) throw new Error(insError.message || 'Failed to like album.');
      isLiked = true;
    }

    const { count } = await supabase
      .from('likes')
      .select('*', { count: 'exact', head: true })
      .eq('album_id', albumRow.id);

    return {
      isLiked,
      likeCount: count ?? 0,
      albumId: albumRow.id,
    };
  },

  async getLikedAlbums(
    user: AuthenticatedUser
  ): Promise<{ albumIds: string[]; albums: Album[] }> {
    if (!isSupabaseConfigured()) {
      const albumIds = store.getLikedAlbumIds(user.id);
      const albums = albumIds
        .map((id) => store.getAlbumById(id))
        .filter((a): a is Album => Boolean(a));
      return { albumIds, albums };
    }

    const supabase = getSupabaseForToken(user.accessToken);
    if (!supabase) throw new Error('Database client unavailable.');

    const { data: rows, error } = await supabase
      .from('likes')
      .select(`album_id, album:albums(${ALBUM_SELECT_QUERY})`)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message || 'Failed to fetch liked albums.');
    }

    const albumIds: string[] = [];
    const albums: Album[] = [];
    for (const row of rows || []) {
      if (row.album_id) albumIds.push(row.album_id);
      if (row.album) {
        albums.push(mapAlbumRow(row.album));
      }
    }

    return { albumIds, albums };
  },

  async getComments(
    albumIdOrSlug: string,
    user?: AuthenticatedUser
  ): Promise<Comment[] | null> {
    if (!isSupabaseConfigured()) {
      const album = store.getAlbumById(albumIdOrSlug);
      if (!album) return null;
      return store.getComments(album.id);
    }

    const supabase = getReadClient(user);
    if (!supabase) return null;

    const albumRow = await resolveSupabaseAlbumRow(supabase, albumIdOrSlug);
    if (!albumRow) return null;

    const { data: rows, error } = await supabase
      .from('comments')
      .select('*')
      .eq('album_id', albumRow.id)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message || 'Failed to retrieve comments.');
    }

    return enrichCommentsWithProfiles(rows || [], user);
  },

  async addComment(
    user: AuthenticatedUser,
    albumIdOrSlug: string,
    input: { content: string; rating?: number }
  ): Promise<Comment | null> {
    if (!isSupabaseConfigured()) {
      const album = store.getAlbumById(albumIdOrSlug);
      if (!album) return null;

      const emailHandle = user.email ? user.email.split('@')[0] : user.id.slice(0, 10);
      const cleanUsername = emailHandle.toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'listener';

      const comment: Comment = {
        id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        userId: user.id,
        albumId: album.id,
        username: cleanUsername,
        displayName: emailHandle || 'Needle Listener',
        content: input.content,
        rating: input.rating,
        createdAt: new Date().toISOString(),
      };
      return store.addComment(comment);
    }

    const supabase = getSupabaseForToken(user.accessToken);
    if (!supabase) throw new Error('Database client unavailable.');

    const albumRow = await resolveSupabaseAlbumRow(supabase, albumIdOrSlug);
    if (!albumRow) return null;

    const payload: Record<string, unknown> = {
      user_id: user.id,
      album_id: albumRow.id,
      content: input.content,
    };
    if (input.rating !== undefined) {
      payload.rating = input.rating;
    }

    const { data: inserted, error } = await supabase
      .from('comments')
      .insert(payload)
      .select('*')
      .single();

    if (error || !inserted) {
      throw new Error(error?.message || 'Failed to post comment.');
    }

    const enriched = await enrichCommentsWithProfiles([inserted], user);
    return enriched[0];
  },

  async deleteComment(
    user: AuthenticatedUser,
    albumIdOrSlug: string,
    commentId: string
  ): Promise<'deleted' | 'not_found' | 'forbidden'> {
    if (!isSupabaseConfigured()) {
      const album = store.getAlbumById(albumIdOrSlug);
      if (!album) return 'not_found';
      try {
        const deleted = store.deleteComment(album.id, commentId, user.id);
        return deleted ? 'deleted' : 'not_found';
      } catch (err: any) {
        if (err?.message === 'FORBIDDEN') {
          return 'forbidden';
        }
        throw err;
      }
    }

    const supabase = getSupabaseForToken(user.accessToken);
    if (!supabase) throw new Error('Database client unavailable.');

    const albumRow = await resolveSupabaseAlbumRow(supabase, albumIdOrSlug);
    if (!albumRow) return 'not_found';

    // Fetch first so we explicitly return 403 when another user owns the comment
    const { data: existing, error: fetchError } = await supabase
      .from('comments')
      .select('id, user_id, album_id')
      .eq('id', commentId)
      .eq('album_id', albumRow.id)
      .maybeSingle();

    if (fetchError) {
      throw new Error(fetchError.message || 'Failed to locate comment.');
    }

    if (!existing) {
      return 'not_found';
    }

    if (existing.user_id !== user.id) {
      return 'forbidden';
    }

    const { error: deleteError } = await supabase
      .from('comments')
      .delete()
      .eq('id', commentId)
      .eq('user_id', user.id);

    if (deleteError) {
      throw new Error(deleteError.message || 'Failed to delete comment.');
    }

    return 'deleted';
  },

  async getListeningHistory(user: AuthenticatedUser): Promise<ListeningHistoryEntry[]> {
    if (!isSupabaseConfigured()) {
      return store.getListeningHistory(user.id);
    }

    const supabase = getSupabaseForToken(user.accessToken);
    if (!supabase) throw new Error('Database client unavailable.');

    const { data: rows, error } = await supabase
      .from('listening_history')
      .select(`id, user_id, album_id, track_id, played_at, album:albums(${ALBUM_SELECT_QUERY})`)
      .eq('user_id', user.id)
      .order('played_at', { ascending: false })
      .limit(50);

    if (error) {
      throw new Error(error.message || 'Failed to retrieve listening history.');
    }

    return (rows || []).map((row: any) => ({
      id: row.id,
      userId: row.user_id,
      albumId: row.album_id,
      trackId: row.track_id ?? undefined,
      album: row.album ? mapAlbumRow(row.album) : undefined,
      playedAt: row.played_at,
    }));
  },

  async recordListeningHistory(
    user: AuthenticatedUser | undefined,
    albumIdOrSlug: string,
    trackId?: string
  ): Promise<{ recorded: boolean; notFound?: boolean }> {
    if (!isSupabaseConfigured()) {
      const album = store.getAlbumById(albumIdOrSlug);
      if (!album) return { recorded: false, notFound: true };
      const targetUserId = user?.id || DEFAULT_DEMO_USER_ID;
      store.addListeningHistory(targetUserId, album.id, trackId);
      return { recorded: true };
    }

    const readClient = getReadClient(user);
    if (!readClient) return { recorded: false };

    const albumRow = await resolveSupabaseAlbumRow(readClient, albumIdOrSlug);
    if (!albumRow) return { recorded: false, notFound: true };

    const validTrackId =
      trackId && isUuid(trackId) && Array.isArray(albumRow.tracks)
        ? albumRow.tracks.some((t: any) => t.id === trackId)
          ? trackId
          : null
        : null;

    if (user?.accessToken) {
      const userClient = getSupabaseForToken(user.accessToken);
      if (userClient) {
        const { error: histError } = await userClient.from('listening_history').insert({
          user_id: user.id,
          album_id: albumRow.id,
          track_id: validTrackId,
        });
        if (histError) {
          throw new Error(histError.message || 'Failed to record listening history.');
        }
      }
    }

    // Increment play counts cleanly via admin client if configured (non-fatal if absent)
    const admin = getSupabaseAdmin();
    if (admin) {
      const nextAlbumPlays = Number(albumRow.play_count ?? 0) + 1;
      await admin
        .from('albums')
        .update({ play_count: nextAlbumPlays })
        .eq('id', albumRow.id);

      if (validTrackId && Array.isArray(albumRow.tracks)) {
        const trackRow = albumRow.tracks.find((t: any) => t.id === validTrackId);
        if (trackRow) {
          await admin
            .from('tracks')
            .update({ play_count: Number(trackRow.play_count ?? 0) + 1 })
            .eq('id', validTrackId);
        }
      }
    }

    return { recorded: true };
  },
};
