import {
  generateNarration,
  generateAlbumNarrationText,
  generateMoodDiscoveryNarrationText,
  getAudioCacheStats,
  isElevenLabsConfigured,
  RACHEL_VOICE_ID,
  AVAILABLE_VOICES
} from '../server/src/services/elevenlabs';
import { INITIAL_ALBUMS } from '../server/src/data/albums';

export async function testElevenLabsService(): Promise<{ passed: boolean; message: string; details: any[] }> {
  const details: any[] = [];
  let allPassed = true;

  // Test 1: Graceful fallback generation without API key
  const prevKey = process.env.ELEVENLABS_API_KEY;
  delete process.env.ELEVENLABS_API_KEY;

  const testAlbum = INITIAL_ALBUMS[0];
  const response = await generateNarration({
    albumId: testAlbum.id,
    mood: 'Dreamy'
  });

  const test1Passed =
    response &&
    response.isSimulated === true &&
    response.narrationText.includes(testAlbum.title) &&
    response.narrationText.includes(testAlbum.artistName) &&
    response.durationEstimateSeconds > 0 &&
    Boolean(response.audioBase64); // pure JS synthesized fallback audio buffer is populated!

  details.push({
    test: '1. Graceful Fallback Without API Key (Simulated Speech + Pure Audio Buffer)',
    passed: test1Passed,
    isSimulated: response.isSimulated,
    durationEstimate: response.durationEstimateSeconds,
    audioLength: response.audioBase64?.length || 0,
    narrationPreview: response.narrationText.slice(0, 90) + '...'
  });
  if (!test1Passed) allPassed = false;

  // Test 2: Custom Text Support
  const customResponse = await generateNarration({
    text: 'Welcome to Needle, the editorial home for independent sounds.'
  });
  const test2Passed =
    customResponse.narrationText === 'Welcome to Needle, the editorial home for independent sounds.' &&
    Boolean(customResponse.audioBase64);
  details.push({
    test: '2. Custom Text Narration Generation',
    passed: test2Passed,
    narrationText: customResponse.narrationText
  });
  if (!test2Passed) allPassed = false;

  // Test 3: Album Narration Script Builder
  const albumScript = generateAlbumNarrationText(testAlbum, 'Dreamy');
  const test3Passed = albumScript.includes(testAlbum.title) && albumScript.includes(testAlbum.artistName);
  details.push({
    test: '3. Editorial Album Script Generation',
    passed: test3Passed,
    scriptPreview: albumScript.slice(0, 80) + '...'
  });
  if (!test3Passed) allPassed = false;

  // Test 4: Mood Discovery Narration Script Builder
  const moodScript = generateMoodDiscoveryNarrationText('Melancholic', testAlbum, 'Rich modal harmony');
  const test4Passed = moodScript.includes('melancholic') && moodScript.includes(testAlbum.title);
  details.push({
    test: '4. Mood Discovery Narration Script Builder',
    passed: test4Passed,
    scriptPreview: moodScript.slice(0, 80) + '...'
  });
  if (!test4Passed) allPassed = false;

  // Test 5: Cache Statistics & Caching Integrity
  const stats = getAudioCacheStats();
  const test5Passed = typeof stats.memoryCount === 'number' && typeof stats.diskCount === 'number';
  details.push({
    test: '5. Audio Caching Subsystem (Memory & Disk Cache Tracking)',
    passed: test5Passed,
    cacheStats: stats
  });
  if (!test5Passed) allPassed = false;

  // Restore env var
  if (prevKey) {
    process.env.ELEVENLABS_API_KEY = prevKey;
  }

  return {
    passed: allPassed,
    message: allPassed ? 'All ElevenLabs Service tests passed' : 'ElevenLabs Service test failures detected',
    details
  };
}

if (require.main === module) {
  (async () => {
    console.log('=== TESTING ELEVENLABS SERVICE ===');
    const res = await testElevenLabsService();
    console.log(`Status: ${res.passed ? 'PASSED' : 'FAILED'}`);
    for (const d of res.details) {
      console.log(`[${d.passed ? 'PASS' : 'FAIL'}] ${d.test}`);
      if (d.narrationPreview) console.log(`   Preview: ${d.narrationPreview}`);
      if (d.cacheStats) console.log(`   Cache Stats: ${JSON.stringify(d.cacheStats)}`);
    }
  })();
}
