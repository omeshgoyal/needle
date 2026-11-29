export type Genre =
  | 'Ambient'
  | 'Indie Rock'
  | 'Electronic'
  | 'Jazz'
  | 'Lo-fi'
  | 'Alternative'
  | 'Folk'
  | 'Experimental';

export type Mood =
  | 'Dreamy'
  | 'Energetic'
  | 'Calm'
  | 'Melancholic'
  | 'Focused'
  | 'Atmospheric';

export type ReleaseFormat = 'digital' | 'vinyl' | 'cassette';

export interface GenreInfo {
  id: string;
  name: Genre;
  slug: string;
  description: string;
}

export interface Profile {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  bio?: string;
  location?: string;
  isArtist: boolean;
  publicCollection: boolean;
  email?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Track {
  id: string;
  albumId?: string;
  title: string;
  trackNumber: number;
  duration: number; // in seconds
  audioUrl: string;
  previewUrl?: string;
  playCount?: number;
}

export interface Album {
  id: string;
  slug?: string;
  title: string;
  artistId: string;
  artistName: string;
  coverUrl: string;
  releaseDate: string;
  genre: Genre;
  secondaryGenres: string[];
  moods: Mood[];
  description: string;
  editorialNote: string;
  price: number; // digital price in USD
  cassettePrice?: number;
  vinylPrice?: number;
  tracks: Track[];
  featured?: boolean;
  isPublished?: boolean;
  isSample?: boolean;
  tags: string[];
  playCount?: number;
  favoriteCount?: number;
  likeCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Artist {
  id: string;
  ownerId?: string | null;
  slug?: string;
  name: string;
  bio: string;
  location: string;
  avatarUrl: string;
  headerUrl?: string;
  albumIds: string[];
  genres: Genre[];
  followerCount?: number;
  isSample?: boolean;
  links?: {
    website?: string;
    instagram?: string;
    twitter?: string;
    mastodon?: string;
  };
  createdAt?: string;
}

export interface Announcement {
  id: string;
  artistId: string;
  authorId: string;
  title: string;
  body: string;
  createdAt: string;
}

export interface Comment {
  id: string;
  userId: string;
  albumId: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  content: string;
  rating?: number;
  createdAt: string;
}

export interface CartItem {
  id: string;
  albumId: string;
  album: Album;
  format: ReleaseFormat;
  quantity: number;
  unitPrice: number;
  customPrice?: number;
  addedAt: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  albumId: string;
  artistId: string;
  albumTitle: string;
  artistName: string;
  coverUrl: string;
  format: ReleaseFormat;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  userId: string;
  orderNumber: string;
  totalAmount: number;
  currency: string;
  status: 'simulated_completed' | 'pending' | 'cancelled';
  isSimulated: boolean;
  buyerEmail: string;
  paymentProvider: 'simulated';
  items: OrderItem[];
  createdAt: string;
}

export interface WishlistItem {
  albumId: string;
  album?: Album;
  addedAt: string;
}

export interface CollectionItem {
  id: string;
  albumId: string;
  album: Album;
  orderId?: string;
  purchasedAt: string;
  format: ReleaseFormat;
  pricePaid: number;
  currency: string;
  buyerEmail?: string;
}

export interface ListeningHistoryEntry {
  id: string;
  userId: string;
  albumId: string;
  trackId?: string;
  album?: Album;
  playedAt: string;
}

export interface ArtistAnalytics {
  artistId: string;
  totalAlbums: number;
  publishedAlbums: number;
  totalTracks: number;
  totalPlays: number;
  totalLikes: number;
  totalFollowers: number;
  totalOrders: number;
  simulatedRevenueUsd: number;
}

export interface DiscoveryRequest {
  mood?: Mood;
  genre?: Genre;
  excludedAlbumIds?: string[];
  tempoPreference?: 'slow' | 'medium' | 'fast';
  prompt?: string;
}

export interface DiscoveryResult {
  album: Album;
  matchScore: number; // 0 - 100
  explanation: string;
  highlights: string[];
  recommendedTrack: Track;
}

export interface VoiceNarrationRequest {
  text?: string;
  albumId?: string;
  voiceId?: string;
  mood?: Mood;
}

export interface VoiceNarrationResponse {
  audioBase64?: string;
  audioContentType?: string;
  narrationText: string;
  voiceId: string;
  isSimulated: boolean;
  durationEstimateSeconds: number;
}

export interface WorkflowDiscoverRequest {
  mood: Mood;
  genre?: Genre;
  userContext?: string;
  excludedAlbumIds?: string[];
}

export interface WorkflowDiscoverResponse {
  runId: string;
  timestamp: string;
  mood: Mood;
  genre?: Genre;
  pipelineStages: Array<{
    stage: string;
    description: string;
    status: 'completed' | 'in_progress' | 'pending';
    durationMs: number;
    details?: string;
  }>;
  primaryRecommendation: DiscoveryResult;
  runnerUpRecommendations: DiscoveryResult[];
  curatorNote: string;
}
