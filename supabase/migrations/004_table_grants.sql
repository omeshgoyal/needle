-- ============================================================================
-- Needle: Independent Music & Editorial Platform
-- Migration 004: PostgreSQL Schema/Table/Sequence Grants & Profile Visibility
-- ============================================================================
-- PostgreSQL Row-Level Security (RLS) policies control WHICH rows a role can
-- access, but roles still require explicit SQL GRANT privileges on the schema
-- and tables. Without these GRANTs, PostgREST returns:
--   "permission denied for table <name>"
--
-- This migration is idempotent and safe to run on both fresh and existing
-- Supabase databases.
-- ============================================================================

-- 1. Schema usage
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- 2. Full privileges for service_role (server-side admin / seed scripts)
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL ROUTINES IN SCHEMA public TO service_role;

-- 3. Public read privileges for anon (RLS still gates unpublished albums & private collections)
GRANT SELECT ON
  public.profiles,
  public.artists,
  public.genres,
  public.albums,
  public.album_genres,
  public.tracks,
  public.follows,
  public.likes,
  public.user_collections,
  public.collection_items,
  public.comments,
  public.announcements
TO anon;

-- 4. Authenticated user privileges (RLS enforces strict owner/buyer/artist rules)
GRANT SELECT ON public.genres TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.profiles,
  public.artists,
  public.albums,
  public.album_genres,
  public.tracks,
  public.follows,
  public.wishlist,
  public.likes,
  public.carts,
  public.cart_items,
  public.orders,
  public.order_items,
  public.user_collections,
  public.collection_items,
  public.comments,
  public.listening_history,
  public.announcements
TO authenticated;

-- 5. Sequence & trigger function permissions
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_updated_at() TO authenticated, service_role;

-- 6. Default privileges for any future objects created in public
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON SEQUENCES TO service_role;

-- 7. Allow reading public profile metadata (username, display_name, avatar_url, bio)
--    so comment attributions and /u/:username profile pages load cleanly.
--    Private collections remain strictly protected by RLS on user_collections & collection_items.
DROP POLICY IF EXISTS "profiles_select_public_or_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_public" ON public.profiles;
CREATE POLICY "profiles_select_public"
  ON public.profiles FOR SELECT
  USING (true);
