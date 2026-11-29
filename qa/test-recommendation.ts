import { INITIAL_ALBUMS } from '../server/src/data/albums';
import { rankAlbumsForDiscovery } from '../server/src/services/recommendation';
import { Mood, Genre } from '../server/src/types';

export function testRecommendationEngine(): { passed: boolean; message: string; details: any[] } {
  const details: any[] = [];
  let allPassed = true;

  // Test 1: Mood-based ranking
  const dreamyResults = rankAlbumsForDiscovery(INITIAL_ALBUMS, { mood: 'Dreamy' });
  const top1 = dreamyResults[0];
  const test1Passed = dreamyResults.length > 0 && top1.album.moods.includes('Dreamy');
  details.push({
    test: '1. Mood Dreamy Ranking',
    passed: test1Passed,
    topAlbum: top1?.album.title,
    topScore: top1?.matchScore,
    explanation: top1?.explanation
  });
  if (!test1Passed) allPassed = false;

  // Test 2: Repeat prevention with excludedAlbumIds
  const excludedId = top1.album.id;
  const repeatResults = rankAlbumsForDiscovery(INITIAL_ALBUMS, {
    mood: 'Dreamy',
    excludedAlbumIds: [excludedId]
  });
  const hasExcluded = repeatResults.some((r) => r.album.id === excludedId);
  const test2Passed = !hasExcluded && repeatResults.length > 0;
  details.push({
    test: '2. Avoiding Previously Recommended Albums (No Repeats)',
    passed: test2Passed,
    excludedId,
    newTopAlbum: repeatResults[0]?.album.title
  });
  if (!test2Passed) allPassed = false;

  // Test 3: Mood + Genre Combined Precision
  const jazzMelancholyResults = rankAlbumsForDiscovery(INITIAL_ALBUMS, {
    mood: 'Melancholic',
    genre: 'Jazz'
  });
  const topJazz = jazzMelancholyResults[0];
  const test3Passed = topJazz && topJazz.album.genre === 'Jazz' && topJazz.album.moods.includes('Melancholic');
  details.push({
    test: '3. Mood + Genre Synergy (Melancholic Jazz)',
    passed: test3Passed,
    topAlbum: topJazz?.album.title,
    genre: topJazz?.album.genre,
    score: topJazz?.matchScore
  });
  if (!test3Passed) allPassed = false;

  // Test 4: Match Explanation Completeness
  const test4Passed = dreamyResults.every(
    (r) => r.explanation && r.explanation.length > 20 && r.recommendedTrack && r.matchScore >= 50
  );
  details.push({
    test: '4. Explanation and Recommended Track Integrity',
    passed: test4Passed,
    checkedCount: dreamyResults.length
  });
  if (!test4Passed) allPassed = false;

  // Test 5: Fallback handling when all albums in a genre are excluded
  const electronicAlbums = INITIAL_ALBUMS.filter((a) => a.genre === 'Electronic');
  const allElectronicIds = electronicAlbums.map((a) => a.id);
  const fallbackResults = rankAlbumsForDiscovery(INITIAL_ALBUMS, {
    mood: 'Energetic',
    genre: 'Electronic',
    excludedAlbumIds: allElectronicIds
  });
  const test5Passed = fallbackResults.length > 0 && !fallbackResults.some((r) => allElectronicIds.includes(r.album.id));
  details.push({
    test: '5. Fallback Handling on Exhausted Filter',
    passed: test5Passed,
    fallbackTopAlbum: fallbackResults[0]?.album.title,
    fallbackGenre: fallbackResults[0]?.album.genre
  });
  if (!test5Passed) allPassed = false;

  return {
    passed: allPassed,
    message: allPassed ? 'All Recommendation Engine tests passed' : 'Recommendation Engine test failures detected',
    details
  };
}

if (require.main === module) {
  console.log('=== TESTING BEAT POINT: MOOD-BASED DISCOVERY ENGINE ===');
  const res = testRecommendationEngine();
  console.log(`Status: ${res.passed ? 'PASSED' : 'FAILED'}`);
  for (const d of res.details) {
    console.log(`[${d.passed ? 'PASS' : 'FAIL'}] ${d.test}`);
    if (d.topAlbum) console.log(`   Top: ${d.topAlbum} (Score: ${d.topScore || d.score})`);
    if (d.explanation) console.log(`   Explanation: ${d.explanation.slice(0, 80)}...`);
  }
}
