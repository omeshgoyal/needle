/**
 * communityService.ts
 * Social, community, and engagement services for Needle.
 * Dual-mode: In-memory maps for offline/test mode, Supabase client when configured.
 */

import { randomUUID } from 'crypto';
import {
  getSupabaseAdmin,
  getSupabaseAnon,
  getSupabaseForToken,
  isSupabaseConfigured,
} from '../lib/supabase';
import { store } from '../data/store';
import {
  Conversation,
  DiscountCode,
  DownloadCode,
  ListeningParty,
  ListeningPartyMessage,
  ListeningPartyParticipant,
  ListeningPartyRole,
  ListeningPartyStatus,
  Message,
  Notification,
  NotificationPreferences,
  NotificationType,
  Playlist,
  PlaylistTrack,
  PrivateStreamLink,
  Report,
  Review,
  Subscription,
  SubscriptionTier,
} from '../types';

// ---------------------------------------------------------------------------
// Offline In-Memory Stores
// ---------------------------------------------------------------------------
export const offlinePlaylists = new Map<string, Playlist>();
export const offlineNotifications = new Map<string, Notification[]>(); // userId -> notifications
export const offlineNotificationPrefs = new Map<string, NotificationPreferences>();
export const offlineReviews = new Map<string, Review[]>(); // albumId -> reviews
export const offlineConversations = new Map<string, Conversation>();
export const offlineMessages = new Map<string, Message[]>(); // conversationId -> messages
export const offlineDownloadCodes = new Map<string, DownloadCode>();
export const offlinePrivateStreams = new Map<string, PrivateStreamLink>();
export const offlineParties = new Map<string, ListeningParty>();
export const offlinePartyParticipants = new Map<string, ListeningPartyParticipant[]>(); // partyId -> participants
export const offlinePartyMessages = new Map<string, ListeningPartyMessage[]>(); // partyId -> messages
export const offlineTiers = new Map<string, SubscriptionTier>();
export const offlineSubscriptions = new Map<string, Subscription>();
export const offlineReports = new Map<string, Report>();

export function resetCommunityState(): void {
  offlinePlaylists.clear();
  offlineNotifications.clear();
  offlineNotificationPrefs.clear();
  offlineReviews.clear();
  offlineConversations.clear();
  offlineMessages.clear();
  offlineDownloadCodes.clear();
  offlinePrivateStreams.clear();
  offlineParties.clear();
  offlinePartyParticipants.clear();
  offlinePartyMessages.clear();
  offlineTiers.clear();
  offlineSubscriptions.clear();
  offlineReports.clear();
}

function now(): string {
  return new Date().toISOString();
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export async function createNotification(
  userId: string,
  type: string,
  payload: {
    title: string;
    body: string;
    linkUrl?: string;
    actorId?: string;
    entityType?: string;
    entityId?: string;
    metadata?: Record<string, unknown>;
  },
  accessToken?: string
): Promise<Notification> {
  const notification: Notification = {
    id: `notif-${randomUUID()}`,
    userId,
    actorId: payload.actorId || null,
    type: (type as NotificationType) || 'system',
    title: payload.title,
    body: payload.body,
    linkUrl: payload.linkUrl,
    entityType: payload.entityType,
    entityId: payload.entityId,
    isRead: false,
    metadata: payload.metadata || {},
    createdAt: now(),
  };

  if (!isSupabaseConfigured()) {
    const list = offlineNotifications.get(userId) || [];
    list.unshift(notification);
    offlineNotifications.set(userId, list);
    return notification;
  }

  const supabase = getSupabaseAdmin() || (accessToken ? getSupabaseForToken(accessToken) : null);
  if (supabase) {
    await supabase.from('notifications').insert({
      id: notification.id,
      user_id: userId,
      actor_id: payload.actorId || null,
      type: notification.type,
      title: notification.title,
      body: notification.body,
      link_url: notification.linkUrl || null,
      entity_type: notification.entityType || null,
      entity_id: notification.entityId || null,
      is_read: false,
      metadata: notification.metadata,
    });
  }

  return notification;
}

export async function getNotifications(
  userId: string,
  options: { limit?: number; offset?: number; unreadOnly?: boolean } = {},
  accessToken?: string
): Promise<{ data: Notification[]; total: number; unreadCount: number }> {
  const limit = options.limit ?? 20;
  const offset = options.offset ?? 0;

  if (!isSupabaseConfigured()) {
    const all = offlineNotifications.get(userId) || [];
    const filtered = options.unreadOnly ? all.filter((n) => !n.isRead) : all;
    const unreadCount = all.filter((n) => !n.isRead).length;
    return {
      data: filtered.slice(offset, offset + limit),
      total: filtered.length,
      unreadCount,
    };
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) {
    return { data: [], total: 0, unreadCount: 0 };
  }

  let query = supabase
    .from('notifications')
    .select('*', { count: 'exact' })
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (options.unreadOnly) {
    query = query.eq('is_read', false);
  }

  const [{ data, count }, { count: unreadCount }] = await Promise.all([
    query,
    supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false),
  ]);

  const mapped: Notification[] = (data || []).map((row: any) => ({
    id: row.id,
    userId: row.user_id,
    actorId: row.actor_id,
    type: row.type,
    title: row.title,
    body: row.body,
    linkUrl: row.link_url,
    entityType: row.entity_type,
    entityId: row.entity_id,
    isRead: Boolean(row.is_read),
    readAt: row.read_at,
    metadata: row.metadata || {},
    createdAt: row.created_at,
  }));

  return {
    data: mapped,
    total: count ?? 0,
    unreadCount: unreadCount ?? 0,
  };
}

export async function markNotificationRead(
  notificationId: string,
  userId: string,
  accessToken?: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const list = offlineNotifications.get(userId) || [];
    const item = list.find((n) => n.id === notificationId);
    if (item) {
      item.isRead = true;
      item.readAt = now();
    }
    return;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from('notifications')
      .update({ is_read: true, read_at: now() })
      .eq('id', notificationId)
      .eq('user_id', userId);
  }
}

export async function markAllNotificationsRead(
  userId: string,
  accessToken?: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const list = offlineNotifications.get(userId) || [];
    for (const item of list) {
      item.isRead = true;
      item.readAt = now();
    }
    return;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from('notifications')
      .update({ is_read: true, read_at: now() })
      .eq('user_id', userId)
      .eq('is_read', false);
  }
}

export async function deleteNotification(
  notificationId: string,
  userId: string,
  accessToken?: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const list = offlineNotifications.get(userId) || [];
    offlineNotifications.set(
      userId,
      list.filter((n) => n.id !== notificationId)
    );
    return;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from('notifications')
      .delete()
      .eq('id', notificationId)
      .eq('user_id', userId);
  }
}

export async function getNotificationPreferences(
  userId: string,
  accessToken?: string
): Promise<NotificationPreferences> {
  const defaultPrefs: NotificationPreferences = {
    userId,
    newReleases: true,
    artistAnnouncements: true,
    orderUpdates: true,
    directMessages: true,
    listeningParties: true,
    subscriptionUpdates: true,
    moderationAlerts: true,
    emailDigest: 'daily',
    updatedAt: now(),
  };

  if (!isSupabaseConfigured()) {
    return offlineNotificationPrefs.get(userId) || defaultPrefs;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) return defaultPrefs;

  const { data } = await supabase
    .from('notification_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (!data) return defaultPrefs;

  return {
    userId: data.user_id,
    newReleases: data.new_releases ?? true,
    artistAnnouncements: data.artist_announcements ?? true,
    orderUpdates: data.order_updates ?? true,
    directMessages: data.direct_messages ?? true,
    listeningParties: data.listening_parties ?? true,
    subscriptionUpdates: data.subscription_updates ?? true,
    moderationAlerts: data.moderation_alerts ?? true,
    emailDigest: data.email_digest || 'daily',
    updatedAt: data.updated_at || now(),
  };
}

export async function updateNotificationPreferences(
  userId: string,
  prefs: Partial<NotificationPreferences>,
  accessToken?: string
): Promise<NotificationPreferences> {
  const current = await getNotificationPreferences(userId, accessToken);
  const updated: NotificationPreferences = {
    ...current,
    ...prefs,
    userId,
    updatedAt: now(),
  };

  if (!isSupabaseConfigured()) {
    offlineNotificationPrefs.set(userId, updated);
    return updated;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (supabase) {
    await supabase.from('notification_preferences').upsert({
      user_id: userId,
      new_releases: updated.newReleases,
      artist_announcements: updated.artistAnnouncements,
      order_updates: updated.orderUpdates,
      direct_messages: updated.directMessages,
      listening_parties: updated.listeningParties,
      subscription_updates: updated.subscriptionUpdates,
      moderation_alerts: updated.moderationAlerts,
      email_digest: updated.emailDigest,
      updated_at: updated.updatedAt,
    });
  }

  return updated;
}

// ---------------------------------------------------------------------------
// Playlists
// ---------------------------------------------------------------------------

export async function getPlaylists(
  userId: string,
  accessToken?: string
): Promise<Playlist[]> {
  if (!isSupabaseConfigured()) {
    return Array.from(offlinePlaylists.values()).filter((p) => p.userId === userId);
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAnon();
  if (!supabase) return [];

  const { data } = await supabase
    .from('playlists')
    .select('*, playlist_tracks(*, track:tracks(*))')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  return (data || []).map(mapPlaylistRow);
}

export async function getPublicPlaylists(targetUserId: string): Promise<Playlist[]> {
  if (!isSupabaseConfigured()) {
    return Array.from(offlinePlaylists.values()).filter(
      (p) => p.userId === targetUserId && p.isPublic
    );
  }

  const supabase = getSupabaseAnon();
  if (!supabase) return [];

  const { data } = await supabase
    .from('playlists')
    .select('*, playlist_tracks(*, track:tracks(*))')
    .eq('user_id', targetUserId)
    .eq('is_public', true)
    .order('created_at', { ascending: false });

  return (data || []).map(mapPlaylistRow);
}

export async function getPlaylist(
  id: string,
  requesterId?: string,
  accessToken?: string
): Promise<Playlist | null> {
  if (!isSupabaseConfigured()) {
    const playlist = offlinePlaylists.get(id);
    if (!playlist) return null;
    if (!playlist.isPublic && playlist.userId !== requesterId) return null;
    return playlist;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAnon();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('playlists')
    .select('*, playlist_tracks(*, track:tracks(*), album:albums(*))')
    .eq('id', id)
    .maybeSingle();

  if (error || !data) return null;
  const pl = mapPlaylistRow(data);
  if (!pl.isPublic && pl.userId !== requesterId) return null;
  return pl;
}

export async function createPlaylist(
  userId: string,
  data: { title: string; description?: string; isPublic?: boolean; coverUrl?: string },
  accessToken?: string
): Promise<Playlist> {
  const timestamp = now();
  const playlist: Playlist = {
    id: `pl-${randomUUID()}`,
    userId,
    title: data.title.trim(),
    description: data.description ? data.description.trim() : '',
    isPublic: data.isPublic !== undefined ? data.isPublic : true,
    coverUrl: data.coverUrl,
    tracks: [],
    trackCount: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  if (!isSupabaseConfigured()) {
    offlinePlaylists.set(playlist.id, playlist);
    return playlist;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) return playlist;

  const { data: created, error } = await supabase
    .from('playlists')
    .insert({
      user_id: userId,
      name: playlist.title,
      description: playlist.description,
      is_public: playlist.isPublic,
      cover_url: playlist.coverUrl || null,
    })
    .select('*')
    .single();

  if (error || !created) {
    throw new Error(error?.message || 'Failed to create playlist.');
  }

  return mapPlaylistRow(created);
}

export async function updatePlaylist(
  id: string,
  userId: string,
  updates: { title?: string; description?: string; isPublic?: boolean; coverUrl?: string },
  accessToken?: string
): Promise<Playlist> {
  const timestamp = now();

  if (!isSupabaseConfigured()) {
    const pl = offlinePlaylists.get(id);
    if (!pl) throw new Error('Playlist not found.');
    if (pl.userId !== userId) throw new Error('Not authorized.');

    if (updates.title) pl.title = updates.title.trim();
    if (updates.description !== undefined) pl.description = updates.description.trim();
    if (updates.isPublic !== undefined) pl.isPublic = updates.isPublic;
    if (updates.coverUrl !== undefined) pl.coverUrl = updates.coverUrl;
    pl.updatedAt = timestamp;
    offlinePlaylists.set(id, pl);
    return pl;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) throw new Error('Database client unavailable.');

  const patch: Record<string, unknown> = { updated_at: timestamp };
  if (updates.title) patch.name = updates.title.trim();
  if (updates.description !== undefined) patch.description = updates.description.trim();
  if (updates.isPublic !== undefined) patch.is_public = updates.isPublic;
  if (updates.coverUrl !== undefined) patch.cover_url = updates.coverUrl;

  const { data, error } = await supabase
    .from('playlists')
    .update(patch)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error || !data) throw new Error(error?.message || 'Failed to update playlist.');
  return mapPlaylistRow(data);
}

export async function deletePlaylist(
  id: string,
  userId: string,
  accessToken?: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const pl = offlinePlaylists.get(id);
    if (pl && pl.userId === userId) {
      offlinePlaylists.delete(id);
    }
    return;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (supabase) {
    await supabase.from('playlists').delete().eq('id', id).eq('user_id', userId);
  }
}

export async function addTrackToPlaylist(
  playlistId: string,
  userId: string,
  trackId: string,
  albumId?: string,
  accessToken?: string
): Promise<PlaylistTrack> {
  const timestamp = now();

  if (!isSupabaseConfigured()) {
    const pl = offlinePlaylists.get(playlistId);
    if (!pl) throw new Error('Playlist not found.');
    if (pl.userId !== userId) throw new Error('Not authorized.');

    const tracks = pl.tracks || [];
    const pt: PlaylistTrack = {
      id: `pt-${randomUUID()}`,
      playlistId,
      trackId,
      albumId,
      position: tracks.length + 1,
      addedBy: userId,
      addedAt: timestamp,
    };
    tracks.push(pt);
    pl.tracks = tracks;
    pl.trackCount = tracks.length;
    pl.updatedAt = timestamp;
    offlinePlaylists.set(playlistId, pl);
    return pt;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) throw new Error('Database client unavailable.');

  // Get current max position
  const { count } = await supabase
    .from('playlist_tracks')
    .select('*', { count: 'exact', head: true })
    .eq('playlist_id', playlistId);

  const position = (count ?? 0) + 1;

  const { data, error } = await supabase
    .from('playlist_tracks')
    .insert({
      playlist_id: playlistId,
      track_id: trackId,
      album_id: albumId || null,
      position,
    })
    .select('*')
    .single();

  if (error || !data) throw new Error(error?.message || 'Failed to add track to playlist.');

  return {
    id: data.id,
    playlistId: data.playlist_id,
    trackId: data.track_id,
    albumId: data.album_id,
    position: data.position,
    addedAt: data.created_at,
  };
}

export async function removeTrackFromPlaylist(
  playlistId: string,
  userId: string,
  trackId: string,
  accessToken?: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const pl = offlinePlaylists.get(playlistId);
    if (!pl) return;
    if (pl.userId !== userId) throw new Error('Not authorized.');

    pl.tracks = (pl.tracks || []).filter((t) => t.trackId !== trackId && t.id !== trackId);
    pl.trackCount = pl.tracks.length;
    pl.updatedAt = now();
    offlinePlaylists.set(playlistId, pl);
    return;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from('playlist_tracks')
      .delete()
      .eq('playlist_id', playlistId)
      .or(`track_id.eq.${trackId},id.eq.${trackId}`);
  }
}

export async function reorderPlaylistTracks(
  playlistId: string,
  userId: string,
  orderedTrackIds: string[],
  accessToken?: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const pl = offlinePlaylists.get(playlistId);
    if (!pl || pl.userId !== userId) return;

    const trackMap = new Map((pl.tracks || []).map((t) => [t.id, t]));
    const reordered: PlaylistTrack[] = [];
    orderedTrackIds.forEach((id, idx) => {
      const t = trackMap.get(id);
      if (t) {
        reordered.push({ ...t, position: idx + 1 });
      }
    });
    pl.tracks = reordered;
    pl.updatedAt = now();
    offlinePlaylists.set(playlistId, pl);
    return;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (supabase) {
    for (let i = 0; i < orderedTrackIds.length; i++) {
      await supabase
        .from('playlist_tracks')
        .update({ position: i + 1 })
        .eq('playlist_id', playlistId)
        .eq('id', orderedTrackIds[i]);
    }
  }
}

function mapPlaylistRow(row: any): Playlist {
  const tracks: PlaylistTrack[] = Array.isArray(row.playlist_tracks)
    ? row.playlist_tracks
        .sort((a: any, b: any) => (a.position ?? 0) - (b.position ?? 0))
        .map((t: any) => ({
          id: t.id,
          playlistId: t.playlist_id,
          trackId: t.track_id,
          albumId: t.album_id,
          position: t.position ?? 0,
          addedAt: t.created_at,
          track: t.track,
          album: t.album,
        }))
    : [];

  return {
    id: row.id,
    userId: row.user_id,
    title: row.name || row.title || 'Untitled Playlist',
    slug: row.slug,
    description: row.description || '',
    coverUrl: row.cover_url,
    isPublic: Boolean(row.is_public),
    trackCount: tracks.length || row.track_count || 0,
    tracks,
    createdAt: row.created_at,
    updatedAt: row.updated_at || row.created_at,
  };
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

export async function getReviewsForAlbum(
  albumId: string,
  options: { limit?: number; offset?: number } = {}
): Promise<{ data: Review[]; total: number; averageRating: number }> {
  const limit = options.limit ?? 20;
  const offset = options.offset ?? 0;

  if (!isSupabaseConfigured()) {
    const all = offlineReviews.get(albumId) || [];
    const total = all.length;
    const avg = total > 0 ? all.reduce((sum, r) => sum + r.rating, 0) / total : 0;
    return {
      data: all.slice(offset, offset + limit),
      total,
      averageRating: Number(avg.toFixed(1)),
    };
  }

  const supabase = getSupabaseAnon();
  if (!supabase) return { data: [], total: 0, averageRating: 0 };

  const { data, count, error } = await supabase
    .from('reviews')
    .select('*, profile:profiles(username, display_name, avatar_url)', { count: 'exact' })
    .eq('album_id', albumId)
    .eq('is_moderated_hidden', false)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error || !data) return { data: [], total: 0, averageRating: 0 };

  const mapped: Review[] = data.map((r: any) => ({
    id: r.id,
    userId: r.user_id,
    albumId: r.album_id,
    username: r.profile?.username,
    displayName: r.profile?.display_name,
    avatarUrl: r.profile?.avatar_url,
    title: r.title || '',
    body: r.body || '',
    rating: r.rating,
    verifiedPurchase: Boolean(r.verified_purchase),
    isEdited: Boolean(r.is_edited),
    isModeratedHidden: Boolean(r.is_moderated_hidden),
    createdAt: r.created_at,
    updatedAt: r.updated_at || r.created_at,
  }));

  const total = count ?? mapped.length;
  const avg = mapped.length > 0 ? mapped.reduce((sum, r) => sum + r.rating, 0) / mapped.length : 0;

  return {
    data: mapped,
    total,
    averageRating: Number(avg.toFixed(1)),
  };
}

export async function createReview(
  userId: string,
  albumId: string,
  data: { rating: number; title?: string; body?: string },
  accessToken?: string
): Promise<Review> {
  const rating = Math.min(Math.max(Math.round(data.rating), 1), 5);
  const timestamp = now();

  if (!isSupabaseConfigured()) {
    const list = offlineReviews.get(albumId) || [];
    const existing = list.find((r) => r.userId === userId);
    if (existing) {
      throw new Error('You have already reviewed this album.');
    }

    const review: Review = {
      id: `rev-${randomUUID()}`,
      userId,
      albumId,
      title: data.title ? data.title.trim() : '',
      body: data.body ? data.body.trim() : '',
      rating,
      verifiedPurchase: true,
      isEdited: false,
      isModeratedHidden: false,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    list.unshift(review);
    offlineReviews.set(albumId, list);
    return review;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) throw new Error('Database client unavailable.');

  const { data: created, error } = await supabase
    .from('reviews')
    .insert({
      user_id: userId,
      album_id: albumId,
      rating,
      title: data.title ? data.title.trim() : null,
      body: data.body ? data.body.trim() : null,
    })
    .select('*, profile:profiles(username, display_name, avatar_url)')
    .single();

  if (error || !created) {
    if (error?.code === '23505') {
      throw new Error('You have already reviewed this album.');
    }
    throw new Error(error?.message || 'Failed to submit review.');
  }

  return {
    id: created.id,
    userId: created.user_id,
    albumId: created.album_id,
    username: created.profile?.username,
    displayName: created.profile?.display_name,
    avatarUrl: created.profile?.avatar_url,
    title: created.title || '',
    body: created.body || '',
    rating: created.rating,
    verifiedPurchase: Boolean(created.verified_purchase),
    isEdited: false,
    isModeratedHidden: false,
    createdAt: created.created_at,
    updatedAt: created.updated_at,
  };
}

export async function updateReview(
  reviewId: string,
  userId: string,
  data: { rating?: number; title?: string; body?: string },
  accessToken?: string
): Promise<Review> {
  const timestamp = now();

  if (!isSupabaseConfigured()) {
    for (const [albumId, list] of offlineReviews.entries()) {
      const review = list.find((r) => r.id === reviewId);
      if (review) {
        if (review.userId !== userId) throw new Error('Not authorized to edit this review.');
        if (data.rating !== undefined) {
          review.rating = Math.min(Math.max(Math.round(data.rating), 1), 5);
        }
        if (data.title !== undefined) review.title = data.title.trim();
        if (data.body !== undefined) review.body = data.body.trim();
        review.isEdited = true;
        review.updatedAt = timestamp;
        return review;
      }
    }
    throw new Error('Review not found.');
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) throw new Error('Database client unavailable.');

  const patch: Record<string, unknown> = { is_edited: true, updated_at: timestamp };
  if (data.rating !== undefined) patch.rating = Math.min(Math.max(Math.round(data.rating), 1), 5);
  if (data.title !== undefined) patch.title = data.title.trim();
  if (data.body !== undefined) patch.body = data.body.trim();

  const { data: updated, error } = await supabase
    .from('reviews')
    .update(patch)
    .eq('id', reviewId)
    .eq('user_id', userId)
    .select('*, profile:profiles(username, display_name, avatar_url)')
    .single();

  if (error || !updated) throw new Error(error?.message || 'Failed to update review.');

  return {
    id: updated.id,
    userId: updated.user_id,
    albumId: updated.album_id,
    username: updated.profile?.username,
    displayName: updated.profile?.display_name,
    avatarUrl: updated.profile?.avatar_url,
    title: updated.title || '',
    body: updated.body || '',
    rating: updated.rating,
    verifiedPurchase: Boolean(updated.verified_purchase),
    isEdited: true,
    isModeratedHidden: false,
    createdAt: updated.created_at,
    updatedAt: updated.updated_at,
  };
}

export async function deleteReview(
  reviewId: string,
  userId: string,
  isAdmin = false,
  accessToken?: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    for (const [albumId, list] of offlineReviews.entries()) {
      const idx = list.findIndex((r) => r.id === reviewId);
      if (idx >= 0) {
        if (!isAdmin && list[idx].userId !== userId) {
          throw new Error('Not authorized to delete this review.');
        }
        list.splice(idx, 1);
        return;
      }
    }
    return;
  }

  const supabase = isAdmin
    ? getSupabaseAdmin()
    : accessToken
    ? getSupabaseForToken(accessToken)
    : null;

  if (supabase) {
    let query = supabase.from('reviews').delete().eq('id', reviewId);
    if (!isAdmin) {
      query = query.eq('user_id', userId);
    }
    await query;
  }
}

// ---------------------------------------------------------------------------
// Personalized Feed
// ---------------------------------------------------------------------------

export async function getUserFeed(
  userId: string,
  options: { limit?: number; offset?: number } = {},
  accessToken?: string
): Promise<{ items: any[]; total: number }> {
  const limit = options.limit ?? 20;
  const offset = options.offset ?? 0;

  if (!isSupabaseConfigured()) {
    // Generate feed items from followed artists in store
    const follows = store.getFollowedArtistIds(userId);
    const albums = store.getAlbums();
    const relevantAlbums = albums.filter((a) => follows.includes(a.artistId));
    const items = relevantAlbums.slice(offset, offset + limit).map((album) => ({
      type: 'new_release',
      id: `feed-${album.id}`,
      albumId: album.id,
      title: album.title,
      artistName: album.artistName,
      coverUrl: album.coverUrl,
      releaseDate: album.releaseDate,
      price: album.price,
      timestamp: album.releaseDate,
    }));

    return { items, total: relevantAlbums.length };
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAnon();
  if (!supabase) return { items: [], total: 0 };

  // 1. Get followed artist IDs
  const { data: follows } = await supabase
    .from('follows')
    .select('artist_id')
    .eq('user_id', userId);

  const artistIds = (follows || []).map((f: any) => f.artist_id);
  if (artistIds.length === 0) {
    return { items: [], total: 0 };
  }

  // 2. Fetch new releases from followed artists
  const { data: albums, count } = await supabase
    .from('albums')
    .select('*, artist:artists(id, name, slug)', { count: 'exact' })
    .in('artist_id', artistIds)
    .eq('is_published', true)
    .order('release_date', { ascending: false })
    .range(offset, offset + limit - 1);

  const items = (albums || []).map((album: any) => ({
    type: 'new_release',
    id: `feed-${album.id}`,
    albumId: album.id,
    title: album.title,
    artistName: album.artist?.name || 'Independent Artist',
    coverUrl: album.cover_url,
    releaseDate: album.release_date,
    price: album.price,
    timestamp: album.release_date,
  }));

  return { items, total: count ?? items.length };
}

// ---------------------------------------------------------------------------
// Direct Messaging
// ---------------------------------------------------------------------------

export async function getConversations(
  userId: string,
  accessToken?: string
): Promise<Conversation[]> {
  if (!isSupabaseConfigured()) {
    return Array.from(offlineConversations.values()).filter(
      (c) => c.participantAId === userId || c.participantBId === userId
    );
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) return [];

  const { data } = await supabase
    .from('conversations')
    .select('*')
    .or(`participant_a_id.eq.${userId},participant_b_id.eq.${userId}`)
    .order('last_message_at', { ascending: false });

  return (data || []).map((row: any) => ({
    id: row.id,
    artistId: row.artist_id,
    participantAId: row.participant_a_id,
    participantBId: row.participant_b_id,
    subject: row.subject || 'Direct Message',
    lastMessageAt: row.last_message_at || row.created_at,
    lastMessagePreview: row.last_message_preview || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function createConversation(
  userId: string,
  participantId: string,
  subject = 'Direct Message',
  accessToken?: string
): Promise<Conversation> {
  const timestamp = now();
  const convId = `conv-${randomUUID()}`;

  const conversation: Conversation = {
    id: convId,
    participantAId: userId,
    participantBId: participantId,
    subject: subject.trim(),
    lastMessageAt: timestamp,
    lastMessagePreview: '',
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  if (!isSupabaseConfigured()) {
    offlineConversations.set(convId, conversation);
    return conversation;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) return conversation;

  const { data, error } = await supabase
    .from('conversations')
    .insert({
      id: convId,
      participant_a_id: userId,
      participant_b_id: participantId,
      subject: conversation.subject,
    })
    .select('*')
    .single();

  if (error || !data) throw new Error(error?.message || 'Failed to create conversation.');

  return {
    id: data.id,
    artistId: data.artist_id,
    participantAId: data.participant_a_id,
    participantBId: data.participant_b_id,
    subject: data.subject,
    lastMessageAt: data.last_message_at || data.created_at,
    lastMessagePreview: data.last_message_preview || '',
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

export async function getConversationMessages(
  conversationId: string,
  userId: string,
  options: { limit?: number; offset?: number } = {},
  accessToken?: string
): Promise<Message[]> {
  const limit = options.limit ?? 50;
  const offset = options.offset ?? 0;

  if (!isSupabaseConfigured()) {
    const list = offlineMessages.get(conversationId) || [];
    return list.slice(offset, offset + limit);
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) return [];

  const { data } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .eq('is_moderated_hidden', false)
    .order('created_at', { ascending: true })
    .range(offset, offset + limit - 1);

  return (data || []).map((m: any) => ({
    id: m.id,
    conversationId: m.conversation_id,
    senderId: m.sender_id,
    body: m.body,
    isRead: Boolean(m.is_read),
    readAt: m.read_at,
    isModeratedHidden: Boolean(m.is_moderated_hidden),
    createdAt: m.created_at,
  }));
}

export async function sendMessage(
  conversationId: string,
  senderId: string,
  body: string,
  accessToken?: string
): Promise<Message> {
  const timestamp = now();
  const cleanBody = body.trim();
  const message: Message = {
    id: `msg-${randomUUID()}`,
    conversationId,
    senderId,
    body: cleanBody,
    isRead: false,
    isModeratedHidden: false,
    createdAt: timestamp,
  };

  if (!isSupabaseConfigured()) {
    const list = offlineMessages.get(conversationId) || [];
    list.push(message);
    offlineMessages.set(conversationId, list);

    const conv = offlineConversations.get(conversationId);
    if (conv) {
      conv.lastMessageAt = timestamp;
      conv.lastMessagePreview = cleanBody.slice(0, 80);
      conv.updatedAt = timestamp;
    }
    return message;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) return message;

  const { data, error } = await supabase
    .from('messages')
    .insert({
      id: message.id,
      conversation_id: conversationId,
      sender_id: senderId,
      body: cleanBody,
    })
    .select('*')
    .single();

  if (error || !data) throw new Error(error?.message || 'Failed to send message.');

  // Update conversation
  await supabase
    .from('conversations')
    .update({
      last_message_at: timestamp,
      last_message_preview: cleanBody.slice(0, 80),
      updated_at: timestamp,
    })
    .eq('id', conversationId);

  return {
    id: data.id,
    conversationId: data.conversation_id,
    senderId: data.sender_id,
    body: data.body,
    isRead: false,
    isModeratedHidden: false,
    createdAt: data.created_at,
  };
}

export async function softDeleteMessage(
  messageId: string,
  userId: string,
  accessToken?: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    for (const [convId, list] of offlineMessages.entries()) {
      const idx = list.findIndex((m) => m.id === messageId && m.senderId === userId);
      if (idx >= 0) {
        list.splice(idx, 1);
        return;
      }
    }
    return;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (supabase) {
    await supabase.from('messages').delete().eq('id', messageId).eq('sender_id', userId);
  }
}

// ---------------------------------------------------------------------------
// Download Codes
// ---------------------------------------------------------------------------

export async function createDownloadCode(
  artistUserId: string,
  data: { albumId: string; batchName?: string; expiresAt?: string; code?: string },
  accessToken?: string
): Promise<DownloadCode> {
  const codeStr = (data.code || randomUUID().slice(0, 8)).toUpperCase();
  const timestamp = now();

  const codeObj: DownloadCode = {
    id: `dl-${randomUUID()}`,
    artistId: `artist-${artistUserId}`,
    albumId: data.albumId,
    code: codeStr,
    batchName: data.batchName,
    isRedeemed: false,
    expiresAt: data.expiresAt,
    createdAt: timestamp,
  };

  if (!isSupabaseConfigured()) {
    offlineDownloadCodes.set(codeStr, codeObj);
    return codeObj;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) return codeObj;

  const { data: created, error } = await supabase
    .from('download_codes')
    .insert({
      album_id: data.albumId,
      code: codeStr,
      batch_name: data.batchName || null,
      expires_at: data.expiresAt || null,
    })
    .select('*')
    .single();

  if (error || !created) throw new Error(error?.message || 'Failed to create download code.');

  return {
    id: created.id,
    artistId: created.artist_id,
    albumId: created.album_id,
    code: created.code,
    batchName: created.batch_name,
    isRedeemed: Boolean(created.is_redeemed),
    expiresAt: created.expires_at,
    createdAt: created.created_at,
  };
}

export async function getDownloadCodes(
  artistUserId: string,
  albumId?: string,
  accessToken?: string
): Promise<DownloadCode[]> {
  if (!isSupabaseConfigured()) {
    return Array.from(offlineDownloadCodes.values()).filter(
      (c) => !albumId || c.albumId === albumId
    );
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) return [];

  let query = supabase.from('download_codes').select('*');
  if (albumId) query = query.eq('album_id', albumId);

  const { data } = await query.order('created_at', { ascending: false });
  return (data || []).map((c: any) => ({
    id: c.id,
    artistId: c.artist_id,
    albumId: c.album_id,
    code: c.code,
    batchName: c.batch_name,
    isRedeemed: Boolean(c.is_redeemed),
    redeemedBy: c.redeemed_by,
    redeemedAt: c.redeemed_at,
    expiresAt: c.expires_at,
    createdAt: c.created_at,
  }));
}

export async function redeemDownloadCode(
  userId: string,
  code: string,
  accessToken?: string
): Promise<{ success: boolean; albumId: string; message: string }> {
  const normCode = code.trim().toUpperCase();

  if (!isSupabaseConfigured()) {
    const dc = offlineDownloadCodes.get(normCode);
    if (!dc) throw new Error('Invalid download code.');
    if (dc.isRedeemed) throw new Error('This download code has already been redeemed.');
    if (dc.expiresAt && new Date(dc.expiresAt) < new Date()) {
      throw new Error('This download code has expired.');
    }

    dc.isRedeemed = true;
    dc.redeemedBy = userId;
    dc.redeemedAt = now();

    // Add to collection
    const album = store.getAlbumById(dc.albumId);
    if (album) {
      store.addToCollection({
        albumId: album.id,
        userId,
        format: 'digital',
        pricePaid: 0,
      });
    }

    return {
      success: true,
      albumId: dc.albumId,
      message: 'Download code redeemed successfully. Album added to your collection.',
    };
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) throw new Error('Database client unavailable.');

  const { data, error } = await supabase.rpc('redeem_download_code', {
    p_code: normCode,
    p_user_id: userId,
  });

  if (error) throw new Error(error.message || 'Failed to redeem download code.');
  if (!data?.success) throw new Error(data?.error || 'Invalid or already redeemed download code.');

  return {
    success: true,
    albumId: data.album_id,
    message: 'Download code redeemed successfully. Album added to your collection.',
  };
}

// ---------------------------------------------------------------------------
// Private Streaming Links
// ---------------------------------------------------------------------------

export async function createPrivateStream(
  artistUserId: string,
  data: { albumId: string; label?: string; maxPlays?: number; expiresAt?: string },
  accessToken?: string
): Promise<PrivateStreamLink> {
  const token = randomUUID();
  const timestamp = now();

  const link: PrivateStreamLink = {
    id: `psl-${randomUUID()}`,
    artistId: `artist-${artistUserId}`,
    albumId: data.albumId,
    createdBy: artistUserId,
    token,
    label: data.label || 'Private Stream Link',
    maxPlays: data.maxPlays || null,
    playCount: 0,
    expiresAt: data.expiresAt || null,
    isRevoked: false,
    createdAt: timestamp,
  };

  if (!isSupabaseConfigured()) {
    offlinePrivateStreams.set(token, link);
    return link;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) return link;

  const { data: created, error } = await supabase
    .from('private_stream_links')
    .insert({
      album_id: data.albumId,
      label: link.label,
      token,
      max_plays: data.maxPlays || null,
      expires_at: data.expiresAt || null,
    })
    .select('*')
    .single();

  if (error || !created) throw new Error(error?.message || 'Failed to create private stream link.');

  return {
    id: created.id,
    artistId: created.artist_id,
    albumId: created.album_id,
    createdBy: created.created_by,
    token: created.token,
    label: created.label,
    maxPlays: created.max_plays,
    playCount: created.play_count || 0,
    expiresAt: created.expires_at,
    isRevoked: Boolean(created.is_revoked),
    createdAt: created.created_at,
  };
}

export async function getPrivateStreams(
  artistUserId: string,
  accessToken?: string
): Promise<PrivateStreamLink[]> {
  if (!isSupabaseConfigured()) {
    return Array.from(offlinePrivateStreams.values()).filter(
      (s) => s.createdBy === artistUserId
    );
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) return [];

  const { data } = await supabase
    .from('private_stream_links')
    .select('*')
    .order('created_at', { ascending: false });

  return (data || []).map((s: any) => ({
    id: s.id,
    artistId: s.artist_id,
    albumId: s.album_id,
    createdBy: s.created_by,
    token: s.token,
    label: s.label,
    maxPlays: s.max_plays,
    playCount: s.play_count || 0,
    expiresAt: s.expires_at,
    isRevoked: Boolean(s.is_revoked),
    createdAt: s.created_at,
  }));
}

export async function revokePrivateStream(
  streamId: string,
  artistUserId: string,
  accessToken?: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    for (const [token, link] of offlinePrivateStreams.entries()) {
      if (link.id === streamId || link.token === streamId) {
        link.isRevoked = true;
        return;
      }
    }
    return;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from('private_stream_links')
      .update({ is_revoked: true })
      .or(`id.eq.${streamId},token.eq.${streamId}`);
  }
}

export async function resolvePrivateStream(
  token: string
): Promise<{ valid: boolean; album?: any; error?: string }> {
  if (!isSupabaseConfigured()) {
    const link = offlinePrivateStreams.get(token);
    if (!link || link.isRevoked) {
      return { valid: false, error: 'Private stream link is invalid or has been revoked.' };
    }
    if (link.expiresAt && new Date(link.expiresAt) < new Date()) {
      return { valid: false, error: 'Private stream link has expired.' };
    }
    if (link.maxPlays && link.playCount >= link.maxPlays) {
      return { valid: false, error: 'Private stream link has reached maximum play count.' };
    }

    link.playCount++;
    const album = store.getAlbumById(link.albumId);
    return { valid: true, album };
  }

  const supabase = getSupabaseAnon();
  if (!supabase) return { valid: false, error: 'Database client unavailable.' };

  const { data: link, error } = await supabase
    .from('private_stream_links')
    .select('*, album:albums(*, tracks(*))')
    .eq('token', token)
    .maybeSingle();

  if (error || !link || link.is_revoked) {
    return { valid: false, error: 'Private stream link is invalid or has been revoked.' };
  }

  if (link.expires_at && new Date(link.expires_at) < new Date()) {
    return { valid: false, error: 'Private stream link has expired.' };
  }

  if (link.max_plays && link.play_count >= link.max_plays) {
    return { valid: false, error: 'Private stream link has reached maximum play count.' };
  }

  // Increment play count
  await getSupabaseAdmin()
    ?.from('private_stream_links')
    .update({ play_count: (link.play_count || 0) + 1 })
    .eq('id', link.id);

  return { valid: true, album: link.album };
}

// ---------------------------------------------------------------------------
// Listening Parties
// ---------------------------------------------------------------------------

export async function createListeningParty(
  artistUserId: string,
  data: {
    albumId: string;
    title: string;
    description?: string;
    scheduledStartAt: string;
    isPublic?: boolean;
  },
  accessToken?: string
): Promise<ListeningParty> {
  const timestamp = now();
  const partyId = `party-${randomUUID()}`;

  const party: ListeningParty = {
    id: partyId,
    artistId: `artist-${artistUserId}`,
    albumId: data.albumId,
    hostId: artistUserId,
    title: data.title.trim(),
    description: data.description ? data.description.trim() : '',
    scheduledStartAt: data.scheduledStartAt,
    status: 'scheduled',
    playbackPositionSeconds: 0,
    isPublic: data.isPublic !== undefined ? data.isPublic : true,
    isModeratedHidden: false,
    participantCount: 1,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  if (!isSupabaseConfigured()) {
    offlineParties.set(partyId, party);
    return party;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) return party;

  const { data: created, error } = await supabase
    .from('listening_parties')
    .insert({
      id: partyId,
      album_id: data.albumId,
      host_id: artistUserId,
      title: party.title,
      description: party.description,
      scheduled_start_at: party.scheduledStartAt,
      status: 'scheduled',
      is_public: party.isPublic,
    })
    .select('*')
    .single();

  if (error || !created) throw new Error(error?.message || 'Failed to create listening party.');

  return {
    ...party,
    id: created.id,
    status: created.status,
  };
}

export async function updatePartyStatus(
  partyId: string,
  hostUserId: string,
  status: ListeningPartyStatus,
  accessToken?: string
): Promise<ListeningParty> {
  const timestamp = now();

  if (!isSupabaseConfigured()) {
    const party = offlineParties.get(partyId);
    if (!party) throw new Error('Listening party not found.');
    party.status = status;
    if (status === 'live' && !party.startedAt) party.startedAt = timestamp;
    if (status === 'ended') party.endedAt = timestamp;
    party.updatedAt = timestamp;
    offlineParties.set(partyId, party);
    return party;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) throw new Error('Database client unavailable.');

  const patch: Record<string, unknown> = { status, updated_at: timestamp };
  if (status === 'live') patch.started_at = timestamp;
  if (status === 'ended') patch.ended_at = timestamp;

  const { data, error } = await supabase
    .from('listening_parties')
    .update(patch)
    .eq('id', partyId)
    .select('*')
    .single();

  if (error || !data) throw new Error(error?.message || 'Failed to update party status.');

  return {
    id: data.id,
    artistId: data.artist_id,
    albumId: data.album_id,
    hostId: data.host_id,
    title: data.title,
    description: data.description || '',
    scheduledStartAt: data.scheduled_start_at,
    startedAt: data.started_at,
    endedAt: data.ended_at,
    status: data.status,
    playbackPositionSeconds: data.playback_position_seconds || 0,
    isPublic: Boolean(data.is_public),
    isModeratedHidden: Boolean(data.is_moderated_hidden),
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

export async function getListeningParties(
  options: { status?: string; limit?: number; offset?: number } = {}
): Promise<{ data: ListeningParty[]; total: number }> {
  const limit = options.limit ?? 20;
  const offset = options.offset ?? 0;

  if (!isSupabaseConfigured()) {
    let all = Array.from(offlineParties.values()).filter((p) => !p.isModeratedHidden);
    if (options.status) all = all.filter((p) => p.status === options.status);
    return {
      data: all.slice(offset, offset + limit),
      total: all.length,
    };
  }

  const supabase = getSupabaseAnon();
  if (!supabase) return { data: [], total: 0 };

  let query = supabase
    .from('listening_parties')
    .select('*, album:albums(id, title, cover_url, artist:artists(name))', { count: 'exact' })
    .eq('is_moderated_hidden', false)
    .order('scheduled_start_at', { ascending: true })
    .range(offset, offset + limit - 1);

  if (options.status) query = query.eq('status', options.status);

  const { data, count } = await query;

  const mapped: ListeningParty[] = (data || []).map((p: any) => ({
    id: p.id,
    artistId: p.artist_id,
    albumId: p.album_id,
    hostId: p.host_id,
    title: p.title,
    description: p.description || '',
    scheduledStartAt: p.scheduled_start_at,
    startedAt: p.started_at,
    endedAt: p.ended_at,
    status: p.status,
    playbackPositionSeconds: p.playback_position_seconds || 0,
    isPublic: Boolean(p.is_public),
    isModeratedHidden: Boolean(p.is_moderated_hidden),
    artistName: p.album?.artist?.name,
    albumTitle: p.album?.title,
    coverUrl: p.album?.cover_url,
    createdAt: p.created_at,
    updatedAt: p.updated_at,
  }));

  return { data: mapped, total: count ?? mapped.length };
}

export async function getListeningParty(id: string): Promise<ListeningParty | null> {
  if (!isSupabaseConfigured()) {
    return offlineParties.get(id) || null;
  }

  const supabase = getSupabaseAnon();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('listening_parties')
    .select('*, album:albums(id, title, cover_url, tracks(*), artist:artists(name))')
    .eq('id', id)
    .maybeSingle();

  if (error || !data) return null;

  return {
    id: data.id,
    artistId: data.artist_id,
    albumId: data.album_id,
    hostId: data.host_id,
    title: data.title,
    description: data.description || '',
    scheduledStartAt: data.scheduled_start_at,
    startedAt: data.started_at,
    endedAt: data.ended_at,
    status: data.status,
    playbackPositionSeconds: data.playback_position_seconds || 0,
    isPublic: Boolean(data.is_public),
    isModeratedHidden: Boolean(data.is_moderated_hidden),
    artistName: data.album?.artist?.name,
    albumTitle: data.album?.title,
    coverUrl: data.album?.cover_url,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

export async function joinListeningParty(
  partyId: string,
  userId: string,
  accessToken?: string
): Promise<ListeningPartyParticipant> {
  const timestamp = now();
  const participant: ListeningPartyParticipant = {
    id: `part-${randomUUID()}`,
    partyId,
    userId,
    role: 'listener',
    joinedAt: timestamp,
    lastSeenAt: timestamp,
  };

  if (!isSupabaseConfigured()) {
    const list = offlinePartyParticipants.get(partyId) || [];
    const existing = list.find((p) => p.userId === userId);
    if (!existing) {
      list.push(participant);
      offlinePartyParticipants.set(partyId, list);
    }
    return existing || participant;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (supabase) {
    await supabase.from('listening_party_participants').upsert(
      { party_id: partyId, user_id: userId, role: 'listener', last_seen_at: timestamp },
      { onConflict: 'party_id,user_id' }
    );
  }

  return participant;
}

export async function sendPartyMessage(
  partyId: string,
  userId: string,
  content: string,
  accessToken?: string
): Promise<ListeningPartyMessage> {
  const timestamp = now();
  const message: ListeningPartyMessage = {
    id: `pm-${randomUUID()}`,
    partyId,
    userId,
    content: content.trim(),
    isModeratedHidden: false,
    createdAt: timestamp,
  };

  if (!isSupabaseConfigured()) {
    const list = offlinePartyMessages.get(partyId) || [];
    list.push(message);
    offlinePartyMessages.set(partyId, list);
    return message;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) return message;

  const { data, error } = await supabase
    .from('listening_party_messages')
    .insert({
      party_id: partyId,
      user_id: userId,
      content: message.content,
    })
    .select('*, profile:profiles(username, display_name, avatar_url)')
    .single();

  if (error || !data) throw new Error(error?.message || 'Failed to send party message.');

  return {
    id: data.id,
    partyId: data.party_id,
    userId: data.user_id,
    username: data.profile?.username,
    displayName: data.profile?.display_name,
    avatarUrl: data.profile?.avatar_url,
    content: data.content,
    isModeratedHidden: false,
    createdAt: data.created_at,
  };
}

export async function getPartyMessages(
  partyId: string,
  options: { limit?: number; offset?: number } = {}
): Promise<ListeningPartyMessage[]> {
  const limit = options.limit ?? 100;
  const offset = options.offset ?? 0;

  if (!isSupabaseConfigured()) {
    const list = offlinePartyMessages.get(partyId) || [];
    return list.slice(offset, offset + limit);
  }

  const supabase = getSupabaseAnon();
  if (!supabase) return [];

  const { data } = await supabase
    .from('listening_party_messages')
    .select('*, profile:profiles(username, display_name, avatar_url)')
    .eq('party_id', partyId)
    .eq('is_moderated_hidden', false)
    .order('created_at', { ascending: true })
    .range(offset, offset + limit - 1);

  return (data || []).map((m: any) => ({
    id: m.id,
    partyId: m.party_id,
    userId: m.user_id,
    username: m.profile?.username,
    displayName: m.profile?.display_name,
    avatarUrl: m.profile?.avatar_url,
    content: m.content,
    isModeratedHidden: Boolean(m.is_moderated_hidden),
    createdAt: m.created_at,
  }));
}

export async function syncPartyPlayback(
  partyId: string,
  hostUserId: string,
  position: number,
  isPlaying: boolean,
  trackId?: string,
  accessToken?: string
): Promise<void> {
  const timestamp = now();

  if (!isSupabaseConfigured()) {
    const party = offlineParties.get(partyId);
    if (party) {
      party.playbackPositionSeconds = position;
      if (trackId) party.currentTrackId = trackId;
      party.updatedAt = timestamp;
    }
    return;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (supabase) {
    const patch: Record<string, unknown> = {
      playback_position_seconds: position,
      updated_at: timestamp,
    };
    if (trackId) patch.current_track_id = trackId;

    await supabase.from('listening_parties').update(patch).eq('id', partyId).eq('host_id', hostUserId);
  }
}

// ---------------------------------------------------------------------------
// Simulated Artist Subscriptions
// ---------------------------------------------------------------------------

export async function getSubscriptionTiers(artistId: string): Promise<SubscriptionTier[]> {
  if (!isSupabaseConfigured()) {
    return Array.from(offlineTiers.values()).filter((t) => t.artistId === artistId);
  }

  const supabase = getSupabaseAnon();
  if (!supabase) return [];

  const { data } = await supabase
    .from('subscription_tiers')
    .select('*')
    .eq('artist_id', artistId)
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  return (data || []).map((t: any) => ({
    id: t.id,
    artistId: t.artist_id,
    name: t.name,
    description: t.description || '',
    priceMonthly: Number(t.price_monthly || 0),
    currency: t.currency || 'USD',
    perks: Array.isArray(t.perks) ? t.perks : [],
    isActive: Boolean(t.is_active),
    sortOrder: t.sort_order || 0,
    createdAt: t.created_at,
    updatedAt: t.updated_at,
  }));
}

export async function createSubscriptionTier(
  artistUserId: string,
  data: { name: string; priceMonthly: number; description?: string; perks?: string[] },
  accessToken?: string
): Promise<SubscriptionTier> {
  const timestamp = now();
  const tier: SubscriptionTier = {
    id: `tier-${randomUUID()}`,
    artistId: `artist-${artistUserId}`,
    name: data.name.trim(),
    description: data.description ? data.description.trim() : '',
    priceMonthly: Number(data.priceMonthly),
    currency: 'USD',
    perks: data.perks || [],
    isActive: true,
    sortOrder: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  if (!isSupabaseConfigured()) {
    offlineTiers.set(tier.id, tier);
    return tier;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) return tier;

  const { data: created, error } = await supabase
    .from('subscription_tiers')
    .insert({
      name: tier.name,
      description: tier.description,
      price_monthly: tier.priceMonthly,
      perks: tier.perks,
    })
    .select('*')
    .single();

  if (error || !created) throw new Error(error?.message || 'Failed to create subscription tier.');

  return {
    ...tier,
    id: created.id,
  };
}

export async function subscribe(
  userId: string,
  tierId: string,
  accessToken?: string
): Promise<{ isSimulated: true; subscription: Subscription; note: string }> {
  const timestamp = now();
  const periodEnd = new Date(Date.now() + 30 * 86400000).toISOString();

  const sub: Subscription = {
    id: `sub-${randomUUID()}`,
    userId,
    artistId: 'artist-demo',
    tierId,
    status: 'active',
    isSimulated: true,
    startedAt: timestamp,
    currentPeriodEnd: periodEnd,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  if (!isSupabaseConfigured()) {
    offlineSubscriptions.set(sub.id, sub);
    return {
      isSimulated: true,
      subscription: sub,
      note: 'Simulated subscription active. No real payment charged.',
    };
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (supabase) {
    await supabase.from('subscriptions').insert({
      id: sub.id,
      user_id: userId,
      tier_id: tierId,
      status: 'active',
      is_simulated: true,
      current_period_end: periodEnd,
    });
  }

  return {
    isSimulated: true,
    subscription: sub,
    note: 'Simulated subscription active. No real payment charged.',
  };
}

export async function cancelSubscription(
  subscriptionId: string,
  userId: string,
  accessToken?: string
): Promise<void> {
  const timestamp = now();

  if (!isSupabaseConfigured()) {
    const sub = offlineSubscriptions.get(subscriptionId);
    if (sub && sub.userId === userId) {
      sub.status = 'cancelled';
      sub.cancelledAt = timestamp;
      sub.updatedAt = timestamp;
    }
    return;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from('subscriptions')
      .update({ status: 'cancelled', cancelled_at: timestamp, updated_at: timestamp })
      .eq('id', subscriptionId)
      .eq('user_id', userId);
  }
}

// ---------------------------------------------------------------------------
// Content Reporting
// ---------------------------------------------------------------------------

export async function createReport(
  reporterId: string,
  data: {
    targetType: string;
    targetId: string;
    reason: string;
    details?: string;
  },
  accessToken?: string
): Promise<Report> {
  const timestamp = now();
  const report: Report = {
    id: `rep-${randomUUID()}`,
    reporterId,
    targetType: data.targetType as any,
    targetId: data.targetId,
    reason: data.reason as any,
    details: data.details || '',
    status: 'open',
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  if (!isSupabaseConfigured()) {
    offlineReports.set(report.id, report);
    return report;
  }

  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (supabase) {
    await supabase.from('reports').insert({
      id: report.id,
      reporter_id: reporterId,
      target_type: data.targetType,
      target_id: data.targetId,
      reason: data.reason,
      details: data.details || null,
      status: 'open',
    });
  }

  return report;
}
