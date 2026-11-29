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

export interface Track {
  id: string;
  title: string;
  trackNumber: number;
  duration: number; // in seconds
  audioUrl: string; // royalty-free audio or synthesis audio URL
  previewUrl?: string;
}

export interface Album {
  id: string;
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
  tags: string[];
  playCount?: number;
  favoriteCount?: number;
}

export interface Artist {
  id: string;
  name: string;
  bio: string;
  location: string;
  avatarUrl: string;
  headerUrl?: string;
  albumIds: string[];
  genres: Genre[];
  links?: {
    website?: string;
    bandcamp?: string;
    instagram?: string;
    twitter?: string;
  };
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

export interface WishlistItem {
  albumId: string;
  album?: Album;
  addedAt: string;
}

export interface CollectionItem {
  id: string;
  albumId: string;
  album: Album;
  purchasedAt: string;
  format: 'digital' | 'vinyl' | 'cassette';
  pricePaid: number;
  currency: string;
  buyerEmail?: string;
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
