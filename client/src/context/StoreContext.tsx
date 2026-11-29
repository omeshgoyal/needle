import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Album, CartItem, CollectionItem, Comment, Order, ReleaseFormat } from '../types';
import { api } from '../services/api';
import { INITIAL_ALBUMS } from '../services/mockData';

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
    // seed with starter
    const a = INITIAL_ALBUMS[0];
    const item: CollectionItem = {
      id: 'coll-starter-1',
      albumId: a.id,
      album: a,
      purchasedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      format: 'vinyl',
      pricePaid: (a as any).vinylPrice || 26,
      currency: 'USD',
      buyerEmail: 'listener@needle.fm',
    };
    safeLocalSet(COLLECTION_KEY, JSON.stringify([item]));
    return [item];
  } catch { return []; }
}
function saveCollection(c: CollectionItem[]) { safeLocalSet(COLLECTION_KEY, JSON.stringify(c)); }

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [albums, setAlbums] = useState<Album[]>(INITIAL_ALBUMS);
  const [loadingAlbums, setLoadingAlbums] = useState(false);
  const [wishlist, setWishlist] = useState<string[]>(loadWishlist);
  const [collection, setCollection] = useState<CollectionItem[]>(loadCollection);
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
  const [cart, setCart] = useState<CartItem[]>(loadCart);

  // Orders
  const [orders, setOrders] = useState<Order[]>([]);

  // Social
  const [follows, setFollows] = useState<string[]>([]);
  const [likes, setLikes] = useState<string[]>([]);
  const [comments, setComments] = useState<Record<string, Comment[]>>({});

  // Prevent double-reload on filter changes
  const filterRef = useRef({ genre: selectedGenre, mood: selectedMood, search: searchQuery });

  // --- Computed ---
  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartSubtotal = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  // --- Toast ---
  const showToast = (message: string, type: 'success' | 'info' | 'accent' = 'accent') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => setToast(c => (c?.id === id ? null : c)), 3800);
  };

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
    const album = albums.find(a => a.id === albumId);
    const wasIn = wishlist.includes(albumId);
    const next = wasIn ? wishlist.filter(id => id !== albumId) : [...wishlist, albumId];
    setWishlist(next);
    saveWishlist(next);
    showToast(wasIn ? `Removed from wishlist` : `Added "${album?.title || 'Album'}" to wishlist`, wasIn ? 'info' : 'success');
    try { await api.toggleWishlist(albumId); } catch { /* local is enough */ }
  };
  const isWishlisted = (albumId: string) => wishlist.includes(albumId);

  // --- Collection ---
  const reloadCollection = async () => {
    try {
      const data = await api.getCollection();
      if (Array.isArray(data) && data.length >= 0) {
        setCollection(data);
        saveCollection(data);
      }
    } catch { /* keep local */ }
  };

  // --- Cart ---
  const addToCart = async (params: { albumId: string; format?: ReleaseFormat; quantity?: number; customPrice?: number }) => {
    const album = albums.find(a => a.id === params.albumId) || INITIAL_ALBUMS.find(a => a.id === params.albumId);
    if (!album) { showToast('Album not found', 'info'); return; }
    const format = params.format || 'digital';
    const quantity = params.quantity || 1;
    const price = params.customPrice ??
      (format === 'vinyl' ? ((album as any).vinylPrice || 26) :
       format === 'cassette' ? ((album as any).cassettePrice || 14) : album.price);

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

    // Try server
    try {
      await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
    } catch { /* local only */ }
  };

  const updateCartQuantity = async (itemId: string, quantity: number) => {
    setCart(prev => {
      const next = quantity <= 0 ? prev.filter(i => i.id !== itemId) : prev.map(i => i.id === itemId ? { ...i, quantity } : i);
      saveCart(next);
      return next;
    });
    try {
      await fetch(`/api/cart/${itemId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity }),
      });
    } catch { /* local */ }
  };

  const removeFromCart = async (itemId: string) => {
    setCart(prev => { const next = prev.filter(i => i.id !== itemId); saveCart(next); return next; });
    try { await fetch(`/api/cart/${itemId}`, { method: 'DELETE' }); } catch { /* local */ }
  };

  const clearCart = async () => {
    setCart([]);
    saveCart([]);
    try { await fetch('/api/cart', { method: 'DELETE' }); } catch { /* local */ }
  };

  const checkoutCart = async (params: { buyerEmail: string; tipAmount?: number }): Promise<Order> => {
    // Try server first
    try {
      const res = await fetch('/api/orders/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buyerEmail: params.buyerEmail,
          tipAmount: params.tipAmount || 0,
          items: cart.map(i => ({ albumId: i.albumId, format: i.format, quantity: i.quantity })),
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const order: Order = json.data || json.order || json;
        setOrders(prev => [order, ...prev]);
        await reloadCollection();
        clearCart();
        return order;
      }
    } catch { /* local fallback */ }

    // Local fallback order
    const orderItems = cart.map(i => ({
      id: `oi-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      orderId: '',
      albumId: i.albumId,
      artistId: (i.album as any).artistId || '',
      album: i.album,
      format: i.format,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      subtotal: i.unitPrice * i.quantity,
    }));
    const subtotal = orderItems.reduce((s, i) => s + i.subtotal, 0);
    const total = subtotal + (params.tipAmount || 0);
    const order: Order = {
      id: `NDL-${Date.now()}`,
      userId: 'local-user',
      orderNumber: `NDL-${Date.now()}`,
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
    clearCart();
    return order;
  };

  // --- Orders ---
  const reloadOrders = async () => {
    try {
      const res = await fetch('/api/orders');
      if (res.ok) {
        const json = await res.json();
        const list = json.data || json.orders || [];
        if (Array.isArray(list)) setOrders(list);
      }
    } catch { /* keep local */ }
  };

  // --- Social ---
  const toggleFollow = async (artistId: string) => {
    const isFollowing = follows.includes(artistId);
    setFollows(prev => isFollowing ? prev.filter(id => id !== artistId) : [...prev, artistId]);
    showToast(isFollowing ? 'Unfollowed artist' : 'Now following artist', 'info');
    try {
      await fetch(`/api/social/follow/${artistId}`, { method: 'POST' });
    } catch { /* local */ }
  };

  const toggleLike = async (albumId: string) => {
    const isLiked = likes.includes(albumId);
    setLikes(prev => isLiked ? prev.filter(id => id !== albumId) : [...prev, albumId]);
    showToast(isLiked ? 'Removed like' : 'Album liked', 'info');
    try {
      await fetch(`/api/social/like/${albumId}`, { method: 'POST' });
    } catch { /* local */ }
  };

  const reloadComments = async (albumId: string) => {
    try {
      const res = await fetch(`/api/social/comments/${albumId}`);
      if (res.ok) {
        const json = await res.json();
        const list = json.data || json.comments || [];
        setComments(prev => ({ ...prev, [albumId]: list }));
      }
    } catch { /* keep existing */ }
  };

  const addComment = async (albumId: string, content: string, rating?: number) => {
    try {
      const res = await fetch(`/api/social/comments/${albumId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, rating }),
      });
      if (res.ok) await reloadComments(albumId);
    } catch { showToast('Could not post comment', 'info'); }
  };

  const deleteComment = async (albumId: string, commentId: string) => {
    try {
      await fetch(`/api/social/comments/${albumId}/${commentId}`, { method: 'DELETE' });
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
    const basePrice = format === 'vinyl' ? ((checkoutAlbum as any).vinylPrice || 26) :
      format === 'cassette' ? ((checkoutAlbum as any).cassettePrice || 14) : checkoutAlbum.price;
    const totalPaid = Number((basePrice + tip).toFixed(2));

    const item = await api.purchaseAlbum({ albumId: checkoutAlbum.id, format, pricePaid: totalPaid, buyerEmail });
    setCollection(prev => {
      const next = [item, ...prev.filter(c => c.albumId !== checkoutAlbum.id)];
      saveCollection(next);
      return next;
    });
    showToast(`"${checkoutAlbum.title}" added to your Collection ✨`, 'success');
    closeCheckout();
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
