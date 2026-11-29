import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Album, CartItem, CollectionItem, Comment, Order, OrderItem, ReleaseFormat } from '../types';
import { api } from '../services/api';
import { INITIAL_ALBUMS } from '../services/mockData';
import { useAuth } from './AuthContext';

export type TabType = 'discover' | 'wishlist' | 'collection' | 'mood-engine';
export type SortOption = 'featured' | 'newest' | 'price-low' | 'price-high' | 'popular';

interface ToastData {
  id: number;
  message: string;
  type: 'success' | 'info' | 'accent';
}

interface StoreContextType {
  albums: Album[];
  loadingAlbums: boolean;
  wishlist: string[];
  collection: CollectionItem[];
  activeTab: TabType;
  selectedAlbum: Album | null;

  // Search & Filters
  searchQuery: string;
  selectedGenre: string;
  selectedMood: string | null;
  sortBy: SortOption;

  // Legacy Checkout Modal (kept for existing CheckoutModal component)
  checkoutModalOpen: boolean;
  checkoutAlbum: Album | null;
  checkoutFormat: 'digital' | 'vinyl' | 'cassette';

  // Toast
  toast: ToastData | null;

  // Cart
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;

  // Orders
  orders: Order[];

  // Social
  follows: string[];   // artist IDs followed by current user
  likes: string[];     // album IDs liked
  comments: Record<string, Comment[]>;

  // Actions
  setActiveTab: (tab: TabType) => void;
  setSearchQuery: (query: string) => void;
  setSelectedGenre: (genre: string) => void;
  setSelectedMood: (mood: string | null) => void;
  setSortBy: (sort: SortOption) => void;

  openAlbumDetail: (album: Album) => void;
  closeAlbumDetail: () => void;

  toggleWishlist: (albumId: string) => Promise<void>;
  isWishlisted: (albumId: string) => boolean;

  // Legacy checkout modal
  openCheckout: (album: Album, format?: 'digital' | 'vinyl' | 'cassette') => void;
  closeCheckout: () => void;
  completePurchase: (params: { format: 'digital' | 'vinyl' | 'cassette'; tip: number; buyerEmail: string }) => Promise<CollectionItem>;
  isPurchased: (albumId: string) => boolean;

  // Cart actions
  addToCart: (params: { albumId: string; format?: ReleaseFormat; quantity?: number; customPrice?: number }) => Promise<void>;
  updateCartQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeFromCart: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  checkoutCart: (params: { buyerEmail: string; tipAmount?: number }) => Promise<Order>;

  // Orders
  reloadOrders: () => Promise<void>;

  // Collection
  reloadCollection: () => Promise<void>;

  // Social
  toggleFollow: (artistId: string) => Promise<void>;
  toggleLike: (albumId: string) => Promise<void>;
  reloadComments: (albumId: string) => Promise<void>;
  addComment: (albumId: string, content: string, rating?: number) => Promise<void>;
  deleteComment: (albumId: string, commentId: string) => Promise<void>;

  showToast: (message: string, type?: 'success' | 'info' | 'accent') => void;
  reloadAlbums: () => Promise<void>;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

// --- Cart local storage helpers ---
const CART_KEY = 'needle_cart';
const WISHLIST_KEY = 'needle_wishlist';
const COLLECTION_KEY = 'needle_collection';

function safeLocalGet(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function safeLocalSet(key: string, val: string) {
  try { localStorage.setItem(key, val); } catch { /* ignore */ }
}
function safeLocalRemove(key: string) {
  try { localStorage.removeItem(key); } catch { /* ignore */ }
}

function loadCart(): CartItem[] {
  try { const r = safeLocalGet(CART_KEY); return r ? JSON.parse(r) : []; }
  catch { return []; }
}
function saveCart(c: CartItem[]) { safeLocalSet(CART_KEY, JSON.stringify(c)); }

function loadWishlist(): string[] {
  try { const r = safeLocalGet(WISHLIST_KEY); return r ? JSON.parse(r) : []; }
  catch { return []; }
}
function saveWishlist(w: string[]) { safeLocalSet(WISHLIST_KEY, JSON.stringify(w)); }

function loadCollection(): CollectionItem[] {
  try {
    const r = safeLocalGet(COLLECTION_KEY);
    if (r) return JSON.parse(r);
    // seed with starter for offline demo mode only
    const a = INITIAL_ALBUMS[0];
    const item: CollectionItem = {
      id: 'coll-starter-1',
      albumId: a.id,
      album: a,
      purchasedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      format: 'vinyl',
      pricePaid: a.vinylPrice || 26,
      currency: 'USD',
      buyerEmail: 'listener@needle.fm',
    };
    safeLocalSet(COLLECTION_KEY, JSON.stringify([item]));
    return [item];
  } catch { return []; }
}
function saveCollection(c: CollectionItem[]) { safeLocalSet(COLLECTION_KEY, JSON.stringify(c)); }

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, accessToken, supabaseConfigured } = useAuth();

  const [albums, setAlbums] = useState<Album[]>(INITIAL_ALBUMS);
  const [loadingAlbums, setLoadingAlbums] = useState(false);
  const [wishlist, setWishlist] = useState<string[]>(() => (supabaseConfigured ? [] : loadWishlist()));
  const [collection, setCollection] = useState<CollectionItem[]>(() => (supabaseConfigured ? [] : loadCollection()));
  const [activeTab, setActiveTab] = useState<TabType>('discover');
  const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  // Legacy checkout modal
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [checkoutAlbum, setCheckoutAlbum] = useState<Album | null>(null);
  const [checkoutFormat, setCheckoutFormat] = useState<'digital' | 'vinyl' | 'cassette'>('digital');

  // Toast
  const [toast, setToast] = useState<ToastData | null>(null);

  // Cart
  const [cart, setCart] = useState<CartItem[]>(() => (supabaseConfigured ? [] : loadCart()));

  // Orders
  const [orders, setOrders] = useState<Order[]>([]);

  // Social
  const [follows, setFollows] = useState<string[]>([]);
  const [likes, setLikes] = useState<string[]>([]);
  const [comments, setComments] = useState<Record<string, Comment[]>>({});

  // Prevent double-reload on filter changes
  const filterRef = useRef({ genre: selectedGenre, mood: selectedMood, search: searchQuery });

  const getAuthHeaders = (includeJson = false): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (includeJson) headers['Content-Type'] = 'application/json';
    if (accessToken) headers['Authorization'] = `Bearer ${accessToken}`;
    return headers;
  };

  // --- Computed ---
  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartSubtotal = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  // --- Toast ---
  const showToast = (message: string, type: 'success' | 'info' | 'accent' = 'accent') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => setToast(c => (c?.id === id ? null : c)), 3800);
  };

  // --- Sync user marketplace & social state with auth session ---
  useEffect(() => {
    if (!user) {
      setOrders([]);
      setFollows([]);
      setLikes([]);
      if (supabaseConfigured) {
        setWishlist([]);
        setCollection([]);
        setCart([]);
        safeLocalRemove(WISHLIST_KEY);
        safeLocalRemove(COLLECTION_KEY);
        safeLocalRemove(CART_KEY);
      } else {
        setWishlist(loadWishlist());
        setCollection(loadCollection());
        setCart(loadCart());
      }
      return;
    }

    if (!accessToken) return;

    let cancelled = false;
    const headers = { Authorization: `Bearer ${accessToken}` };

    const syncUserState = async () => {
      const [wishlistRes, collectionRes, cartRes, ordersRes, followsRes, likesRes] =
        await Promise.allSettled([
          api.getWishlist(accessToken),
          api.getCollection(accessToken),
          fetch('/api/cart', { headers }).then(async r => (r.ok ? r.json() : null)),
          fetch('/api/orders', { headers }).then(async r => (r.ok ? r.json() : null)),
          fetch('/api/social/follows', { headers }).then(async r => (r.ok ? r.json() : null)),
          fetch('/api/social/likes', { headers }).then(async r => (r.ok ? r.json() : null)),
        ]);

      if (cancelled) return;

      if (wishlistRes.status === 'fulfilled' && Array.isArray(wishlistRes.value)) {
        setWishlist(wishlistRes.value);
      }
      if (collectionRes.status === 'fulfilled' && Array.isArray(collectionRes.value)) {
        setCollection(collectionRes.value);
      }
      if (cartRes.status === 'fulfilled' && cartRes.value) {
        const items = cartRes.value.items || cartRes.value.data;
        if (Array.isArray(items)) setCart(items);
      }
      if (ordersRes.status === 'fulfilled' && ordersRes.value) {
        const list = ordersRes.value.orders || ordersRes.value.data;
        if (Array.isArray(list)) setOrders(list);
      }
      if (followsRes.status === 'fulfilled' && followsRes.value) {
        const payload = followsRes.value;
        const artistIds = Array.isArray(payload.artistIds)
          ? payload.artistIds
          : Array.isArray(payload.artists)
          ? payload.artists.map((a: any) => a.id).filter(Boolean)
          : Array.isArray(payload.data)
          ? payload.data.map((a: any) => (typeof a === 'string' ? a : a?.id)).filter(Boolean)
          : [];
        setFollows(artistIds);
      }
      if (likesRes.status === 'fulfilled' && likesRes.value) {
        const payload = likesRes.value;
        const albumIds = Array.isArray(payload.albumIds)
          ? payload.albumIds
          : Array.isArray(payload.data)
          ? payload.data.map((a: any) => (typeof a === 'string' ? a : a?.id)).filter(Boolean)
          : [];
        setLikes(albumIds);
      }
    };

    syncUserState();
    return () => {
      cancelled = true;
    };
  }, [user?.id, accessToken, supabaseConfigured]);

  // --- Albums ---
  const reloadAlbums = async () => {
    setLoadingAlbums(true);
    try {
      const fetched = await api.getAlbums({
        genre: selectedGenre !== 'All' ? selectedGenre : undefined,
        mood: selectedMood || undefined,
        search: searchQuery || undefined,
      });
      if (Array.isArray(fetched) && fetched.length > 0) setAlbums(fetched);
    } catch { /* keep existing */ }
    finally { setLoadingAlbums(false); }
  };

  useEffect(() => { reloadAlbums(); }, []);
  useEffect(() => {
    const prev = filterRef.current;
    if (prev.genre !== selectedGenre || prev.mood !== selectedMood || prev.search !== searchQuery) {
      filterRef.current = { genre: selectedGenre, mood: selectedMood, search: searchQuery };
      reloadAlbums();
    }
  }, [selectedGenre, selectedMood, searchQuery]);

  // --- Wishlist ---
  const toggleWishlist = async (albumId: string) => {
    if (!accessToken && supabaseConfigured) {
      showToast('Please sign in to save releases to your wishlist.', 'info');
      return;
    }

    const album = albums.find(a => a.id === albumId);
    const wasIn = wishlist.includes(albumId);
    const next = wasIn ? wishlist.filter(id => id !== albumId) : [...wishlist, albumId];
    setWishlist(next);
    if (!supabaseConfigured) saveWishlist(next);
    showToast(wasIn ? 'Removed from wishlist' : `Added "${album?.title || 'Album'}" to wishlist`, wasIn ? 'info' : 'success');

    try {
      const result = await api.toggleWishlist(albumId, accessToken ?? undefined);
      if (Array.isArray(result.wishlist)) {
        setWishlist(result.wishlist);
        if (!supabaseConfigured) saveWishlist(result.wishlist);
      }
    } catch (err: any) {
      if (accessToken) {
        setWishlist(wishlist);
        showToast(err?.message || 'Could not update wishlist.', 'info');
      }
    }
  };
  const isWishlisted = (albumId: string) => wishlist.includes(albumId);

  // --- Collection ---
  const reloadCollection = async () => {
    if (supabaseConfigured && !accessToken) {
      setCollection([]);
      return;
    }
    try {
      const data = await api.getCollection(accessToken ?? undefined);
      if (Array.isArray(data)) {
        setCollection(data);
        if (!supabaseConfigured) saveCollection(data);
      }
    } catch { /* keep local */ }
  };

  // --- Cart ---
  const addToCart = async (params: { albumId: string; format?: ReleaseFormat; quantity?: number; customPrice?: number }) => {
    if (supabaseConfigured && !accessToken) {
      const msg = 'Please sign in to add items to your cart.';
      showToast(msg, 'info');
      throw new Error(msg);
    }

    const album = albums.find(a => a.id === params.albumId) || INITIAL_ALBUMS.find(a => a.id === params.albumId);

    if (accessToken) {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify(params),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = json.error || 'Failed to add item to cart.';
        showToast(msg, 'info');
        throw new Error(msg);
      }
      const serverItems: CartItem[] = json.items || json.data || [];
      setCart(serverItems);
      showToast(`"${album?.title || 'Release'}" added to cart`, 'success');
      return;
    }

    if (!album) { showToast('Album not found', 'info'); return; }
    const format = params.format || 'digital';
    const quantity = params.quantity || 1;
    const price = params.customPrice ??
      (format === 'vinyl' ? (album.vinylPrice || 26) :
       format === 'cassette' ? (album.cassettePrice || 14) : album.price);

    setCart(prev => {
      const existing = prev.find(i => i.albumId === params.albumId && i.format === format);
      let next: CartItem[];
      if (existing) {
        next = prev.map(i => i.id === existing.id ? { ...i, quantity: i.quantity + quantity } : i);
      } else {
        const newItem: CartItem = {
          id: `cart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          albumId: params.albumId,
          album,
          format,
          quantity,
          unitPrice: price,
          customPrice: params.customPrice,
          addedAt: new Date().toISOString(),
        };
        next = [...prev, newItem];
      }
      saveCart(next);
      return next;
    });
    showToast(`"${album.title}" added to cart`, 'success');

    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify(params),
      });
      if (res.ok) {
        const json = await res.json().catch(() => ({}));
        const serverItems = json.items || json.data;
        if (Array.isArray(serverItems)) {
          setCart(serverItems);
          saveCart(serverItems);
        }
      }
    } catch { /* local only */ }
  };

  const updateCartQuantity = async (itemId: string, quantity: number) => {
    if (supabaseConfigured && !accessToken) {
      throw new Error('Please sign in to manage your cart.');
    }

    if (accessToken) {
      const res = await fetch(`/api/cart/${encodeURIComponent(itemId)}`, {
        method: 'PUT',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ quantity }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Failed to update cart item.');
      }
      const serverItems: CartItem[] = json.items || json.data || [];
      setCart(serverItems);
      return;
    }

    setCart(prev => {
      const next = quantity <= 0 ? prev.filter(i => i.id !== itemId) : prev.map(i => i.id === itemId ? { ...i, quantity } : i);
      saveCart(next);
      return next;
    });
    try {
      await fetch(`/api/cart/${encodeURIComponent(itemId)}`, {
        method: 'PUT',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ quantity }),
      });
    } catch { /* local */ }
  };

  const removeFromCart = async (itemId: string) => {
    if (supabaseConfigured && !accessToken) {
      throw new Error('Please sign in to manage your cart.');
    }

    if (accessToken) {
      const res = await fetch(`/api/cart/${encodeURIComponent(itemId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Failed to remove item from cart.');
      }
      const serverItems: CartItem[] = json.items || json.data || [];
      setCart(serverItems);
      return;
    }

    setCart(prev => { const next = prev.filter(i => i.id !== itemId); saveCart(next); return next; });
    try { await fetch(`/api/cart/${encodeURIComponent(itemId)}`, { method: 'DELETE', headers: getAuthHeaders() }); } catch { /* local */ }
  };

  const clearCart = async () => {
    if (supabaseConfigured && !accessToken) {
      setCart([]);
      return;
    }

    if (accessToken) {
      const res = await fetch('/api/cart', {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Failed to clear cart.');
      }
      const serverItems: CartItem[] = json.items || json.data || [];
      setCart(serverItems);
      return;
    }

    setCart([]);
    saveCart([]);
    try { await fetch('/api/cart', { method: 'DELETE', headers: getAuthHeaders() }); } catch { /* local */ }
  };

  const checkoutCart = async (params: { buyerEmail: string; tipAmount?: number }): Promise<Order> => {
    if (supabaseConfigured && !accessToken) {
      throw new Error('Please sign in to complete simulated checkout.');
    }

    let res: Response | null = null;
    try {
      res = await fetch('/api/orders/checkout', {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify({
          buyerEmail: params.buyerEmail,
          tipAmount: params.tipAmount || 0,
          items: cart.map(i => ({
            albumId: i.albumId,
            format: i.format,
            quantity: i.quantity,
            customPrice: i.customPrice,
          })),
        }),
      });
    } catch (networkErr) {
      if (supabaseConfigured || accessToken) {
        throw networkErr instanceof Error
          ? networkErr
          : new Error('Network error while completing simulated checkout.');
      }
    }

    if (res) {
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Checkout failed.');
      }
      const order: Order = json.order || json.data || json;
      setOrders(prev => [order, ...prev]);
      setCart([]);
      if (!supabaseConfigured) saveCart([]);
      await reloadCollection();
      return order;
    }

    // Local fallback order (only when !supabaseConfigured and fetch threw a network error)
    const orderId = `NDL-${Date.now()}`;
    const orderItems: OrderItem[] = cart.map(i => ({
      id: `oi-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      orderId,
      albumId: i.albumId,
      artistId: i.album.artistId || '',
      albumTitle: i.album.title,
      artistName: i.album.artistName,
      coverUrl: i.album.coverUrl,
      format: i.format,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
    }));
    const subtotal = orderItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const total = subtotal + (params.tipAmount || 0);
    const order: Order = {
      id: orderId,
      userId: 'local-user',
      orderNumber: orderId,
      buyerEmail: params.buyerEmail,
      status: 'simulated_completed',
      items: orderItems,
      totalAmount: total,
      currency: 'USD',
      paymentProvider: 'simulated',
      createdAt: new Date().toISOString(),
      isSimulated: true,
    };

    // Update collection
    const newCollItems: CollectionItem[] = cart.map(i => ({
      id: `coll-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      albumId: i.albumId,
      album: i.album,
      purchasedAt: new Date().toISOString(),
      format: i.format,
      pricePaid: i.unitPrice,
      currency: 'USD',
      buyerEmail: params.buyerEmail,
      orderId: order.id,
    }));
    setCollection(prev => {
      const existingIds = new Set(newCollItems.map(x => x.albumId));
      const next = [...newCollItems, ...prev.filter(c => !existingIds.has(c.albumId))];
      saveCollection(next);
      return next;
    });
    setOrders(prev => [order, ...prev]);
    setCart([]);
    saveCart([]);
    return order;
  };

  // --- Orders ---
  const reloadOrders = async () => {
    if (!accessToken) {
      setOrders([]);
      return;
    }
    try {
      const res = await fetch('/api/orders', {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const json = await res.json();
        const list = json.orders || json.data || [];
        if (Array.isArray(list)) setOrders(list);
      }
    } catch { /* keep local */ }
  };

  // --- Social ---
  const toggleFollow = async (artistId: string) => {
    if (!accessToken) {
      if (supabaseConfigured) {
        showToast('Please sign in to follow artists.', 'info');
        return;
      }
      const isFollowing = follows.includes(artistId);
      setFollows(prev => isFollowing ? prev.filter(id => id !== artistId) : [...prev, artistId]);
      showToast(isFollowing ? 'Unfollowed artist' : 'Now following artist', 'info');
      return;
    }

    const wasFollowing = follows.includes(artistId);
    setFollows(prev => wasFollowing ? prev.filter(id => id !== artistId) : [...prev, artistId]);
    try {
      const res = await fetch(`/api/social/follow/${encodeURIComponent(artistId)}`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Could not update follow status.');
      }
      const serverFollowing = typeof json.isFollowing === 'boolean' ? json.isFollowing : !wasFollowing;
      setFollows(prev =>
        serverFollowing
          ? (prev.includes(artistId) ? prev : [...prev, artistId])
          : prev.filter(id => id !== artistId)
      );
      showToast(serverFollowing ? 'Now following artist' : 'Unfollowed artist', 'info');
    } catch (err: any) {
      setFollows(prev =>
        wasFollowing
          ? (prev.includes(artistId) ? prev : [...prev, artistId])
          : prev.filter(id => id !== artistId)
      );
      showToast(err?.message || 'Could not update follow status.', 'info');
    }
  };

  const toggleLike = async (albumId: string) => {
    if (!accessToken) {
      if (supabaseConfigured) {
        showToast('Please sign in to like releases.', 'info');
        return;
      }
      const isLiked = likes.includes(albumId);
      setLikes(prev => isLiked ? prev.filter(id => id !== albumId) : [...prev, albumId]);
      showToast(isLiked ? 'Removed like' : 'Album liked', 'info');
      return;
    }

    const wasLiked = likes.includes(albumId);
    setLikes(prev => wasLiked ? prev.filter(id => id !== albumId) : [...prev, albumId]);
    try {
      const res = await fetch(`/api/social/like/${encodeURIComponent(albumId)}`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Could not update like status.');
      }
      const serverLiked = typeof json.isLiked === 'boolean' ? json.isLiked : !wasLiked;
      setLikes(prev =>
        serverLiked
          ? (prev.includes(albumId) ? prev : [...prev, albumId])
          : prev.filter(id => id !== albumId)
      );
      showToast(serverLiked ? 'Album liked' : 'Removed like', 'info');
    } catch (err: any) {
      setLikes(prev =>
        wasLiked
          ? (prev.includes(albumId) ? prev : [...prev, albumId])
          : prev.filter(id => id !== albumId)
      );
      showToast(err?.message || 'Could not update like status.', 'info');
    }
  };

  const reloadComments = async (albumId: string) => {
    try {
      const res = await fetch(`/api/social/comments/${encodeURIComponent(albumId)}`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const json = await res.json();
        const list = json.data || json.comments || [];
        setComments(prev => ({ ...prev, [albumId]: list }));
      }
    } catch { /* keep existing */ }
  };

  const addComment = async (albumId: string, content: string, rating?: number) => {
    if (!accessToken && supabaseConfigured) {
      showToast('Please sign in to post a comment.', 'info');
      return;
    }
    try {
      const res = await fetch(`/api/social/comments/${encodeURIComponent(albumId)}`, {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ content, rating }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(json.error || 'Could not post comment', 'info');
        return;
      }
      await reloadComments(albumId);
    } catch { showToast('Could not post comment', 'info'); }
  };

  const deleteComment = async (albumId: string, commentId: string) => {
    if (!accessToken && supabaseConfigured) {
      showToast('Please sign in to delete a comment.', 'info');
      return;
    }
    try {
      const res = await fetch(`/api/social/comments/${encodeURIComponent(albumId)}/${encodeURIComponent(commentId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        showToast(json.error || 'Could not delete comment', 'info');
        return;
      }
      setComments(prev => ({
        ...prev,
        [albumId]: (prev[albumId] || []).filter(c => c.id !== commentId),
      }));
    } catch { showToast('Could not delete comment', 'info'); }
  };

  // --- Legacy checkout modal ---
  const openAlbumDetail = (album: Album) => setSelectedAlbum(album);
  const closeAlbumDetail = () => setSelectedAlbum(null);

  const openCheckout = (album: Album, format: 'digital' | 'vinyl' | 'cassette' = 'digital') => {
    setCheckoutAlbum(album);
    setCheckoutFormat(format);
    setCheckoutModalOpen(true);
  };
  const closeCheckout = () => { setCheckoutModalOpen(false); setCheckoutAlbum(null); };

  const completePurchase = async ({ format, tip, buyerEmail }: {
    format: 'digital' | 'vinyl' | 'cassette'; tip: number; buyerEmail: string;
  }): Promise<CollectionItem> => {
    if (!checkoutAlbum) throw new Error('No album selected');
    if (supabaseConfigured && !accessToken) {
      const msg = 'Please sign in to complete your purchase.';
      showToast(msg, 'info');
      throw new Error(msg);
    }

    const basePrice = format === 'vinyl' ? (checkoutAlbum.vinylPrice || 26) :
      format === 'cassette' ? (checkoutAlbum.cassettePrice || 14) : checkoutAlbum.price;
    const totalPaid = Number((basePrice + tip).toFixed(2));

    const item = await api.purchaseAlbum(
      { albumId: checkoutAlbum.id, format, pricePaid: totalPaid, buyerEmail },
      accessToken ?? undefined
    );
    setCollection(prev => {
      const next = [item, ...prev.filter(c => c.albumId !== checkoutAlbum.id)];
      if (!supabaseConfigured) saveCollection(next);
      return next;
    });
    if (accessToken) {
      await reloadOrders();
    }
    showToast(`"${checkoutAlbum.title}" added to your Collection`, 'success');
    return item;
  };

  const isPurchased = (albumId: string) => collection.some(c => c.albumId === albumId);

  return (
    <StoreContext.Provider value={{
      albums, loadingAlbums, wishlist, collection, activeTab, selectedAlbum,
      searchQuery, selectedGenre, selectedMood, sortBy,
      checkoutModalOpen, checkoutAlbum, checkoutFormat,
      toast,
      cart, cartCount, cartSubtotal,
      orders,
      follows, likes, comments,
      setActiveTab, setSearchQuery, setSelectedGenre, setSelectedMood, setSortBy,
      openAlbumDetail, closeAlbumDetail,
      toggleWishlist, isWishlisted,
      openCheckout, closeCheckout, completePurchase, isPurchased,
      addToCart, updateCartQuantity, removeFromCart, clearCart, checkoutCart,
      reloadOrders,
      reloadCollection,
      toggleFollow, toggleLike,
      reloadComments, addComment, deleteComment,
      showToast, reloadAlbums,
    }}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
};
