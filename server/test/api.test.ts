import { createApp } from '../src/app';
import { Server } from 'http';

let server: Server;
let baseUrl: string;

async function runTests() {
  console.log('--- Starting Needle Backend API Tests ---');
  const app = createApp();
  const testPort = 5999;

  await new Promise<void>((resolve) => {
    server = app.listen(testPort, () => {
      baseUrl = `http://127.0.0.1:${testPort}`;
      console.log(`Test server running at ${baseUrl}`);
      resolve();
    });
  });

  let passed = 0;
  let failed = 0;

  async function assert(desc: string, fn: () => Promise<boolean>) {
    try {
      const ok = await fn();
      if (ok) {
        console.log(`  ✓ ${desc}`);
        passed++;
      } else {
        console.error(`  ✗ FAIL: ${desc}`);
        failed++;
      }
    } catch (e) {
      console.error(`  ✗ ERROR: ${desc}`, e);
      failed++;
    }
  }

  // 1. Root and Health
  await assert('GET / returns platform info', async () => {
    const res = await fetch(`${baseUrl}/`);
    const data = await res.json();
    return res.status === 200 && data.status === 'operational';
  });

  await assert('GET /api/health returns health and stats', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    const data = await res.json();
    return (
      res.status === 200 &&
      data.status === 'ok' &&
      data.stats.albums === 16 &&
      data.stats.artists === 16
    );
  });

  // 2. Albums
  await assert('GET /api/albums returns 16 albums', async () => {
    const res = await fetch(`${baseUrl}/api/albums`);
    const data = await res.json();
    return res.status === 200 && data.count === 16 && data.data.length === 16;
  });

  await assert('GET /api/albums?genre=Ambient filters correctly', async () => {
    const res = await fetch(`${baseUrl}/api/albums?genre=Ambient`);
    const data = await res.json();
    return (
      res.status === 200 &&
      data.data.every(
        (a: any) => a.genre === 'Ambient' || a.secondaryGenres.includes('Ambient')
      )
    );
  });

  await assert('GET /api/albums?mood=Dreamy filters correctly', async () => {
    const res = await fetch(`${baseUrl}/api/albums?mood=Dreamy`);
    const data = await res.json();
    return (
      res.status === 200 &&
      data.data.every((a: any) => a.moods.includes('Dreamy'))
    );
  });

  await assert('GET /api/albums/:id returns album with artist info', async () => {
    const res = await fetch(`${baseUrl}/api/albums/album-resonance-in-grey`);
    const data = await res.json();
    return (
      res.status === 200 &&
      data.data.id === 'album-resonance-in-grey' &&
      data.data.artist.name === 'Sora & The Drift'
    );
  });

  // 3. Artists
  await assert('GET /api/artists returns list of artists', async () => {
    const res = await fetch(`${baseUrl}/api/artists`);
    const data = await res.json();
    return res.status === 200 && data.count >= 16;
  });

  await assert('GET /api/artists/:id returns artist with albums', async () => {
    const res = await fetch(`${baseUrl}/api/artists/artist-sora-drift`);
    const data = await res.json();
    return (
      res.status === 200 &&
      data.data.id === 'artist-sora-drift' &&
      data.data.albums.length > 0
    );
  });

  // 4. Wishlist
  await assert('GET /api/wishlist returns seeded wishlist', async () => {
    const res = await fetch(`${baseUrl}/api/wishlist`);
    const data = await res.json();
    return res.status === 200 && data.count > 0;
  });

  await assert('POST /api/wishlist toggles save status', async () => {
    const testAlbum = 'album-glass-houses';
    // First toggle: adds to wishlist
    const res1 = await fetch(`${baseUrl}/api/wishlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ albumId: testAlbum })
    });
    const d1 = await res1.json();

    // Check status
    const statusRes = await fetch(`${baseUrl}/api/wishlist/${testAlbum}/status`);
    const statusData = await statusRes.json();

    // Second toggle: removes from wishlist
    const res2 = await fetch(`${baseUrl}/api/wishlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ albumId: testAlbum })
    });
    const d2 = await res2.json();

    return (
      d1.isWishlisted === true &&
      statusData.isWishlisted === true &&
      d2.isWishlisted === false
    );
  });

  // 5. Collection (Simulated checkout)
  await assert('GET /api/collection returns collection items', async () => {
    const res = await fetch(`${baseUrl}/api/collection`);
    const data = await res.json();
    return res.status === 200 && data.count >= 1;
  });

  await assert('POST /api/collection performs simulated purchase', async () => {
    const res = await fetch(`${baseUrl}/api/collection`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        albumId: 'album-modular-sunsets',
        format: 'vinyl',
        buyerEmail: 'supporter@needle.fm'
      })
    });
    const data = await res.json();
    return (
      res.status === 201 &&
      data.isSimulatedPurchase === true &&
      data.data.albumId === 'album-modular-sunsets' &&
      data.data.format === 'vinyl'
    );
  });

  // 6. Discover (Deterministic Mood Recommendation Engine)
  await assert('POST /api/discover ranks by mood and avoids excluded', async () => {
    const res = await fetch(`${baseUrl}/api/discover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mood: 'Dreamy',
        genre: 'Ambient',
        excludedAlbumIds: ['album-resonance-in-grey']
      })
    });
    const data = await res.json();
    return (
      res.status === 200 &&
      data.count > 0 &&
      data.primaryRecommendation !== null &&
      data.primaryRecommendation.album.id !== 'album-resonance-in-grey' &&
      typeof data.primaryRecommendation.explanation === 'string' &&
      data.primaryRecommendation.highlights.length > 0
    );
  });

  // 7. Voice Narration Proxy
  await assert('POST /api/voice/narrate returns narration payload', async () => {
    const res = await fetch(`${baseUrl}/api/voice/narrate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        albumId: 'album-resonance-in-grey',
        mood: 'Dreamy'
      })
    });
    const data = await res.json();
    return (
      res.status === 200 &&
      data.success === true &&
      data.data.narrationText.length > 20 &&
      data.data.durationEstimateSeconds > 0
    );
  });

  // 8. Workflow Discover Bridge
  await assert('POST /api/workflow/discover executes multi-stage pipeline', async () => {
    const res = await fetch(`${baseUrl}/api/workflow/discover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mood: 'Atmospheric',
        genre: 'Ambient'
      })
    });
    const data = await res.json();
    return (
      res.status === 200 &&
      data.success === true &&
      data.data.pipelineStages.length >= 4 &&
      data.data.primaryRecommendation !== null &&
      data.data.curatorNote.length > 0
    );
  });

  // Shutdown server
  server.close();

  console.log(`\nTests finished: ${passed} passed, ${failed} failed.`);
  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch((err) => {
  console.error('Fatal test runner error:', err);
  if (server) server.close();
  process.exit(1);
});
