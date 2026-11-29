/// <reference types="vite/client" />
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

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured: boolean =
  isValidHttpUrl(supabaseUrl) && isValidEnvValue(supabaseAnonKey);

export const supabase: SupabaseClient | null =
  isSupabaseConfigured && supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl.trim(), supabaseAnonKey.trim(), {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;
