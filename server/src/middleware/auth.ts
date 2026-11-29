import { Request, Response, NextFunction } from 'express';
import { getSupabaseAnon, isSupabaseConfigured } from '../lib/supabase';

export interface AuthenticatedUser {
  id: string;
  email?: string;
  accessToken: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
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
      };
    }
  }

  return null;
}

/**
 * Reads x-demo-user-id header ONLY when Supabase is NOT configured and NOT in production.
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
