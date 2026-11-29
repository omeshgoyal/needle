import { Mood, Genre, WorkflowDiscoverRequest, PipelineStageRecord } from '../types.js';

export interface Stage1Output {
  validatedMood: Mood;
  validatedGenre?: Genre;
  sanitizedExcludedIds: string[];
  userContext?: string;
  tempoPreference?: 'slow' | 'medium' | 'fast';
  acousticProfile: {
    resonanceKeywords: string[];
    energyLevel: 'low' | 'moderate' | 'high';
    tempoProfile: string;
    targetCharacteristics: string;
  };
  stageRecord: PipelineStageRecord;
}

const VALID_MOODS: Mood[] = [
  'Dreamy',
  'Energetic',
  'Calm',
  'Melancholic',
  'Focused',
  'Atmospheric'
];

const VALID_GENRES: Genre[] = [
  'Ambient',
  'Indie Rock',
  'Electronic',
  'Jazz',
  'Lo-fi',
  'Alternative',
  'Folk',
  'Experimental'
];

const MOOD_ACOUSTIC_PROFILES: Record<Mood, {
  resonanceKeywords: string[];
  energyLevel: 'low' | 'moderate' | 'high';
  tempoProfile: string;
  targetCharacteristics: string;
}> = {
  Dreamy: {
    resonanceKeywords: ['reverb', 'delay', 'ethereal', 'analog tape', 'shimmer', 'hazy'],
    energyLevel: 'low',
    tempoProfile: 'gentle downtempo or drifting float (60-85 BPM)',
    targetCharacteristics: 'Lush sonic landscapes, vintage chorus pedals, warm tape saturation'
  },
  Energetic: {
    resonanceKeywords: ['driving', 'rhythm', 'punchy', 'dynamic', 'urgent', 'kinetic'],
    energyLevel: 'high',
    tempoProfile: 'driving mid-to-high tempo (115-140 BPM)',
    targetCharacteristics: 'Crisp transients, propulsive drums, dynamic polyrhythms and hooks'
  },
  Calm: {
    resonanceKeywords: ['acoustic', 'stillness', 'organic', 'gentle', 'unadorned', 'warm'],
    energyLevel: 'low',
    tempoProfile: 'slow, patient pacing (50-75 BPM)',
    targetCharacteristics: 'Intimate microphones, natural room decay, acoustic resonance'
  },
  Melancholic: {
    resonanceKeywords: ['minor key', 'poignant', 'shadowed', 'nostalgic', 'wistful', 'noir'],
    energyLevel: 'moderate',
    tempoProfile: 'measured, expressive tempo (65-90 BPM)',
    targetCharacteristics: 'Emotional melodic contours, muted brass, tape-warped chords'
  },
  Focused: {
    resonanceKeywords: ['repetitive', 'minimal', 'hypnotic', 'precision', 'steady', 'texture'],
    energyLevel: 'moderate',
    tempoProfile: 'steady rhythmic pulse (80-105 BPM)',
    targetCharacteristics: 'Non-intrusive harmonic progression, hypnotic cadence for deep work'
  },
  Atmospheric: {
    resonanceKeywords: ['spatial', 'drone', 'reverberant', 'field recordings', 'subterranean'],
    energyLevel: 'low',
    tempoProfile: 'free-form, non-metered or deep pulse (<60 BPM)',
    targetCharacteristics: 'Deep stereo imaging, subterranean bass swells, environmental depth'
  }
};

export function executeStage1Validation(
  request: WorkflowDiscoverRequest,
  startTime: number = Date.now()
): Stage1Output {
  // Normalize mood case
  const rawMood = String(request.mood || '').trim();
  const matchedMood = VALID_MOODS.find(
    (m) => m.toLowerCase() === rawMood.toLowerCase()
  ) || 'Dreamy';

  // Normalize genre if provided
  let matchedGenre: Genre | undefined = undefined;
  if (request.genre) {
    const rawGenre = String(request.genre).trim();
    matchedGenre = VALID_GENRES.find(
      (g) => g.toLowerCase() === rawGenre.toLowerCase()
    );
  }

  // Sanitize excluded albums
  const sanitizedExcludedIds = Array.isArray(request.excludedAlbumIds)
    ? Array.from(new Set(request.excludedAlbumIds.filter((id) => typeof id === 'string' && id.trim().length > 0)))
    : [];

  const acousticProfile = MOOD_ACOUSTIC_PROFILES[matchedMood];
  const durationMs = Math.max(1, Date.now() - startTime);

  const stageRecord: PipelineStageRecord = {
    stage: '1. Preference Parsing & Acoustic Vector Resolution',
    description: 'Validated user mood and genre constraints; synthesized emotional feature vectors and acoustic descriptors.',
    status: 'completed',
    durationMs,
    details: `Resolved mood="${matchedMood}", genre=${matchedGenre ? `"${matchedGenre}"` : 'any'}, excluded=${sanitizedExcludedIds.length} albums, acousticProfile="${acousticProfile.targetCharacteristics}"`
  };

  return {
    validatedMood: matchedMood,
    validatedGenre: matchedGenre,
    sanitizedExcludedIds,
    userContext: request.userContext,
    tempoPreference: request.tempoPreference,
    acousticProfile,
    stageRecord
  };
}
