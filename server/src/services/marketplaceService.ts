import { randomUUID } from 'crypto';
import { SupabaseClient } from '@supabase/supabase-js';
import { store } from '../data/store';
import { getSupabaseAdmin, getSupabaseForToken, isSupabaseConfigured } from '../lib/supabase';
import {
  Album,
  CartItem,
  CollectionItem,
  DiscountCode,
  Order,
  OrderItem,
  ReleaseFormat,
  Track,
  WishlistItem,
} from '../types';

export class MarketplaceError extends Error {
  public readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'MarketplaceError';
    this.statusCode = statusCode;
  }
}

export interface CartSummary {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
}

export interface CheckoutItemInput {
  albumId: string;
  format?: ReleaseFormat;
  quantity?: number;
  customPrice?: number;
  unitPrice?: number;
}

const VALID_FORMATS: ReleaseFormat[] = ['digital', 'vinyl', 'cassette'];
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FORBIDDEN_PAYMENT_FIELDS = new Set([
  'cardnumber',
  'card_number',
  'cvv',
  'cvc',
  'cardcvv',
  'cardcvc',
  'securitycode',
  'security_code',
  'expiry',
  'expdate',
  'exp_date',
  'expmonth',
  'exp_month',
  'expyear',
  'exp_year',
  'pan',
  'creditcard',
  'credit_card',
  'card',
]);

// In-memory lock to prevent concurrent duplicate checkout submissions per user
const activeCheckouts = new Set<string>();

// Tracks offline order ownership so cross-user GET /api/orders/:id returns 403
const offlineOrderOwners = new Map<string, string>();

const ALBUM_SELECT =
  '*, artist:artists(id, name, slug), tracks(id, album_id, title, track_number, duration_seconds, audio_url, preview_url, play_count), album_genres(is_primary, genre:genres(name))';

export function isValidFormat(value: unknown): value is ReleaseFormat {
  return typeof value === 'string' && VALID_FORMATS.includes(value as ReleaseFormat);
}

export function assertNoRealPaymentFields(payload: unknown): void {
  if (!payload || typeof payload !== 'object') return;

  const visit = (node: unknown, depth = 0): void => {
    if (depth > 5 || !node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item, depth + 1);
      return;
    }

    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      const normalized = key.trim().toLowerCase();
      if (FORBIDDEN_PAYMENT_FIELDS.has(normalized) && value !== undefined && value !== null && value !== '') {
        throw new MarketplaceError(
          400,
          'Simulated demo checkout only — real payment or card details are not accepted.'
        );
      }
      if (value && typeof value === 'object') {
        visit(value, depth + 1);
      }
    }
  };

  visit(payload);
}

export function computeBasePrice(album: Album, format: ReleaseFormat): number {
  if (format === 'vinyl') {
    return Number((album.vinylPrice ?? album.price + 18).toFixed(2));
  }
  if (format === 'cassette') {
    return Number((album.cassettePrice ?? album.price + 6).toFixed(2));
  }
  return Number(album.price.toFixed(2));
}

function generateOrderNumber(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const suffix = randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();
  return `NDL-${ts}-${suffix}`;
}

function requireUserSupabase(accessToken?: string): SupabaseClient {
  if (!accessToken) {
    throw new MarketplaceError(401, 'Authentication required.');
  }
  const supabase = getSupabaseForToken(accessToken);
  if (!supabase) {
    throw new MarketplaceError(503, 'Database authentication client unavailable.');
  }
  return supabase;
}

function mapTrackRow(row: any): Track {
  return {
    id: row.id,
    albumId: row.album_id ?? row.albumId ?? undefined,
    title: row.title,
    trackNumber: Number(row.track_number ?? row.trackNumber ?? 1),
    duration: Number(row.duration_seconds ?? row.duration ?? 180),
    audioUrl: row.audio_url ?? row.audioUrl ?? '',
    previewUrl: row.preview_url ?? row.previewUrl ?? undefined,
    playCount: typeof row.play_count === 'number' ? row.play_count : row.playCount,
  };
}

function mapAlbumRow(row: any): Album {
  const genreLinks = Array.isArray(row.album_genres) ? row.album_genres : [];
  const primaryLink = genreLinks.find((g: any) => g.is_primary && g.genre?.name);
  const secondaryLinks = genreLinks
    .filter((g: any) => !g.is_primary && g.genre?.name)
    .map((g: any) => g.genre.name as string);

  const tracks = Array.isArray(row.tracks)
    ? row.tracks.map(mapTrackRow).sort((a: Track, b: Track) => a.trackNumber - b.trackNumber)
    : [];

  return {
    id: row.id,
    slug: row.slug ?? undefined,
    title: row.title,
    artistId: row.artist_id ?? row.artistId ?? row.artist?.id ?? '',
    artistName: row.artist?.name ?? row.artist_name ?? row.artistName ?? 'Independent Artist',
    coverUrl: row.cover_url ?? row.coverUrl ?? '',
    releaseDate: row.release_date ?? row.releaseDate ?? '',
    genre: (primaryLink?.genre?.name ?? row.genre ?? 'Ambient') as Album['genre'],
    secondaryGenres:
      secondaryLinks.length > 0
        ? secondaryLinks
        : Array.isArray(row.secondary_genres)
        ? row.secondary_genres
        : [],
    moods: Array.isArray(row.moods) ? row.moods : [],
    description: row.description ?? '',
    editorialNote: row.editorial_note ?? row.editorialNote ?? '',
    price: Number(row.price ?? 0),
    cassettePrice:
      row.cassette_price !== null && row.cassette_price !== undefined
        ? Number(row.cassette_price)
        : undefined,
    vinylPrice:
      row.vinyl_price !== null && row.vinyl_price !== undefined
        ? Number(row.vinyl_price)
        : undefined,
    tracks,
    featured: Boolean(row.is_featured ?? row.featured ?? false),
    isPublished: row.is_published ?? row.isPublished ?? true,
    isSample: Boolean(row.is_sample ?? row.isSample ?? false),
    tags: Array.isArray(row.tags) ? row.tags : [],
    playCount: typeof row.play_count === 'number' ? row.play_count : undefined,
    favoriteCount: typeof row.favorite_count === 'number' ? row.favorite_count : undefined,
    createdAt: row.created_at ?? undefined,
    updatedAt: row.updated_at ?? undefined,
  };
}

async function resolveAlbumSupabase(
  supabase: SupabaseClient,
  albumIdOrSlug: string
): Promise<Album> {
  const column = UUID_REGEX.test(albumIdOrSlug) ? 'id' : 'slug';
  const { data, error } = await supabase
    .from('albums')
    .select(ALBUM_SELECT)
    .eq(column, albumIdOrSlug)
    .maybeSingle();

  if (error) {
    throw new MarketplaceError(500, error.message || 'Failed to look up album.');
  }

  if (!data) {
    throw new MarketplaceError(404, `Album "${albumIdOrSlug}" not found.`);
  }

  return mapAlbumRow(data);
}

function resolveAlbumOffline(albumIdOrSlug: string): Album {
  const album = store.getAlbumById(albumIdOrSlug);
  if (!album) {
    throw new MarketplaceError(404, `Album "${albumIdOrSlug}" not found.`);
  }
  return album;
}

async function getOrCreateCartId(supabase: SupabaseClient, userId: string): Promise<string> {
  const { data: existing, error: selectErr } = await supabase
    .from('carts')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (selectErr) {
    throw new MarketplaceError(500, selectErr.message || 'Failed to fetch user cart.');
  }
  if (existing?.id) return existing.id;

  const { data: created, error: insertErr } = await supabase
    .from('carts')
    .insert({ user_id: userId })
    .select('id')
    .single();

  if (insertErr) {
    // Handle concurrent creation race
    if (insertErr.code === '23505') {
      const { data: retry } = await supabase
        .from('carts')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle();
      if (retry?.id) return retry.id;
    }
    throw new MarketplaceError(500, insertErr.message || 'Failed to initialize user cart.');
  }

  return created.id;
}

async function getOrCreateCollectionId(supabase: SupabaseClient, userId: string): Promise<string> {
  const { data: existing, error: selectErr } = await supabase
    .from('user_collections')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (selectErr) {
    throw new MarketplaceError(500, selectErr.message || 'Failed to fetch user collection.');
  }
  if (existing?.id) return existing.id;

  const { data: created, error: insertErr } = await supabase
    .from('user_collections')
    .insert({ user_id: userId })
    .select('id')
    .single();

  if (insertErr) {
    if (insertErr.code === '23505') {
      const { data: retry } = await supabase
        .from('user_collections')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle();
      if (retry?.id) return retry.id;
    }
    throw new MarketplaceError(500, insertErr.message || 'Failed to initialize user collection.');
  }

  return created.id;
}

function summarizeCart(items: CartItem[]): CartSummary {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = Number(
    items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0).toFixed(2)
  );
  return { items, itemCount, subtotal };
}

function mapCartItemRow(row: any): CartItem {
  const album = mapAlbumRow(row.album);
  const format = (row.format || 'digital') as ReleaseFormat;
  const basePrice = computeBasePrice(album, format);
  const customPrice =
    row.custom_price !== null && row.custom_price !== undefined
      ? Number(row.custom_price)
      : undefined;
  const unitPrice =
    customPrice !== undefined && customPrice >= basePrice ? customPrice : basePrice;

  return {
    id: row.id,
    albumId: row.album_id,
    album,
    format,
    quantity: Number(row.quantity ?? 1),
    unitPrice,
    customPrice,
    addedAt: row.created_at ?? new Date().toISOString(),
  };
}

function mapOrderRow(row: any): Order {
  const rawItems = Array.isArray(row.order_items) ? row.order_items : [];
  const items: OrderItem[] = rawItems.map((oi: any) => ({
    id: oi.id,
    orderId: oi.order_id ?? row.id,
    albumId: oi.album_id,
    artistId: oi.artist_id,
    albumTitle: oi.album?.title ?? 'Untitled Release',
    artistName: oi.album?.artist?.name ?? 'Independent Artist',
    coverUrl: oi.album?.cover_url ?? '',
    format: (oi.format || 'digital') as ReleaseFormat,
    quantity: Number(oi.quantity ?? 1),
    unitPrice: Number(oi.unit_price ?? 0),
  }));

  return {
    id: row.id,
    userId: row.user_id,
    orderNumber: row.order_number,
    totalAmount: Number(row.total_amount ?? 0),
    currency: row.currency ?? 'USD',
    status: (row.status || 'simulated_completed') as Order['status'],
    isSimulated: Boolean(row.is_simulated ?? true),
    buyerEmail: row.buyer_email,
    paymentProvider: 'simulated',
    items,
    createdAt: row.created_at ?? new Date().toISOString(),
  };
}

function mapCollectionRow(row: any, buyerEmail?: string): CollectionItem {
  const album = mapAlbumRow(row.album);
  return {
    id: row.id,
    albumId: row.album_id,
    album,
    orderId: row.order_id ?? undefined,
    purchasedAt: row.acquired_at ?? row.created_at ?? new Date().toISOString(),
    format: (row.format || 'digital') as ReleaseFormat,
    pricePaid: Number(row.price_paid ?? 0),
    currency: 'USD',
    buyerEmail,
  };
}

// ============================================================================
// WISHLIST
// ============================================================================

export async function getWishlist(
  userId: string,
  accessToken?: string
): Promise<WishlistItem[]> {
  if (!isSupabaseConfigured()) {
    return store.getWishlist(userId);
  }

  const supabase = requireUserSupabase(accessToken);
  const { data, error } = await supabase
    .from('wishlist')
    .select(`id, album_id, created_at, album:albums(${ALBUM_SELECT})`)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new MarketplaceError(500, error.message || 'Failed to retrieve wishlist.');
  }

  return (data || [])
    .filter((row: any) => Boolean(row.album))
    .map((row: any) => ({
      albumId: row.album_id,
      album: mapAlbumRow(row.album),
      addedAt: row.created_at ?? new Date().toISOString(),
    }));
}

export async function getWishlistStatus(
  userId: string,
  albumIdOrSlug: string,
  accessToken?: string
): Promise<{ albumId: string; isWishlisted: boolean }> {
  if (!isSupabaseConfigured()) {
    const album = store.getAlbumById(albumIdOrSlug);
    const resolvedId = album?.id || albumIdOrSlug;
    return {
      albumId: resolvedId,
      isWishlisted: store.isWishlisted(resolvedId, userId),
    };
  }

  const supabase = requireUserSupabase(accessToken);
  const album = await resolveAlbumSupabase(supabase, albumIdOrSlug);

  const { data, error } = await supabase
    .from('wishlist')
    .select('id')
    .eq('user_id', userId)
    .eq('album_id', album.id)
    .maybeSingle();

  if (error) {
    throw new MarketplaceError(500, error.message || 'Failed to check wishlist status.');
  }

  return {
    albumId: album.id,
    isWishlisted: Boolean(data),
  };
}

export async function toggleWishlist(params: {
  userId: string;
  albumId: string;
  accessToken?: string;
  action?: 'add' | 'remove';
}): Promise<{
  isWishlisted: boolean;
  item?: WishlistItem;
  wishlist: WishlistItem[];
  totalWishlistCount: number;
}> {
  const { userId, albumId, accessToken, action } = params;

  if (!isSupabaseConfigured()) {
    const album = resolveAlbumOffline(albumId);
    const currentlyWishlisted = store.isWishlisted(album.id, userId);

    if (action === 'add') {
      if (currentlyWishlisted) {
        const list = store.getWishlist(userId);
        const existing = list.find((i) => i.albumId === album.id);
        return {
          isWishlisted: true,
          item: existing,
          wishlist: list,
          totalWishlistCount: list.length,
        };
      }
      const res = store.toggleWishlist(album.id, userId);
      const list = store.getWishlist(userId);
      return {
        isWishlisted: res.isWishlisted,
        item: res.item,
        wishlist: list,
        totalWishlistCount: list.length,
      };
    }

    if (action === 'remove') {
      if (currentlyWishlisted) {
        store.toggleWishlist(album.id, userId);
      }
      const list = store.getWishlist(userId);
      return {
        isWishlisted: false,
        wishlist: list,
        totalWishlistCount: list.length,
      };
    }

    const res = store.toggleWishlist(album.id, userId);
    const list = store.getWishlist(userId);
    return {
      isWishlisted: res.isWishlisted,
      item: res.item,
      wishlist: list,
      totalWishlistCount: list.length,
    };
  }

  const supabase = requireUserSupabase(accessToken);
  const album = await resolveAlbumSupabase(supabase, albumId);

  const { data: existing, error: lookupErr } = await supabase
    .from('wishlist')
    .select('id, created_at')
    .eq('user_id', userId)
    .eq('album_id', album.id)
    .maybeSingle();

  if (lookupErr) {
    throw new MarketplaceError(500, lookupErr.message || 'Failed to update wishlist.');
  }

  const shouldRemove = action === 'remove' || (!action && Boolean(existing));
  const shouldAdd = action === 'add' || (!action && !existing);

  if (shouldRemove && existing) {
    const { error: delErr } = await supabase
      .from('wishlist')
      .delete()
      .eq('id', existing.id)
      .eq('user_id', userId);

    if (delErr) {
      throw new MarketplaceError(500, delErr.message || 'Failed to remove from wishlist.');
    }

    const list = await getWishlist(userId, accessToken);
    return {
      isWishlisted: false,
      wishlist: list,
      totalWishlistCount: list.length,
    };
  }

  if (shouldAdd && !existing) {
    const { data: inserted, error: insErr } = await supabase
      .from('wishlist')
      .insert({ user_id: userId, album_id: album.id })
      .select('id, created_at')
      .single();

    if (insErr && insErr.code !== '23505') {
      throw new MarketplaceError(500, insErr.message || 'Failed to add to wishlist.');
    }

    const item: WishlistItem = {
      albumId: album.id,
      album,
      addedAt: inserted?.created_at ?? new Date().toISOString(),
    };
    const list = await getWishlist(userId, accessToken);
    return {
      isWishlisted: true,
      item,
      wishlist: list,
      totalWishlistCount: list.length,
    };
  }

  const list = await getWishlist(userId, accessToken);
  const currentItem = list.find((i) => i.albumId === album.id);
  return {
    isWishlisted: Boolean(existing),
    item: currentItem,
    wishlist: list,
    totalWishlistCount: list.length,
  };
}

export async function removeFromWishlist(
  userId: string,
  albumIdOrSlug: string,
  accessToken?: string
): Promise<{ isWishlisted: false; wishlist: WishlistItem[]; totalWishlistCount: number }> {
  const res = await toggleWishlist({
    userId,
    albumId: albumIdOrSlug,
    accessToken,
    action: 'remove',
  });
  return {
    isWishlisted: false,
    wishlist: res.wishlist,
    totalWishlistCount: res.totalWishlistCount,
  };
}

// ============================================================================
// CART
// ============================================================================

export async function getCart(userId: string, accessToken?: string): Promise<CartSummary> {
  if (!isSupabaseConfigured()) {
    return summarizeCart(store.getCart(userId));
  }

  const supabase = requireUserSupabase(accessToken);
  const cartId = await getOrCreateCartId(supabase, userId);

  const { data, error } = await supabase
    .from('cart_items')
    .select(`id, cart_id, album_id, format, quantity, custom_price, created_at, album:albums(${ALBUM_SELECT})`)
    .eq('cart_id', cartId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new MarketplaceError(500, error.message || 'Failed to retrieve cart.');
  }

  const items = (data || [])
    .filter((row: any) => Boolean(row.album))
    .map(mapCartItemRow);

  return summarizeCart(items);
}

export async function addToCart(params: {
  userId: string;
  accessToken?: string;
  albumId: string;
  format?: unknown;
  quantity?: unknown;
  customPrice?: unknown;
}): Promise<CartSummary> {
  const { userId, accessToken, albumId } = params;

  const format: ReleaseFormat =
    params.format === undefined ? 'digital' : (params.format as ReleaseFormat);
  if (!isValidFormat(format)) {
    throw new MarketplaceError(400, 'Invalid format. Must be digital, vinyl, or cassette.');
  }

  let quantity = 1;
  if (params.quantity !== undefined) {
    if (
      typeof params.quantity !== 'number' ||
      !Number.isFinite(params.quantity) ||
      params.quantity <= 0
    ) {
      throw new MarketplaceError(400, 'Quantity must be a positive number.');
    }
    quantity = Math.floor(params.quantity);
  }
  if (format === 'digital') {
    quantity = 1;
  }

  if (!isSupabaseConfigured()) {
    const album = resolveAlbumOffline(albumId);
    const basePrice = computeBasePrice(album, format);

    let validatedCustomPrice: number | undefined;
    if (params.customPrice !== undefined && params.customPrice !== null) {
      if (typeof params.customPrice !== 'number' || !Number.isFinite(params.customPrice)) {
        throw new MarketplaceError(400, 'Invalid custom price.');
      }
      if (params.customPrice < basePrice) {
        throw new MarketplaceError(
          400,
          `Price must be at least $${basePrice.toFixed(2)} for ${format} edition.`
        );
      }
      validatedCustomPrice = Number(params.customPrice.toFixed(2));
    }

    const items = store.addToCart({
      userId,
      albumId: album.id,
      format,
      quantity,
      customPrice: validatedCustomPrice,
    });
    return summarizeCart(items);
  }

  const supabase = requireUserSupabase(accessToken);
  const album = await resolveAlbumSupabase(supabase, albumId);
  const basePrice = computeBasePrice(album, format);

  let validatedCustomPrice: number | null = null;
  if (params.customPrice !== undefined && params.customPrice !== null) {
    if (typeof params.customPrice !== 'number' || !Number.isFinite(params.customPrice)) {
      throw new MarketplaceError(400, 'Invalid custom price.');
    }
    if (params.customPrice < basePrice) {
      throw new MarketplaceError(
        400,
        `Price must be at least $${basePrice.toFixed(2)} for ${format} edition.`
      );
    }
    validatedCustomPrice = Number(params.customPrice.toFixed(2));
  }

  const cartId = await getOrCreateCartId(supabase, userId);

  const { data: existing, error: existingErr } = await supabase
    .from('cart_items')
    .select('id, quantity, custom_price')
    .eq('cart_id', cartId)
    .eq('album_id', album.id)
    .eq('format', format)
    .maybeSingle();

  if (existingErr) {
    throw new MarketplaceError(500, existingErr.message || 'Failed to check existing cart item.');
  }

  if (existing) {
    const nextQty = format === 'digital' ? 1 : existing.quantity + quantity;
    const nextCustomPrice =
      validatedCustomPrice !== null ? validatedCustomPrice : existing.custom_price;

    const { error: updateErr } = await supabase
      .from('cart_items')
      .update({ quantity: nextQty, custom_price: nextCustomPrice })
      .eq('id', existing.id)
      .eq('cart_id', cartId);

    if (updateErr) {
      throw new MarketplaceError(500, updateErr.message || 'Failed to update cart item.');
    }
  } else {
    const { error: insertErr } = await supabase.from('cart_items').insert({
      cart_id: cartId,
      album_id: album.id,
      format,
      quantity,
      custom_price: validatedCustomPrice,
    });

    if (insertErr) {
      throw new MarketplaceError(500, insertErr.message || 'Failed to add item to cart.');
    }
  }

  return getCart(userId, accessToken);
}

export async function updateCartItem(params: {
  userId: string;
  accessToken?: string;
  itemId: string;
  quantity: unknown;
}): Promise<CartSummary> {
  const { userId, accessToken, itemId, quantity } = params;

  if (typeof quantity !== 'number' || !Number.isFinite(quantity)) {
    throw new MarketplaceError(400, 'Quantity must be a valid number.');
  }

  if (!isSupabaseConfigured()) {
    const current = store.getCart(userId);
    const existing = current.find((item) => item.id === itemId);
    if (!existing) {
      throw new MarketplaceError(404, 'Cart item not found.');
    }
    const updated = store.updateCartItem({
      userId,
      itemId,
      quantity: Math.floor(quantity),
    });
    return summarizeCart(updated);
  }

  const supabase = requireUserSupabase(accessToken);
  const cartId = await getOrCreateCartId(supabase, userId);

  const { data: existing, error: lookupErr } = await supabase
    .from('cart_items')
    .select('id, format')
    .eq('id', itemId)
    .eq('cart_id', cartId)
    .maybeSingle();

  if (lookupErr) {
    throw new MarketplaceError(500, lookupErr.message || 'Failed to look up cart item.');
  }
  if (!existing) {
    throw new MarketplaceError(404, 'Cart item not found.');
  }

  const roundedQty = Math.floor(quantity);
  if (roundedQty <= 0) {
    const { error: delErr } = await supabase
      .from('cart_items')
      .delete()
      .eq('id', itemId)
      .eq('cart_id', cartId);

    if (delErr) {
      throw new MarketplaceError(500, delErr.message || 'Failed to remove cart item.');
    }
  } else {
    const nextQty = existing.format === 'digital' ? 1 : roundedQty;
    const { error: updateErr } = await supabase
      .from('cart_items')
      .update({ quantity: nextQty })
      .eq('id', itemId)
      .eq('cart_id', cartId);

    if (updateErr) {
      throw new MarketplaceError(500, updateErr.message || 'Failed to update cart item.');
    }
  }

  return getCart(userId, accessToken);
}

export async function removeFromCart(params: {
  userId: string;
  accessToken?: string;
  itemId: string;
}): Promise<CartSummary> {
  const { userId, accessToken, itemId } = params;

  if (!isSupabaseConfigured()) {
    const current = store.getCart(userId);
    if (!current.some((item) => item.id === itemId)) {
      throw new MarketplaceError(404, 'Cart item not found.');
    }
    return summarizeCart(store.removeFromCart(userId, itemId));
  }

  const supabase = requireUserSupabase(accessToken);
  const cartId = await getOrCreateCartId(supabase, userId);

  const { data: deleted, error } = await supabase
    .from('cart_items')
    .delete()
    .eq('id', itemId)
    .eq('cart_id', cartId)
    .select('id');

  if (error) {
    throw new MarketplaceError(500, error.message || 'Failed to remove cart item.');
  }
  if (!deleted || deleted.length === 0) {
    throw new MarketplaceError(404, 'Cart item not found.');
  }

  return getCart(userId, accessToken);
}

export async function clearCart(userId: string, accessToken?: string): Promise<CartSummary> {
  if (!isSupabaseConfigured()) {
    store.clearCart(userId);
    return { items: [], itemCount: 0, subtotal: 0 };
  }

  const supabase = requireUserSupabase(accessToken);
  const cartId = await getOrCreateCartId(supabase, userId);

  const { error } = await supabase.from('cart_items').delete().eq('cart_id', cartId);
  if (error) {
    throw new MarketplaceError(500, error.message || 'Failed to clear cart.');
  }

  return { items: [], itemCount: 0, subtotal: 0 };
}

// ============================================================================
// COLLECTION & ORDERS (SIMULATED CHECKOUT)
// ============================================================================

export async function getCollection(
  userId: string,
  accessToken?: string
): Promise<CollectionItem[]> {
  if (!isSupabaseConfigured()) {
    return store.getCollection(userId);
  }

  const supabase = requireUserSupabase(accessToken);
  const { data, error } = await supabase
    .from('collection_items')
    .select(
      `id, album_id, order_id, format, price_paid, acquired_at, album:albums(${ALBUM_SELECT})`
    )
    .eq('user_id', userId)
    .order('acquired_at', { ascending: false });

  if (error) {
    throw new MarketplaceError(500, error.message || 'Failed to retrieve collection.');
  }

  return (data || [])
    .filter((row: any) => Boolean(row.album))
    .map((row: any) => mapCollectionRow(row));
}

export async function getOrders(userId: string, accessToken?: string): Promise<Order[]> {
  if (!isSupabaseConfigured()) {
    return store.getOrders(userId);
  }

  const supabase = requireUserSupabase(accessToken);
  const { data, error } = await supabase
    .from('orders')
    .select(
      '*, order_items(*, album:albums(id, title, cover_url, artist:artists(id, name)))'
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new MarketplaceError(500, error.message || 'Failed to retrieve orders.');
  }

  return (data || []).map(mapOrderRow);
}

export async function getOrderById(
  userId: string,
  orderId: string,
  accessToken?: string
): Promise<Order> {
  if (!isSupabaseConfigured()) {
    const owner = offlineOrderOwners.get(orderId);
    if (owner && owner !== userId) {
      throw new MarketplaceError(403, 'You do not have permission to view this order.');
    }
    const order = store.getOrders(userId).find((o) => o.id === orderId);
    if (!order) {
      throw new MarketplaceError(404, 'Order not found.');
    }
    if (order.userId !== userId) {
      throw new MarketplaceError(403, 'You do not have permission to view this order.');
    }
    return order;
  }

  const supabase = requireUserSupabase(accessToken);
  const { data, error } = await supabase
    .from('orders')
    .select(
      '*, order_items(*, album:albums(id, title, cover_url, artist:artists(id, name)))'
    )
    .eq('id', orderId)
    .maybeSingle();

  if (error) {
    throw new MarketplaceError(500, error.message || 'Failed to retrieve order.');
  }
  if (!data) {
    throw new MarketplaceError(404, 'Order not found.');
  }
  if (data.user_id !== userId) {
    throw new MarketplaceError(403, 'You do not have permission to view this order.');
  }

  return mapOrderRow(data);
}

interface NormalizedLineItem {
  album: Album;
  format: ReleaseFormat;
  quantity: number;
  unitPrice: number;
}

export async function checkout(params: {
  userId: string;
  accessToken?: string;
  buyerEmail?: string;
  tipAmount?: unknown;
  directItems?: CheckoutItemInput[];
}): Promise<{ order: Order; collectionItems: CollectionItem[] }> {
  const { userId, accessToken } = params;

  const cleanEmail = (params.buyerEmail || '').trim();
  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
    throw new MarketplaceError(400, 'Please provide a valid buyer email address.');
  }

  let tip = 0;
  if (params.tipAmount !== undefined && params.tipAmount !== null && params.tipAmount !== '') {
    const parsedTip = Number(params.tipAmount);
    if (!Number.isFinite(parsedTip) || parsedTip < 0) {
      throw new MarketplaceError(400, 'Tip amount must be zero or a positive number.');
    }
    tip = Number(parsedTip.toFixed(2));
  }

  if (activeCheckouts.has(userId)) {
    throw new MarketplaceError(409, 'Checkout is already in progress. Please wait.');
  }

  activeCheckouts.add(userId);
  try {
    const isDirect = Array.isArray(params.directItems) && params.directItems.length > 0;

    if (!isSupabaseConfigured()) {
      const lineItems: NormalizedLineItem[] = [];

      if (isDirect) {
        for (const raw of params.directItems!) {
          if (!raw?.albumId || typeof raw.albumId !== 'string') {
            throw new MarketplaceError(400, 'Each checkout item must include a valid albumId.');
          }
          const format: ReleaseFormat =
            raw.format === undefined ? 'digital' : (raw.format as ReleaseFormat);
          if (!isValidFormat(format)) {
            throw new MarketplaceError(400, 'Invalid format. Must be digital, vinyl, or cassette.');
          }
          const qty =
            format === 'digital'
              ? 1
              : raw.quantity === undefined
              ? 1
              : Math.floor(Number(raw.quantity));
          if (!Number.isFinite(qty) || qty <= 0) {
            throw new MarketplaceError(400, 'Item quantity must be a positive number.');
          }

          const album = resolveAlbumOffline(raw.albumId);
          const basePrice = computeBasePrice(album, format);
          const requestedPrice = raw.customPrice ?? raw.unitPrice;
          let unitPrice = basePrice;
          if (requestedPrice !== undefined && requestedPrice !== null) {
            const parsed = Number(requestedPrice);
            if (!Number.isFinite(parsed) || parsed < basePrice) {
              throw new MarketplaceError(
                400,
                `Price for "${album.title}" (${format}) must be at least $${basePrice.toFixed(2)}.`
              );
            }
            unitPrice = Number(parsed.toFixed(2));
          }

          lineItems.push({ album, format, quantity: qty, unitPrice });
        }
      } else {
        const cartItems = store.getCart(userId);
        if (cartItems.length === 0) {
          throw new MarketplaceError(400, 'Your cart is empty.');
        }
        for (const ci of cartItems) {
          lineItems.push({
            album: ci.album,
            format: ci.format,
            quantity: ci.format === 'digital' ? 1 : ci.quantity,
            unitPrice: ci.unitPrice,
          });
        }
      }

      // Duplicate digital check within current order and against existing collection
      const digitalSeen = new Set<string>();
      const existingCollection = store.getCollection(userId);
      for (const li of lineItems) {
        if (li.format === 'digital') {
          if (digitalSeen.has(li.album.id)) {
            throw new MarketplaceError(
              409,
              'You already own one or more of these digital releases in your collection.'
            );
          }
          digitalSeen.add(li.album.id);

          const ownedDigital = existingCollection.some(
            (c) => c.albumId === li.album.id && c.format === 'digital'
          );
          if (ownedDigital) {
            throw new MarketplaceError(
              409,
              'You already own one or more of these digital releases in your collection.'
            );
          }
        }
      }

      const itemsSubtotal = lineItems.reduce(
        (sum, li) => sum + li.unitPrice * li.quantity,
        0
      );
      const totalAmount = Number((itemsSubtotal + tip).toFixed(2));
      const orderId = `ord-${randomUUID()}`;
      const createdAt = new Date().toISOString();

      const orderItems: OrderItem[] = lineItems.map((li) => ({
        id: `oi-${randomUUID().slice(0, 8)}`,
        orderId,
        albumId: li.album.id,
        artistId: li.album.artistId,
        albumTitle: li.album.title,
        artistName: li.album.artistName,
        coverUrl: li.album.coverUrl,
        format: li.format,
        quantity: li.quantity,
        unitPrice: li.unitPrice,
      }));

      const order: Order = {
        id: orderId,
        userId,
        orderNumber: generateOrderNumber(),
        totalAmount,
        currency: 'USD',
        status: 'simulated_completed',
        isSimulated: true,
        buyerEmail: cleanEmail,
        paymentProvider: 'simulated',
        items: orderItems,
        createdAt,
      };

      store.saveOrder(userId, order);
      offlineOrderOwners.set(order.id, userId);

      const addedCollectionItems: CollectionItem[] = [];
      for (let idx = 0; idx < lineItems.length; idx++) {
        const li = lineItems[idx];
        const lineTotal =
          idx === 0 && tip > 0
            ? Number((li.unitPrice * li.quantity + tip).toFixed(2))
            : Number((li.unitPrice * li.quantity).toFixed(2));
        const collItem = store.addToCollection({
          albumId: li.album.id,
          userId,
          format: li.format,
          pricePaid: lineTotal,
          buyerEmail: cleanEmail,
          orderId: order.id,
        });
        addedCollectionItems.push(collItem);
      }

      if (!isDirect) {
        store.clearCart(userId);
      } else {
        const currentCart = store.getCart(userId);
        for (const li of lineItems) {
          const match = currentCart.find(
            (ci) => ci.albumId === li.album.id && ci.format === li.format
          );
          if (match) {
            store.removeFromCart(userId, match.id);
          }
        }
      }

      return { order, collectionItems: addedCollectionItems };
    }

    // ---- Supabase Mode ----
    const supabase = requireUserSupabase(accessToken);
    const lineItems: NormalizedLineItem[] = [];

    if (isDirect) {
      for (const raw of params.directItems!) {
        if (!raw?.albumId || typeof raw.albumId !== 'string') {
          throw new MarketplaceError(400, 'Each checkout item must include a valid albumId.');
        }
        const format: ReleaseFormat =
          raw.format === undefined ? 'digital' : (raw.format as ReleaseFormat);
        if (!isValidFormat(format)) {
          throw new MarketplaceError(400, 'Invalid format. Must be digital, vinyl, or cassette.');
        }
        const qty =
          format === 'digital'
            ? 1
            : raw.quantity === undefined
            ? 1
            : Math.floor(Number(raw.quantity));
        if (!Number.isFinite(qty) || qty <= 0) {
          throw new MarketplaceError(400, 'Item quantity must be a positive number.');
        }

        const album = await resolveAlbumSupabase(supabase, raw.albumId);
        const basePrice = computeBasePrice(album, format);
        const requestedPrice = raw.customPrice ?? raw.unitPrice;
        let unitPrice = basePrice;
        if (requestedPrice !== undefined && requestedPrice !== null) {
          const parsed = Number(requestedPrice);
          if (!Number.isFinite(parsed) || parsed < basePrice) {
            throw new MarketplaceError(
              400,
              `Price for "${album.title}" (${format}) must be at least $${basePrice.toFixed(2)}.`
            );
          }
          unitPrice = Number(parsed.toFixed(2));
        }

        lineItems.push({ album, format, quantity: qty, unitPrice });
      }
    } else {
      const cartSummary = await getCart(userId, accessToken);
      if (cartSummary.items.length === 0) {
        throw new MarketplaceError(400, 'Your cart is empty.');
      }
      for (const ci of cartSummary.items) {
        lineItems.push({
          album: ci.album,
          format: ci.format,
          quantity: ci.format === 'digital' ? 1 : ci.quantity,
          unitPrice: ci.unitPrice,
        });
      }
    }

    // Duplicate digital purchase protection against collection_items(user_id, album_id)
    const { data: ownedRows, error: ownedErr } = await supabase
      .from('collection_items')
      .select('album_id, format')
      .eq('user_id', userId);

    if (ownedErr) {
      throw new MarketplaceError(500, ownedErr.message || 'Failed to verify existing collection.');
    }

    const ownedMap = new Map<string, string>();
    for (const row of ownedRows || []) {
      ownedMap.set(row.album_id, row.format);
    }

    const digitalSeen = new Set<string>();
    for (const li of lineItems) {
      if (li.format === 'digital') {
        if (digitalSeen.has(li.album.id) || ownedMap.get(li.album.id) === 'digital') {
          throw new MarketplaceError(
            409,
            'You already own one or more of these digital releases in your collection.'
          );
        }
        digitalSeen.add(li.album.id);
      }
    }

    const itemsSubtotal = lineItems.reduce(
      (sum, li) => sum + li.unitPrice * li.quantity,
      0
    );
    const totalAmount = Number((itemsSubtotal + tip).toFixed(2));
    const orderNumber = generateOrderNumber();

    const { data: createdOrder, error: orderErr } = await supabase
      .from('orders')
      .insert({
        user_id: userId,
        order_number: orderNumber,
        total_amount: totalAmount,
        currency: 'USD',
        status: 'simulated_completed',
        is_simulated: true,
        buyer_email: cleanEmail,
        payment_provider: 'simulated',
      })
      .select('*')
      .single();

    if (orderErr || !createdOrder) {
      if (orderErr?.code === '23505') {
        throw new MarketplaceError(409, 'Duplicate order submission detected.');
      }
      throw new MarketplaceError(500, orderErr?.message || 'Failed to create simulated order.');
    }

    const orderItemsPayload = lineItems.map((li) => ({
      order_id: createdOrder.id,
      album_id: li.album.id,
      artist_id: li.album.artistId,
      format: li.format,
      quantity: li.quantity,
      unit_price: li.unitPrice,
    }));

    const { data: insertedOrderItems, error: oiErr } = await supabase
      .from('order_items')
      .insert(orderItemsPayload)
      .select('*');

    if (oiErr) {
      const adminClient = getSupabaseAdmin() || supabase;
      await adminClient.from('orders').delete().eq('id', createdOrder.id);
      throw new MarketplaceError(500, oiErr.message || 'Failed to record order line items.');
    }

    const collectionId = await getOrCreateCollectionId(supabase, userId);
    const addedCollectionItems: CollectionItem[] = [];

    for (let idx = 0; idx < lineItems.length; idx++) {
      const li = lineItems[idx];
      const lineTotal =
        idx === 0 && tip > 0
          ? Number((li.unitPrice * li.quantity + tip).toFixed(2))
          : Number((li.unitPrice * li.quantity).toFixed(2));

      if (ownedMap.has(li.album.id)) {
        // User already has a non-digital copy or is ordering an extra physical edition.
        // Skip inserting duplicate collection_items(user_id, album_id) while preserving the order.
        continue;
      }

      const { data: insertedColl, error: collErr } = await supabase
        .from('collection_items')
        .insert({
          collection_id: collectionId,
          user_id: userId,
          album_id: li.album.id,
          order_id: createdOrder.id,
          format: li.format,
          price_paid: lineTotal,
        })
        .select('id, album_id, order_id, format, price_paid, acquired_at')
        .single();

      if (collErr) {
        if (collErr.code === '23505') {
          if (li.format === 'digital') {
            const adminClient = getSupabaseAdmin() || supabase;
            await adminClient.from('orders').delete().eq('id', createdOrder.id);
            throw new MarketplaceError(
              409,
              'You already own one or more of these digital releases in your collection.'
            );
          }
          continue;
        }
        const adminClient = getSupabaseAdmin() || supabase;
        await adminClient.from('orders').delete().eq('id', createdOrder.id);
        throw new MarketplaceError(500, collErr.message || 'Failed to add album to collection.');
      }

      if (insertedColl) {
        ownedMap.set(li.album.id, li.format);
        addedCollectionItems.push({
          id: insertedColl.id,
          albumId: insertedColl.album_id,
          album: li.album,
          orderId: insertedColl.order_id ?? createdOrder.id,
          purchasedAt: insertedColl.acquired_at ?? new Date().toISOString(),
          format: li.format,
          pricePaid: Number(insertedColl.price_paid ?? lineTotal),
          currency: 'USD',
          buyerEmail: cleanEmail,
        });
      }
    }

    // Clear user's cart atomically after order & collection are persisted
    if (!isDirect) {
      await clearCart(userId, accessToken);
    } else {
      const cartId = await getOrCreateCartId(supabase, userId);
      for (const li of lineItems) {
        await supabase
          .from('cart_items')
          .delete()
          .eq('cart_id', cartId)
          .eq('album_id', li.album.id)
          .eq('format', li.format);
      }
    }

    const hydratedOrderItems: OrderItem[] = (insertedOrderItems || []).map((row: any, idx: number) => {
      const li = lineItems[idx];
      return {
        id: row.id,
        orderId: createdOrder.id,
        albumId: row.album_id,
        artistId: row.artist_id,
        albumTitle: li?.album.title ?? 'Release',
        artistName: li?.album.artistName ?? 'Independent Artist',
        coverUrl: li?.album.coverUrl ?? '',
        format: row.format as ReleaseFormat,
        quantity: Number(row.quantity),
        unitPrice: Number(row.unit_price),
      };
    });

    const order: Order = {
      id: createdOrder.id,
      userId: createdOrder.user_id,
      orderNumber: createdOrder.order_number,
      totalAmount: Number(createdOrder.total_amount),
      currency: createdOrder.currency ?? 'USD',
      status: createdOrder.status,
      isSimulated: Boolean(createdOrder.is_simulated),
      buyerEmail: createdOrder.buyer_email,
      paymentProvider: 'simulated',
      items: hydratedOrderItems,
      createdAt: createdOrder.created_at,
    };

    return { order, collectionItems: addedCollectionItems };
  } finally {
    activeCheckouts.delete(userId);
  }
}

export async function purchaseSingleAlbumToCollection(params: {
  userId: string;
  accessToken?: string;
  albumId: string;
  format?: unknown;
  pricePaid?: unknown;
  buyerEmail?: string;
}): Promise<{ item: CollectionItem; order: Order }> {
  const format: ReleaseFormat =
    params.format === undefined ? 'digital' : (params.format as ReleaseFormat);
  if (!isValidFormat(format)) {
    throw new MarketplaceError(400, 'Invalid format. Must be digital, vinyl, or cassette.');
  }

  let customPrice: number | undefined;
  if (params.pricePaid !== undefined && params.pricePaid !== null) {
    const parsed = Number(params.pricePaid);
    if (!Number.isFinite(parsed) || parsed < 0) {
      throw new MarketplaceError(400, 'Invalid pricePaid value.');
    }
    customPrice = parsed;
  }

  const { order, collectionItems } = await checkout({
    userId: params.userId,
    accessToken: params.accessToken,
    buyerEmail: params.buyerEmail || 'supporter@needle.fm',
    directItems: [
      {
        albumId: params.albumId,
        format,
        quantity: 1,
        customPrice,
      },
    ],
  });

  if (collectionItems.length > 0) {
    return { item: collectionItems[0], order };
  }

  const existing = (await getCollection(params.userId, params.accessToken)).find(
    (c) => c.albumId === order.items[0]?.albumId
  );
  if (existing) {
    return { item: existing, order };
  }

  throw new MarketplaceError(500, 'Purchase recorded but collection item could not be resolved.');
}

// In-memory discount codes for offline mode
const offlineDiscountCodes = new Map<string, DiscountCode>();

export function upsertOfflineDiscountCode(code: DiscountCode): void {
  offlineDiscountCodes.set(code.code.toUpperCase(), code);
}

export async function validateDiscountCode(
  code: string,
  artistId: string,
  orderTotal: number,
  accessToken?: string
): Promise<{ valid: boolean; discountAmount: number; discountCodeId?: string; error?: string }> {
  const normalizedCode = code.trim().toUpperCase();

  if (!isSupabaseConfigured()) {
    const dc = offlineDiscountCodes.get(normalizedCode);
    if (!dc || !dc.isActive) {
      return { valid: false, discountAmount: 0, error: 'Discount code is invalid or inactive.' };
    }
    if (dc.artistId !== artistId) {
      return { valid: false, discountAmount: 0, error: 'Discount code is not valid for this artist.' };
    }
    if (dc.expiresAt && new Date(dc.expiresAt) < new Date()) {
      return { valid: false, discountAmount: 0, error: 'Discount code has expired.' };
    }
    if (orderTotal < dc.minOrderAmount) {
      return {
        valid: false,
        discountAmount: 0,
        error: `Order total must be at least $${dc.minOrderAmount.toFixed(2)} to use this code.`,
      };
    }
    if (dc.maxUses !== null && dc.maxUses !== undefined && dc.usesCount >= dc.maxUses) {
      return { valid: false, discountAmount: 0, error: 'Discount code has reached its usage limit.' };
    }

    let discountAmount = 0;
    if (dc.discountType === 'percentage') {
      discountAmount = Number(((orderTotal * dc.discountValue) / 100).toFixed(2));
    } else {
      discountAmount = Math.min(dc.discountValue, orderTotal);
    }

    return { valid: true, discountAmount, discountCodeId: dc.id };
  }

  // Supabase mode — call RPC
  const supabase = accessToken ? getSupabaseForToken(accessToken) : getSupabaseAdmin();
  if (!supabase) {
    return { valid: false, discountAmount: 0, error: 'Database client unavailable.' };
  }

  const { data, error } = await supabase.rpc('validate_discount_code', {
    p_code: normalizedCode,
    p_artist_id: artistId,
    p_order_total: orderTotal,
  });

  if (error) {
    return { valid: false, discountAmount: 0, error: error.message || 'Failed to validate discount code.' };
  }

  if (!data || !data.valid) {
    return { valid: false, discountAmount: 0, error: data?.error || 'Invalid discount code.' };
  }

  return {
    valid: true,
    discountAmount: Number(data.discount_amount ?? 0),
    discountCodeId: data.discount_code_id,
  };
}
