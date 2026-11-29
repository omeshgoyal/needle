import {
  Album,
  Announcement,
  Artist,
  ArtistAnalytics,
  CartItem,
  CollectionItem,
  Comment,
  GenreInfo,
  InventoryRecord,
  ListeningHistoryEntry,
  Order,
  Product,
  ProductVariant,
  ReleaseFormat,
  Track,
  WishlistItem,
} from '../types';
import {
  INITIAL_ALBUMS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_ARTISTS,
  INITIAL_GENRES,
} from './albums';

const DEFAULT_DEMO_USER_ID = '00000000-0000-4000-8000-000000000000';

class DataStore {
  private albums: Map<string, Album> = new Map();
  private artists: Map<string, Artist> = new Map();
  private genres: GenreInfo[] = [...INITIAL_GENRES];

  // User-scoped maps (keyed by userId) for multi-user test/offline mode
  private wishlistByUser: Map<string, Map<string, WishlistItem>> = new Map();
  private collectionByUser: Map<string, Map<string, CollectionItem>> = new Map();
  private cartByUser: Map<string, CartItem[]> = new Map();
  private ordersByUser: Map<string, Order[]> = new Map();
  private followsByUser: Map<string, Set<string>> = new Map(); // userId -> Set<artistId>
  private likesByUser: Map<string, Set<string>> = new Map(); // userId -> Set<albumId>
  private commentsByAlbum: Map<string, Comment[]> = new Map();
  private announcementsByArtist: Map<string, Announcement[]> = new Map();
  private historyByUser: Map<string, ListeningHistoryEntry[]> = new Map();

  // Product store
  private products: Map<string, Product> = new Map();
  private productVariants: Map<string, ProductVariant[]> = new Map(); // keyed by productId
  private inventory: Map<string, InventoryRecord> = new Map(); // keyed by variantId

  constructor() {
    this.reset();
  }

  public reset(): void {
    this.albums.clear();
    this.artists.clear();
    this.genres = [...INITIAL_GENRES];
    this.wishlistByUser.clear();
    this.collectionByUser.clear();
    this.cartByUser.clear();
    this.ordersByUser.clear();
    this.followsByUser.clear();
    this.likesByUser.clear();
    this.commentsByAlbum.clear();
    this.announcementsByArtist.clear();
    this.historyByUser.clear();
    this.products.clear();
    this.productVariants.clear();
    this.inventory.clear();

    for (const artist of INITIAL_ARTISTS) {
      this.artists.set(artist.id, { ...artist });
    }

    for (const album of INITIAL_ALBUMS) {
      this.albums.set(album.id, { ...album });
    }

    for (const ann of INITIAL_ANNOUNCEMENTS) {
      const existing = this.announcementsByArtist.get(ann.artistId) || [];
      existing.push({ ...ann });
      this.announcementsByArtist.set(ann.artistId, existing);
    }

    // Seed default demo user wishlist & collection using slug/UUID resolution
    const resonance = this.getAlbumById('album-resonance-in-grey');
    const blueVelvet = this.getAlbumById('album-blue-velvet-nocturne');
    const midnightRain = this.getAlbumById('album-midnight-rain-cassette');

    const defaultWishlist = new Map<string, WishlistItem>();
    for (const album of [resonance, blueVelvet]) {
      if (album) {
        defaultWishlist.set(album.id, {
          albumId: album.id,
          album: { ...album },
          addedAt: new Date(Date.now() - 86400000).toISOString(),
        });
      }
    }
    this.wishlistByUser.set(DEFAULT_DEMO_USER_ID, defaultWishlist);

    const defaultCollection = new Map<string, CollectionItem>();
    if (midnightRain) {
      defaultCollection.set(midnightRain.id, {
        id: 'order-seed-001',
        albumId: midnightRain.id,
        album: { ...midnightRain },
        purchasedAt: new Date(Date.now() - 172800000).toISOString(),
        format: 'cassette',
        pricePaid: midnightRain.cassettePrice || midnightRain.price,
        currency: 'USD',
        buyerEmail: 'listener@needle.fm',
      });
    }
    this.collectionByUser.set(DEFAULT_DEMO_USER_ID, defaultCollection);

    // Seed sample physical merchandise & products for sample artist
    const soraArtistId = '10000000-0000-4000-8000-000000000001';
    const sampleProducts: Product[] = [
      {
        id: 'prod-sora-vinyl',
        artistId: soraArtistId,
        artistName: 'Sora & The Drift',
        artistSlug: 'artist-sora-drift',
        albumId: '20000000-0000-4000-8000-000000000001',
        slug: 'resonance-in-grey-limited-vinyl',
        title: 'Resonance in Grey — 180g Heavyweight Vinyl (Limited Edition)',
        description: 'Pressed on 180-gram translucent smoke vinyl. Includes foil-stamped gatefold jacket, archival inner sleeve, and 12-page risograph booklet with recording notes.',
        productType: 'vinyl',
        price: 32.0,
        compareAtPrice: 38.0,
        allowPwyw: true,
        minPwywPrice: 32.0,
        currency: 'USD',
        imageUrl: 'https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=800&q=80',
        galleryUrls: [],
        visibility: 'public',
        isPhysical: true,
        requiresShipping: true,
        shippingPriceUsd: 6.0,
        isPreorder: false,
        isLimitedEdition: true,
        editionSize: 500,
        tags: ['vinyl', 'audiophile', 'ambient'],
        metadata: { weightGrams: 420 },
        isModeratedHidden: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'prod-sora-shirt',
        artistId: soraArtistId,
        artistName: 'Sora & The Drift',
        artistSlug: 'artist-sora-drift',
        slug: 'analog-tape-archive-heavyweight-tee',
        title: 'Analog Tape Archive Heavyweight Tee',
        description: 'Vintage wash 240gsm organic combed cotton. Screenprinted in Kyoto using water-based metallic silver and carbon black inks. Relaxed boxy cut.',
        productType: 'merch',
        price: 35.0,
        allowPwyw: false,
        currency: 'USD',
        imageUrl: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
        galleryUrls: [],
        visibility: 'public',
        isPhysical: true,
        requiresShipping: true,
        shippingPriceUsd: 5.0,
        isPreorder: false,
        isLimitedEdition: false,
        tags: ['apparel', 'screenprint', 'cotton'],
        metadata: {},
        isModeratedHidden: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'prod-sora-cassette',
        artistId: soraArtistId,
        artistName: 'Sora & The Drift',
        artistSlug: 'artist-sora-drift',
        albumId: '20000000-0000-4000-8000-000000000017',
        slug: 'drift-echoes-c40-cassette',
        title: 'Drift Echoes — Chrome High-Bias C-40 Cassette',
        description: 'Cobalt-loaded shell in clear Norelco case with 4-panel J-card printed on uncoated kraft paper. Duplicated in real time from master reel tape.',
        productType: 'cassette',
        price: 16.0,
        allowPwyw: true,
        minPwywPrice: 16.0,
        currency: 'USD',
        imageUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=800&q=80',
        galleryUrls: [],
        visibility: 'public',
        isPhysical: true,
        requiresShipping: true,
        shippingPriceUsd: 4.5,
        isPreorder: false,
        isLimitedEdition: true,
        editionSize: 150,
        tags: ['cassette', 'tape', 'analog'],
        metadata: {},
        isModeratedHidden: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    for (const p of sampleProducts) {
      this.products.set(p.id, { ...p });
    }

    const shirtVariants: ProductVariant[] = [
      { id: 'var-sora-shirt-s', productId: 'prod-sora-shirt', title: 'Small', optionValues: { size: 'S' }, sortOrder: 1, isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: 'var-sora-shirt-m', productId: 'prod-sora-shirt', title: 'Medium', optionValues: { size: 'M' }, sortOrder: 2, isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: 'var-sora-shirt-l', productId: 'prod-sora-shirt', title: 'Large', optionValues: { size: 'L' }, sortOrder: 3, isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: 'var-sora-shirt-xl', productId: 'prod-sora-shirt', title: 'X-Large', optionValues: { size: 'XL' }, sortOrder: 4, isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    ];
    this.productVariants.set('prod-sora-shirt', shirtVariants);
  }

  public getGenres(): GenreInfo[] {
    return this.genres;
  }

  public getAlbums(filter?: {
    genre?: string;
    mood?: string;
    query?: string;
    includeUnpublished?: boolean;
  }): Album[] {
    let result = Array.from(this.albums.values());

    if (!filter?.includeUnpublished) {
      result = result.filter((a) => a.isPublished !== false);
    }

    if (filter?.genre && filter.genre !== 'All') {
      const g = filter.genre.toLowerCase();
      result = result.filter(
        (a) =>
          a.genre.toLowerCase() === g ||
          a.secondaryGenres?.some((sg) => sg.toLowerCase() === g)
      );
    }

    if (filter?.mood && filter.mood !== 'All') {
      const m = filter.mood.toLowerCase();
      result = result.filter((a) =>
        a.moods.some((mood) => mood.toLowerCase() === m)
      );
    }

    if (filter?.query && filter.query.trim().length > 0) {
      const q = filter.query.toLowerCase().trim();
      result = result.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.artistName.toLowerCase().includes(q) ||
          a.genre.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q) ||
          a.tags.some((tag) => tag.toLowerCase().includes(q)) ||
          a.tracks.some((t) => t.title.toLowerCase().includes(q))
      );
    }

    return result;
  }

  public getAlbumById(idOrSlug: string): Album | undefined {
    const direct = this.albums.get(idOrSlug);
    if (direct) return direct;
    for (const album of this.albums.values()) {
      if (album.slug === idOrSlug) return album;
    }
    return undefined;
  }

  public getAlbum(idOrSlug: string): Album | undefined {
    return this.getAlbumById(idOrSlug);
  }

  public upsertAlbum(album: Album): Album {
    this.albums.set(album.id, { ...album });
    const artist = this.artists.get(album.artistId);
    if (artist && !artist.albumIds.includes(album.id)) {
      artist.albumIds.push(album.id);
    }
    return album;
  }

  public deleteAlbum(albumId: string): boolean {
    const album = this.getAlbumById(albumId);
    if (!album) return false;
    this.albums.delete(album.id);
    const artist = this.artists.get(album.artistId);
    if (artist) {
      artist.albumIds = artist.albumIds.filter((id) => id !== album.id);
    }
    return true;
  }

  public getArtists(): Artist[] {
    return Array.from(this.artists.values());
  }

  public getArtistById(idOrSlug: string): (Artist & { albums: Album[] }) | undefined {
    let artist = this.artists.get(idOrSlug);
    if (!artist) {
      for (const candidate of this.artists.values()) {
        if (candidate.slug === idOrSlug) {
          artist = candidate;
          break;
        }
      }
    }
    if (!artist) return undefined;

    const artistAlbums = Array.from(this.albums.values()).filter(
      (a) =>
        (a.artistId === artist!.id || artist!.albumIds.includes(a.id)) &&
        a.isPublished !== false
    );

    return {
      ...artist,
      albums: artistAlbums,
    };
  }

  public upsertArtist(artist: Artist): Artist {
    this.artists.set(artist.id, { ...artist });
    return artist;
  }

  public getArtistByOwnerId(ownerId: string): Artist | undefined {
    for (const artist of this.artists.values()) {
      if (artist.ownerId === ownerId) return artist;
    }
    return undefined;
  }

  // ---- Wishlist ----
  private getUserWishlistMap(userId: string): Map<string, WishlistItem> {
    let map = this.wishlistByUser.get(userId);
    if (!map) {
      map = new Map();
      this.wishlistByUser.set(userId, map);
    }
    return map;
  }

  public getWishlist(userId = DEFAULT_DEMO_USER_ID): WishlistItem[] {
    const map = this.getUserWishlistMap(userId);
    return Array.from(map.values()).map((item) => ({
      ...item,
      album: this.getAlbumById(item.albumId) || item.album,
    }));
  }

  public isWishlisted(albumId: string, userId = DEFAULT_DEMO_USER_ID): boolean {
    const album = this.getAlbumById(albumId);
    const key = album?.id || albumId;
    return this.getUserWishlistMap(userId).has(key);
  }

  public toggleWishlist(
    albumId: string,
    userId = DEFAULT_DEMO_USER_ID
  ): { isWishlisted: boolean; item?: WishlistItem } {
    const album = this.getAlbumById(albumId);
    if (!album) {
      throw new Error(`Album ${albumId} not found`);
    }

    const map = this.getUserWishlistMap(userId);
    if (map.has(album.id)) {
      map.delete(album.id);
      if (album.favoriteCount && album.favoriteCount > 0) {
        album.favoriteCount -= 1;
      }
      return { isWishlisted: false };
    } else {
      const item: WishlistItem = {
        albumId: album.id,
        album,
        addedAt: new Date().toISOString(),
      };
      map.set(album.id, item);
      album.favoriteCount = (album.favoriteCount || 0) + 1;
      return { isWishlisted: true, item };
    }
  }

  // ---- Collection ----
  private getUserCollectionMap(userId: string): Map<string, CollectionItem> {
    let map = this.collectionByUser.get(userId);
    if (!map) {
      map = new Map();
      this.collectionByUser.set(userId, map);
    }
    return map;
  }

  public getCollection(userId = DEFAULT_DEMO_USER_ID): CollectionItem[] {
    const map = this.getUserCollectionMap(userId);
    return Array.from(map.values()).map((item) => ({
      ...item,
      album: this.getAlbumById(item.albumId) || item.album,
    }));
  }

  public addToCollection(params: {
    albumId: string;
    userId?: string;
    format?: ReleaseFormat;
    pricePaid?: number;
    buyerEmail?: string;
    orderId?: string;
  }): CollectionItem {
    const album = this.getAlbumById(params.albumId);
    if (!album) {
      throw new Error(`Album ${params.albumId} not found`);
    }

    const userId = params.userId || DEFAULT_DEMO_USER_ID;
    const map = this.getUserCollectionMap(userId);
    const existing = map.get(album.id);
    if (existing) {
      return existing;
    }

    const format = params.format || 'digital';
    let pricePaid = params.pricePaid;
    if (pricePaid === undefined) {
      if (format === 'vinyl') pricePaid = album.vinylPrice || album.price;
      else if (format === 'cassette') pricePaid = album.cassettePrice || album.price;
      else pricePaid = album.price;
    }

    const collectionItem: CollectionItem = {
      id: params.orderId || `coll-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      albumId: album.id,
      album: { ...album },
      orderId: params.orderId,
      purchasedAt: new Date().toISOString(),
      format,
      pricePaid,
      currency: 'USD',
      buyerEmail: params.buyerEmail || 'supporter@needle.fm',
    };

    map.set(album.id, collectionItem);
    return collectionItem;
  }

  // ---- Cart & Orders ----
  public getCart(userId = DEFAULT_DEMO_USER_ID): CartItem[] {
    const items = this.cartByUser.get(userId) || [];
    return items.map((item) => ({
      ...item,
      album: this.getAlbumById(item.albumId) || item.album,
    }));
  }

  public addToCart(params: {
    userId?: string;
    albumId: string;
    format?: ReleaseFormat;
    quantity?: number;
    customPrice?: number;
  }): CartItem[] {
    const userId = params.userId || DEFAULT_DEMO_USER_ID;
    const album = this.getAlbumById(params.albumId);
    if (!album) throw new Error(`Album ${params.albumId} not found`);

    const format: ReleaseFormat = params.format || 'digital';
    const quantity = Math.max(1, Math.floor(params.quantity || 1));
    const basePrice =
      format === 'vinyl'
        ? album.vinylPrice || album.price + 18
        : format === 'cassette'
        ? album.cassettePrice || album.price + 6
        : album.price;
    const unitPrice =
      params.customPrice && params.customPrice >= basePrice ? params.customPrice : basePrice;

    const current = this.cartByUser.get(userId) || [];
    const existing = current.find(
      (i) => i.albumId === album.id && i.format === format
    );
    if (existing) {
      existing.quantity = format === 'digital' ? 1 : existing.quantity + quantity;
      existing.unitPrice = unitPrice;
      if (params.customPrice) existing.customPrice = params.customPrice;
    } else {
      current.push({
        id: `ci-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        albumId: album.id,
        album: { ...album },
        format,
        quantity: format === 'digital' ? 1 : quantity,
        unitPrice,
        customPrice: params.customPrice,
        addedAt: new Date().toISOString(),
      });
    }
    this.cartByUser.set(userId, current);
    return this.getCart(userId);
  }

  public updateCartItem(params: {
    userId?: string;
    itemId: string;
    quantity: number;
  }): CartItem[] {
    const userId = params.userId || DEFAULT_DEMO_USER_ID;
    const current = this.cartByUser.get(userId) || [];
    if (params.quantity <= 0) {
      const filtered = current.filter((i) => i.id !== params.itemId);
      this.cartByUser.set(userId, filtered);
    } else {
      const target = current.find((i) => i.id === params.itemId);
      if (target) {
        target.quantity = target.format === 'digital' ? 1 : Math.floor(params.quantity);
      }
      this.cartByUser.set(userId, current);
    }
    return this.getCart(userId);
  }

  public removeFromCart(userId: string, itemId: string): CartItem[] {
    const current = this.cartByUser.get(userId) || [];
    this.cartByUser.set(
      userId,
      current.filter((i) => i.id !== itemId)
    );
    return this.getCart(userId);
  }

  public clearCart(userId: string): void {
    this.cartByUser.set(userId, []);
  }

  public getOrders(userId = DEFAULT_DEMO_USER_ID): Order[] {
    return this.ordersByUser.get(userId) || [];
  }

  public saveOrder(userId: string, order: Order): void {
    const existing = this.ordersByUser.get(userId) || [];
    this.ordersByUser.set(userId, [order, ...existing]);
  }

  // ---- Social (Follows, Likes, Comments, Announcements, History) ----
  public toggleFollow(userId: string, artistId: string): { isFollowing: boolean; followerCount: number } {
    const artist = this.getArtistById(artistId);
    if (!artist) throw new Error(`Artist ${artistId} not found`);
    let set = this.followsByUser.get(userId);
    if (!set) {
      set = new Set();
      this.followsByUser.set(userId, set);
    }
    if (set.has(artist.id)) {
      set.delete(artist.id);
      artist.followerCount = Math.max(0, (artist.followerCount || 1) - 1);
      return { isFollowing: false, followerCount: artist.followerCount };
    } else {
      set.add(artist.id);
      artist.followerCount = (artist.followerCount || 0) + 1;
      return { isFollowing: true, followerCount: artist.followerCount };
    }
  }

  public getFollowedArtistIds(userId: string): string[] {
    return Array.from(this.followsByUser.get(userId) || []);
  }

  public toggleLike(userId: string, albumId: string): { isLiked: boolean; likeCount: number } {
    const album = this.getAlbumById(albumId);
    if (!album) throw new Error(`Album ${albumId} not found`);
    let set = this.likesByUser.get(userId);
    if (!set) {
      set = new Set();
      this.likesByUser.set(userId, set);
    }
    if (set.has(album.id)) {
      set.delete(album.id);
      album.likeCount = Math.max(0, (album.likeCount ?? album.favoriteCount ?? 1) - 1);
      return { isLiked: false, likeCount: album.likeCount };
    } else {
      set.add(album.id);
      album.likeCount = (album.likeCount ?? album.favoriteCount ?? 0) + 1;
      return { isLiked: true, likeCount: album.likeCount };
    }
  }

  public getLikedAlbumIds(userId: string): string[] {
    return Array.from(this.likesByUser.get(userId) || []);
  }

  public getComments(albumId: string): Comment[] {
    const album = this.getAlbumById(albumId);
    const key = album?.id || albumId;
    return this.commentsByAlbum.get(key) || [];
  }

  public addComment(comment: Comment): Comment {
    const album = this.getAlbumById(comment.albumId);
    const key = album?.id || comment.albumId;
    const list = this.commentsByAlbum.get(key) || [];
    const next = [{ ...comment, albumId: key }, ...list];
    this.commentsByAlbum.set(key, next);
    return next[0];
  }

  public deleteComment(albumId: string, commentId: string, userId: string): boolean {
    const album = this.getAlbumById(albumId);
    const key = album?.id || albumId;
    const list = this.commentsByAlbum.get(key) || [];
    const target = list.find((c) => c.id === commentId);
    if (!target) return false;
    if (target.userId !== userId) {
      throw new Error('FORBIDDEN');
    }
    this.commentsByAlbum.set(
      key,
      list.filter((c) => c.id !== commentId)
    );
    return true;
  }

  public getAnnouncements(artistId: string): Announcement[] {
    const artist = this.getArtistById(artistId);
    const key = artist?.id || artistId;
    return this.announcementsByArtist.get(key) || [];
  }

  public addAnnouncement(ann: Announcement): Announcement {
    const list = this.announcementsByArtist.get(ann.artistId) || [];
    const next = [ann, ...list];
    this.announcementsByArtist.set(ann.artistId, next);
    return ann;
  }

  public updateAnnouncement(artistId: string, annId: string, patch: Partial<Pick<Announcement, 'title' | 'body'>>): Announcement | null {
    const list = this.announcementsByArtist.get(artistId) || [];
    const idx = list.findIndex((a) => a.id === annId);
    if (idx < 0) return null;
    list[idx] = { ...list[idx], ...patch };
    this.announcementsByArtist.set(artistId, list);
    return list[idx];
  }

  public deleteAnnouncement(artistId: string, annId: string): boolean {
    const list = this.announcementsByArtist.get(artistId) || [];
    const filtered = list.filter((a) => a.id !== annId);
    if (filtered.length === list.length) return false;
    this.announcementsByArtist.set(artistId, filtered);
    return true;
  }

  public addListeningHistory(userId: string, albumId: string, trackId?: string): void {
    const album = this.getAlbumById(albumId);
    if (!album) return;
    album.playCount = (album.playCount || 0) + 1;
    if (trackId) {
      const tr = album.tracks.find((t) => t.id === trackId);
      if (tr) tr.playCount = (tr.playCount || 0) + 1;
    }
    const list = this.historyByUser.get(userId) || [];
    const entry: ListeningHistoryEntry = {
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId,
      albumId: album.id,
      trackId,
      album,
      playedAt: new Date().toISOString(),
    };
    this.historyByUser.set(userId, [entry, ...list.slice(0, 49)]);
  }

  public getListeningHistory(userId: string): ListeningHistoryEntry[] {
    return this.historyByUser.get(userId) || [];
  }

  // ---- Products ----
  public getProduct(id: string): Product | undefined {
    return this.products.get(id);
  }

  public getProductsByArtist(artistId: string): Product[] {
    return Array.from(this.products.values()).filter((p) => p.artistId === artistId);
  }

  public getPublicProducts(filter?: { type?: string; artistId?: string; genre?: string }): Product[] {
    let result = Array.from(this.products.values()).filter((p) => p.visibility === 'public');
    if (filter?.type) {
      result = result.filter((p) => p.productType === filter.type);
    }
    if (filter?.artistId) {
      result = result.filter((p) => p.artistId === filter.artistId);
    }
    if (filter?.genre) {
      const g = filter.genre.toLowerCase();
      result = result.filter((p) => p.tags.some((t) => t.toLowerCase() === g));
    }
    return result;
  }

  public upsertProduct(product: Product): void {
    this.products.set(product.id, { ...product });
  }

  public deleteProduct(id: string): void {
    this.products.delete(id);
    this.productVariants.delete(id);
  }

  public getVariantsByProduct(productId: string): ProductVariant[] {
    return this.productVariants.get(productId) || [];
  }

  public upsertVariant(variant: ProductVariant): void {
    const existing = this.productVariants.get(variant.productId) || [];
    const idx = existing.findIndex((v) => v.id === variant.id);
    if (idx >= 0) {
      existing[idx] = { ...variant };
    } else {
      existing.push({ ...variant });
    }
    this.productVariants.set(variant.productId, existing);
  }

  public deleteVariant(productId: string, variantId: string): void {
    const existing = this.productVariants.get(productId) || [];
    this.productVariants.set(productId, existing.filter((v) => v.id !== variantId));
    this.inventory.delete(variantId);
  }

  public getInventory(variantId: string): InventoryRecord | undefined {
    return this.inventory.get(variantId);
  }

  public upsertInventory(record: InventoryRecord): void {
    const key = record.variantId || record.productId;
    this.inventory.set(key, { ...record });
  }

  // ---- Storefront Settings ----
  private storefrontSettings: Map<string, Record<string, unknown>> = new Map();

  public getStorefrontSettings(artistId: string): Record<string, unknown> {
    return this.storefrontSettings.get(artistId) || {};
  }

  public upsertStorefrontSettings(artistId: string, settings: Record<string, unknown>): void {
    const existing = this.storefrontSettings.get(artistId) || {};
    this.storefrontSettings.set(artistId, { ...existing, ...settings });
  }

  public getArtistAnalytics(artistId: string): ArtistAnalytics {
    const artist = this.artists.get(artistId);
    const albums = Array.from(this.albums.values()).filter((a) => a.artistId === artistId);
    const totalTracks = albums.reduce((sum, a) => sum + a.tracks.length, 0);
    const totalPlays = albums.reduce((sum, a) => sum + (a.playCount || 0), 0);
    const totalLikes = albums.reduce((sum, a) => sum + (a.likeCount ?? a.favoriteCount ?? 0), 0);

    let totalOrders = 0;
    let simulatedRevenueUsd = 0;
    for (const orders of this.ordersByUser.values()) {
      for (const order of orders) {
        for (const item of order.items) {
          if (item.artistId === artistId) {
            totalOrders += item.quantity;
            simulatedRevenueUsd += item.unitPrice * item.quantity;
          }
        }
      }
    }

    return {
      artistId,
      totalAlbums: albums.length,
      publishedAlbums: albums.filter((a) => a.isPublished !== false).length,
      totalTracks,
      totalPlays,
      totalLikes,
      totalFollowers: artist?.followerCount || 0,
      totalOrders,
      simulatedRevenueUsd: Number(simulatedRevenueUsd.toFixed(2)),
    };
  }
}

export const store = new DataStore();
export { DEFAULT_DEMO_USER_ID };
