import { Router, Response } from 'express';
import { randomUUID } from 'crypto';
import {
  AuthenticatedRequest,
  optionalAuth,
  requireAuth,
  requireApprovedArtist,
  requireNotSuspended,
} from '../middleware/auth';
import {
  getSupabaseAdmin,
  getSupabaseAnon,
  getSupabaseForToken,
  isSupabaseConfigured,
} from '../lib/supabase';
import { store } from '../data/store';
import {
  ContentVisibility,
  InventoryRecord,
  Product,
  ProductType,
  ProductVariant,
} from '../types';

const router = Router();

function getParam(param: string | string[]): string {
  return Array.isArray(param) ? param[0] : param;
}

function parseIntParam(value: any, defaultVal: number): number {
  const parsed = parseInt(String(value ?? defaultVal), 10);
  return isNaN(parsed) ? defaultVal : parsed;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

// ---------------------------------------------------------------------------
// GET /api/products - List published products (public)
// ---------------------------------------------------------------------------
router.get('/', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { type, artistId, genre, limit: rawLimit, offset: rawOffset } = req.query;
    const limit = Math.min(parseIntParam(rawLimit, 20), 100);
    const offset = parseIntParam(rawOffset, 0);

    if (!isSupabaseConfigured()) {
      let products = store.getPublicProducts({
        type: typeof type === 'string' ? type : undefined,
        artistId: typeof artistId === 'string' ? artistId : undefined,
        genre: typeof genre === 'string' ? genre : undefined,
      });

      const total = products.length;
      const paginated = products.slice(offset, offset + limit).map((p) => ({
        ...p,
        variants: store.getVariantsByProduct(p.id),
      }));

      return res.json({
        success: true,
        data: paginated,
        pagination: { total, limit, offset },
      });
    }

    const supabase = req.user?.accessToken
      ? getSupabaseForToken(req.user.accessToken)
      : getSupabaseAnon();

    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    let query = supabase
      .from('products')
      .select('*, artist:artists(id, name, slug)', { count: 'exact' })
      .eq('visibility', 'public')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (type && typeof type === 'string') {
      query = query.eq('product_type', type);
    }
    if (artistId && typeof artistId === 'string') {
      query = query.eq('artist_id', artistId);
    }

    const { data, count, error } = await query;
    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    return res.json({
      success: true,
      data: data || [],
      pagination: { total: count ?? 0, limit, offset },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to list products.' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/products/my - List current artist's products (artist only)
// ---------------------------------------------------------------------------
router.get(
  '/my',
  requireAuth,
  requireNotSuspended,
  requireApprovedArtist,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: 'Authentication required.' });
      }

      if (!isSupabaseConfigured()) {
        const artistId = `artist-${req.user.id}`;
        const products = store.getProductsByArtist(artistId).map((p) => ({
          ...p,
          variants: store.getVariantsByProduct(p.id),
        }));
        return res.json({ success: true, data: products });
      }

      const supabase = getSupabaseForToken(req.user.accessToken);
      if (!supabase) {
        return res.status(503).json({ success: false, error: 'Database client unavailable.' });
      }

      // Find artist for this user
      const { data: artist } = await supabase
        .from('artists')
        .select('id')
        .eq('owner_id', req.user.id)
        .maybeSingle();

      if (!artist) {
        return res.json({ success: true, data: [] });
      }

      const { data, error } = await supabase
        .from('products')
        .select('*, product_variants(*)')
        .eq('artist_id', artist.id)
        .order('created_at', { ascending: false });

      if (error) {
        return res.status(400).json({ success: false, error: error.message });
      }

      return res.json({ success: true, data: data || [] });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed to fetch artist products.' });
    }
  }
);

// ---------------------------------------------------------------------------
// GET /api/products/:id - Product detail (public)
// ---------------------------------------------------------------------------
router.get('/:id', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = getParam(req.params.id);

    if (!isSupabaseConfigured()) {
      const product = store.getProduct(id);
      if (!product) {
        return res.status(404).json({ success: false, error: 'Product not found.' });
      }

      // Check visibility if not published
      if (product.visibility !== 'public') {
        const isOwner = req.user && product.artistId === `artist-${req.user.id}`;
        const isAdmin = req.user?.roles?.includes('admin');
        if (!isOwner && !isAdmin) {
          return res.status(404).json({ success: false, error: 'Product not found.' });
        }
      }

      const variants = store.getVariantsByProduct(product.id).map((v) => ({
        ...v,
        inventory: store.getInventory(v.id),
      }));

      return res.json({
        success: true,
        data: {
          ...product,
          variants,
        },
      });
    }

    const supabase = req.user?.accessToken
      ? getSupabaseForToken(req.user.accessToken)
      : getSupabaseAnon();

    if (!supabase) {
      return res.status(503).json({ success: false, error: 'Database client unavailable.' });
    }

    const { data: product, error } = await supabase
      .from('products')
      .select('*, artist:artists(id, name, slug, owner_id), product_variants(*, inventory(*))')
      .or(`id.eq.${id},slug.eq.${id}`)
      .maybeSingle();

    if (error || !product) {
      return res.status(404).json({ success: false, error: 'Product not found.' });
    }

    // Check visibility if not public
    if (product.visibility !== 'public') {
      const isOwner = req.user && product.artist?.owner_id === req.user.id;
      const isAdmin = req.user?.roles?.includes('admin');
      if (!isOwner && !isAdmin) {
        return res.status(404).json({ success: false, error: 'Product not found.' });
      }
    }

    return res.json({ success: true, data: product });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to fetch product.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/products - Create product (artist only)
// ---------------------------------------------------------------------------
router.post(
  '/',
  requireAuth,
  requireNotSuspended,
  requireApprovedArtist,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: 'Authentication required.' });
      }

      const {
        title,
        description,
        productType,
        price,
        minPrice,
        isPwyw,
        isFree,
        isPreorder,
        preorderReleaseDate,
        previewDuration,
        coverUrl,
        tags,
        genre,
        visibility = 'draft',
        releaseDate,
        bundleItems,
        tracklistIds,
        weightGrams,
        shippingRequired = false,
      } = req.body ?? {};

      if (!title || typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ success: false, error: 'title is required.' });
      }

      const resolvedPrice = Number(price ?? 0);
      if (isNaN(resolvedPrice) || resolvedPrice < 0) {
        return res.status(400).json({ success: false, error: 'price must be a non-negative number.' });
      }

      const now = new Date().toISOString();
      const slugCandidate = `${slugify(title)}-${randomUUID().slice(0, 6)}`;

      if (!isSupabaseConfigured()) {
        const artistId = `artist-${req.user.id}`;
        const isPhysicalProduct = productType !== 'digital_album' && productType !== 'track';
        const newProduct: Product = {
          id: `product-${randomUUID()}`,
          artistId,
          title: title.trim(),
          slug: slugCandidate,
          description: typeof description === 'string' ? description.trim() : '',
          productType: (productType as ProductType) || 'digital_album',
          price: resolvedPrice,
          minPwywPrice: minPrice !== undefined ? Number(minPrice) : null,
          allowPwyw: Boolean(isPwyw),
          currency: 'USD',
          imageUrl: typeof coverUrl === 'string' ? coverUrl : undefined,
          galleryUrls: [],
          tags: Array.isArray(tags) ? tags : genre ? [genre] : [],
          visibility: (visibility as ContentVisibility) || 'draft',
          isPhysical: isPhysicalProduct,
          requiresShipping: Boolean(shippingRequired) || isPhysicalProduct,
          shippingPriceUsd: shippingRequired ? 5.0 : 0,
          isPreorder: Boolean(isPreorder),
          preorderReleaseDate: preorderReleaseDate || undefined,
          isLimitedEdition: false,
          isModeratedHidden: false,
          metadata: {},
          createdAt: now,
          updatedAt: now,
        };

        store.upsertProduct(newProduct);
        return res.status(201).json({ success: true, data: newProduct });
      }

      const supabase = getSupabaseForToken(req.user.accessToken);
      if (!supabase) {
        return res.status(503).json({ success: false, error: 'Database client unavailable.' });
      }

      const { data: artist } = await supabase
        .from('artists')
        .select('id')
        .eq('owner_id', req.user.id)
        .maybeSingle();

      if (!artist) {
        return res.status(403).json({ success: false, error: 'Artist record not found for user.' });
      }

      const insertData = {
        artist_id: artist.id,
        title: title.trim(),
        slug: slugCandidate,
        description: typeof description === 'string' ? description.trim() : '',
        product_type: productType || 'digital_album',
        price: resolvedPrice,
        min_price: minPrice !== undefined ? Number(minPrice) : null,
        is_pwyw: Boolean(isPwyw),
        is_free: Boolean(isFree),
        is_preorder: Boolean(isPreorder),
        preorder_release_date: preorderReleaseDate || null,
        preview_duration: previewDuration !== undefined ? Number(previewDuration) : null,
        cover_url: typeof coverUrl === 'string' ? coverUrl : null,
        tags: Array.isArray(tags) ? tags : genre ? [genre] : [],
        visibility: visibility || 'draft',
        release_date: releaseDate || now,
        weight_grams: weightGrams ? Number(weightGrams) : null,
        shipping_required: Boolean(shippingRequired),
      };

      const { data, error } = await supabase
        .from('products')
        .insert(insertData)
        .select('*')
        .single();

      if (error) {
        return res.status(400).json({ success: false, error: error.message });
      }

      return res.status(201).json({ success: true, data });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed to create product.' });
    }
  }
);

// ---------------------------------------------------------------------------
// PUT /api/products/:id - Update product (artist only, must own)
// ---------------------------------------------------------------------------
router.put(
  '/:id',
  requireAuth,
  requireNotSuspended,
  requireApprovedArtist,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: 'Authentication required.' });
      }

      const id = getParam(req.params.id);
      const updates = req.body ?? {};
      const now = new Date().toISOString();

      if (!isSupabaseConfigured()) {
        const product = store.getProduct(id);
        if (!product) {
          return res.status(404).json({ success: false, error: 'Product not found.' });
        }
        if (product.artistId !== `artist-${req.user.id}` && !req.user.roles?.includes('admin')) {
          return res.status(403).json({ success: false, error: 'Not authorized to modify this product.' });
        }

        const updated: Product = {
          ...product,
          title: typeof updates.title === 'string' ? updates.title.trim() : product.title,
          description: typeof updates.description === 'string' ? updates.description.trim() : product.description,
          price: updates.price !== undefined ? Number(updates.price) : product.price,
          minPwywPrice: updates.minPrice !== undefined ? Number(updates.minPrice) : product.minPwywPrice,
          allowPwyw: updates.isPwyw !== undefined ? Boolean(updates.isPwyw) : product.allowPwyw,
          isPreorder: updates.isPreorder !== undefined ? Boolean(updates.isPreorder) : product.isPreorder,
          preorderReleaseDate: updates.preorderReleaseDate ?? product.preorderReleaseDate,
          imageUrl: updates.coverUrl ?? product.imageUrl,
          tags: Array.isArray(updates.tags) ? updates.tags : product.tags,
          visibility: updates.visibility ?? product.visibility,
          requiresShipping: updates.shippingRequired !== undefined ? Boolean(updates.shippingRequired) : product.requiresShipping,
          updatedAt: now,
        };

        store.upsertProduct(updated);
        return res.json({ success: true, data: updated });
      }

      const supabase = getSupabaseForToken(req.user.accessToken);
      if (!supabase) {
        return res.status(503).json({ success: false, error: 'Database client unavailable.' });
      }

      const updatePayload: Record<string, unknown> = { updated_at: now };
      if (typeof updates.title === 'string') updatePayload.title = updates.title.trim();
      if (typeof updates.description === 'string') updatePayload.description = updates.description.trim();
      if (updates.price !== undefined) updatePayload.price = Number(updates.price);
      if (updates.minPrice !== undefined) updatePayload.min_price = Number(updates.minPrice);
      if (updates.isPwyw !== undefined) updatePayload.is_pwyw = Boolean(updates.isPwyw);
      if (updates.isFree !== undefined) updatePayload.is_free = Boolean(updates.isFree);
      if (updates.isPreorder !== undefined) updatePayload.is_preorder = Boolean(updates.isPreorder);
      if (updates.preorderReleaseDate !== undefined) updatePayload.preorder_release_date = updates.preorderReleaseDate;
      if (updates.previewDuration !== undefined) updatePayload.preview_duration = Number(updates.previewDuration);
      if (updates.coverUrl !== undefined) updatePayload.cover_url = updates.coverUrl;
      if (Array.isArray(updates.tags)) updatePayload.tags = updates.tags;
      if (updates.visibility !== undefined) updatePayload.visibility = updates.visibility;
      if (updates.releaseDate !== undefined) updatePayload.release_date = updates.releaseDate;
      if (updates.weightGrams !== undefined) updatePayload.weight_grams = Number(updates.weightGrams);
      if (updates.shippingRequired !== undefined) updatePayload.shipping_required = Boolean(updates.shippingRequired);

      const { data, error } = await supabase
        .from('products')
        .update(updatePayload)
        .eq('id', id)
        .select('*')
        .single();

      if (error) {
        return res.status(400).json({ success: false, error: error.message });
      }

      return res.json({ success: true, data });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed to update product.' });
    }
  }
);

// ---------------------------------------------------------------------------
// DELETE /api/products/:id - Delete product (artist only, must own)
// ---------------------------------------------------------------------------
router.delete(
  '/:id',
  requireAuth,
  requireNotSuspended,
  requireApprovedArtist,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: 'Authentication required.' });
      }

      const id = getParam(req.params.id);

      if (!isSupabaseConfigured()) {
        const product = store.getProduct(id);
        if (!product) {
          return res.status(404).json({ success: false, error: 'Product not found.' });
        }
        if (product.artistId !== `artist-${req.user.id}` && !req.user.roles?.includes('admin')) {
          return res.status(403).json({ success: false, error: 'Not authorized to delete this product.' });
        }
        store.deleteProduct(id);
        return res.json({ success: true, data: { id, deleted: true } });
      }

      const supabase = getSupabaseForToken(req.user.accessToken);
      if (!supabase) {
        return res.status(503).json({ success: false, error: 'Database client unavailable.' });
      }

      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) {
        return res.status(400).json({ success: false, error: error.message });
      }

      return res.json({ success: true, data: { id, deleted: true } });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed to delete product.' });
    }
  }
);

// ---------------------------------------------------------------------------
// POST /api/products/:id/publish & /unpublish
// ---------------------------------------------------------------------------
router.post(
  '/:id/publish',
  requireAuth,
  requireNotSuspended,
  requireApprovedArtist,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = getParam(req.params.id);
      if (!isSupabaseConfigured()) {
        const p = store.getProduct(id);
        if (!p) return res.status(404).json({ success: false, error: 'Product not found.' });
        p.visibility = 'public';
        p.updatedAt = new Date().toISOString();
        store.upsertProduct(p);
        return res.json({ success: true, data: p });
      }

      const supabase = getSupabaseForToken(req.user!.accessToken);
      const { data, error } = await supabase!
        .from('products')
        .update({ visibility: 'public', updated_at: new Date().toISOString() })
        .eq('id', id)
        .select('*')
        .single();

      if (error) return res.status(400).json({ success: false, error: error.message });
      return res.json({ success: true, data });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message });
    }
  }
);

router.post(
  '/:id/unpublish',
  requireAuth,
  requireNotSuspended,
  requireApprovedArtist,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = getParam(req.params.id);
      if (!isSupabaseConfigured()) {
        const p = store.getProduct(id);
        if (!p) return res.status(404).json({ success: false, error: 'Product not found.' });
        p.visibility = 'unpublished';
        p.updatedAt = new Date().toISOString();
        store.upsertProduct(p);
        return res.json({ success: true, data: p });
      }

      const supabase = getSupabaseForToken(req.user!.accessToken);
      const { data, error } = await supabase!
        .from('products')
        .update({ visibility: 'unpublished', updated_at: new Date().toISOString() })
        .eq('id', id)
        .select('*')
        .single();

      if (error) return res.status(400).json({ success: false, error: error.message });
      return res.json({ success: true, data });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message });
    }
  }
);

// ---------------------------------------------------------------------------
// Variants & Inventory
// ---------------------------------------------------------------------------
router.post(
  '/:id/variants',
  requireAuth,
  requireNotSuspended,
  requireApprovedArtist,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const productId = getParam(req.params.id);
      const { title, sku, price, weightGrams, size, color, stockQuantity = 0 } = req.body ?? {};

      if (!title || typeof title !== 'string') {
        return res.status(400).json({ success: false, error: 'title is required.' });
      }

      const now = new Date().toISOString();

      if (!isSupabaseConfigured()) {
        const variantId = `variant-${randomUUID()}`;
        const newVariant: ProductVariant = {
          id: variantId,
          productId,
          title: title.trim(),
          sku: sku ? String(sku).trim() : undefined,
          priceOverride: price !== undefined ? Number(price) : null,
          optionValues: {
            ...(size ? { size: String(size).trim() } : {}),
            ...(color ? { color: String(color).trim() } : {}),
          },
          sortOrder: 0,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        };

        store.upsertVariant(newVariant);

        const inv: InventoryRecord = {
          id: `inv-${randomUUID()}`,
          productId,
          variantId,
          quantityAvailable: Number(stockQuantity),
          quantityReserved: 0,
          lowStockThreshold: 5,
          trackInventory: true,
          allowBackorder: false,
          updatedAt: now,
        };
        store.upsertInventory(inv);

        return res.status(201).json({
          success: true,
          data: { ...newVariant, inventory: inv },
        });
      }

      const supabase = getSupabaseForToken(req.user!.accessToken);
      if (!supabase) {
        return res.status(503).json({ success: false, error: 'Database client unavailable.' });
      }

      const { data: variant, error: varErr } = await supabase
        .from('product_variants')
        .insert({
          product_id: productId,
          title: title.trim(),
          sku: sku ? String(sku).trim() : null,
          price: price !== undefined ? Number(price) : null,
          weight_grams: weightGrams ? Number(weightGrams) : null,
          size: size ? String(size).trim() : null,
          color: color ? String(color).trim() : null,
        })
        .select('*')
        .single();

      if (varErr || !variant) {
        return res.status(400).json({ success: false, error: varErr?.message || 'Failed to create variant.' });
      }

      // Add inventory record
      const { data: inv } = await supabase
        .from('inventory')
        .insert({
          product_id: productId,
          variant_id: variant.id,
          quantity_on_hand: Number(stockQuantity),
        })
        .select('*')
        .single();

      return res.status(201).json({
        success: true,
        data: { ...variant, inventory: inv },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed to add variant.' });
    }
  }
);

router.put(
  '/:id/inventory/:varId',
  requireAuth,
  requireNotSuspended,
  requireApprovedArtist,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const productId = getParam(req.params.id);
      const varId = getParam(req.params.varId);
      const { quantityOnHand, lowStockThreshold, allowBackorder } = req.body ?? {};

      if (quantityOnHand === undefined || isNaN(Number(quantityOnHand))) {
        return res.status(400).json({ success: false, error: 'quantityOnHand is required and must be a number.' });
      }

      const now = new Date().toISOString();

      if (!isSupabaseConfigured()) {
        const inv: InventoryRecord = {
          id: `inv-${varId}`,
          productId,
          variantId: varId,
          quantityAvailable: Number(quantityOnHand),
          quantityReserved: 0,
          lowStockThreshold: lowStockThreshold !== undefined ? Number(lowStockThreshold) : 5,
          trackInventory: true,
          allowBackorder: Boolean(allowBackorder),
          updatedAt: now,
        };
        store.upsertInventory(inv);
        return res.json({ success: true, data: inv });
      }

      const supabase = getSupabaseForToken(req.user!.accessToken);
      if (!supabase) {
        return res.status(503).json({ success: false, error: 'Database client unavailable.' });
      }

      const updateData: Record<string, unknown> = {
        quantity_on_hand: Number(quantityOnHand),
        updated_at: now,
      };
      if (lowStockThreshold !== undefined) updateData.low_stock_threshold = Number(lowStockThreshold);
      if (allowBackorder !== undefined) updateData.allow_backorder = Boolean(allowBackorder);

      const { data, error } = await supabase
        .from('inventory')
        .update(updateData)
        .eq('variant_id', varId)
        .select('*')
        .single();

      if (error) {
        return res.status(400).json({ success: false, error: error.message });
      }

      return res.json({ success: true, data });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed to update inventory.' });
    }
  }
);

export default router;
