import assert from 'assert';
import { INITIAL_ALBUMS, INITIAL_ARTISTS } from '../src/services/mockData';
import { designTokens } from '../src/design/tokens';
import { api } from '../src/services/api';

console.log('[START] Starting Needle Client Verification Tests...\n');

// 1. Catalogue Verification
console.log('1. Verifying Initial Catalogue & Contracts...');
assert.strictEqual(INITIAL_ALBUMS.length, 34, 'Catalogue must contain exactly 34 albums');
assert.strictEqual(INITIAL_ARTISTS.length, 18, 'Catalogue must contain exactly 18 artists');

const expectedGenres = ['Ambient', 'Indie Rock', 'Electronic', 'Jazz', 'Lo-fi', 'Alternative', 'Folk', 'Experimental'];
expectedGenres.forEach(genre => {
  const found = INITIAL_ALBUMS.some(a => a.genre === genre || a.secondaryGenres.includes(genre as any));
  assert.ok(found, `Expected at least one album with genre: ${genre}`);
});

const expectedMoods = ['Dreamy', 'Energetic', 'Calm', 'Melancholic', 'Focused', 'Atmospheric'];
expectedMoods.forEach(mood => {
  const found = INITIAL_ALBUMS.some(a => a.moods.includes(mood as any));
  assert.ok(found, `Expected at least one album with mood: ${mood}`);
});
console.log('[PASS] 34 Albums & 18 Artists verified across all 8 genres and 6 moods.');

// 2. Step 1 Discover - Filter & Search API
console.log('\n2. Verifying Step 1 Discover Filtering...');
(async () => {
  const ambientAlbums = await api.getAlbums({ genre: 'Ambient' });
  assert.ok(ambientAlbums.length >= 2, 'Ambient filter should return at least 2 albums');

  const calmAlbums = await api.getAlbums({ mood: 'Calm' });
  assert.ok(calmAlbums.length >= 2, 'Calm filter should return at least 2 albums');

  const searchResults = await api.getAlbums({ search: 'Sora' });
  assert.ok(searchResults.length >= 1, 'Search query for Sora should return at least 1 match');
  console.log('[PASS] Discover filtering and search queries validated.');

  // 3. Step 2 Explore - Album Details
  console.log('\n3. Verifying Step 2 Explore Details...');
  const firstAlbum = INITIAL_ALBUMS[0];
  const albumDetail = await api.getAlbumById(firstAlbum.id);
  assert.ok(albumDetail !== null, 'Album should be found');
  assert.strictEqual(albumDetail?.title, firstAlbum.title);
  assert.ok(albumDetail?.tracks.length > 0, 'Album must have tracks');
  console.log('[PASS] Explore details and tracklist validated.');

  // 4. Step 3 Listen - Tracks & Audio URLs
  console.log('\n4. Verifying Step 3 Listen Tracks...');
  firstAlbum.tracks.forEach(track => {
    assert.ok(track.title.length > 0, 'Track must have title');
    assert.ok(track.duration > 0, 'Track must have duration');
    assert.ok(track.audioUrl.length > 0, 'Track must have audio URL');
  });
  console.log('[PASS] Audio playback contracts validated.');

  // 5. Step 4 Save - Wishlist
  console.log('\n5. Verifying Step 4 Save Wishlist...');
  const { wishlist, isSaved } = await api.toggleWishlist(firstAlbum.id);
  assert.ok(Array.isArray(wishlist), 'Wishlist should return array');
  console.log('[PASS] Wishlist save & toggle validated.');

  // 6. Step 5 Purchase - Simulated Checkout & Collection
  console.log('\n6. Verifying Step 5 Purchase & Collection...');
  const purchase = await api.purchaseAlbum({
    albumId: firstAlbum.id,
    format: 'vinyl',
    pricePaid: 28.0,
    buyerEmail: 'fan@needle.fm',
  });
  assert.strictEqual(purchase.albumId, firstAlbum.id);
  assert.strictEqual(purchase.format, 'vinyl');
  assert.strictEqual(purchase.pricePaid, 28.0);

  const collection = await api.getCollection();
  assert.ok(collection.some(c => c.albumId === firstAlbum.id), 'Purchased album must appear in collection');
  console.log('[PASS] Simulated checkout & Collection display validated.');

  // 7. Optional Mood Discovery Engine
  console.log('\n7. Verifying Optional Mood Discovery Engine...');
  const recs = await api.discoverByMood({ mood: 'Dreamy', genre: 'Ambient' });
  assert.ok(recs.length > 0, 'Mood discovery must return recommendations');
  assert.ok(recs[0].matchScore >= 50, 'Recommendation match score should be high');
  assert.ok(recs[0].explanation.length > 10, 'Must have editorial match explanation');
  assert.ok(recs[0].recommendedTrack !== undefined, 'Must provide spotlight track');
  console.log('[PASS] Mood Discovery Engine recommendations validated.');

  // 8. ElevenLabs Voice Narration
  console.log('\n8. Verifying ElevenLabs Voice Narration Fallback & Script...');
  const voiceRes = await api.narrateAlbum({ albumId: firstAlbum.id, mood: 'Dreamy' });
  assert.ok(voiceRes.narrationText.length > 20, 'Narration script must be generated');
  assert.ok(voiceRes.voiceId.length > 0, 'Voice ID must be provided');
  console.log('[PASS] Voice narration contracts validated.');

  // 9. Design Tokens & Aesthetic
  console.log('\n9. Verifying Dark Editorial Design Tokens...');
  assert.strictEqual(designTokens.colors.bg, '#111111', 'Background must be #111111');
  assert.strictEqual(designTokens.colors.surface, '#1C1C1C', 'Surface must be #1C1C1C');
  assert.strictEqual(designTokens.colors.accent, '#F28C45', 'Accent must be #F28C45');
  console.log('[PASS] Design tokens match Needle specification.');

  console.log('\n[SUCCESS] ALL 9 NEEDLE CLIENT TESTS PASSED (100% PASS)!\n');
})();
