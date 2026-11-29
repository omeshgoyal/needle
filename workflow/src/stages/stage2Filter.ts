import { Album, PipelineStageRecord } from '../types.js';
import { Stage1Output } from './stage1Validation.js';

export interface Stage2Output {
  activeCandidates: Album[];
  relaxedExclusion: boolean;
  totalCatalogueCount: number;
  excludedCount: number;
  eligibleCount: number;
  stageRecord: PipelineStageRecord;
}

export function executeStage2Filter(
  catalogue: Album[],
  stage1: Stage1Output,
  startTime: number = Date.now()
): Stage2Output {
  const totalCatalogueCount = catalogue.length;
  const excludedSet = new Set(stage1.sanitizedExcludedIds);

  // Filter out excluded albums
  let filtered = catalogue.filter((album) => !excludedSet.has(album.id));
  const excludedCount = totalCatalogueCount - filtered.length;

  let relaxedExclusion = false;

  // If the user excluded everything or left fewer than 2 candidates,
  // gracefully cycle back catalogue so recommendation never fails
  if (filtered.length < 2) {
    relaxedExclusion = true;
    // Keep albums matching the target mood/genre from the full catalogue
    const moodMatches = catalogue.filter(
      (a) =>
        a.moods.includes(stage1.validatedMood) &&
        (!stage1.validatedGenre || a.genre === stage1.validatedGenre || a.secondaryGenres.includes(stage1.validatedGenre))
    );

    if (moodMatches.length >= 2) {
      filtered = moodMatches;
    } else {
      // Fallback to full catalogue if extreme exclusions occur
      filtered = [...catalogue];
    }
  }

  const durationMs = Math.max(1, Date.now() - startTime);

  const stageRecord: PipelineStageRecord = {
    stage: '2. Exclusion Gate & Candidate Pool Isolation',
    description: 'Enforced listener history exclusion rules to eliminate previously recommended tracks; evaluated candidate pool depth.',
    status: 'completed',
    durationMs,
    details: relaxedExclusion
      ? `Full catalogue cycled (listener experienced all previous items). Gracefully relaxed exclusions to preserve discovery flow. Active pool: ${filtered.length} candidates.`
      : `Filtered ${excludedCount} excluded album(s) from ${totalCatalogueCount} catalogue items. Active pool: ${filtered.length} eligible candidates.`
  };

  return {
    activeCandidates: filtered,
    relaxedExclusion,
    totalCatalogueCount,
    excludedCount,
    eligibleCount: filtered.length,
    stageRecord
  };
}
