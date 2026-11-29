-- ============================================================================
-- Needle: Independent Music & Editorial Platform
-- Migration 008: Comprehensive Table/Sequence Grants, Privilege Revocations
--                & Cross-Table RLS Policy Consistency
-- ============================================================================
-- Idempotent migration safe for fresh and existing Supabase databases.
-- ============================================================================

-- 1. Schema & service_role full privileges
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL ROUTINES IN SCHEMA public TO service_role;

-- 2. Sequence grants for anon / authenticated
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- 3. Public read-only grants for anon (strictly gated by RLS)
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
  public.reviews,
  public.announcements,
  public.products,
  public.product_variants,
  public.inventory,
  public.playlists,
  public.playlist_tracks,
  public.subscription_tiers,
  public.listening_parties,
  public.listening_party_participants,
  public.listening_party_messages
TO anon;

-- Explicitly ensure anon has NO access to private/sensitive/admin tables
REVOKE ALL ON
  public.user_roles,
  public.artist_applications,
  public.admin_audit_logs,
  public.reports,
  public.moderation_actions,
  public.wishlist,
  public.carts,
  public.cart_items,
  public.orders,
  public.order_items,
  public.listening_history,
  public.shipping_addresses,
  public.shipments,
  public.preorders,
  public.notification_preferences,
  public.notifications,
  public.discount_codes,
  public.discount_redemptions,
  public.download_codes,
  public.code_redemptions,
  public.conversations,
  public.messages,
  public.subscriptions,
  public.private_stream_links
FROM anon;

-- 4. Least-privilege authenticated grants
-- Strictly server/admin-managed tables cannot be written directly by authenticated users
REVOKE INSERT, UPDATE, DELETE ON public.user_roles FROM authenticated;
GRANT SELECT ON public.user_roles TO authenticated;

-- Immutable audit & moderation logs cannot be modified or deleted by authenticated users
REVOKE UPDATE, DELETE ON public.admin_audit_logs FROM authenticated;
REVOKE UPDATE, DELETE ON public.moderation_actions FROM authenticated;
REVOKE DELETE ON public.reports FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.code_redemptions FROM authenticated;
GRANT INSERT ON public.code_redemptions TO authenticated; -- RLS restricts INSERT to is_admin() only

-- Ensure all new/existing user-facing tables have expected authenticated grants
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.products,
  public.product_variants,
  public.inventory,
  public.shipping_addresses,
  public.shipments,
  public.preorders,
  public.playlists,
  public.playlist_tracks,
  public.notification_preferences,
  public.notifications,
  public.reviews,
  public.discount_codes,
  public.discount_redemptions,
  public.download_codes,
  public.conversations,
  public.messages,
  public.subscription_tiers,
  public.subscriptions,
  public.private_stream_links,
  public.listening_parties,
  public.listening_party_participants,
  public.listening_party_messages,
  public.artist_applications
TO authenticated;

-- 5. Default privileges for future objects
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON FUNCTIONS TO service_role;

-- 6. Cross-table RLS consistency updates (moderation visibility & admin deletes)
DROP POLICY IF EXISTS "album_genres_select_visible" ON public.album_genres;
CREATE POLICY "album_genres_select_visible"
  ON public.album_genres FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.albums al
      WHERE al.id = album_genres.album_id
        AND (
          (
            al.is_published = true
            AND al.is_moderated_hidden = false
            AND (
              al.visibility = 'public'
              OR (al.visibility = 'scheduled' AND al.scheduled_publish_at IS NOT NULL AND al.scheduled_publish_at <= now())
            )
            AND public.is_artist_active(al.artist_id)
          )
          OR EXISTS (
            SELECT 1 FROM public.artists a
            WHERE a.id = al.artist_id AND a.owner_id = auth.uid()
          )
          OR public.is_admin(auth.uid())
        )
    )
  );

DROP POLICY IF EXISTS "artists_delete_owner" ON public.artists;
CREATE POLICY "artists_delete_owner"
  ON public.artists FOR DELETE
  TO authenticated
  USING (owner_id = auth.uid() OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "albums_delete_owner" ON public.albums;
CREATE POLICY "albums_delete_owner"
  ON public.albums FOR DELETE
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = albums.artist_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "tracks_delete_owner" ON public.tracks;
CREATE POLICY "tracks_delete_owner"
  ON public.tracks FOR DELETE
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.albums al
      JOIN public.artists a ON a.id = al.artist_id
      WHERE al.id = tracks.album_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "announcements_delete_artist_owner" ON public.announcements;
CREATE POLICY "announcements_delete_artist_owner"
  ON public.announcements FOR DELETE
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR (
      auth.uid() = author_id
      AND EXISTS (
        SELECT 1 FROM public.artists a
        WHERE a.id = announcements.artist_id AND a.owner_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "comments_delete_own" ON public.comments;
CREATE POLICY "comments_delete_own"
  ON public.comments FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "order_items_select_buyer_or_artist" ON public.order_items;
CREATE POLICY "order_items_select_buyer_or_artist"
  ON public.order_items FOR SELECT
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id AND o.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = order_items.artist_id AND a.owner_id = auth.uid()
    )
  );
