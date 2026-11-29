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
  audioUrl: string;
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
  price: number;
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
}

export interface DiscoveryResult {
  album: Album;
  matchScore: number; // 0 - 100
  explanation: string;
  highlights: string[];
  recommendedTrack: Track;
}

export interface PipelineStageRecord {
  stage: string;
  description: string;
  status: 'completed' | 'in_progress' | 'pending';
  durationMs: number;
  details?: string;
}

export interface WorkflowDiscoverRequest {
  mood: Mood;
  genre?: Genre;
  userContext?: string;
  excludedAlbumIds?: string[];
  tempoPreference?: 'slow' | 'medium' | 'fast';
}

export interface WorkflowMetrics {
  candidatesEvaluated: number;
  candidatesFilteredOut: number;
  executionTimeMs: number;
  algorithmVersion: string;
}

export interface WorkflowDiscoverResponse {
  runId: string;
  timestamp: string;
  mood: Mood;
  genre?: Genre;
  pipelineStages: PipelineStageRecord[];
  primaryRecommendation: DiscoveryResult;
  runnerUpRecommendations: DiscoveryResult[];
  curatorNote: string;
  metrics?: WorkflowMetrics;
}
