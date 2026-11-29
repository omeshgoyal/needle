-- ============================================================================
-- Needle: Independent Music & Editorial Platform
-- Migration 002: Row Level Security (RLS) Policies & Grants for all 18 tables
-- ============================================================================

-- Grant base SQL privileges so PostgREST can evaluate RLS policies for anon / authenticated / service_role
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL ROUTINES IN SCHEMA public TO service_role;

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

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- Enable RLS on all 18 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.genres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.album_genres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listening_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 1. profiles
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_select_public_or_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_public" ON public.profiles;
CREATE POLICY "profiles_select_public"
  ON public.profiles FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_delete_own" ON public.profiles;
CREATE POLICY "profiles_delete_own"
  ON public.profiles FOR DELETE
  USING (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- 2. artists
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "artists_select_public" ON public.artists;
CREATE POLICY "artists_select_public"
  ON public.artists FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "artists_insert_owner" ON public.artists;
CREATE POLICY "artists_insert_owner"
  ON public.artists FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND owner_id = auth.uid());

DROP POLICY IF EXISTS "artists_update_owner" ON public.artists;
CREATE POLICY "artists_update_owner"
  ON public.artists FOR UPDATE
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "artists_delete_owner" ON public.artists;
CREATE POLICY "artists_delete_owner"
  ON public.artists FOR DELETE
  USING (owner_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 3. genres
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "genres_select_public" ON public.genres;
CREATE POLICY "genres_select_public"
  ON public.genres FOR SELECT
  USING (true);

-- ----------------------------------------------------------------------------
-- 4. albums
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "albums_select_published_or_owner" ON public.albums;
CREATE POLICY "albums_select_published_or_owner"
  ON public.albums FOR SELECT
  USING (
    is_published = true
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = albums.artist_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "albums_insert_owner" ON public.albums;
CREATE POLICY "albums_insert_owner"
  ON public.albums FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = albums.artist_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "albums_update_owner" ON public.albums;
CREATE POLICY "albums_update_owner"
  ON public.albums FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = albums.artist_id AND a.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = albums.artist_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "albums_delete_owner" ON public.albums;
CREATE POLICY "albums_delete_owner"
  ON public.albums FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = albums.artist_id AND a.owner_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 5. album_genres
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "album_genres_select_visible" ON public.album_genres;
CREATE POLICY "album_genres_select_visible"
  ON public.album_genres FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.albums al
      WHERE al.id = album_genres.album_id
        AND (
          al.is_published = true
          OR EXISTS (
            SELECT 1 FROM public.artists a
            WHERE a.id = al.artist_id AND a.owner_id = auth.uid()
          )
        )
    )
  );

DROP POLICY IF EXISTS "album_genres_insert_owner" ON public.album_genres;
CREATE POLICY "album_genres_insert_owner"
  ON public.album_genres FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.albums al
      JOIN public.artists a ON a.id = al.artist_id
      WHERE al.id = album_genres.album_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "album_genres_update_owner" ON public.album_genres;
CREATE POLICY "album_genres_update_owner"
  ON public.album_genres FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.albums al
      JOIN public.artists a ON a.id = al.artist_id
      WHERE al.id = album_genres.album_id AND a.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.albums al
      JOIN public.artists a ON a.id = al.artist_id
      WHERE al.id = album_genres.album_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "album_genres_delete_owner" ON public.album_genres;
CREATE POLICY "album_genres_delete_owner"
  ON public.album_genres FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.albums al
      JOIN public.artists a ON a.id = al.artist_id
      WHERE al.id = album_genres.album_id AND a.owner_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 6. tracks
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "tracks_select_published_or_owner" ON public.tracks;
CREATE POLICY "tracks_select_published_or_owner"
  ON public.tracks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.albums al
      WHERE al.id = tracks.album_id
        AND (
          al.is_published = true
          OR EXISTS (
            SELECT 1 FROM public.artists a
            WHERE a.id = al.artist_id AND a.owner_id = auth.uid()
          )
        )
    )
  );

DROP POLICY IF EXISTS "tracks_insert_owner" ON public.tracks;
CREATE POLICY "tracks_insert_owner"
  ON public.tracks FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.albums al
      JOIN public.artists a ON a.id = al.artist_id
      WHERE al.id = tracks.album_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "tracks_update_owner" ON public.tracks;
CREATE POLICY "tracks_update_owner"
  ON public.tracks FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.albums al
      JOIN public.artists a ON a.id = al.artist_id
      WHERE al.id = tracks.album_id AND a.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.albums al
      JOIN public.artists a ON a.id = al.artist_id
      WHERE al.id = tracks.album_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "tracks_delete_owner" ON public.tracks;
CREATE POLICY "tracks_delete_owner"
  ON public.tracks FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.albums al
      JOIN public.artists a ON a.id = al.artist_id
      WHERE al.id = tracks.album_id AND a.owner_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 7. follows
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "follows_select_public" ON public.follows;
CREATE POLICY "follows_select_public"
  ON public.follows FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "follows_insert_own" ON public.follows;
CREATE POLICY "follows_insert_own"
  ON public.follows FOR INSERT
  WITH CHECK (auth.uid() = follower_id);

DROP POLICY IF EXISTS "follows_delete_own" ON public.follows;
CREATE POLICY "follows_delete_own"
  ON public.follows FOR DELETE
  USING (auth.uid() = follower_id);

-- ----------------------------------------------------------------------------
-- 8. wishlist
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "wishlist_select_own" ON public.wishlist;
CREATE POLICY "wishlist_select_own"
  ON public.wishlist FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "wishlist_insert_own" ON public.wishlist;
CREATE POLICY "wishlist_insert_own"
  ON public.wishlist FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "wishlist_delete_own" ON public.wishlist;
CREATE POLICY "wishlist_delete_own"
  ON public.wishlist FOR DELETE
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 9. likes
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "likes_select_public" ON public.likes;
CREATE POLICY "likes_select_public"
  ON public.likes FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "likes_insert_own" ON public.likes;
CREATE POLICY "likes_insert_own"
  ON public.likes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "likes_delete_own" ON public.likes;
CREATE POLICY "likes_delete_own"
  ON public.likes FOR DELETE
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 10. carts
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "carts_select_own" ON public.carts;
CREATE POLICY "carts_select_own"
  ON public.carts FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "carts_insert_own" ON public.carts;
CREATE POLICY "carts_insert_own"
  ON public.carts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "carts_update_own" ON public.carts;
CREATE POLICY "carts_update_own"
  ON public.carts FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "carts_delete_own" ON public.carts;
CREATE POLICY "carts_delete_own"
  ON public.carts FOR DELETE
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 11. cart_items
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "cart_items_select_own" ON public.cart_items;
CREATE POLICY "cart_items_select_own"
  ON public.cart_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id AND c.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "cart_items_insert_own" ON public.cart_items;
CREATE POLICY "cart_items_insert_own"
  ON public.cart_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id AND c.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "cart_items_update_own" ON public.cart_items;
CREATE POLICY "cart_items_update_own"
  ON public.cart_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id AND c.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id AND c.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "cart_items_delete_own" ON public.cart_items;
CREATE POLICY "cart_items_delete_own"
  ON public.cart_items FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id AND c.user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 12. orders
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "orders_select_own" ON public.orders;
CREATE POLICY "orders_select_own"
  ON public.orders FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "orders_insert_own" ON public.orders;
CREATE POLICY "orders_insert_own"
  ON public.orders FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "orders_update_own" ON public.orders;
CREATE POLICY "orders_update_own"
  ON public.orders FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "orders_delete_own" ON public.orders;
CREATE POLICY "orders_delete_own"
  ON public.orders FOR DELETE
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 13. order_items
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "order_items_select_buyer_or_artist" ON public.order_items;
CREATE POLICY "order_items_select_buyer_or_artist"
  ON public.order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id AND o.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = order_items.artist_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "order_items_insert_own" ON public.order_items;
CREATE POLICY "order_items_insert_own"
  ON public.order_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id AND o.user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 14. user_collections
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "user_collections_select_public_or_own" ON public.user_collections;
CREATE POLICY "user_collections_select_public_or_own"
  ON public.user_collections FOR SELECT
  USING (is_public = true OR auth.uid() = user_id);

DROP POLICY IF EXISTS "user_collections_insert_own" ON public.user_collections;
CREATE POLICY "user_collections_insert_own"
  ON public.user_collections FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_collections_update_own" ON public.user_collections;
CREATE POLICY "user_collections_update_own"
  ON public.user_collections FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_collections_delete_own" ON public.user_collections;
CREATE POLICY "user_collections_delete_own"
  ON public.user_collections FOR DELETE
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 15. collection_items
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "collection_items_select_public_or_own" ON public.collection_items;
CREATE POLICY "collection_items_select_public_or_own"
  ON public.collection_items FOR SELECT
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.user_collections uc
      WHERE uc.id = collection_items.collection_id AND uc.is_public = true
    )
  );

DROP POLICY IF EXISTS "collection_items_insert_own" ON public.collection_items;
CREATE POLICY "collection_items_insert_own"
  ON public.collection_items FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.user_collections uc
      WHERE uc.id = collection_items.collection_id AND uc.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "collection_items_update_own" ON public.collection_items;
CREATE POLICY "collection_items_update_own"
  ON public.collection_items FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "collection_items_delete_own" ON public.collection_items;
CREATE POLICY "collection_items_delete_own"
  ON public.collection_items FOR DELETE
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 16. comments
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "comments_select_public" ON public.comments;
CREATE POLICY "comments_select_public"
  ON public.comments FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "comments_insert_own" ON public.comments;
CREATE POLICY "comments_insert_own"
  ON public.comments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "comments_update_own" ON public.comments;
CREATE POLICY "comments_update_own"
  ON public.comments FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "comments_delete_own" ON public.comments;
CREATE POLICY "comments_delete_own"
  ON public.comments FOR DELETE
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 17. listening_history
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "listening_history_select_own" ON public.listening_history;
CREATE POLICY "listening_history_select_own"
  ON public.listening_history FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "listening_history_insert_own" ON public.listening_history;
CREATE POLICY "listening_history_insert_own"
  ON public.listening_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "listening_history_delete_own" ON public.listening_history;
CREATE POLICY "listening_history_delete_own"
  ON public.listening_history FOR DELETE
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 18. announcements
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "announcements_select_public" ON public.announcements;
CREATE POLICY "announcements_select_public"
  ON public.announcements FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "announcements_insert_artist_owner" ON public.announcements;
CREATE POLICY "announcements_insert_artist_owner"
  ON public.announcements FOR INSERT
  WITH CHECK (
    auth.uid() = author_id
    AND EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = announcements.artist_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "announcements_update_artist_owner" ON public.announcements;
CREATE POLICY "announcements_update_artist_owner"
  ON public.announcements FOR UPDATE
  USING (
    auth.uid() = author_id
    AND EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = announcements.artist_id AND a.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.uid() = author_id
    AND EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = announcements.artist_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "announcements_delete_artist_owner" ON public.announcements;
CREATE POLICY "announcements_delete_artist_owner"
  ON public.announcements FOR DELETE
  USING (
    auth.uid() = author_id
    AND EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = announcements.artist_id AND a.owner_id = auth.uid()
    )
  );
