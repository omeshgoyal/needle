import { Request, Response, NextFunction } from 'express';
import {
  getSupabaseAdmin,
  getSupabaseAnon,
  getSupabaseForToken,
  isSupabaseConfigured,
} from '../lib/supabase';
import { AccountStatus, RoleName } from '../types';

export interface AuthenticatedUser {
  id: string;
  email?: string;
  accessToken: string;
  roles?: RoleName[];
  isSuspended?: boolean;
  accountStatus?: AccountStatus;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export interface UserAuthState {
  userId: string;
  roles: RoleName[];
  isSuspended: boolean;
  accountStatus: AccountStatus;
  isArtist: boolean;
  artistSuspended: boolean;
}

export interface OfflineSuspensionState {
  isSuspended: boolean;
  accountStatus: AccountStatus;
  suspensionReason?: string;
}

// Offline RBAC / moderation stores used ONLY when Supabase is not configured.
// Client-supplied role headers are NEVER trusted.
const offlineUserRoles = new Map<string, Set<RoleName>>();
const offlineRevokedTestRoles = new Map<string, Set<RoleName>>();
const offlineSuspensions = new Map<string, OfflineSuspensionState>();
const offlineArtistSuspensions = new Map<string, boolean>();

function isOfflineTestTokenAllowed(): boolean {
  return !isSupabaseConfigured() && process.env.NODE_ENV === 'test';
}

function getTestTokenDerivedRoles(userId: string): RoleName[] {
  if (!isOfflineTestTokenAllowed()) return [];

  const roles: RoleName[] = [];
  if (
    userId === 'admin' ||
    userId.startsWith('admin-') ||
    userId.startsWith('admin:')
  ) {
    roles.push('admin');
  }
  if (
    userId.startsWith('approved-artist-') ||
    userId.startsWith('artist-approved-')
  ) {
    roles.push('artist');
  }
  return roles;
}

export function grantOfflineRole(userId: string, role: RoleName): void {
  let set = offlineUserRoles.get(userId);
  if (!set) {
    set = new Set<RoleName>(['listener']);
    offlineUserRoles.set(userId, set);
  }
  set.add(role);
  offlineRevokedTestRoles.get(userId)?.delete(role);
}

export function revokeOfflineRole(userId: string, role: RoleName): void {
  const set = offlineUserRoles.get(userId);
  if (set) {
    set.delete(role);
  }
  let revoked = offlineRevokedTestRoles.get(userId);
  if (!revoked) {
    revoked = new Set<RoleName>();
    offlineRevokedTestRoles.set(userId, revoked);
  }
  revoked.add(role);
}

export function getOfflineUserRoles(userId: string, tokenHint?: string): RoleName[] {
  const roles = new Set<RoleName>(['listener']);
  const explicit = offlineUserRoles.get(userId);
  if (explicit) {
    for (const r of explicit) roles.add(r);
  }

  // Test-token derived roles are allowed ONLY in NODE_ENV=test when Supabase is unconfigured
  // and ONLY when the accessToken was parsed as a test-token (never from demo headers or role headers).
  if (isOfflineTestTokenAllowed() && tokenHint && !tokenHint.startsWith('demo-header:')) {
    const revoked = offlineRevokedTestRoles.get(userId);
    for (const derived of getTestTokenDerivedRoles(userId)) {
      if (!revoked?.has(derived)) {
        roles.add(derived);
      }
    }
  }

  return Array.from(roles);
}

export function setOfflineUserSuspension(
  userId: string,
  suspended: boolean,
  status?: AccountStatus,
  reason?: string
): void {
  const resolvedStatus: AccountStatus = status || (suspended ? 'suspended' : 'active');
  offlineSuspensions.set(userId, {
    isSuspended: suspended || resolvedStatus !== 'active',
    accountStatus: resolvedStatus,
    suspensionReason: suspended ? reason : undefined,
  });
}

export function getOfflineUserSuspension(userId: string): OfflineSuspensionState {
  return (
    offlineSuspensions.get(userId) || {
      isSuspended: false,
      accountStatus: 'active',
    }
  );
}

export function setOfflineArtistSuspension(ownerOrArtistId: string, suspended: boolean): void {
  offlineArtistSuspensions.set(ownerOrArtistId, suspended);
}

export function resetOfflineAuthState(): void {
  offlineUserRoles.clear();
  offlineRevokedTestRoles.clear();
  offlineSuspensions.clear();
  offlineArtistSuspensions.clear();
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') return null;

  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;

  const token = match[1].trim();
  return token.length > 0 ? token : null;
}

/**
 * Parses deterministic offline test tokens ONLY when NODE_ENV === 'test'
 * and Supabase is NOT configured. Never enabled in production or when Supabase is active.
 * Role assignment NEVER trusts client-supplied role headers.
 */
function parseOfflineTestToken(token: string): AuthenticatedUser | null {
  if (isSupabaseConfigured()) return null;
  if (process.env.NODE_ENV !== 'test') return null;

  const prefixes = ['test-token:', 'test-token-', 'test-user:', 'test-user-', 'test:'];
  for (const prefix of prefixes) {
    if (token.startsWith(prefix)) {
      const userId = token.slice(prefix.length).trim();
      if (!userId) return null;
      return {
        id: userId,
        email: `${userId}@test.needle.local`,
        accessToken: token,
        roles: getOfflineUserRoles(userId, token),
      };
    }
  }

  return null;
}

/**
 * Reads x-demo-user-id header ONLY when Supabase is NOT configured and NOT in production.
 * Never grants elevated roles from headers.
 */
function parseOfflineDemoHeader(req: Request): AuthenticatedUser | null {
  if (isSupabaseConfigured()) return null;
  if (process.env.NODE_ENV === 'production') return null;

  const rawId = req.headers['x-demo-user-id'];
  const userId = Array.isArray(rawId) ? rawId[0]?.trim() : rawId?.trim();
  if (!userId) return null;

  const rawEmail = req.headers['x-demo-user-email'];
  const email = Array.isArray(rawEmail) ? rawEmail[0]?.trim() : rawEmail?.trim();

  return {
    id: userId,
    email: email || `${userId}@demo.needle.local`,
    accessToken: `demo-header:${userId}`,
    roles: getOfflineUserRoles(userId, `demo-header:${userId}`),
  };
}

async function resolveAuthenticatedUser(req: Request): Promise<{
  user: AuthenticatedUser | null;
  errorStatus?: number;
  errorMessage?: string;
}> {
  const token = extractBearerToken(req);

  if (isSupabaseConfigured()) {
    if (!token) {
      return { user: null, errorStatus: 401, errorMessage: 'Authentication required.' };
    }

    const supabase = getSupabaseAnon();
    if (!supabase) {
      return { user: null, errorStatus: 503, errorMessage: 'Authentication service unavailable.' };
    }

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return {
        user: null,
        errorStatus: 401,
        errorMessage: 'Invalid or expired authentication token.',
      };
    }

    return {
      user: {
        id: data.user.id,
        email: data.user.email ?? undefined,
        accessToken: token,
      },
    };
  }

  // Supabase is not configured
  if (process.env.NODE_ENV === 'production') {
    return {
      user: null,
      errorStatus: 503,
      errorMessage: 'Authentication is not configured on the server.',
    };
  }

  if (token) {
    const testUser = parseOfflineTestToken(token);
    if (testUser) {
      return { user: testUser };
    }
    return {
      user: null,
      errorStatus: 401,
      errorMessage: 'Invalid authentication token.',
    };
  }

  const demoUser = parseOfflineDemoHeader(req);
  if (demoUser) {
    return { user: demoUser };
  }

  return { user: null, errorStatus: 401, errorMessage: 'Authentication required.' };
}

/**
 * Loads authoritative RBAC roles and suspension status for a user from Supabase
 * (or the offline server-side store when Supabase is unconfigured).
 */
export async function loadUserAuthState(
  userId: string,
  accessToken?: string
): Promise<UserAuthState> {
  if (!isSupabaseConfigured()) {
    const roles = getOfflineUserRoles(userId, accessToken);
    const suspension = getOfflineUserSuspension(userId);
    const artistSuspended = Boolean(offlineArtistSuspensions.get(userId));
    return {
      userId,
      roles,
      isSuspended: suspension.isSuspended,
      accountStatus: suspension.accountStatus,
      isArtist: roles.includes('artist'),
      artistSuspended,
    };
  }

  const supabase =
    getSupabaseAdmin() ||
    (accessToken ? getSupabaseForToken(accessToken) : null) ||
    getSupabaseAnon();

  if (!supabase) {
    return {
      userId,
      roles: ['listener'],
      isSuspended: false,
      accountStatus: 'active',
      isArtist: false,
      artistSuspended: false,
    };
  }

  const [rolesResult, profileResult, artistResult, approvedAppResult] = await Promise.all([
    supabase.from('user_roles').select('role').eq('user_id', userId),
    supabase
      .from('profiles')
      .select('is_artist, is_suspended, account_status')
      .eq('id', userId)
      .maybeSingle(),
    supabase
      .from('artists')
      .select('id, approval_status, is_suspended')
      .eq('owner_id', userId)
      .maybeSingle(),
    supabase
      .from('artist_applications')
      .select('id')
      .eq('user_id', userId)
      .eq('status', 'approved')
      .maybeSingle(),
  ]);

  const roleSet = new Set<RoleName>(['listener']);
  if (Array.isArray(rolesResult.data)) {
    for (const row of rolesResult.data) {
      if (row.role === 'listener' || row.role === 'artist' || row.role === 'admin') {
        roleSet.add(row.role);
      }
    }
  }

  const profileRow = profileResult.data;
  const accountStatus: AccountStatus =
    (profileRow?.account_status as AccountStatus) || 'active';
  const isSuspended =
    Boolean(profileRow?.is_suspended) || accountStatus !== 'active';

  const artistRow = artistResult.data;
  const artistSuspended =
    Boolean(artistRow?.is_suspended) ||
    artistRow?.approval_status === 'suspended';

  const hasApprovedApplication = Boolean(approvedAppResult.data);
  if (
    hasApprovedApplication ||
    (profileRow?.is_artist && artistRow?.approval_status === 'approved')
  ) {
    roleSet.add('artist');
  }

  const roles = Array.from(roleSet);
  return {
    userId,
    roles,
    isSuspended,
    accountStatus,
    isArtist: roles.includes('artist'),
    artistSuspended,
  };
}

/**
 * Loads the authoritative list of roles for a user.
 */
export async function loadUserRoles(
  userId: string,
  accessToken?: string
): Promise<RoleName[]> {
  const state = await loadUserAuthState(userId, accessToken);
  return state.roles;
}

async function ensureAuthenticatedAndState(
  req: AuthenticatedRequest,
  res: Response
): Promise<UserAuthState | null> {
  if (!req.user) {
    const result = await resolveAuthenticatedUser(req);
    if (!result.user) {
      res.status(result.errorStatus || 401).json({
        success: false,
        error: result.errorMessage || 'Authentication required.',
      });
      return null;
    }
    req.user = result.user;
  }

  const state = await loadUserAuthState(req.user.id, req.user.accessToken);
  req.user.roles = state.roles;
  req.user.isSuspended = state.isSuspended;
  req.user.accountStatus = state.accountStatus;
  return state;
}

/**
 * Requires a valid authenticated user. Responds 401 (or 503 if misconfigured in prod) otherwise.
 */
export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await resolveAuthenticatedUser(req);
    if (!result.user) {
      res.status(result.errorStatus || 401).json({
        success: false,
        error: result.errorMessage || 'Authentication required.',
      });
      return;
    }

    req.user = result.user;
    next();
  } catch (err: any) {
    res.status(401).json({
      success: false,
      error: err?.message || 'Authentication failed.',
    });
  }
}

/**
 * Attaches req.user when valid credentials are present; continues anonymously otherwise.
 */
export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await resolveAuthenticatedUser(req);
    if (result.user) {
      req.user = result.user;
    }
  } catch {
    // Treat failed optional auth as anonymous
  }
  next();
}

/**
 * Requires authenticated user whose account is active and not suspended/banned.
 */
export async function requireNotSuspended(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const state = await ensureAuthenticatedAndState(req, res);
    if (!state) return;

    if (state.isSuspended || state.accountStatus !== 'active') {
      res.status(403).json({
        success: false,
        error: 'Your account is suspended and cannot perform this action.',
        code: 'ACCOUNT_SUSPENDED',
      });
      return;
    }

    next();
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to verify account status.',
    });
  }
}

/**
 * Requires authenticated, non-suspended user with the 'artist' role and non-suspended artist status.
 */
export async function requireApprovedArtist(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const state = await ensureAuthenticatedAndState(req, res);
    if (!state) return;

    if (state.isSuspended || state.accountStatus !== 'active') {
      res.status(403).json({
        success: false,
        error: 'Your account is suspended.',
        code: 'ACCOUNT_SUSPENDED',
      });
      return;
    }

    if (state.artistSuspended) {
      res.status(403).json({
        success: false,
        error: 'Your artist storefront is currently suspended.',
        code: 'ARTIST_SUSPENDED',
      });
      return;
    }

    if (!state.roles.includes('artist')) {
      res.status(403).json({
        success: false,
        error: 'Approved artist role required. Please submit an artist application first.',
        code: 'ARTIST_APPROVAL_REQUIRED',
      });
      return;
    }

    next();
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to verify artist authorization.',
    });
  }
}

/**
 * Requires authenticated, active, non-suspended user with the 'admin' role.
 */
export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const state = await ensureAuthenticatedAndState(req, res);
    if (!state) return;

    if (state.isSuspended || state.accountStatus !== 'active') {
      res.status(403).json({
        success: false,
        error: 'Your account is suspended.',
        code: 'ACCOUNT_SUSPENDED',
      });
      return;
    }

    if (!state.roles.includes('admin')) {
      res.status(403).json({
        success: false,
        error: 'Administrator privileges required.',
        code: 'ADMIN_REQUIRED',
      });
      return;
    }

    next();
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to verify admin authorization.',
    });
  }
}

/**
 * Generic role guard factory for RBAC-protected routes.
 */
export function requireRole(role: RoleName) {
  if (role === 'admin') return requireAdmin;
  if (role === 'artist') return requireApprovedArtist;
  return requireNotSuspended;
}
