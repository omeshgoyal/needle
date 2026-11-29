-- ============================================================================
-- Needle: Independent Music & Editorial Platform
-- Migration 006: Marketplace Products, Variants, Inventory, Shipping,
--                Shipments, Preorders, Cart/Order Extensions & Product Storage
-- ============================================================================
-- Idempotent migration safe for fresh and existing Supabase databases.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Products (Digital Releases, Physical Formats, Merch & Bundles)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id UUID NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  album_id UUID REFERENCES public.albums(id) ON DELETE SET NULL,
  track_id UUID REFERENCES public.tracks(id) ON DELETE SET NULL,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 180),
  description TEXT NOT NULL DEFAULT '',
  product_type TEXT NOT NULL CHECK (
    product_type IN ('digital_album', 'digital_track', 'vinyl', 'cd', 'cassette', 'merch', 'bundle')
  ),
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  compare_at_price NUMERIC(10,2) CHECK (compare_at_price IS NULL OR compare_at_price >= 0),
  allow_pwyw BOOLEAN NOT NULL DEFAULT false,
  min_pwyw_price NUMERIC(10,2) CHECK (min_pwyw_price IS NULL OR min_pwyw_price >= 0),
  currency TEXT NOT NULL DEFAULT 'USD',
  image_url TEXT,
  gallery_urls TEXT[] NOT NULL DEFAULT '{}',
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (
    visibility IN ('public', 'unpublished', 'draft', 'private', 'scheduled')
  ),
  scheduled_publish_at TIMESTAMPTZ,
  is_physical BOOLEAN NOT NULL DEFAULT false,
  requires_shipping BOOLEAN NOT NULL DEFAULT false,
  shipping_price_usd NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (shipping_price_usd >= 0),
  is_preorder BOOLEAN NOT NULL DEFAULT false,
  preorder_release_date TIMESTAMPTZ,
  is_limited_edition BOOLEAN NOT NULL DEFAULT false,
  edition_size INT CHECK (edition_size IS NULL OR edition_size > 0),
  tags TEXT[] NOT NULL DEFAULT '{}',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_moderated_hidden BOOLEAN NOT NULL DEFAULT false,
  moderation_note TEXT,
  moderated_at TIMESTAMPTZ,
  moderated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_artist_id ON public.products(artist_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_album_id ON public.products(album_id) WHERE album_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);
CREATE INDEX IF NOT EXISTS idx_products_type_visibility ON public.products(product_type, visibility, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_tags_gin ON public.products USING GIN (tags);

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Link artists.featured_product_id FK now that products exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'artists_featured_product_id_fkey'
      AND conrelid = 'public.artists'::regclass
  ) THEN
    ALTER TABLE public.artists
      ADD CONSTRAINT artists_featured_product_id_fkey
      FOREIGN KEY (featured_product_id) REFERENCES public.products(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Protect products from suspended/unapproved publishing or moderation tampering
CREATE OR REPLACE FUNCTION public.protect_product_privileged_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF public.is_privileged_db_role() OR public.is_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF NOT public.is_artist_active(NEW.artist_id) THEN
    RAISE EXCEPTION 'Suspended or unapproved artists cannot create or publish products.'
      USING ERRCODE = '42501';
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.is_moderated_hidden IS TRUE
       OR NEW.moderation_note IS NOT NULL
       OR NEW.moderated_at IS NOT NULL
       OR NEW.moderated_by IS NOT NULL THEN
      RAISE EXCEPTION 'Insufficient privileges to set moderation fields.'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.is_moderated_hidden IS DISTINCT FROM OLD.is_moderated_hidden
     OR NEW.moderation_note IS DISTINCT FROM OLD.moderation_note
     OR NEW.moderated_at IS DISTINCT FROM OLD.moderated_at
     OR NEW.moderated_by IS DISTINCT FROM OLD.moderated_by THEN
    RAISE EXCEPTION 'Insufficient privileges to modify moderation fields.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_protect_privileged ON public.products;
CREATE TRIGGER trg_products_protect_privileged
  BEFORE INSERT OR UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_product_privileged_fields();

-- ----------------------------------------------------------------------------
-- 2. Product Variants (Sizes, Colors, Pressing Editions)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku TEXT UNIQUE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 120),
  option_values JSONB NOT NULL DEFAULT '{}'::jsonb,
  price_override NUMERIC(10,2) CHECK (price_override IS NULL OR price_override >= 0),
  image_url TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON public.product_variants(product_id, sort_order);

DROP TRIGGER IF EXISTS trg_product_variants_updated_at ON public.product_variants;
CREATE TRIGGER trg_product_variants_updated_at
  BEFORE UPDATE ON public.product_variants
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Inventory Tracking
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE CASCADE,
  quantity_available INT NOT NULL DEFAULT 0 CHECK (quantity_available >= 0),
  quantity_reserved INT NOT NULL DEFAULT 0 CHECK (quantity_reserved >= 0),
  low_stock_threshold INT NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  track_inventory BOOLEAN NOT NULL DEFAULT true,
  allow_backorder BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_inventory_product_no_variant
  ON public.inventory(product_id)
  WHERE variant_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_inventory_variant
  ON public.inventory(variant_id)
  WHERE variant_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_inventory_product_id ON public.inventory(product_id);

DROP TRIGGER IF EXISTS trg_inventory_updated_at ON public.inventory;
CREATE TRIGGER trg_inventory_updated_at
  BEFORE UPDATE ON public.inventory
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Shipping Addresses (Strictly Private to Owner)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shipping_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'Home',
  full_name TEXT NOT NULL,
  address_line1 TEXT NOT NULL,
  address_line2 TEXT,
  city TEXT NOT NULL,
  state_province TEXT NOT NULL DEFAULT '',
  postal_code TEXT NOT NULL,
  country_code TEXT NOT NULL DEFAULT 'US',
  phone TEXT,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shipping_addresses_user_id ON public.shipping_addresses(user_id, is_default DESC, created_at DESC);

DROP TRIGGER IF EXISTS trg_shipping_addresses_updated_at ON public.shipping_addresses;
CREATE TRIGGER trg_shipping_addresses_updated_at
  BEFORE UPDATE ON public.shipping_addresses
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Extend orders, cart_items, order_items & collection_items
-- ----------------------------------------------------------------------------
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS subtotal_amount NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS shipping_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tip_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_code_id UUID,
  ADD COLUMN IF NOT EXISTS shipping_address_id UUID REFERENCES public.shipping_addresses(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS shipping_snapshot JSONB,
  ADD COLUMN IF NOT EXISTS fulfilment_status TEXT NOT NULL DEFAULT 'unfulfilled';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'orders_subtotal_amount_check'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_subtotal_amount_check
      CHECK (subtotal_amount IS NULL OR subtotal_amount >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'orders_shipping_amount_check'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_shipping_amount_check
      CHECK (shipping_amount >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'orders_discount_amount_check'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_discount_amount_check
      CHECK (discount_amount >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'orders_tip_amount_check'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_tip_amount_check
      CHECK (tip_amount >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'orders_fulfilment_status_check'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_fulfilment_status_check
      CHECK (fulfilment_status IN ('not_applicable', 'unfulfilled', 'partially_fulfilled', 'fulfilled', 'shipped', 'delivered', 'cancelled'));
  END IF;
END $$;

-- Extend cart_items to support products, variants, tracks, cd, merch, bundle
ALTER TABLE public.cart_items
  ALTER COLUMN album_id DROP NOT NULL;

ALTER TABLE public.cart_items
  ADD COLUMN IF NOT EXISTS product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS variant_id UUID REFERENCES public.product_variants(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS track_id UUID REFERENCES public.tracks(id) ON DELETE CASCADE;

DO $$
DECLARE
  c_name TEXT;
BEGIN
  -- Drop legacy format check constraint on cart_items so we can expand allowed formats
  FOR c_name IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.cart_items'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%format%'
  LOOP
    EXECUTE format('ALTER TABLE public.cart_items DROP CONSTRAINT IF EXISTS %I', c_name);
  END LOOP;

  -- Drop legacy unique (cart_id, album_id, format) constraint in favor of partial unique indexes
  FOR c_name IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.cart_items'::regclass
      AND contype = 'u'
  LOOP
    EXECUTE format('ALTER TABLE public.cart_items DROP CONSTRAINT IF EXISTS %I', c_name);
  END LOOP;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'cart_items_format_v2_check'
      AND conrelid = 'public.cart_items'::regclass
  ) THEN
    ALTER TABLE public.cart_items
      ADD CONSTRAINT cart_items_format_v2_check
      CHECK (format IN ('digital', 'vinyl', 'cassette', 'cd', 'merch', 'bundle', 'track'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'cart_items_target_present_check'
      AND conrelid = 'public.cart_items'::regclass
  ) THEN
    ALTER TABLE public.cart_items
      ADD CONSTRAINT cart_items_target_present_check
      CHECK (album_id IS NOT NULL OR product_id IS NOT NULL OR track_id IS NOT NULL);
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_items_album_unique
  ON public.cart_items(cart_id, album_id, format)
  WHERE product_id IS NULL AND variant_id IS NULL AND track_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_items_product_no_variant_unique
  ON public.cart_items(cart_id, product_id, format)
  WHERE product_id IS NOT NULL AND variant_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_items_product_variant_unique
  ON public.cart_items(cart_id, product_id, variant_id)
  WHERE product_id IS NOT NULL AND variant_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_items_track_unique
  ON public.cart_items(cart_id, track_id, format)
  WHERE product_id IS NULL AND track_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_cart_items_product_id ON public.cart_items(product_id) WHERE product_id IS NOT NULL;

-- Extend order_items
ALTER TABLE public.order_items
  ALTER COLUMN album_id DROP NOT NULL;

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS track_id UUID REFERENCES public.tracks(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS item_title TEXT,
  ADD COLUMN IF NOT EXISTS variant_title TEXT,
  ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS shipping_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_preorder BOOLEAN NOT NULL DEFAULT false;

DO $$
DECLARE
  c_name TEXT;
BEGIN
  FOR c_name IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.order_items'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%format%'
  LOOP
    EXECUTE format('ALTER TABLE public.order_items DROP CONSTRAINT IF EXISTS %I', c_name);
  END LOOP;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'order_items_format_v2_check'
      AND conrelid = 'public.order_items'::regclass
  ) THEN
    ALTER TABLE public.order_items
      ADD CONSTRAINT order_items_format_v2_check
      CHECK (format IN ('digital', 'vinyl', 'cassette', 'cd', 'merch', 'bundle', 'track'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'order_items_discount_amount_check'
      AND conrelid = 'public.order_items'::regclass
  ) THEN
    ALTER TABLE public.order_items
      ADD CONSTRAINT order_items_discount_amount_check
      CHECK (discount_amount >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'order_items_shipping_amount_check'
      AND conrelid = 'public.order_items'::regclass
  ) THEN
    ALTER TABLE public.order_items
      ADD CONSTRAINT order_items_shipping_amount_check
      CHECK (shipping_amount >= 0);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON public.order_items(product_id) WHERE product_id IS NOT NULL;

-- Extend collection_items to allow multiple formats (e.g. digital + vinyl) and cd/bundle/track
ALTER TABLE public.collection_items
  ADD COLUMN IF NOT EXISTS product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS track_id UUID REFERENCES public.tracks(id) ON DELETE SET NULL;

DO $$
DECLARE
  c_name TEXT;
BEGIN
  FOR c_name IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.collection_items'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%format%'
  LOOP
    EXECUTE format('ALTER TABLE public.collection_items DROP CONSTRAINT IF EXISTS %I', c_name);
  END LOOP;

  -- Replace rigid (user_id, album_id) uniqueness with (user_id, album_id, format)
  FOR c_name IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.collection_items'::regclass
      AND contype = 'u'
  LOOP
    EXECUTE format('ALTER TABLE public.collection_items DROP CONSTRAINT IF EXISTS %I', c_name);
  END LOOP;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'collection_items_format_v2_check'
      AND conrelid = 'public.collection_items'::regclass
  ) THEN
    ALTER TABLE public.collection_items
      ADD CONSTRAINT collection_items_format_v2_check
      CHECK (format IN ('digital', 'vinyl', 'cassette', 'cd', 'bundle', 'track'));
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_collection_items_user_album_format_unique
  ON public.collection_items(user_id, album_id, format)
  WHERE album_id IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 6. Shipments (Tracking & Physical Fulfilment)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE SET NULL,
  artist_id UUID NOT NULL REFERENCES public.artists(id) ON DELETE RESTRICT,
  buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  shipping_address_id UUID REFERENCES public.shipping_addresses(id) ON DELETE SET NULL,
  shipping_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  fulfilment_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    fulfilment_status IN ('pending', 'processing', 'packed', 'shipped', 'in_transit', 'delivered', 'cancelled', 'returned')
  ),
  carrier TEXT,
  tracking_number TEXT,
  tracking_url TEXT,
  notes TEXT,
  shipped_at TIMESTAMPTZ,
  estimated_delivery_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shipments_order_id ON public.shipments(order_id);
CREATE INDEX IF NOT EXISTS idx_shipments_artist_id ON public.shipments(artist_id, fulfilment_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_shipments_buyer_id ON public.shipments(buyer_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_shipments_updated_at ON public.shipments;
CREATE TRIGGER trg_shipments_updated_at
  BEFORE UPDATE ON public.shipments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Preorders
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.preorders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  artist_id UUID NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  album_id UUID REFERENCES public.albums(id) ON DELETE SET NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE SET NULL,
  format TEXT NOT NULL DEFAULT 'digital' CHECK (
    format IN ('digital', 'vinyl', 'cassette', 'cd', 'merch', 'bundle')
  ),
  quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  price_paid NUMERIC(10,2) NOT NULL CHECK (price_paid >= 0),
  release_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'reserved' CHECK (
    status IN ('reserved', 'fulfilled', 'cancelled', 'refunded')
  ),
  fulfilled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_preorders_user_id ON public.preorders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_preorders_artist_id ON public.preorders(artist_id, status, release_at);
CREATE INDEX IF NOT EXISTS idx_preorders_album_id ON public.preorders(album_id) WHERE album_id IS NOT NULL;

DROP TRIGGER IF EXISTS trg_preorders_updated_at ON public.preorders;
CREATE TRIGGER trg_preorders_updated_at
  BEFORE UPDATE ON public.preorders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. RLS Policies & Grants for Marketplace, Merch & Fulfilment Tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.preorders ENABLE ROW LEVEL SECURITY;

-- Grants
GRANT SELECT ON
  public.products,
  public.product_variants,
  public.inventory
TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.products,
  public.product_variants,
  public.inventory,
  public.shipping_addresses,
  public.shipments,
  public.preorders
TO authenticated;

GRANT ALL PRIVILEGES ON
  public.products,
  public.product_variants,
  public.inventory,
  public.shipping_addresses,
  public.shipments,
  public.preorders
TO service_role;

-- Protect immutable fields on shipments, preorders & orders
CREATE OR REPLACE FUNCTION public.protect_shipment_immutable_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF public.is_privileged_db_role() OR public.is_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF NEW.order_id IS DISTINCT FROM OLD.order_id
     OR NEW.order_item_id IS DISTINCT FROM OLD.order_item_id
     OR NEW.artist_id IS DISTINCT FROM OLD.artist_id
     OR NEW.buyer_id IS DISTINCT FROM OLD.buyer_id
     OR NEW.shipping_address_id IS DISTINCT FROM OLD.shipping_address_id
     OR NEW.shipping_snapshot IS DISTINCT FROM OLD.shipping_snapshot THEN
    RAISE EXCEPTION 'Insufficient privileges to alter shipment ownership or order references.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_shipments_protect_immutable ON public.shipments;
CREATE TRIGGER trg_shipments_protect_immutable
  BEFORE UPDATE ON public.shipments
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_shipment_immutable_fields();

CREATE OR REPLACE FUNCTION public.protect_preorder_immutable_fields()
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
     OR NEW.album_id IS DISTINCT FROM OLD.album_id
     OR NEW.product_id IS DISTINCT FROM OLD.product_id
     OR NEW.variant_id IS DISTINCT FROM OLD.variant_id
     OR NEW.order_id IS DISTINCT FROM OLD.order_id
     OR NEW.order_item_id IS DISTINCT FROM OLD.order_item_id
     OR NEW.price_paid IS DISTINCT FROM OLD.price_paid THEN
    RAISE EXCEPTION 'Insufficient privileges to alter preorder references or price.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_preorders_protect_immutable ON public.preorders;
CREATE TRIGGER trg_preorders_protect_immutable
  BEFORE UPDATE ON public.preorders
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_preorder_immutable_fields();

CREATE OR REPLACE FUNCTION public.protect_order_immutable_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF public.is_privileged_db_role() OR public.is_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Buyers cannot modify completed or existing order records.'
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_protect_immutable ON public.orders;
CREATE TRIGGER trg_orders_protect_immutable
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_order_immutable_fields();

CREATE OR REPLACE FUNCTION public.can_artist_fulfill_order(
  p_artist_id UUID,
  p_order_id UUID,
  p_buyer_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.artists a
    JOIN public.orders o ON o.id = p_order_id
    JOIN public.order_items oi ON oi.order_id = o.id
    WHERE a.id = p_artist_id
      AND a.owner_id = auth.uid()
      AND o.user_id = p_buyer_id
      AND oi.artist_id = p_artist_id
  );
$$;

GRANT EXECUTE ON FUNCTION
  public.protect_product_privileged_fields(),
  public.protect_shipment_immutable_fields(),
  public.protect_preorder_immutable_fields(),
  public.protect_order_immutable_fields(),
  public.can_artist_fulfill_order(UUID, UUID, UUID)
TO authenticated, service_role;

-- products RLS
DROP POLICY IF EXISTS "products_select_visible" ON public.products;
CREATE POLICY "products_select_visible"
  ON public.products FOR SELECT
  USING (
    (
      is_moderated_hidden = false
      AND (
        visibility = 'public'
        OR (visibility = 'scheduled' AND scheduled_publish_at IS NOT NULL AND scheduled_publish_at <= now())
      )
      AND public.is_artist_active(products.artist_id)
    )
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = products.artist_id AND a.owner_id = auth.uid()
    )
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "products_insert_owner" ON public.products;
CREATE POLICY "products_insert_owner"
  ON public.products FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = products.artist_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  );

DROP POLICY IF EXISTS "products_update_owner" ON public.products;
CREATE POLICY "products_update_owner"
  ON public.products FOR UPDATE
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = products.artist_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = products.artist_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  );

DROP POLICY IF EXISTS "products_delete_owner" ON public.products;
CREATE POLICY "products_delete_owner"
  ON public.products FOR DELETE
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = products.artist_id AND a.owner_id = auth.uid()
    )
  );

-- product_variants RLS
DROP POLICY IF EXISTS "product_variants_select_visible" ON public.product_variants;
CREATE POLICY "product_variants_select_visible"
  ON public.product_variants FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_variants.product_id
        AND (
          (
            p.is_moderated_hidden = false
            AND (
              p.visibility = 'public'
              OR (p.visibility = 'scheduled' AND p.scheduled_publish_at IS NOT NULL AND p.scheduled_publish_at <= now())
            )
            AND public.is_artist_active(p.artist_id)
          )
          OR EXISTS (
            SELECT 1 FROM public.artists a
            WHERE a.id = p.artist_id AND a.owner_id = auth.uid()
          )
          OR public.is_admin(auth.uid())
        )
    )
  );

DROP POLICY IF EXISTS "product_variants_manage_owner" ON public.product_variants;
CREATE POLICY "product_variants_manage_owner"
  ON public.product_variants FOR ALL
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.artists a ON a.id = p.artist_id
      WHERE p.id = product_variants.product_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.artists a ON a.id = p.artist_id
      WHERE p.id = product_variants.product_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  );

-- inventory RLS
DROP POLICY IF EXISTS "inventory_select_visible" ON public.inventory;
CREATE POLICY "inventory_select_visible"
  ON public.inventory FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = inventory.product_id
        AND (
          (
            p.is_moderated_hidden = false
            AND (
              p.visibility = 'public'
              OR (p.visibility = 'scheduled' AND p.scheduled_publish_at IS NOT NULL AND p.scheduled_publish_at <= now())
            )
            AND public.is_artist_active(p.artist_id)
          )
          OR EXISTS (
            SELECT 1 FROM public.artists a
            WHERE a.id = p.artist_id AND a.owner_id = auth.uid()
          )
          OR public.is_admin(auth.uid())
        )
    )
  );

DROP POLICY IF EXISTS "inventory_manage_owner" ON public.inventory;
CREATE POLICY "inventory_manage_owner"
  ON public.inventory FOR ALL
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.artists a ON a.id = p.artist_id
      WHERE p.id = inventory.product_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.artists a ON a.id = p.artist_id
      WHERE p.id = inventory.product_id
        AND a.owner_id = auth.uid()
        AND public.is_artist_active(a.id)
    )
  );

-- shipping_addresses RLS: strictly private to owner
DROP POLICY IF EXISTS "shipping_addresses_select_own" ON public.shipping_addresses;
CREATE POLICY "shipping_addresses_select_own"
  ON public.shipping_addresses FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "shipping_addresses_insert_own" ON public.shipping_addresses;
CREATE POLICY "shipping_addresses_insert_own"
  ON public.shipping_addresses FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "shipping_addresses_update_own" ON public.shipping_addresses;
CREATE POLICY "shipping_addresses_update_own"
  ON public.shipping_addresses FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "shipping_addresses_delete_own" ON public.shipping_addresses;
CREATE POLICY "shipping_addresses_delete_own"
  ON public.shipping_addresses FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- shipments RLS: buyer, fulfilling artist owner, or admin only
DROP POLICY IF EXISTS "shipments_select_buyer_or_artist" ON public.shipments;
CREATE POLICY "shipments_select_buyer_or_artist"
  ON public.shipments FOR SELECT
  TO authenticated
  USING (
    auth.uid() = buyer_id
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = shipments.artist_id AND a.owner_id = auth.uid()
    )
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "shipments_insert_buyer_or_artist" ON public.shipments;
CREATE POLICY "shipments_insert_buyer_or_artist"
  ON public.shipments FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin(auth.uid())
    OR (
      auth.uid() = buyer_id
      AND fulfilment_status = 'pending'
      AND carrier IS NULL
      AND tracking_number IS NULL
      AND tracking_url IS NULL
      AND shipped_at IS NULL
      AND delivered_at IS NULL
      AND EXISTS (
        SELECT 1 FROM public.orders o
        WHERE o.id = shipments.order_id AND o.user_id = auth.uid()
      )
      AND EXISTS (
        SELECT 1 FROM public.order_items oi
        WHERE oi.order_id = shipments.order_id AND oi.artist_id = shipments.artist_id
      )
    )
    OR public.can_artist_fulfill_order(shipments.artist_id, shipments.order_id, shipments.buyer_id)
  );

DROP POLICY IF EXISTS "shipments_update_artist_or_admin" ON public.shipments;
CREATE POLICY "shipments_update_artist_or_admin"
  ON public.shipments FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = shipments.artist_id AND a.owner_id = auth.uid()
    )
    OR public.is_admin(auth.uid())
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = shipments.artist_id AND a.owner_id = auth.uid()
    )
    OR public.is_admin(auth.uid())
  );

-- preorders RLS: buyer, artist owner, or admin
DROP POLICY IF EXISTS "preorders_select_buyer_or_artist" ON public.preorders;
CREATE POLICY "preorders_select_buyer_or_artist"
  ON public.preorders FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = preorders.artist_id AND a.owner_id = auth.uid()
    )
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "preorders_insert_own" ON public.preorders;
CREATE POLICY "preorders_insert_own"
  ON public.preorders FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND NOT public.is_user_suspended(auth.uid())
    AND status = 'reserved'
    AND fulfilled_at IS NULL
    AND (
      order_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.orders o
        WHERE o.id = preorders.order_id AND o.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "preorders_update_artist_or_admin" ON public.preorders;
CREATE POLICY "preorders_update_artist_or_admin"
  ON public.preorders FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = preorders.artist_id AND a.owner_id = auth.uid()
    )
    OR public.is_admin(auth.uid())
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.artists a
      WHERE a.id = preorders.artist_id AND a.owner_id = auth.uid()
    )
    OR public.is_admin(auth.uid())
  );

-- Ensure orders cannot be read or tampered with by buyers/unrelated users
DROP POLICY IF EXISTS "orders_select_own" ON public.orders;
CREATE POLICY "orders_select_own"
  ON public.orders FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "orders_insert_own" ON public.orders;
CREATE POLICY "orders_insert_own"
  ON public.orders FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND NOT public.is_user_suspended(auth.uid())
    AND is_simulated = true
    AND payment_provider = 'simulated'
    AND fulfilment_status IN ('not_applicable', 'unfulfilled')
  );

DROP POLICY IF EXISTS "orders_update_own" ON public.orders;
DROP POLICY IF EXISTS "orders_update_admin" ON public.orders;
CREATE POLICY "orders_update_admin"
  ON public.orders FOR UPDATE
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "orders_delete_own" ON public.orders;
DROP POLICY IF EXISTS "orders_delete_admin_or_pending" ON public.orders;
CREATE POLICY "orders_delete_admin_or_pending"
  ON public.orders FOR DELETE
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR (auth.uid() = user_id AND status = 'pending')
  );

-- ----------------------------------------------------------------------------
-- 9. Storage Bucket & Policies for Merch / Product Images (product-images)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'product-images',
    'product-images',
    true,
    5242880, -- 5 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "needle_media_public_read" ON storage.objects;
CREATE POLICY "needle_media_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('avatars', 'artist-images', 'album-artwork', 'audio-previews', 'product-images'));

DROP POLICY IF EXISTS "needle_media_owner_insert" ON storage.objects;
CREATE POLICY "needle_media_owner_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('avatars', 'artist-images', 'album-artwork', 'audio-previews', 'product-images')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "needle_media_owner_update" ON storage.objects;
CREATE POLICY "needle_media_owner_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id IN ('avatars', 'artist-images', 'album-artwork', 'audio-previews', 'product-images')
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id IN ('avatars', 'artist-images', 'album-artwork', 'audio-previews', 'product-images')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "needle_media_owner_delete" ON storage.objects;
CREATE POLICY "needle_media_owner_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('avatars', 'artist-images', 'album-artwork', 'audio-previews', 'product-images')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
