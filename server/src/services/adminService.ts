/**
 * adminService.ts
 * Server-side admin operations for the Needle music marketplace.
 * All Supabase mode operations use getSupabaseAdmin() (bypasses RLS safely).
 * Offline mode uses in-memory Maps for test/dev environments.
 */

import { randomUUID as uuidv4 } from 'crypto';
import { getSupabaseAdmin, isSupabaseConfigured } from '../lib/supabase';
import { ArtistApplicationStatus } from '../types';

// ---------------------------------------------------------------------------
// Offline in-memory stores (used only when Supabase is not configured)
// ---------------------------------------------------------------------------

export interface OfflineApplication {
  id: string;
  user_id: string;
  artist_name: string;
  artist_type: string;
  bio: string;
  location: string;
  genres: string[];
  website?: string;
  social_links: Record<string, string>;
  music_samples: string[];
  contact_email?: string;
  reason_for_joining?: string;
  supporting_info?: string;
  status: ArtistApplicationStatus;
  review_note?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  submitted_at?: string;
  created_at: string;
  updated_at: string;
}

export interface OfflineAuditLog {
  id: string;
  admin_id: string;
  action: string;
  target_type: string;
  target_id?: string;
  notes?: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface OfflineReport {
  id: string;
  reporter_id: string;
  target_type: string;
  target_id: string;
  reason: string;
  details: string;
  status: string;
  resolution?: string;
  resolved_by?: string;
  resolved_at?: string;
  created_at: string;
  updated_at: string;
}

export const offlineApplications = new Map<string, OfflineApplication>();
export const offlineAuditLogs = new Map<string, OfflineAuditLog>();
export const offlineReports = new Map<string, OfflineReport>();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function now(): string {
  return new Date().toISOString();
}

async function writeAuditLog(
  adminId: string,
  action: string,
  targetType: string,
  targetId?: string,
  notes?: string,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const log: OfflineAuditLog = {
      id: uuidv4(),
      admin_id: adminId,
      action,
      target_type: targetType,
      target_id: targetId,
      notes,
      metadata,
      created_at: now(),
    };
    offlineAuditLogs.set(log.id, log);
    return;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return;

  await supabase.from('admin_audit_logs').insert({
    admin_id: adminId,
    action,
    target_type: targetType,
    target_id: targetId ?? null,
    notes: notes ?? null,
    metadata,
    created_at: now(),
  });
}

// ---------------------------------------------------------------------------
// Stats
// ---------------------------------------------------------------------------

export async function getAdminStats(): Promise<{
  totalUsers: number;
  totalArtists: number;
  totalOrders: number;
  totalRevenue: number;
  pendingApplications: number;
  activeProducts: number;
}> {
  if (!isSupabaseConfigured()) {
    const pendingApplications = Array.from(offlineApplications.values()).filter(
      (a) => a.status === 'submitted' || a.status === 'under_review'
    ).length;
    return {
      totalUsers: 0,
      totalArtists: 0,
      totalOrders: 0,
      totalRevenue: 0,
      pendingApplications,
      activeProducts: 0,
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  const [users, artists, orders, pendingApps, products] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('artists').select('id', { count: 'exact', head: true }),
    supabase.from('orders').select('id, total_amount', { count: 'exact' }),
    supabase
      .from('artist_applications')
      .select('id', { count: 'exact', head: true })
      .in('status', ['submitted', 'under_review']),
    supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('visibility', 'public')
      .eq('is_moderated_hidden', false),
  ]);

  const totalRevenue = (orders.data ?? []).reduce(
    (sum: number, o: any) => sum + (o.total_amount ?? 0),
    0
  );

  return {
    totalUsers: users.count ?? 0,
    totalArtists: artists.count ?? 0,
    totalOrders: orders.count ?? 0,
    totalRevenue,
    pendingApplications: pendingApps.count ?? 0,
    activeProducts: products.count ?? 0,
  };
}

// ---------------------------------------------------------------------------
// Artist Applications
// ---------------------------------------------------------------------------

export async function listArtistApplications(filters?: {
  status?: string;
  limit?: number;
  offset?: number;
}): Promise<{ data: any[]; total: number }> {
  const limit = filters?.limit ?? 20;
  const offset = filters?.offset ?? 0;

  if (!isSupabaseConfigured()) {
    let apps = Array.from(offlineApplications.values());
    if (filters?.status) {
      apps = apps.filter((a) => a.status === filters.status);
    }
    const total = apps.length;
    const data = apps.slice(offset, offset + limit);
    return { data, total };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  let query = supabase
    .from('artist_applications')
    .select('*, profiles!user_id(username, display_name, email)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (filters?.status) {
    query = query.eq('status', filters.status);
  }

  const { data, count, error } = await query;
  if (error) throw new Error(error.message);

  return { data: data ?? [], total: count ?? 0 };
}

export async function getArtistApplication(id: string): Promise<any> {
  if (!isSupabaseConfigured()) {
    const app = offlineApplications.get(id);
    if (!app) throw new Error('Application not found.');
    return app;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  const { data, error } = await supabase
    .from('artist_applications')
    .select('*, profiles!user_id(username, display_name, email)')
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error('Application not found.');
  return data;
}

export async function approveApplication(
  applicationId: string,
  adminUserId: string,
  reviewNote?: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const app = offlineApplications.get(applicationId);
    if (!app) throw new Error('Application not found.');
    app.status = 'approved';
    app.reviewed_by = adminUserId;
    app.reviewed_at = now();
    app.review_note = reviewNote;
    app.updated_at = now();
    offlineApplications.set(applicationId, app);
    await writeAuditLog(adminUserId, 'approve_application', 'artist_application', applicationId, reviewNote);
    return;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  const { data: app, error: fetchErr } = await supabase
    .from('artist_applications')
    .select('*')
    .eq('id', applicationId)
    .maybeSingle();

  if (fetchErr) throw new Error(fetchErr.message);
  if (!app) throw new Error('Application not found.');

  const { error: updateErr } = await supabase
    .from('artist_applications')
    .update({
      status: 'approved',
      reviewed_by: adminUserId,
      reviewed_at: now(),
      review_note: reviewNote ?? null,
      updated_at: now(),
    })
    .eq('id', applicationId);

  if (updateErr) throw new Error(updateErr.message);

  // Grant artist role (upsert to avoid conflicts)
  await supabase.from('user_roles').upsert(
    { user_id: app.user_id, role: 'artist', granted_by: adminUserId },
    { onConflict: 'user_id,role', ignoreDuplicates: true }
  );

  // Update artist approval_status if artist profile exists
  await supabase
    .from('artists')
    .update({ approval_status: 'approved', updated_at: now() })
    .eq('owner_id', app.user_id);

  await writeAuditLog(adminUserId, 'approve_application', 'artist_application', applicationId, reviewNote);
}

export async function rejectApplication(
  applicationId: string,
  adminUserId: string,
  reviewNote: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const app = offlineApplications.get(applicationId);
    if (!app) throw new Error('Application not found.');
    app.status = 'rejected';
    app.reviewed_by = adminUserId;
    app.reviewed_at = now();
    app.review_note = reviewNote;
    app.updated_at = now();
    offlineApplications.set(applicationId, app);
    await writeAuditLog(adminUserId, 'reject_application', 'artist_application', applicationId, reviewNote);
    return;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  const { error } = await supabase
    .from('artist_applications')
    .update({
      status: 'rejected',
      reviewed_by: adminUserId,
      reviewed_at: now(),
      review_note: reviewNote,
      updated_at: now(),
    })
    .eq('id', applicationId);

  if (error) throw new Error(error.message);
  await writeAuditLog(adminUserId, 'reject_application', 'artist_application', applicationId, reviewNote);
}

// ---------------------------------------------------------------------------
// User moderation
// ---------------------------------------------------------------------------

export async function suspendUser(
  userId: string,
  adminUserId: string,
  reason: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const { setOfflineUserSuspension } = await import('../middleware/auth');
    setOfflineUserSuspension(userId, true, 'suspended', reason);
    await writeAuditLog(adminUserId, 'suspend_user', 'user', userId, reason);
    return;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  const { error } = await supabase
    .from('profiles')
    .update({
      is_suspended: true,
      account_status: 'suspended',
      suspension_reason: reason,
      suspended_by: adminUserId,
      suspended_at: now(),
      updated_at: now(),
    })
    .eq('id', userId);

  if (error) throw new Error(error.message);
  await writeAuditLog(adminUserId, 'suspend_user', 'user', userId, reason);
}

export async function reinstateUser(userId: string, adminUserId: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    const { setOfflineUserSuspension } = await import('../middleware/auth');
    setOfflineUserSuspension(userId, false, 'active');
    await writeAuditLog(adminUserId, 'reinstate_user', 'user', userId);
    return;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  const { error } = await supabase
    .from('profiles')
    .update({
      is_suspended: false,
      account_status: 'active',
      suspension_reason: null,
      suspended_by: null,
      suspended_at: null,
      updated_at: now(),
    })
    .eq('id', userId);

  if (error) throw new Error(error.message);
  await writeAuditLog(adminUserId, 'reinstate_user', 'user', userId);
}

// ---------------------------------------------------------------------------
// Artist moderation
// ---------------------------------------------------------------------------

export async function suspendArtist(
  artistId: string,
  adminUserId: string,
  reason: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const { setOfflineArtistSuspension } = await import('../middleware/auth');
    setOfflineArtistSuspension(artistId, true);
    await writeAuditLog(adminUserId, 'suspend_artist', 'artist', artistId, reason);
    return;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  const { error } = await supabase
    .from('artists')
    .update({
      is_suspended: true,
      approval_status: 'suspended',
      suspension_reason: reason,
      suspended_by: adminUserId,
      suspended_at: now(),
      updated_at: now(),
    })
    .eq('id', artistId);

  if (error) throw new Error(error.message);
  await writeAuditLog(adminUserId, 'suspend_artist', 'artist', artistId, reason);
}

export async function reinstateArtist(artistId: string, adminUserId: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    const { setOfflineArtistSuspension } = await import('../middleware/auth');
    setOfflineArtistSuspension(artistId, false);
    await writeAuditLog(adminUserId, 'reinstate_artist', 'artist', artistId);
    return;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  const { error } = await supabase
    .from('artists')
    .update({
      is_suspended: false,
      approval_status: 'approved',
      suspension_reason: null,
      suspended_by: null,
      suspended_at: null,
      updated_at: now(),
    })
    .eq('id', artistId);

  if (error) throw new Error(error.message);
  await writeAuditLog(adminUserId, 'reinstate_artist', 'artist', artistId);
}

// ---------------------------------------------------------------------------
// Product moderation
// ---------------------------------------------------------------------------

export async function moderateProduct(
  productId: string,
  action: 'hide' | 'restore',
  adminUserId: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    await writeAuditLog(adminUserId, `product_${action}`, 'product', productId);
    return;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  const isHiding = action === 'hide';
  const { error } = await supabase
    .from('products')
    .update({
      is_moderated_hidden: isHiding,
      moderated_by: isHiding ? adminUserId : null,
      moderated_at: isHiding ? now() : null,
      updated_at: now(),
    })
    .eq('id', productId);

  if (error) throw new Error(error.message);
  await writeAuditLog(adminUserId, `product_${action}`, 'product', productId);
}

// ---------------------------------------------------------------------------
// User / Artist / Order listing
// ---------------------------------------------------------------------------

export async function listUsers(filters?: {
  limit?: number;
  offset?: number;
  search?: string;
}): Promise<{ data: any[]; total: number }> {
  const limit = filters?.limit ?? 20;
  const offset = filters?.offset ?? 0;

  if (!isSupabaseConfigured()) {
    return { data: [], total: 0 };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  let query = supabase
    .from('profiles')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (filters?.search) {
    query = query.or(
      `username.ilike.%${filters.search}%,display_name.ilike.%${filters.search}%`
    );
  }

  const { data, count, error } = await query;
  if (error) throw new Error(error.message);
  return { data: data ?? [], total: count ?? 0 };
}

export async function listArtists(filters?: {
  limit?: number;
  offset?: number;
  status?: string;
}): Promise<{ data: any[]; total: number }> {
  const limit = filters?.limit ?? 20;
  const offset = filters?.offset ?? 0;

  if (!isSupabaseConfigured()) {
    return { data: [], total: 0 };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  let query = supabase
    .from('artists')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (filters?.status) {
    query = query.eq('approval_status', filters.status);
  }

  const { data, count, error } = await query;
  if (error) throw new Error(error.message);
  return { data: data ?? [], total: count ?? 0 };
}

export async function listAllOrders(filters?: {
  limit?: number;
  offset?: number;
}): Promise<{ data: any[]; total: number }> {
  const limit = filters?.limit ?? 20;
  const offset = filters?.offset ?? 0;

  if (!isSupabaseConfigured()) {
    return { data: [], total: 0 };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  const { data, count, error } = await supabase
    .from('orders')
    .select('*, order_items(*)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw new Error(error.message);
  return { data: data ?? [], total: count ?? 0 };
}

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------

export async function listReports(filters?: {
  status?: string;
  limit?: number;
  offset?: number;
}): Promise<{ data: any[]; total: number }> {
  const limit = filters?.limit ?? 20;
  const offset = filters?.offset ?? 0;

  if (!isSupabaseConfigured()) {
    let reports = Array.from(offlineReports.values());
    if (filters?.status) {
      reports = reports.filter((r) => r.status === filters.status);
    }
    const total = reports.length;
    const data = reports.slice(offset, offset + limit);
    return { data, total };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  let query = supabase
    .from('reports')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (filters?.status) {
    query = query.eq('status', filters.status);
  }

  const { data, count, error } = await query;
  if (error) throw new Error(error.message);
  return { data: data ?? [], total: count ?? 0 };
}

export async function resolveReport(
  reportId: string,
  resolution: string,
  adminUserId: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const report = offlineReports.get(reportId);
    if (!report) throw new Error('Report not found.');
    report.status = 'resolved';
    report.resolution = resolution;
    report.resolved_by = adminUserId;
    report.resolved_at = now();
    report.updated_at = now();
    offlineReports.set(reportId, report);
    await writeAuditLog(adminUserId, 'resolve_report', 'report', reportId, resolution);
    return;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  const { error } = await supabase
    .from('reports')
    .update({
      status: 'resolved',
      resolution_notes: resolution,
      resolved_by: adminUserId,
      resolved_at: now(),
      updated_at: now(),
    })
    .eq('id', reportId);

  if (error) throw new Error(error.message);
  await writeAuditLog(adminUserId, 'resolve_report', 'report', reportId, resolution);
}

// ---------------------------------------------------------------------------
// Audit logs
// ---------------------------------------------------------------------------

export async function getAuditLogs(filters?: {
  limit?: number;
  offset?: number;
  adminId?: string;
}): Promise<{ data: any[]; total: number }> {
  const limit = filters?.limit ?? 20;
  const offset = filters?.offset ?? 0;

  if (!isSupabaseConfigured()) {
    let logs = Array.from(offlineAuditLogs.values()).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    if (filters?.adminId) {
      logs = logs.filter((l) => l.admin_id === filters.adminId);
    }
    const total = logs.length;
    const data = logs.slice(offset, offset + limit);
    return { data, total };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  let query = supabase
    .from('admin_audit_logs')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (filters?.adminId) {
    query = query.eq('admin_id', filters.adminId);
  }

  const { data, count, error } = await query;
  if (error) throw new Error(error.message);
  return { data: data ?? [], total: count ?? 0 };
}

// ---------------------------------------------------------------------------
// Genres
// ---------------------------------------------------------------------------

export async function listGenres(): Promise<any[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  const { data, error } = await supabase
    .from('genres')
    .select('*')
    .order('name', { ascending: true });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function createGenre(
  name: string,
  slug: string,
  adminUserId: string
): Promise<any> {
  if (!isSupabaseConfigured()) {
    const genre = { id: uuidv4(), name, slug, featured: false, created_at: now() };
    await writeAuditLog(adminUserId, 'create_genre', 'genre', genre.id, name);
    return genre;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  const { data, error } = await supabase
    .from('genres')
    .insert({ name, slug, created_at: now() })
    .select()
    .single();

  if (error) throw new Error(error.message);
  await writeAuditLog(adminUserId, 'create_genre', 'genre', data.id, name);
  return data;
}

export async function updateGenre(
  id: string,
  updates: { name?: string; slug?: string; featured?: boolean },
  adminUserId: string
): Promise<any> {
  if (!isSupabaseConfigured()) {
    await writeAuditLog(adminUserId, 'update_genre', 'genre', id);
    return { id, ...updates };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  const { data, error } = await supabase
    .from('genres')
    .update({ ...updates, updated_at: now() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  await writeAuditLog(adminUserId, 'update_genre', 'genre', id);
  return data;
}

export async function deleteGenre(id: string, adminUserId: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    await writeAuditLog(adminUserId, 'delete_genre', 'genre', id);
    return;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  const { error } = await supabase.from('genres').delete().eq('id', id);
  if (error) throw new Error(error.message);
  await writeAuditLog(adminUserId, 'delete_genre', 'genre', id);
}

// ---------------------------------------------------------------------------
// Featured Content
// ---------------------------------------------------------------------------

export async function getFeaturedContent(): Promise<{ albums: any[]; artists: any[] }> {
  if (!isSupabaseConfigured()) {
    return { albums: [], artists: [] };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  const [albumsResult, artistsResult] = await Promise.all([
    supabase.from('albums').select('*').eq('featured', true).limit(20),
    supabase.from('artists').select('*').eq('is_featured', true).limit(20),
  ]);

  return {
    albums: albumsResult.data ?? [],
    artists: artistsResult.data ?? [],
  };
}

export async function setFeaturedContent(
  type: 'album' | 'artist',
  id: string,
  featured: boolean,
  adminUserId: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    await writeAuditLog(
      adminUserId,
      featured ? 'feature_content' : 'unfeature_content',
      type,
      id
    );
    return;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Admin client unavailable.');

  const table = type === 'album' ? 'albums' : 'artists';
  const field = type === 'album' ? 'featured' : 'is_featured';

  const { error } = await supabase
    .from(table)
    .update({ [field]: featured, updated_at: now() })
    .eq('id', id);

  if (error) throw new Error(error.message);
  await writeAuditLog(
    adminUserId,
    featured ? 'feature_content' : 'unfeature_content',
    type,
    id
  );
}
