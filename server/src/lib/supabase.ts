import { createClient, SupabaseClient } from '@supabase/supabase-js';

const PLACEHOLDER_PATTERNS = [
  'your_supabase',
  'your-supabase',
  'your_project',
  'your-project',
  'placeholder',
  'changeme',
  'example.supabase.co',
  '<your',
];

function isValidEnvValue(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  return !PLACEHOLDER_PATTERNS.some((pattern) => lower.includes(pattern));
}

function isValidHttpUrl(value: string | undefined): value is string {
  if (!isValidEnvValue(value)) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getSupabaseEnv(): {
  url: string | undefined;
  anonKey: string | undefined;
  serviceRoleKey: string | undefined;
} {
  return {
    url: process.env.SUPABASE_URL?.trim(),
    anonKey: process.env.SUPABASE_ANON_KEY?.trim(),
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  };
}

/**
 * Returns true when SUPABASE_URL and SUPABASE_ANON_KEY are set to real, non-placeholder values.
 */
export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabaseEnv();
  return isValidHttpUrl(url) && isValidEnvValue(anonKey);
}

/**
 * Returns true when Supabase is configured and a non-placeholder SUPABASE_SERVICE_ROLE_KEY is present.
 */
export function hasServiceRoleKey(): boolean {
  if (!isSupabaseConfigured()) return false;
  const { serviceRoleKey } = getSupabaseEnv();
  return isValidEnvValue(serviceRoleKey);
}

let cachedAnonClient: SupabaseClient | null = null;
let cachedAnonKeySignature = '';

let cachedAdminClient: SupabaseClient | null = null;
let cachedAdminKeySignature = '';

/**
 * Returns a server-side Supabase client using the public anon key, or null if unconfigured.
 */
export function getSupabaseAnon(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  const { url, anonKey } = getSupabaseEnv();
  if (!url || !anonKey) return null;

  const signature = `${url}|${anonKey}`;
  if (!cachedAnonClient || cachedAnonKeySignature !== signature) {
    cachedAnonClient = createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    cachedAnonKeySignature = signature;
  }

  return cachedAnonClient;
}

/**
 * Strictly server-side Supabase admin client using SUPABASE_SERVICE_ROLE_KEY.
 * Returns null cleanly when unconfigured or missing service role key.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (!hasServiceRoleKey()) return null;
  const { url, serviceRoleKey } = getSupabaseEnv();
  if (!url || !serviceRoleKey) return null;

  const signature = `${url}|${serviceRoleKey}`;
  if (!cachedAdminClient || cachedAdminKeySignature !== signature) {
    cachedAdminClient = createClient(url, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    cachedAdminKeySignature = signature;
  }

  return cachedAdminClient;
}

/**
 * Creates a request-scoped Supabase client authenticated with the user's Bearer JWT
 * so PostgreSQL Row-Level Security (RLS) policies execute as that user.
 */
export function getSupabaseForToken(accessToken: string): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  const { url, anonKey } = getSupabaseEnv();
  if (!url || !anonKey || !accessToken || !accessToken.trim()) return null;

  return createClient(url, anonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken.trim()}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
