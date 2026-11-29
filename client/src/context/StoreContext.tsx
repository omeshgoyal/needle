import React, { createContext, useContext, useEffect, useState } from 'react';
import { Album, CollectionItem } from '../types';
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
  
  // Checkout Modal State
  checkoutModalOpen: boolean;
  checkoutAlbum: Album | null;
  checkoutFormat: 'digital' | 'vinyl' | 'cassette';

  // Toast
  toast: ToastData | null;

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
  
  openCheckout: (album: Album, format?: 'digital' | 'vinyl' | 'cassette') => void;
  closeCheckout: () => void;
  completePurchase: (params: { format: 'digital' | 'vinyl' | 'cassette'; tip: number; buyerEmail: string }) => Promise<CollectionItem>;
  isPurchased: (albumId: string) => boolean;
  
  showToast: (message: string, type?: 'success' | 'info' | 'accent') => void;
  reloadAlbums: () => Promise<void>;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [albums, setAlbums] = useState<Album[]>(INITIAL_ALBUMS);
  const [loadingAlbums, setLoadingAlbums] = useState(false);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [collection, setCollection] = useState<CollectionItem[]>([]);
  const [activeTab, setActiveTab] = useState<TabType>('discover');
  const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(null);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  // Checkout modal
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [checkoutAlbum, setCheckoutAlbum] = useState<Album | null>(null);
  const [checkoutFormat, setCheckoutFormat] = useState<'digital' | 'vinyl' | 'cassette'>('digital');

  // Toast notification
  const [toast, setToast] = useState<ToastData | null>(null);

  const showToast = (message: string, type: 'success' | 'info' | 'accent' = 'accent') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast(curr => (curr?.id === id ? null : curr));
    }, 3800);
  };

  const reloadAlbums = async () => {
    setLoadingAlbums(true);
    try {
      const fetched = await api.getAlbums({
        genre: selectedGenre,
        mood: selectedMood || undefined,
        search: searchQuery || undefined,
      });
      if (Array.isArray(fetched) && fetched.length > 0) {
        setAlbums(fetched);
      }
    } catch {
      // Keep existing
    } finally {
      setLoadingAlbums(false);
    }
  };

  // Initial load
  useEffect(() => {
    const init = async () => {
      try {
        const [wList, cList] = await Promise.all([
          api.getWishlist(),
          api.getCollection(),
        ]);
        if (Array.isArray(wList)) setWishlist(wList);
        if (Array.isArray(cList)) setCollection(cList);
      } catch (err) {
        console.warn('Initial wishlist/collection load warning:', err);
      }
      reloadAlbums();
    };
    init();
  }, []);

  // Reload when filters change
  useEffect(() => {
    reloadAlbums();
  }, [selectedGenre, selectedMood, searchQuery]);

  const toggleWishlist = async (albumId: string) => {
    const album = Array.isArray(albums) ? albums.find(a => a.id === albumId) : undefined;
    const wasWishlisted = Array.isArray(wishlist) && wishlist.includes(albumId);
    
    // Optimistic update
    setWishlist(prev =>
      Array.isArray(prev)
        ? wasWishlisted
          ? prev.filter(id => id !== albumId)
          : [...prev, albumId]
        : [albumId]
    );

    showToast(
      wasWishlisted
        ? `Removed "${album?.title || 'Album'}" from wishlist`
        : `Added "${album?.title || 'Album'}" to your wishlist ❤️`,
      wasWishlisted ? 'info' : 'success'
    );

    await api.toggleWishlist(albumId);
  };

  const isWishlisted = (albumId: string) => Array.isArray(wishlist) && wishlist.includes(albumId);

  const isPurchased = (albumId: string) =>
    Array.isArray(collection) && collection.some(c => c && c.albumId === albumId);

  const openAlbumDetail = (album: Album) => {
    setSelectedAlbum(album);
  };

  const closeAlbumDetail = () => {
    setSelectedAlbum(null);
  };

  const openCheckout = (
    album: Album,
    format: 'digital' | 'vinyl' | 'cassette' = 'digital'
  ) => {
    setCheckoutAlbum(album);
    setCheckoutFormat(format);
    setCheckoutModalOpen(true);
  };

  const closeCheckout = () => {
    setCheckoutModalOpen(false);
    setCheckoutAlbum(null);
  };

  const completePurchase = async ({
    format,
    tip,
    buyerEmail,
  }: {
    format: 'digital' | 'vinyl' | 'cassette';
    tip: number;
    buyerEmail: string;
  }): Promise<CollectionItem> => {
    if (!checkoutAlbum) throw new Error('No album selected for checkout');

    const basePrice =
      format === 'vinyl'
        ? checkoutAlbum.vinylPrice || 26.0
        : format === 'cassette'
        ? checkoutAlbum.cassettePrice || 14.0
        : checkoutAlbum.price;

    const totalPaid = Number((basePrice + tip).toFixed(2));

    const item = await api.purchaseAlbum({
      albumId: checkoutAlbum.id,
      format,
      pricePaid: totalPaid,
      buyerEmail,
    });

    setCollection(prev => [item, ...prev.filter(c => c.albumId !== checkoutAlbum.id)]);
    showToast(`Purchase complete! "${checkoutAlbum.title}" added to your Collection ✨`, 'success');
    closeCheckout();
    return item;
  };

  return (
    <StoreContext.Provider
      value={{
        albums,
        loadingAlbums,
        wishlist,
        collection,
        activeTab,
        selectedAlbum,
        searchQuery,
        selectedGenre,
        selectedMood,
        sortBy,
        checkoutModalOpen,
        checkoutAlbum,
        checkoutFormat,
        toast,
        setActiveTab,
        setSearchQuery,
        setSelectedGenre,
        setSelectedMood,
        setSortBy,
        openAlbumDetail,
        closeAlbumDetail,
        toggleWishlist,
        isWishlisted,
        openCheckout,
        closeCheckout,
        completePurchase,
        isPurchased,
        showToast,
        reloadAlbums,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used within StoreProvider');
  return context;
};
