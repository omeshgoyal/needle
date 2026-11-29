import { Album, Mood, Genre, PipelineStageRecord } from '../types.js';
import { Stage1Output } from './stage1Validation.js';
import { Stage2Output } from './stage2Filter.js';

export interface ScoredCandidate {
  album: Album;
  totalScore: number;
  breakdown: {
    moodScore: number;
    genreScore: number;
    freshnessScore: number;
    editorialScore: number;
  };
  matchedCharacteristics: string[];
}

export interface Stage3Output {
  rankedCandidates: ScoredCandidate[];
  topScore: number;
  lowestScore: number;
  stageRecord: PipelineStageRecord;
}

// Mood adjacency/harmony map
const MOOD_HARMONY_MAP: Record<Mood, Mood[]> = {
  Dreamy: ['Atmospheric', 'Calm'],
  Energetic: ['Focused'],
  Calm: ['Melancholic', 'Dreamy'],
  Melancholic: ['Atmospheric', 'Calm'],
  Focused: ['Energetic', 'Atmospheric'],
  Atmospheric: ['Dreamy', 'Melancholic', 'Focused']
};

export function executeStage3Scoring(
  stage1: Stage1Output,
  stage2: Stage2Output,
  startTime: number = Date.now()
): Stage3Output {
  const { validatedMood, validatedGenre, acousticProfile } = stage1;
  const candidates = stage2.activeCandidates;

  const scored: ScoredCandidate[] = candidates.map((album) => {
    let moodScore = 0;
    const matchedCharacteristics: string[] = [];

    // 1. Mood Affinity (0 - 40 pts)
    const moodIndex = album.moods.indexOf(validatedMood);
    if (moodIndex === 0) {
      moodScore = 40;
      matchedCharacteristics.push(`Direct primary mood alignment (${validatedMood})`);
    } else if (moodIndex === 1) {
      moodScore = 36;
      matchedCharacteristics.push(`Secondary mood resonance (${validatedMood})`);
    } else if (moodIndex > 1) {
      moodScore = 32;
      matchedCharacteristics.push(`Tertiary mood presence (${validatedMood})`);
    } else {
      // Check harmonic mood
      const harmonicMoods = MOOD_HARMONY_MAP[validatedMood] || [];
      const hasHarmonic = album.moods.some((m) => harmonicMoods.includes(m));
      if (hasHarmonic) {
        moodScore = 20;
        matchedCharacteristics.push(`Harmonic acoustic affinity with ${validatedMood}`);
      } else {
        moodScore = 8;
      }
    }

    // 2. Genre Compatibility (0 - 30 pts)
    let genreScore = 0;
    if (!validatedGenre) {
      genreScore = 25; // Open exploration baseline
      matchedCharacteristics.push(`Open genre curation`);
    } else if (album.genre.toLowerCase() === validatedGenre.toLowerCase()) {
      genreScore = 30;
      matchedCharacteristics.push(`Exact genre match: ${album.genre}`);
    } else if (album.secondaryGenres.some((sg) => sg.toLowerCase().includes(validatedGenre.toLowerCase()))) {
      genreScore = 22;
      matchedCharacteristics.push(`Secondary stylistic overlap: ${validatedGenre}`);
    } else {
      genreScore = 8;
    }

    // 3. Freshness & Discovery Bonus (0 - 15 pts)
    let freshnessScore = 10;
    // Boost non-featured independent discoveries for editorial Bandcamp ethos
    if (!album.featured) {
      freshnessScore += 3;
      matchedCharacteristics.push('Independent catalogue discovery highlight');
    } else {
      freshnessScore += 2;
    }
    // Boost if album has rich tags
    if (album.tags && album.tags.length >= 4) {
      freshnessScore += 2;
    }
    freshnessScore = Math.min(15, freshnessScore);

    // 4. Editorial & Acoustic Alignment (0 - 15 pts)
    let editorialScore = 8;
    const combinedEditorialText = `${album.editorialNote} ${album.description} ${album.tags.join(' ')}`.toLowerCase();

    let acousticHits = 0;
    for (const kw of acousticProfile.resonanceKeywords) {
      if (combinedEditorialText.includes(kw.toLowerCase())) {
        acousticHits++;
      }
    }

    if (acousticHits >= 3) {
      editorialScore = 15;
      matchedCharacteristics.push(`High acoustic feature density (${acousticHits} keyword resonances)`);
    } else if (acousticHits >= 1) {
      editorialScore = 12;
      matchedCharacteristics.push(`Notable acoustic resonance with ${validatedMood}`);
    }

    const totalRaw = moodScore + genreScore + freshnessScore + editorialScore;
    // Cap at 98 for realistic editorial scoring
    const totalScore = Math.min(98, Math.max(50, totalRaw));

    return {
      album,
      totalScore,
      breakdown: {
        moodScore,
        genreScore,
        freshnessScore,
        editorialScore
      },
      matchedCharacteristics
    };
  });

  // Sort candidates by totalScore descending
  scored.sort((a, b) => b.totalScore - a.totalScore);

  const durationMs = Math.max(1, Date.now() - startTime);
  const topScore = scored.length > 0 ? scored[0].totalScore : 0;
  const lowestScore = scored.length > 0 ? scored[scored.length - 1].totalScore : 0;

  const stageRecord: PipelineStageRecord = {
    stage: '3. Multi-Factor Mood & Genre Scoring Algorithm',
    description: 'Evaluated candidate affinity across 4 weighted dimensions: mood resonance (40%), genre fit (30%), independent discovery freshness (15%), and editorial acoustic alignment (15%).',
    status: 'completed',
    durationMs,
    details: `Scored ${scored.length} candidates. Top score: ${topScore}/100, median score: ${scored[Math.floor(scored.length / 2)]?.totalScore || 0}/100.`
  };

  return {
    rankedCandidates: scored,
    topScore,
    lowestScore,
    stageRecord
  };
}
