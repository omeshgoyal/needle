-- ============================================================================
-- Needle: Independent Music & Editorial Platform
-- Migration 007: Playlists, Notifications, Reviews, Discount & Download Codes,
--                Fan-Artist Messaging, Subscriptions, Private Streams &
--                Listening Parties
-- ============================================================================
-- Idempotent migration safe for fresh and existing Supabase databases.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Playlists & Playlist Tracks
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.playlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 120),
  slug TEXT,
  description TEXT NOT NULL DEFAULT '',
  cover_url TEXT,
  is_public BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_playlists_user_id ON public.playlists(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_playlists_public ON public.playlists(is_public, updated_at DESC) WHERE is_public = true;

DROP TRIGGER IF EXISTS trg_playlists_updated_at ON public.playlists;
CREATE TRIGGER trg_playlists_updated_at
  BEFORE UPDATE ON public.playlists
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.playlist_tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  playlist_id UUID NOT NULL REFERENCES public.playlists(id) ON DELETE CASCADE,
  track_id UUID NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  album_id UUID REFERENCES public.albums(id) ON DELETE CASCADE,
  position INT NOT NULL DEFAULT 0 CHECK (position >= 0),
  added_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (playlist_id, track_id)
);

CREATE INDEX IF NOT EXISTS idx_playlist_tracks_playlist_id ON public.playlist_tracks(playlist_id, position, added_at);
CREATE INDEX IF NOT EXISTS idx_playlist_tracks_track_id ON public.playlist_tracks(track_id);

-- ----------------------------------------------------------------------------
-- 2. Notification Preferences & Notifications
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  new_releases BOOLEAN NOT NULL DEFAULT true,
  artist_announcements BOOLEAN NOT NULL DEFAULT true,
  order_updates BOOLEAN NOT NULL DEFAULT true,
  direct_messages BOOLEAN NOT NULL DEFAULT true,
  listening_parties BOOLEAN NOT NULL DEFAULT true,
  subscription_updates BOOLEAN NOT NULL DEFAULT true,
  moderation_alerts BOOLEAN NOT NULL DEFAULT true,
  email_digest TEXT NOT NULL DEFAULT 'instant' CHECK (email_digest IN ('instant', 'daily', 'weekly', 'off')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_notification_preferences_updated_at ON public.notification_preferences;
CREATE TRIGGER trg_notification_preferences_updated_at
  BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Auto-create notification_preferences whenever a profile is created
CREATE OR REPLACE FUNCTION public.ensure_notification_preferences()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notification_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_ensure_notification_prefs ON public.profiles;
CREATE TRIGGER trg_profiles_ensure_notification_prefs
  AFTER INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.ensure_notification_preferences();

INSERT INTO public.notification_preferences (user_id)
SELECT id FROM public.profiles
ON CONFLICT (user_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (
    type IN (
      'new_release',
      'announcement',
      'order_update',
      'shipment_update',
      'message',
      'listening_party',
      'subscription',
      'artist_application',
      'moderation',
      'system'
    )
  ),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 200),
  body TEXT NOT NULL DEFAULT '',
  link_url TEXT,
  entity_type TEXT,
  entity_id UUID,
  is_read BOOLEAN NOT NULL DEFAULT false,
  read_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);

-- ----------------------------------------------------------------------------
-- 3. Comments Enhancement & Dedicated Reviews Table
-- ----------------------------------------------------------------------------
ALTER TABLE public.comments
  ADD COLUMN IF NOT EXISTS is_edited BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS is_moderated_hidden BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS verified_purchase BOOLEAN NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.handle_comment_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF NOT (public.is_privileged_db_role() OR public.is_admin(auth.uid())) THEN
    IF NEW.is_moderated_hidden IS DISTINCT FROM OLD.is_moderated_hidden
       OR NEW.verified_purchase IS DISTINCT FROM OLD.verified_purchase THEN
      RAISE EXCEPTION 'Insufficient privileges to modify comment moderation or purchase flags.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  IF NEW.content IS DISTINCT FROM OLD.content OR NEW.rating IS DISTINCT FROM OLD.rating THEN
    NEW.is_edited = true;
    NEW.edited_at = now();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_comments_handle_update ON public.comments;
CREATE TRIGGER trg_comments_handle_update
  BEFORE UPDATE ON public.comments
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_comment_update();

CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  album_id UUID NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT '' CHECK (char_length(title) <= 160),
  body TEXT NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 4000),
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  verified_purchase BOOLEAN NOT NULL DEFAULT false,
  is_edited BOOLEAN NOT NULL DEFAULT false,
  edited_at TIMESTAMPTZ,
  is_moderated_hidden BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, album_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_album_id ON public.reviews(album_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON public.reviews(user_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_reviews_updated_at ON public.reviews;
CREATE TRIGGER trg_reviews_updated_at
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_review_write()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF NOT (public.is_privileged_db_role() OR public.is_admin(auth.uid())) THEN
    IF TG_OP = 'INSERT' THEN
      NEW.is_moderated_hidden = false;
      NEW.verified_purchase = EXISTS (
        SELECT 1 FROM public.collection_items ci
        WHERE ci.user_id = NEW.user_id AND ci.album_id = NEW.album_id
      );
      RETURN NEW;
    END IF;

    IF NEW.is_moderated_hidden IS DISTINCT FROM OLD.is_moderated_hidden
       OR NEW.verified_purchase IS DISTINCT FROM OLD.verified_purchase THEN
      RAISE EXCEPTION 'Insufficient privileges to modify review moderation or purchase flags.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND (
    NEW.title IS DISTINCT FROM OLD.title
    OR NEW.body IS DISTINCT FROM OLD.body
    OR NEW.rating IS DISTINCT FROM OLD.rating
  ) THEN
    NEW.is_edited = true;
    NEW.edited_at = now();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reviews_handle_write ON public.reviews;
CREATE TRIGGER trg_reviews_handle_write
  BEFORE INSERT OR UPDATE ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_review_write();

-- ----------------------------------------------------------------------------
-- 4. Discount Codes & Redemptions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.discount_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id UUID NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  code TEXT NOT NULL CHECK (char_length(trim(code)) BETWEEN 2 AND 40),
  description TEXT NOT NULL DEFAULT '',
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed_amount')),
  discount_value NUMERIC(10,2) NOT NULL CHECK (discount_value > 0),
  min_order_amount NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  applies_to_album_id UUID REFERENCES public.albums(id) ON DELETE CASCADE,
  applies_to_product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  max_uses INT CHECK (max_uses IS NULL OR max_uses > 0),
  max_uses_per_user INT NOT NULL DEFAULT 1 CHECK (max_uses_per_user > 0),
  uses_count INT NOT NULL DEFAULT 0 CHECK (uses_count >= 0),
  starts_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (discount_type <> 'percentage' OR discount_value <= 100)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_discount_codes_artist_code_ci
  ON public.discount_codes(artist_id, upper(trim(code)));
CREATE INDEX IF NOT EXISTS idx_discount_codes_artist_active
  ON public.discount_codes(artist_id, is_active);

DROP TRIGGER IF EXISTS trg_discount_codes_updated_at ON public.discount_codes;
CREATE TRIGGER trg_discount_codes_updated_at
  BEFORE UPDATE ON public.discount_codes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Link orders.discount_code_id FK now that discount_codes exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'orders_discount_code_id_fkey'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_discount_code_id_fkey
      FOREIGN KEY (discount_code_id) REFERENCES public.discount_codes(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.discount_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  discount_code_id UUID NOT NULL REFERENCES public.discount_codes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  discount_applied NUMERIC(10,2) NOT NULL CHECK (discount_applied >= 0),
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_discount_redemptions_code_user
  ON public.discount_redemptions(discount_code_id, user_id);
CREATE INDEX IF NOT EXISTS idx_discount_redemptions_order_id
  ON public.discount_redemptions(order_id) WHERE order_id IS NOT NULL;

-- Safe RPC to validate a single discount code without exposing all codes
CREATE OR REPLACE FUNCTION public.validate_discount_code(p_artist_id UUID, p_code TEXT)
RETURNS TABLE (
  id UUID,
  artist_id UUID,
  code TEXT,
  discount_type TEXT,
  discount_value NUMERIC,
  min_order_amount NUMERIC,
  applies_to_album_id UUID,
  applies_to_product_id UUID,
  is_valid BOOLEAN,
  reason TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  dc RECORD;
  user_uses INT := 0;
BEGIN
  SELECT * INTO dc
  FROM public.discount_codes
  WHERE discount_codes.artist_id = p_artist_id
    AND upper(trim(discount_codes.code)) = upper(trim(p_code))
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN QUERY SELECT NULL::UUID, p_artist_id, p_code, NULL::TEXT, NULL::NUMERIC, NULL::NUMERIC, NULL::UUID, NULL::UUID, false, 'Discount code not found.'::TEXT;
    RETURN;
  END IF;

  IF NOT dc.is_active THEN
    RETURN QUERY SELECT dc.id, dc.artist_id, dc.code, dc.discount_type, dc.discount_value, dc.min_order_amount, dc.applies_to_album_id, dc.applies_to_product_id, false, 'Discount code is inactive.'::TEXT;
    RETURN;
  END IF;

  IF dc.starts_at > now() THEN
    RETURN QUERY SELECT dc.id, dc.artist_id, dc.code, dc.discount_type, dc.discount_value, dc.min_order_amount, dc.applies_to_album_id, dc.applies_to_product_id, false, 'Discount code is not active yet.'::TEXT;
    RETURN;
  END IF;

  IF dc.expires_at IS NOT NULL AND dc.expires_at < now() THEN
    RETURN QUERY SELECT dc.id, dc.artist_id, dc.code, dc.discount_type, dc.discount_value, dc.min_order_amount, dc.applies_to_album_id, dc.applies_to_product_id, false, 'Discount code has expired.'::TEXT;
    RETURN;
  END IF;

  IF dc.max_uses IS NOT NULL AND dc.uses_count >= dc.max_uses THEN
    RETURN QUERY SELECT dc.id, dc.artist_id, dc.code, dc.discount_type, dc.discount_value, dc.min_order_amount, dc.applies_to_album_id, dc.applies_to_product_id, false, 'Discount code usage limit reached.'::TEXT;
    RETURN;
  END IF;

  IF auth.uid() IS NOT NULL THEN
    SELECT count(*) INTO user_uses
    FROM public.discount_redemptions dr
    WHERE dr.discount_code_id = dc.id AND dr.user_id = auth.uid();

    IF user_uses >= dc.max_uses_per_user THEN
      RETURN QUERY SELECT dc.id, dc.artist_id, dc.code, dc.discount_type, dc.discount_value, dc.min_order_amount, dc.applies_to_album_id, dc.applies_to_product_id, false, 'You have already used this discount code.'::TEXT;
      RETURN;
    END IF;
  END IF;

  RETURN QUERY SELECT dc.id, dc.artist_id, dc.code, dc.discount_type, dc.discount_value, dc.min_order_amount, dc.applies_to_album_id, dc.applies_to_product_id, true, 'Valid discount code.'::TEXT;
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. Download Codes & Code Redemptions (Yum Codes)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.download_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id UUID NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  album_id UUID NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  code TEXT UNIQUE NOT NULL CHECK (char_length(trim(code)) BETWEEN 4 AND 40),
  batch_name TEXT,
  is_redeemed BOOLEAN NOT NULL DEFAULT false,
  redeemed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  redeemed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_download_codes_artist_album ON public.download_codes(artist_id, album_id, is_redeemed);
CREATE INDEX IF NOT EXISTS idx_download_codes_code_ci ON public.download_codes(upper(trim(code)));

CREATE TABLE IF NOT EXISTS public.code_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  download_code_id UUID UNIQUE NOT NULL REFERENCES public.download_codes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  album_id UUID NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  collection_item_id UUID REFERENCES public.collection_items(id) ON DELETE SET NULL,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_code_redemptions_user_id ON public.code_redemptions(user_id, redeemed_at DESC);

-- Atomic download code redemption RPC
CREATE OR REPLACE FUNCTION public.redeem_download_code(p_code TEXT)
RETURNS TABLE (
  success BOOLEAN,
  message TEXT,
  album_id UUID,
  collection_item_id UUID
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_code_row RECORD;
  v_collection_id UUID;
  v_collection_item_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN QUERY SELECT false, 'Authentication required.'::TEXT, NULL::UUID, NULL::UUID;
    RETURN;
  END IF;

  IF public.is_user_suspended(v_user_id) THEN
    RETURN QUERY SELECT false, 'Account is suspended.'::TEXT, NULL::UUID, NULL::UUID;
    RETURN;
  END IF;

  SELECT * INTO v_code_row
  FROM public.download_codes dc
  WHERE upper(trim(dc.code)) = upper(trim(p_code))
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'Invalid download code.'::TEXT, NULL::UUID, NULL::UUID;
    RETURN;
  END IF;

  IF v_code_row.is_redeemed THEN
    RETURN QUERY SELECT false, 'This download code has already been redeemed.'::TEXT, v_code_row.album_id, NULL::UUID;
    RETURN;
  END IF;

  IF v_code_row.expires_at IS NOT NULL AND v_code_row.expires_at < now() THEN
    RETURN QUERY SELECT false, 'This download code has expired.'::TEXT, v_code_row.album_id, NULL::UUID;
    RETURN;
  END IF;

  INSERT INTO public.user_collections (user_id)
  VALUES (v_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT uc.id INTO v_collection_id
  FROM public.user_collections uc
  WHERE uc.user_id = v_user_id;

  INSERT INTO public.collection_items (
    collection_id,
    user_id,
    album_id,
    format,
    price_paid
  )
  VALUES (
    v_collection_id,
    v_user_id,
    v_code_row.album_id,
    'digital',
    0.00
  )
  ON CONFLICT (user_id, album_id, format) WHERE album_id IS NOT NULL
  DO UPDATE SET format = EXCLUDED.format
  RETURNING id INTO v_collection_item_id;

  UPDATE public.download_codes
  SET
    is_redeemed = true,
    redeemed_by = v_user_id,
    redeemed_at = now()
  WHERE id = v_code_row.id;

  INSERT INTO public.code_redemptions (
    download_code_id,
    user_id,
    album_id,
    collection_item_id
  )
  VALUES (
    v_code_row.id,
    v_user_id,
    v_code_row.album_id,
    v_collection_item_id
  );

  RETURN QUERY SELECT true, 'Download code redeemed and added to your collection.'::TEXT, v_code_row.album_id, v_collection_item_id;
END;
$$;

-- ----------------------------------------------------------------------------
-- 6. Fan-Artist Conversations & Private Direct Messages
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id UUID REFERENCES public.artists(id) ON DELETE CASCADE,
  participant_a_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  participant_b_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL DEFAULT '',
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_message_preview TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (participant_a_id <> participant_b_id)
);

CREATE INDEX IF NOT EXISTS idx_conversations_part_a ON public.conversations(participant_a_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_part_b ON public.conversations(participant_b_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_artist_id ON public.conversations(artist_id) WHERE artist_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_conversations_unique_pair_artist
  ON public.conversations(
    LEAST(participant_a_id, participant_b_id),
    GREATEST(participant_a_id, participant_b_id),
    COALESCE(artist_id, '00000000-0000-0000-0000-000000000000'::uuid)
  );

DROP TRIGGER IF EXISTS trg_conversations_updated_at ON public.conversations;
CREATE TRIGGER trg_conversations_updated_at
  BEFORE UPDATE ON public.conversations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 5000),
  is_read BOOLEAN NOT NULL DEFAULT false,
  read_at TIMESTAMPTZ,
  is_moderated_hidden BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON public.messages(conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON public.messages(sender_id);

CREATE OR REPLACE FUNCTION public.sync_conversation_last_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.conversations
  SET
    last_message_at = NEW.created_at,
    last_message_preview = left(NEW.body, 140),
    updated_at = now()
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_messages_sync_conversation ON public.messages;
CREATE TRIGGER trg_messages_sync_conversation
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_conversation_last_message();

CREATE OR REPLACE FUNCTION public.protect_message_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF public.is_privileged_db_role() OR public.is_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF NEW.conversation_id IS DISTINCT FROM OLD.conversation_id
     OR NEW.sender_id IS DISTINCT FROM OLD.sender_id
     OR NEW.body IS DISTINCT FROM OLD.body
     OR NEW.is_moderated_hidden IS DISTINCT FROM OLD.is_moderated_hidden
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Messages cannot be edited after sending.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_messages_protect_update ON public.messages;
CREATE TRIGGER trg_messages_protect_update
  BEFORE UPDATE ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_message_update();

CREATE OR REPLACE FUNCTION public.protect_conversation_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF public.is_privileged_db_role() OR public.is_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF NEW.participant_a_id IS DISTINCT FROM OLD.participant_a_id
     OR NEW.participant_b_id IS DISTINCT FROM OLD.participant_b_id
     OR NEW.artist_id IS DISTINCT FROM OLD.artist_id
     OR NEW.last_message_at IS DISTINCT FROM OLD.last_message_at
     OR NEW.last_message_preview IS DISTINCT FROM OLD.last_message_preview
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Insufficient privileges to alter conversation participants or metadata.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_conversations_protect_fields ON public.conversations;
CREATE TRIGGER trg_conversations_protect_fields
  BEFORE UPDATE ON public.conversations
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_conversation_fields();

-- ----------------------------------------------------------------------------
-- 7. Artist Subscription Tiers & Simulated Fan Subscriptions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subscription_tiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id UUID NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 100),
  description TEXT NOT NULL DEFAULT '',
  price_monthly NUMERIC(10,2) NOT NULL CHECK (price_monthly >= 0),
  currency TEXT NOT NULL DEFAULT 'USD',
  perks TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_subscription_tiers_artist_id ON public.subscription_tiers(artist_id, sort_order, is_active);

DROP TRIGGER IF EXISTS trg_subscription_tiers_updated_at ON public.subscription_tiers;
CREATE TRIGGER trg_subscription_tiers_updated_at
  BEFORE UPDATE ON public.subscription_tiers
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  artist_id UUID NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  tier_id UUID NOT NULL REFERENCES public.subscription_tiers(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'cancelled', 'expired')),
  is_simulated BOOLEAN NOT NULL DEFAULT true,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  current_period_end TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '30 days'),
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_active_user_artist
  ON public.subscriptions(user_id, artist_id)
  WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id, status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_artist_id ON public.subscriptions(artist_id, status);

DROP TRIGGER IF EXISTS trg_subscriptions_updated_at ON public.subscriptions;
CREATE TRIGGER trg_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.protect_subscription_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF public.is_privileged_db_role() OR public.is_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.artist_id IS DISTINCT FROM OLD.artist_id
     OR NEW.is_simulated IS DISTINCT FROM OLD.is_simulated
     OR NEW.started_at IS DISTINCT FROM OLD.started_at
     OR NEW.current_period_end > OLD.current_period_end THEN
    RAISE EXCEPTION 'Insufficient privileges to alter subscription billing or ownership fields.'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.tier_id IS DISTINCT FROM OLD.tier_id THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.subscription_tiers st
      WHERE st.id = NEW.tier_id
        AND st.artist_id = OLD.artist_id
        AND st.is_active = true
    ) THEN
      RAISE EXCEPTION 'Target subscription tier is invalid or inactive for this artist.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_subscriptions_protect_fields ON public.subscriptions;
CREATE TRIGGER trg_subscriptions_protect_fields
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_subscription_fields();

-- ----------------------------------------------------------------------------
-- 8. Private Stream Links
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.private_stream_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id UUID NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  album_id UUID NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL CHECK (char_length(trim(token)) >= 12),
  label TEXT NOT NULL DEFAULT '',
  max_plays INT CHECK (max_plays IS NULL OR max_plays > 0),
  play_count INT NOT NULL DEFAULT 0 CHECK (play_count >= 0),
  expires_at TIMESTAMPTZ,
  is_revoked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_private_stream_links_album_id ON public.private_stream_links(album_id);
CREATE INDEX IF NOT EXISTS idx_private_stream_links_artist_id ON public.private_stream_links(artist_id);
CREATE INDEX IF NOT EXISTS idx_private_stream_links_token ON public.private_stream_links(token);

-- ----------------------------------------------------------------------------
-- 9. Listening Parties, Participants & Party Chat Messages
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.listening_parties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id UUID NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  album_id UUID NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  host_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 160),
  description TEXT NOT NULL DEFAULT '',
  scheduled_start_at TIMESTAMPTZ NOT NULL,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'live', 'ended', 'cancelled')),
  current_track_id UUID REFERENCES public.tracks(id) ON DELETE SET NULL,
  playback_position_seconds INT NOT NULL DEFAULT 0 CHECK (playback_position_seconds >= 0),
  is_public BOOLEAN NOT NULL DEFAULT true,
  is_moderated_hidden BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_listening_parties_status_start ON public.listening_parties(status, scheduled_start_at);
CREATE INDEX IF NOT EXISTS idx_listening_parties_artist_id ON public.listening_parties(artist_id);
CREATE INDEX IF NOT EXISTS idx_listening_parties_album_id ON public.listening_parties(album_id);

DROP TRIGGER IF EXISTS trg_listening_parties_updated_at ON public.listening_parties;
CREATE TRIGGER trg_listening_parties_updated_at
  BEFORE UPDATE ON public.listening_parties
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.listening_party_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  party_id UUID NOT NULL REFERENCES public.listening_parties(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'listener' CHECK (role IN ('host', 'moderator', 'listener')),
  last_message TEXT,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (party_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_listening_party_participants_party_id ON public.listening_party_participants(party_id);
CREATE INDEX IF NOT EXISTS idx_listening_party_participants_user_id ON public.listening_party_participants(user_id);

CREATE TABLE IF NOT EXISTS public.listening_party_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  party_id UUID NOT NULL REFERENCES public.listening_parties(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(trim(content)) BETWEEN 1 AND 1000),
  is_moderated_hidden BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_listening_party_messages_party_id ON public.listening_party_messages(party_id, created_at ASC);

-- ----------------------------------------------------------------------------
-- 10. Enable RLS, Grants & Strict Policies for All New Tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.playlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playlist_tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discount_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discount_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.download_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.code_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_stream_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listening_parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listening_party_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listening_party_messages ENABLE ROW LEVEL SECURITY;

-- Grants for anon
GRANT SELECT ON
  public.playlists,
  public.playlist_tracks,
  public.reviews,
  public.subscription_tiers,
  public.listening_parties,
  public.listening_party_participants,
  public.listening_party_messages
TO anon;

-- Grants for authenticated
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.playlists,
  public.playlist_tracks,
  public.notification_preferences,
  public.notifications,
  public.reviews,
  public.discount_codes,
  public.discount_redemptions,
  public.download_codes,
  public.code_redemptions,
  public.conversations,
  public.messages,
  public.subscription_tiers,
  public.subscriptions,
  public.private_stream_links,
  public.listening_parties,
  public.listening_party_participants,
  public.listening_party_messages
TO authenticated;

GRANT ALL PRIVILEGES ON
  public.playlists,
  public.playlist_tracks,
  public.notification_preferences,
  public.notifications,
  public.reviews,
  public.discount_codes,
  public.discount_redemptions,
  public.download_codes,
  public.code_redemptions,
  public.conversations,
  public.messages,
  public.subscription_tiers,
  public.subscriptions,
  public.private_stream_links,
  public.listening_parties,
  public.listening_party_participants,
  public.listening_party_messages
TO service_role;

CREATE OR REPLACE FUNCTION public.is_discount_code_redeemable(p_discount_code_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.discount_codes dc
    WHERE dc.id = p_discount_code_id
      AND dc.is_active = true
      AND dc.starts_at <= now()
      AND (dc.expires_at IS NULL OR dc.expires_at >= now())
      AND (dc.max_uses IS NULL OR dc.uses_count < dc.max_uses)
  );
$$;

GRANT EXECUTE ON FUNCTION
  public.ensure_notification_preferences(),
  public.handle_comment_update(),
  public.handle_review_write(),
  public.validate_discount_code(UUID, TEXT),
  public.is_discount_code_redeemable(UUID),
  public.redeem_download_code(TEXT),
  public.sync_conversation_last_message(),
  public.protect_message_update(),
  public.protect_conversation_fields(),
  public.protect_subscription_fields()
TO authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.validate_discount_code(UUID, TEXT) TO anon;

-- playlists RLS: private playlists strictly owner-only
DROP POLICY IF EXISTS "playlists_select_public_or_own" ON public.playlists;
CREATE POLICY "playlists_select_public_or_own"
  ON public.playlists FOR SELECT
  USING (is_public = true OR auth.uid() = user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "playlists_insert_own" ON public.playlists;
CREATE POLICY "playlists_insert_own"
  ON public.playlists FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND NOT public.is_user_suspended(auth.uid()));

DROP POLICY IF EXISTS "playlists_update_own" ON public.playlists;
CREATE POLICY "playlists_update_own"
  ON public.playlists FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "playlists_delete_own" ON public.playlists;
CREATE POLICY "playlists_delete_own"
  ON public.playlists FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

-- playlist_tracks RLS
DROP POLICY IF EXISTS "playlist_tracks_select_visible" ON public.playlist_tracks;
CREATE POLICY "playlist_tracks_select_visible"
  ON public.playlist_tracks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.playlists pl
      WHERE pl.id = playlist_tracks.playlist_id
        AND (pl.is_public = true OR pl.user_id = auth.uid() OR public.is_admin(auth.uid()))
    )
  );

DROP POLICY IF EXISTS "playlist_tracks_manage_own" ON public.playlist_tracks;
CREATE POLICY "playlist_tracks_manage_own"
  ON public.playlist_tracks FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.playlists pl
      WHERE pl.id = playlist_tracks.playlist_id AND pl.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.playlists pl
      WHERE pl.id = playlist_tracks.playlist_id AND pl.user_id = auth.uid()
    )
  );

-- notification_preferences RLS: strictly own
DROP POLICY IF EXISTS "notification_preferences_select_own" ON public.notification_preferences;
CREATE POLICY "notification_preferences_select_own"
  ON public.notification_preferences FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notification_preferences_insert_own" ON public.notification_preferences;
CREATE POLICY "notification_preferences_insert_own"
  ON public.notification_preferences FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "notification_preferences_update_own" ON public.notification_preferences;
CREATE POLICY "notification_preferences_update_own"
  ON public.notification_preferences FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- notifications RLS: strictly own read/update/delete; admin/server insert
DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_insert_admin_or_system" ON public.notifications;
CREATE POLICY "notifications_insert_admin_or_system"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_delete_own" ON public.notifications;
CREATE POLICY "notifications_delete_own"
  ON public.notifications FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- comments RLS update (hide moderated comments from public)
DROP POLICY IF EXISTS "comments_select_public" ON public.comments;
CREATE POLICY "comments_select_public"
  ON public.comments FOR SELECT
  USING (
    is_moderated_hidden = false
    OR auth.uid() = user_id
    OR public.is_admin(auth.uid())
  );

-- reviews RLS
DROP POLICY IF EXISTS "reviews_select_visible" ON public.reviews;
CREATE POLICY "reviews_select_visible"
  ON public.reviews FOR SELECT
  USING (
    is_moderated_hidden = false
    OR auth.uid() = user_id
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "reviews_insert_own" ON public.reviews;
CREATE POLICY "reviews_insert_own"
  ON public.reviews FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND NOT public.is_user_suspended(auth.uid()));

DROP POLICY IF EXISTS "reviews_update_own_or_admin" ON public.reviews;
CREATE POLICY "reviews_update_own_or_admin"
  ON public.reviews FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "reviews_delete_own_or_admin" ON public.reviews;
CREATE POLICY "reviews_delete_own_or_admin"
  ON public.reviews FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

-- discount_codes RLS: artist owner & admin only (validation via validate_discount_code or server)
DROP POLICY IF EXISTS "discount_codes_select_owner_or_admin" ON public.discount_codes;
CREATE POLICY "discount_codes_select_owner_or_admin"
  ON public.discount_codes FOR SELECT
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = discount_codes.artist_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "discount_codes_manage_owner_or_admin" ON public.discount_codes;
CREATE POLICY "discount_codes_manage_owner_or_admin"
  ON public.discount_codes FOR ALL
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = discount_codes.artist_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = discount_codes.artist_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  );

-- discount_redemptions RLS
DROP POLICY IF EXISTS "discount_redemptions_select_own_or_artist" ON public.discount_redemptions;
CREATE POLICY "discount_redemptions_select_own_or_artist"
  ON public.discount_redemptions FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.discount_codes dc
      JOIN public.artists a ON a.id = dc.artist_id
      WHERE dc.id = discount_redemptions.discount_code_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "discount_redemptions_insert_own" ON public.discount_redemptions;
CREATE POLICY "discount_redemptions_insert_own"
  ON public.discount_redemptions FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin(auth.uid())
    OR (
      auth.uid() = user_id
      AND order_id IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.orders o
        WHERE o.id = discount_redemptions.order_id AND o.user_id = auth.uid()
      )
      AND public.is_discount_code_redeemable(discount_redemptions.discount_code_id)
    )
  );

-- download_codes RLS: strictly artist owner & admin
DROP POLICY IF EXISTS "download_codes_select_owner_or_admin" ON public.download_codes;
CREATE POLICY "download_codes_select_owner_or_admin"
  ON public.download_codes FOR SELECT
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = download_codes.artist_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "download_codes_manage_owner_or_admin" ON public.download_codes;
CREATE POLICY "download_codes_manage_owner_or_admin"
  ON public.download_codes FOR ALL
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = download_codes.artist_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = download_codes.artist_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  );

-- code_redemptions RLS
DROP POLICY IF EXISTS "code_redemptions_select_own_or_artist" ON public.code_redemptions;
CREATE POLICY "code_redemptions_select_own_or_artist"
  ON public.code_redemptions FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.download_codes dc
      JOIN public.artists a ON a.id = dc.artist_id
      WHERE dc.id = code_redemptions.download_code_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "code_redemptions_insert_admin_or_system" ON public.code_redemptions;
CREATE POLICY "code_redemptions_insert_admin_or_system"
  ON public.code_redemptions FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

-- conversations RLS: strictly participants ONLY
DROP POLICY IF EXISTS "conversations_select_participants" ON public.conversations;
CREATE POLICY "conversations_select_participants"
  ON public.conversations FOR SELECT
  TO authenticated
  USING (auth.uid() = participant_a_id OR auth.uid() = participant_b_id);

DROP POLICY IF EXISTS "conversations_insert_participants" ON public.conversations;
CREATE POLICY "conversations_insert_participants"
  ON public.conversations FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.uid() = participant_a_id OR auth.uid() = participant_b_id)
    AND NOT public.is_user_suspended(auth.uid())
    AND (
      artist_id IS NULL
      OR public.is_artist_active(artist_id)
    )
  );

DROP POLICY IF EXISTS "conversations_update_participants" ON public.conversations;
CREATE POLICY "conversations_update_participants"
  ON public.conversations FOR UPDATE
  TO authenticated
  USING (auth.uid() = participant_a_id OR auth.uid() = participant_b_id)
  WITH CHECK (auth.uid() = participant_a_id OR auth.uid() = participant_b_id);

-- messages RLS: strictly conversation participants ONLY
DROP POLICY IF EXISTS "messages_select_participants" ON public.messages;
CREATE POLICY "messages_select_participants"
  ON public.messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND (c.participant_a_id = auth.uid() OR c.participant_b_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "messages_insert_participant_sender" ON public.messages;
CREATE POLICY "messages_insert_participant_sender"
  ON public.messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND NOT public.is_user_suspended(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND (c.participant_a_id = auth.uid() OR c.participant_b_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "messages_update_recipient_read" ON public.messages;
CREATE POLICY "messages_update_recipient_read"
  ON public.messages FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND (c.participant_a_id = auth.uid() OR c.participant_b_id = auth.uid())
    )
    AND auth.uid() <> sender_id
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND (c.participant_a_id = auth.uid() OR c.participant_b_id = auth.uid())
    )
    AND auth.uid() <> sender_id
  );

-- subscription_tiers RLS
DROP POLICY IF EXISTS "subscription_tiers_select_visible" ON public.subscription_tiers;
CREATE POLICY "subscription_tiers_select_visible"
  ON public.subscription_tiers FOR SELECT
  USING (
    (is_active = true AND public.is_artist_active(subscription_tiers.artist_id))
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = subscription_tiers.artist_id AND a.owner_id = auth.uid()
    )
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "subscription_tiers_manage_owner" ON public.subscription_tiers;
CREATE POLICY "subscription_tiers_manage_owner"
  ON public.subscription_tiers FOR ALL
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = subscription_tiers.artist_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = subscription_tiers.artist_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  );

-- subscriptions RLS: strictly subscriber, artist owner, or admin
DROP POLICY IF EXISTS "subscriptions_select_own_or_artist" ON public.subscriptions;
CREATE POLICY "subscriptions_select_own_or_artist"
  ON public.subscriptions FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = subscriptions.artist_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "subscriptions_insert_own" ON public.subscriptions;
CREATE POLICY "subscriptions_insert_own"
  ON public.subscriptions FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND is_simulated = true
    AND status = 'active'
    AND NOT public.is_user_suspended(auth.uid())
    AND public.is_artist_active(artist_id)
    AND EXISTS (
      SELECT 1 FROM public.subscription_tiers st
      WHERE st.id = subscriptions.tier_id
        AND st.artist_id = subscriptions.artist_id
        AND st.is_active = true
    )
  );

DROP POLICY IF EXISTS "subscriptions_update_own_or_admin" ON public.subscriptions;
CREATE POLICY "subscriptions_update_own_or_admin"
  ON public.subscriptions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()))
  WITH CHECK ((auth.uid() = user_id AND is_simulated = true) OR public.is_admin(auth.uid()));

-- private_stream_links RLS: strictly artist owner & admin
DROP POLICY IF EXISTS "private_stream_links_select_owner_or_admin" ON public.private_stream_links;
CREATE POLICY "private_stream_links_select_owner_or_admin"
  ON public.private_stream_links FOR SELECT
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = private_stream_links.artist_id AND a.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "private_stream_links_manage_owner_or_admin" ON public.private_stream_links;
CREATE POLICY "private_stream_links_manage_owner_or_admin"
  ON public.private_stream_links FOR ALL
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = private_stream_links.artist_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = private_stream_links.artist_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  );

-- listening_parties RLS
DROP POLICY IF EXISTS "listening_parties_select_visible" ON public.listening_parties;
CREATE POLICY "listening_parties_select_visible"
  ON public.listening_parties FOR SELECT
  USING (
    (
      is_public = true
      AND is_moderated_hidden = false
      AND public.is_artist_active(listening_parties.artist_id)
    )
    OR auth.uid() = host_id
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = listening_parties.artist_id AND a.owner_id = auth.uid()
    )
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "listening_parties_manage_owner" ON public.listening_parties;
CREATE POLICY "listening_parties_manage_owner"
  ON public.listening_parties FOR ALL
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = listening_parties.artist_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = listening_parties.artist_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  );

-- listening_party_participants RLS
DROP POLICY IF EXISTS "listening_party_participants_select_visible" ON public.listening_party_participants;
CREATE POLICY "listening_party_participants_select_visible"
  ON public.listening_party_participants FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.listening_parties lp
      WHERE lp.id = listening_party_participants.party_id
        AND (
          (lp.is_public = true AND lp.is_moderated_hidden = false AND public.is_artist_active(lp.artist_id))
          OR lp.host_id = auth.uid()
          OR public.is_admin(auth.uid())
        )
    )
  );

DROP POLICY IF EXISTS "listening_party_participants_insert_own" ON public.listening_party_participants;
CREATE POLICY "listening_party_participants_insert_own"
  ON public.listening_party_participants FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND NOT public.is_user_suspended(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.listening_parties lp
      WHERE lp.id = listening_party_participants.party_id
        AND lp.status IN ('scheduled', 'live')
        AND (
          (lp.is_public = true AND lp.is_moderated_hidden = false AND public.is_artist_active(lp.artist_id))
          OR lp.host_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM public.artists a
            WHERE a.id = lp.artist_id AND a.owner_id = auth.uid()
          )
          OR public.is_admin(auth.uid())
        )
        AND (
          listening_party_participants.role = 'listener'
          OR lp.host_id = auth.uid()
          OR public.is_admin(auth.uid())
        )
    )
  );

DROP POLICY IF EXISTS "listening_party_participants_update_own" ON public.listening_party_participants;
CREATE POLICY "listening_party_participants_update_own"
  ON public.listening_party_participants FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()))
  WITH CHECK (
    (
      auth.uid() = user_id
      AND (
        role = 'listener'
        OR EXISTS (
          SELECT 1 FROM public.listening_parties lp
          WHERE lp.id = listening_party_participants.party_id AND lp.host_id = auth.uid()
        )
      )
    )
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "listening_party_participants_delete_own" ON public.listening_party_participants;
CREATE POLICY "listening_party_participants_delete_own"
  ON public.listening_party_participants FOR DELETE
  TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.listening_parties lp
      WHERE lp.id = listening_party_participants.party_id AND lp.host_id = auth.uid()
    )
    OR public.is_admin(auth.uid())
  );

-- listening_party_messages RLS
DROP POLICY IF EXISTS "listening_party_messages_select_visible" ON public.listening_party_messages;
CREATE POLICY "listening_party_messages_select_visible"
  ON public.listening_party_messages FOR SELECT
  USING (
    is_moderated_hidden = false
    AND EXISTS (
      SELECT 1 FROM public.listening_parties lp
      WHERE lp.id = listening_party_messages.party_id
        AND (
          (lp.is_public = true AND lp.is_moderated_hidden = false AND public.is_artist_active(lp.artist_id))
          OR lp.host_id = auth.uid()
          OR public.is_admin(auth.uid())
        )
    )
  );

DROP POLICY IF EXISTS "listening_party_messages_insert_own" ON public.listening_party_messages;
CREATE POLICY "listening_party_messages_insert_own"
  ON public.listening_party_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND NOT public.is_user_suspended(auth.uid())
    AND is_moderated_hidden = false
    AND EXISTS (
      SELECT 1 FROM public.listening_parties lp
      WHERE lp.id = listening_party_messages.party_id
        AND lp.status IN ('scheduled', 'live')
        AND lp.is_moderated_hidden = false
        AND (
          (lp.is_public = true AND public.is_artist_active(lp.artist_id))
          OR lp.host_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM public.artists a
            WHERE a.id = lp.artist_id AND a.owner_id = auth.uid()
          )
          OR EXISTS (
            SELECT 1 FROM public.listening_party_participants lpp
            WHERE lpp.party_id = lp.id AND lpp.user_id = auth.uid()
          )
          OR public.is_admin(auth.uid())
        )
    )
  );

DROP POLICY IF EXISTS "listening_party_messages_delete_own_or_host" ON public.listening_party_messages;
CREATE POLICY "listening_party_messages_delete_own_or_host"
  ON public.listening_party_messages FOR DELETE
  TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.listening_parties lp
      WHERE lp.id = listening_party_messages.party_id AND lp.host_id = auth.uid()
    )
    OR public.is_admin(auth.uid())
  );
