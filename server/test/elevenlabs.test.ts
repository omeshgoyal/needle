import assert from 'assert';
import {
  generateNarration,
  getNarrationAudioBuffer,
  getAudioCacheKey,
  getAudioCacheStats,
  clearAudioCache,
  synthesizePureJsAudio,
  generateAlbumNarrationText,
  generateMoodDiscoveryNarrationText,
  getAvailableVoices,
  isElevenLabsConfigured,
  MOOD_VOICE_MAP,
  RACHEL_VOICE_ID,
  ADAM_VOICE_ID
} from '../src/services/elevenlabs';
import { store } from '../src/data/store';

async function runTests() {
  console.log('--- Needle ElevenLabs Service Verification Suite ---');

  // Test 1: Configuration check
  console.log('\n[1/7] Testing configuration inspection...');
  const isConfigured = isElevenLabsConfigured();
  console.log(`ElevenLabs API key configured: ${isConfigured} (process.env.ELEVENLABS_API_KEY)`);
  assert(typeof isConfigured === 'boolean', 'isElevenLabsConfigured must return boolean');

  // Test 2: Curated Voices & Mood Mapping
  console.log('\n[2/7] Testing curated voices and mood mappings...');
  const voices = getAvailableVoices();
  assert(voices.length >= 5, `Expected at least 5 curated voices, got ${voices.length}`);
  const rachel = voices.find((v) => v.id === RACHEL_VOICE_ID);
  assert(rachel, 'Default voice Rachel must exist');
  assert(rachel.name === 'Rachel', 'Rachel name match');
  console.log(`Verified ${voices.length} voices including Rachel (${RACHEL_VOICE_ID}) and Adam (${ADAM_VOICE_ID}).`);

  const moods = ['Dreamy', 'Calm', 'Atmospheric', 'Focused', 'Energetic', 'Melancholic'] as const;
  for (const mood of moods) {
    const voice = MOOD_VOICE_MAP[mood];
    assert(voice && voice.id, `Mood ${mood} must map to a valid voice config`);
  }
  console.log('All 6 Needle moods cleanly mapped to curated voices.');

  // Test 3: Pure JS Synthesizer (Zero-dependency PCM WAV generation)
  console.log('\n[3/7] Testing pure JS PCM WAV synthesizer...');
  const wavBuffer = synthesizePureJsAudio(3.0, 'Dreamy');
  assert(Buffer.isBuffer(wavBuffer), 'WAV buffer must be a Node.js Buffer');
  assert(wavBuffer.length > 1000, `WAV buffer too small: ${wavBuffer.length}`);
  assert.strictEqual(wavBuffer.toString('ascii', 0, 4), 'RIFF', 'WAV missing RIFF header');
  assert.strictEqual(wavBuffer.toString('ascii', 8, 12), 'WAVE', 'WAV missing WAVE header');
  assert.strictEqual(wavBuffer.toString('ascii', 12, 16), 'fmt ', 'WAV missing fmt chunk');
  assert.strictEqual(wavBuffer.readUInt16LE(20), 1, 'AudioFormat must be 1 (PCM)');
  assert.strictEqual(wavBuffer.readUInt16LE(22), 1, 'NumChannels must be 1 (Mono)');
  assert.strictEqual(wavBuffer.readUInt32LE(24), 44100, 'SampleRate must be 44100 Hz');
  assert.strictEqual(wavBuffer.readUInt16LE(34), 16, 'BitsPerSample must be 16-bit');
  assert.strictEqual(wavBuffer.toString('ascii', 36, 40), 'data', 'WAV missing data chunk');
  console.log(`Generated valid 44.1kHz 16-bit PCM WAV audio buffer: ${wavBuffer.length} bytes.`);

  // Test 4: Cache System (Credit conservation)
  console.log('\n[4/7] Testing local audio cache and credit conservation...');
  clearAudioCache();
  const initialStats = getAudioCacheStats();
  assert.strictEqual(initialStats.memoryCount, 0, 'Memory cache should be cleared');

  const testText = 'Needle editorial verification sample text for cache testing.';
  const cacheKey = getAudioCacheKey(testText, RACHEL_VOICE_ID);
  assert(cacheKey && cacheKey.length === 64, `Invalid sha256 hash length: ${cacheKey}`);

  // First request: Generates and caches
  const firstResult = await getNarrationAudioBuffer(testText, { voiceId: RACHEL_VOICE_ID });
  assert(!firstResult.isFromCache, 'First generation must not be from cache');
  assert(Buffer.isBuffer(firstResult.buffer), 'Result buffer must be Buffer');

  // Second request: MUST hit cache
  const secondResult = await getNarrationAudioBuffer(testText, { voiceId: RACHEL_VOICE_ID });
  assert(secondResult.isFromCache, 'Second generation MUST be served from cache');
  assert.strictEqual(firstResult.buffer.length, secondResult.buffer.length, 'Cached buffer must match');

  const cacheStats = getAudioCacheStats();
  console.log(`Cache verified: Memory entries: ${cacheStats.memoryCount}, Disk entries: ${cacheStats.diskCount}`);
  assert(cacheStats.memoryCount >= 1, 'Memory cache must have recorded entry');

  // Test 5: Editorial Text Generation
  console.log('\n[5/7] Testing editorial narration script builders...');
  const albums = store.getAlbums();
  assert(albums.length > 0, 'Store must contain albums');
  const sampleAlbum = albums[0];

  const albumScript = generateAlbumNarrationText(sampleAlbum, 'Dreamy');
  assert(albumScript.includes(sampleAlbum.title), 'Script must include album title');
  assert(albumScript.includes(sampleAlbum.artistName), 'Script must include artist name');
  console.log(`Sample Album Script:\n"${albumScript}"`);

  const matchScript = generateMoodDiscoveryNarrationText('Calm', sampleAlbum, 'Minimalist piano and ocean field recordings create an anchor.');
  assert(matchScript.toLowerCase().includes('calm'), 'Script must include mood');
  console.log(`Sample Mood Discovery Script:\n"${matchScript}"`);

  // Test 6: Full generateNarration API
  console.log('\n[6/7] Testing generateNarration API payload...');
  const narrationResponse = await generateNarration({
    albumId: sampleAlbum.id,
    mood: 'Atmospheric'
  });

  assert(narrationResponse.audioBase64, 'Must return audioBase64 string');
  assert(narrationResponse.audioBase64.length > 500, 'audioBase64 too short');
  assert(narrationResponse.audioContentType, 'Must return audioContentType');
  assert(narrationResponse.narrationText, 'Must return narrationText');
  assert(narrationResponse.voiceId, 'Must return voiceId');
  assert(typeof narrationResponse.isSimulated === 'boolean', 'isSimulated must be boolean');
  assert(narrationResponse.durationEstimateSeconds > 0, 'durationEstimateSeconds must be > 0');

  // Verify decoded audio
  const decodedBuf = Buffer.from(narrationResponse.audioBase64, 'base64');
  assert.strictEqual(decodedBuf.toString('ascii', 0, 4), 'RIFF', 'Decoded audio must be valid RIFF');
  console.log(`generateNarration succeeded: Voice=${narrationResponse.voiceId}, Duration=${narrationResponse.durationEstimateSeconds}s, AudioBytes=${decodedBuf.length}, Simulated=${narrationResponse.isSimulated}`);

  // Test 7: Security check
  console.log('\n[7/7] Testing security compliance...');
  const jsonString = JSON.stringify(narrationResponse);
  assert(!jsonString.includes('sk_'), 'No secret API keys in response JSON');
  assert(!jsonString.includes('ELEVENLABS'), 'No env var names in response JSON');
  console.log('Security check passed: Zero secret credentials exposed.');

  console.log('\nAll 7 ElevenLabs verification tests passed successfully!');
}

runTests().catch((err) => {
  console.error('Test failed with error:', err);
  process.exit(1);
});
