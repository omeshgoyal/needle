import { DiscoveryResult, Track, PipelineStageRecord } from '../types.js';
import { Stage1Output } from './stage1Validation.js';
import { Stage3Output, ScoredCandidate } from './stage3Scoring.js';

export interface Stage4Output {
  primaryResult: DiscoveryResult;
  runnerUpResults: DiscoveryResult[];
  curatorNote: string;
  stageRecord: PipelineStageRecord;
}

export function executeStage4Editorial(
  stage1: Stage1Output,
  stage3: Stage3Output,
  startTime: number = Date.now()
): Stage4Output {
  const { validatedMood, validatedGenre, acousticProfile } = stage1;
  const ranked = stage3.rankedCandidates;

  if (ranked.length === 0) {
    throw new Error('Stage 4 received 0 ranked candidates from scoring pipeline.');
  }

  const results: DiscoveryResult[] = ranked.slice(0, 4).map((candidate, index) => {
    const { album, totalScore, matchedCharacteristics } = candidate;

    // Pick recommended preview track (default to track 1 or shortest track under 6 min)
    let recommendedTrack: Track = album.tracks[0];
    if (album.tracks.length > 1) {
      const sweetSpotTrack = album.tracks.find(
        (t) => t.duration >= 150 && t.duration <= 360
      );
      if (sweetSpotTrack) {
        recommendedTrack = sweetSpotTrack;
      }
    }

    // Build editorial explanation
    const genreContext = validatedGenre ? ` in the realm of ${validatedGenre}` : ` across independent ${album.genre}`;
    const rankDescriptor = index === 0 ? 'Our premier recommendation' : 'A compelling alternative';

    const explanation =
      `${rankDescriptor} for your "${validatedMood}" state${genreContext}. ` +
      `"${album.title}" by ${album.artistName} exemplifies ${album.genre.toLowerCase()} craftsmanship: ` +
      `${album.editorialNote.replace(/\.$/, '')}. ` +
      `Its soundscape offers ${acousticProfile.targetCharacteristics.toLowerCase()}, ` +
      `resonating at ${totalScore}% match affinity with your current listening context.`;

    // Curate 3 editorial highlights
    const highlights: string[] = [];

    // Highlight 1: Acoustic texture
    if (album.tags && album.tags.length > 0) {
      highlights.push(`Acoustic palette: ${album.tags.slice(0, 3).join(', ')}`);
    } else {
      highlights.push(`Acoustic palette: ${album.genre}`);
    }

    // Highlight 2: Key characteristic from scoring
    if (matchedCharacteristics.length > 0) {
      highlights.push(matchedCharacteristics[0]);
    } else {
      highlights.push(`Direct alignment with ${validatedMood} headspace`);
    }

    // Highlight 3: Recommended track preview spotlight
    highlights.push(`Featured track: "${recommendedTrack.title}" (${Math.floor(recommendedTrack.duration / 60)}:${(recommendedTrack.duration % 60).toString().padStart(2, '0')})`);

    return {
      album,
      matchScore: totalScore,
      explanation,
      highlights,
      recommendedTrack
    };
  });

  const primaryResult = results[0];
  const runnerUpResults = results.slice(1);

  // Generate curator's closing note
  const curatorNote =
    `Curated by Needle Editorial Engine: When listening in a "${validatedMood}" headspace, ` +
    `"${primaryResult.album.title}" by ${primaryResult.album.artistName} stands out for its ` +
    `uncompromising independent vision and emotional depth. ` +
    `Start with "${primaryResult.recommendedTrack.title}" on high-fidelity headphones.`;

  const durationMs = Math.max(1, Date.now() - startTime);

  const stageRecord: PipelineStageRecord = {
    stage: '4. Editorial Rationale & Preview Track Synthesis',
    description: 'Generated nuanced editorial match explanations, acoustic texture tags, and selected optimal preview listening cuts.',
    status: 'completed',
    durationMs,
    details: `Synthesized rationale for primary album "${primaryResult.album.title}" and ${runnerUpResults.length} runner-up selections.`
  };

  return {
    primaryResult,
    runnerUpResults,
    curatorNote,
    stageRecord
  };
}
