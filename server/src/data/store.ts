import { Album, Artist, CollectionItem, WishlistItem } from '../types';
import { INITIAL_ALBUMS, INITIAL_ARTISTS } from './albums';

class DataStore {
  private albums: Map<string, Album> = new Map();
  private artists: Map<string, Artist> = new Map();
  private wishlist: Map<string, WishlistItem> = new Map();
  private collection: Map<string, CollectionItem> = new Map();

  constructor() {
    this.reset();
  }

  public reset(): void {
    this.albums.clear();
    this.artists.clear();
    this.wishlist.clear();
    this.collection.clear();

    for (const artist of INITIAL_ARTISTS) {
      this.artists.set(artist.id, { ...artist });
    }

    for (const album of INITIAL_ALBUMS) {
      this.albums.set(album.id, { ...album });
    }

    // Seed initial wishlist with 2 items for rich instant UX
    const initialWishlistIds = ['album-resonance-in-grey', 'album-blue-velvet-nocturne'];
    for (const id of initialWishlistIds) {
      const album = this.albums.get(id);
      if (album) {
        this.wishlist.set(id, {
          albumId: id,
          album: { ...album },
          addedAt: new Date(Date.now() - 86400000).toISOString()
        });
      }
    }

    // Seed initial collection with 1 purchased item for instant collection demo
    const initialPurchasedId = 'album-midnight-rain-cassette';
    const purchasedAlbum = this.albums.get(initialPurchasedId);
    if (purchasedAlbum) {
      this.collection.set(initialPurchasedId, {
        id: 'order-seed-001',
        albumId: initialPurchasedId,
        album: { ...purchasedAlbum },
        purchasedAt: new Date(Date.now() - 172800000).toISOString(),
        format: 'cassette',
        pricePaid: purchasedAlbum.cassettePrice || purchasedAlbum.price,
        currency: 'USD',
        buyerEmail: 'listener@needle.fm'
      });
    }
  }

  public getAlbums(filter?: { genre?: string; mood?: string; query?: string }): Album[] {
    let result = Array.from(this.albums.values());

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
          a.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    }

    return result;
  }

  public getAlbumById(id: string): Album | undefined {
    return this.albums.get(id);
  }

  public getAlbum(id: string): Album | undefined {
    return this.albums.get(id);
  }

  public getArtists(): Artist[] {
    return Array.from(this.artists.values());
  }

  public getArtistById(id: string): (Artist & { albums: Album[] }) | undefined {
    const artist = this.artists.get(id);
    if (!artist) return undefined;

    const artistAlbums = Array.from(this.albums.values()).filter(
      (a) => a.artistId === id || artist.albumIds.includes(a.id)
    );

    return {
      ...artist,
      albums: artistAlbums
    };
  }

  public getWishlist(): WishlistItem[] {
    return Array.from(this.wishlist.values()).map((item) => ({
      ...item,
      album: this.albums.get(item.albumId)
    }));
  }

  public isWishlisted(albumId: string): boolean {
    return this.wishlist.has(albumId);
  }

  public toggleWishlist(albumId: string): { isWishlisted: boolean; item?: WishlistItem } {
    const album = this.albums.get(albumId);
    if (!album) {
      throw new Error(`Album ${albumId} not found`);
    }

    if (this.wishlist.has(albumId)) {
      this.wishlist.delete(albumId);
      if (album.favoriteCount && album.favoriteCount > 0) {
        album.favoriteCount -= 1;
      }
      return { isWishlisted: false };
    } else {
      const item: WishlistItem = {
        albumId,
        album,
        addedAt: new Date().toISOString()
      };
      this.wishlist.set(albumId, item);
      album.favoriteCount = (album.favoriteCount || 0) + 1;
      return { isWishlisted: true, item };
    }
  }

  public getCollection(): CollectionItem[] {
    return Array.from(this.collection.values()).map((item) => ({
      ...item,
      album: this.albums.get(item.albumId) || item.album
    }));
  }

  public addToCollection(params: {
    albumId: string;
    format?: 'digital' | 'vinyl' | 'cassette';
    pricePaid?: number;
    buyerEmail?: string;
  }): CollectionItem {
    const album = this.albums.get(params.albumId);
    if (!album) {
      throw new Error(`Album ${params.albumId} not found`);
    }

    const format = params.format || 'digital';
    let pricePaid = params.pricePaid;
    if (pricePaid === undefined) {
      if (format === 'vinyl') pricePaid = album.vinylPrice || album.price;
      else if (format === 'cassette') pricePaid = album.cassettePrice || album.price;
      else pricePaid = album.price;
    }

    const orderId = `order-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const collectionItem: CollectionItem = {
      id: orderId,
      albumId: album.id,
      album: { ...album },
      purchasedAt: new Date().toISOString(),
      format,
      pricePaid,
      currency: 'USD',
      buyerEmail: params.buyerEmail || 'supporter@needle.fm'
    };

    this.collection.set(album.id, collectionItem);

    // If album was in wishlist, we can keep it or remove it; usually keep or leave as is
    return collectionItem;
  }
}

export const store = new DataStore();
