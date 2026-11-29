process.env.NODE_ENV = 'test';

import { Server } from 'http';
import { createApp } from '../src/app';

let server: Server;
let baseUrl: string;

function authHeaders(userId: string, extra: Record<string, string> = {}): Record<string, string> {
  return {
    Authorization: `Bearer test-token:${userId}`,
    ...extra,
  };
}

async function runTests() {
  console.log('--- Starting Needle Backend API Tests ---');
  const app = createApp();

  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 5999;
      baseUrl = `http://127.0.0.1:${port}`;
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

  try {
    // =========================================================================
    // 0. Baseline Catalogue, Health, Recommendation & Voice Endpoints
    // =========================================================================
    await assert('GET / returns platform info', async () => {
      const res = await fetch(`${baseUrl}/`);
      const data = await res.json();
      return res.status === 200 && data.status === 'operational';
    });

    await assert('GET /api/health returns 34 albums and 18 artists', async () => {
      const res = await fetch(`${baseUrl}/api/health`);
      const data = await res.json();
      return (
        res.status === 200 &&
        data.status === 'ok' &&
        data.stats.albums === 34 &&
        data.stats.artists === 18
      );
    });

    await assert('GET /api/albums returns 34 albums', async () => {
      const res = await fetch(`${baseUrl}/api/albums`);
      const data = await res.json();
      return res.status === 200 && data.count === 34 && data.data.length === 34;
    });

    await assert('GET /api/albums?genre=Ambient filters correctly', async () => {
      const res = await fetch(`${baseUrl}/api/albums?genre=Ambient`);
      const data = await res.json();
      return (
        res.status === 200 &&
        data.data.length > 0 &&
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
        data.data.length > 0 &&
        data.data.every((a: any) => a.moods.includes('Dreamy'))
      );
    });

    await assert('GET /api/albums/:slug resolves UUID id and slug for Resonance in Grey', async () => {
      const res = await fetch(`${baseUrl}/api/albums/album-resonance-in-grey`);
      const data = await res.json();
      return (
        res.status === 200 &&
        data.data.id === '20000000-0000-4000-8000-000000000001' &&
        data.data.slug === 'album-resonance-in-grey' &&
        data.data.artist.name === 'Sora & The Drift'
      );
    });

    await assert('GET /api/artists returns 18 artists', async () => {
      const res = await fetch(`${baseUrl}/api/artists`);
      const data = await res.json();
      return res.status === 200 && data.count === 18;
    });

    await assert('GET /api/artists/:slug resolves UUID id and slug for Sora & The Drift', async () => {
      const res = await fetch(`${baseUrl}/api/artists/artist-sora-drift`);
      const data = await res.json();
      return (
        res.status === 200 &&
        data.data.id === '10000000-0000-4000-8000-000000000001' &&
        data.data.slug === 'artist-sora-drift' &&
        data.data.albums.length > 0
      );
    });

    await assert('GET /api/wishlist returns seeded demo wishlist', async () => {
      const res = await fetch(`${baseUrl}/api/wishlist`);
      const data = await res.json();
      return res.status === 200 && data.count > 0;
    });

    await assert('POST /api/wishlist toggles save status for demo user', async () => {
      const testAlbum = 'album-glass-houses';
      const res1 = await fetch(`${baseUrl}/api/wishlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ albumId: testAlbum }),
      });
      const d1 = await res1.json();

      const statusRes = await fetch(`${baseUrl}/api/wishlist/${testAlbum}/status`);
      const statusData = await statusRes.json();

      const res2 = await fetch(`${baseUrl}/api/wishlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ albumId: testAlbum }),
      });
      const d2 = await res2.json();

      return (
        d1.isWishlisted === true &&
        statusData.isWishlisted === true &&
        d2.isWishlisted === false
      );
    });

    await assert('GET /api/collection returns demo collection items', async () => {
      const res = await fetch(`${baseUrl}/api/collection`);
      const data = await res.json();
      return res.status === 200 && data.count >= 1;
    });

    await assert('POST /api/collection performs simulated purchase for demo user', async () => {
      const res = await fetch(`${baseUrl}/api/collection`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          albumId: 'album-modular-sunsets',
          format: 'vinyl',
          buyerEmail: 'supporter@needle.fm',
        }),
      });
      const data = await res.json();
      return (
        res.status === 201 &&
        data.isSimulatedPurchase === true &&
        data.data.albumId === '20000000-0000-4000-8000-000000000005' &&
        data.data.format === 'vinyl'
      );
    });

    await assert('POST /api/discover ranks by mood and avoids excluded UUIDs', async () => {
      const excludedUuid = '20000000-0000-4000-8000-000000000001';
      const res = await fetch(`${baseUrl}/api/discover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mood: 'Dreamy',
          genre: 'Ambient',
          excludedAlbumIds: [excludedUuid],
        }),
      });
      const data = await res.json();
      return (
        res.status === 200 &&
        data.count > 0 &&
        data.primaryRecommendation !== null &&
        data.primaryRecommendation.album.id !== excludedUuid &&
        typeof data.primaryRecommendation.explanation === 'string' &&
        data.primaryRecommendation.highlights.length > 0
      );
    });

    await assert('GET /api/discover/fair returns 5 algorithmic sections with emerging artist balancing', async () => {
      const res = await fetch(`${baseUrl}/api/discover/fair`);
      const data = await res.json();
      const s = data?.sections;
      return (
        res.status === 200 &&
        data.success === true &&
        Boolean(s?.forYou?.albums?.length > 0) &&
        Boolean(s?.becauseYouListenTo?.albums?.length > 0) &&
        Boolean(s?.emergingArtists?.albums?.length > 0) &&
        Boolean(s?.exploreBeyond?.albums?.length > 0) &&
        Boolean(s?.recentlyAdded?.albums?.length > 0) &&
        typeof s.forYou.albums[0].explanation === 'string' &&
        typeof s.emergingArtists.albums[0].isEmerging === 'boolean'
      );
    });

    await assert('POST /api/voice/narrate returns narration payload', async () => {
      const res = await fetch(`${baseUrl}/api/voice/narrate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          albumId: 'album-resonance-in-grey',
          mood: 'Dreamy',
        }),
      });
      const data = await res.json();
      return (
        res.status === 200 &&
        data.success === true &&
        data.data.narrationText.length > 20 &&
        data.data.durationEstimateSeconds > 0
      );
    });

    await assert('POST /api/workflow/discover executes multi-stage pipeline', async () => {
      const res = await fetch(`${baseUrl}/api/workflow/discover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mood: 'Atmospheric',
          genre: 'Ambient',
        }),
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

    // =========================================================================
    // Journey 1: Listener (Auth, Search, Genre Browse, Album Detail, History, Wishlist)
    // =========================================================================
    const listenerId = 'listener-one';
    let listenerUsername = '';

    await assert('Journey 1.1: GET /api/auth/me authenticates listener-one via test-token', async () => {
      const res = await fetch(`${baseUrl}/api/auth/me`, {
        headers: authHeaders(listenerId),
      });
      const data = await res.json();
      listenerUsername = data.profile?.username || '';
      return (
        res.status === 200 &&
        data.success === true &&
        data.user?.id === listenerId &&
        Boolean(listenerUsername)
      );
    });

    await assert('Journey 1.2: GET /api/albums?query=Sora&sort=newest&limit=10 returns matching releases', async () => {
      const res = await fetch(`${baseUrl}/api/albums?query=Sora&sort=newest&limit=10`, {
        headers: authHeaders(listenerId),
      });
      const data = await res.json();
      return (
        res.status === 200 &&
        data.albums.length >= 1 &&
        data.albums.length <= 10 &&
        data.albums.some((a: any) => a.artistName.includes('Sora'))
      );
    });

    await assert('Journey 1.3: GET /api/genres/ambient returns Ambient genre and albums', async () => {
      const res = await fetch(`${baseUrl}/api/genres/ambient`, {
        headers: authHeaders(listenerId),
      });
      const data = await res.json();
      return (
        res.status === 200 &&
        data.genre?.slug === 'ambient' &&
        Array.isArray(data.albums) &&
        data.albums.length > 0
      );
    });

    await assert('Journey 1.4: GET /api/albums/album-resonance-in-grey returns full album detail', async () => {
      const res = await fetch(`${baseUrl}/api/albums/album-resonance-in-grey`, {
        headers: authHeaders(listenerId),
      });
      const data = await res.json();
      return (
        res.status === 200 &&
        data.album?.slug === 'album-resonance-in-grey' &&
        Array.isArray(data.album?.tracks) &&
        data.album.tracks.length > 0
      );
    });

    await assert('Journey 1.5: POST /api/social/history records listener play history', async () => {
      const res = await fetch(`${baseUrl}/api/social/history`, {
        method: 'POST',
        headers: authHeaders(listenerId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          albumId: 'album-resonance-in-grey',
          trackId: '30000000-0000-4000-8000-000000000001',
        }),
      });
      const data = await res.json();

      const histRes = await fetch(`${baseUrl}/api/social/history`, {
        headers: authHeaders(listenerId),
      });
      const histData = await histRes.json();

      return (
        res.status === 201 &&
        data.recorded === true &&
        histRes.status === 200 &&
        histData.history.some(
          (entry: any) => entry.albumId === '20000000-0000-4000-8000-000000000001'
        )
      );
    });

    await assert('Journey 1.6: POST /api/wishlist adds without duplicates on action="add" and persists in GET /api/wishlist', async () => {
      const res1 = await fetch(`${baseUrl}/api/wishlist`, {
        method: 'POST',
        headers: authHeaders(listenerId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ albumId: 'album-resonance-in-grey', action: 'add' }),
      });
      const d1 = await res1.json();

      const res2 = await fetch(`${baseUrl}/api/wishlist`, {
        method: 'POST',
        headers: authHeaders(listenerId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ albumId: 'album-resonance-in-grey', action: 'add' }),
      });
      const d2 = await res2.json();

      const getRes = await fetch(`${baseUrl}/api/wishlist`, {
        headers: authHeaders(listenerId),
      });
      const getData = await getRes.json();

      return (
        res1.status === 200 &&
        res2.status === 200 &&
        d1.isWishlisted === true &&
        d2.isWishlisted === true &&
        d2.totalWishlistCount === 1 &&
        getRes.status === 200 &&
        getData.count === 1 &&
        getData.wishlist[0].albumId === '20000000-0000-4000-8000-000000000001'
      );
    });

    // =========================================================================
    // Journey 2: Artist Studio (Activate -> Upload -> Create Album -> Tracks -> Reorder -> Overview -> Public)
    // =========================================================================
    const artistUserId = 'artist-one';
    let createdArtistId = '';
    let uploadedCoverUrl = '';
    let createdAlbumId = '';
    let track1Id = '';
    let track2Id = '';

    await assert('Journey 2.1: POST /api/profiles/activate-artist activates artist profile', async () => {
      const res = await fetch(`${baseUrl}/api/profiles/activate-artist`, {
        method: 'POST',
        headers: authHeaders(artistUserId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          name: 'Studio Horizon',
          bio: 'Independent tape & synth project',
          location: 'Berlin, Germany',
          genres: ['Ambient', 'Electronic'],
        }),
      });
      const data = await res.json();
      createdArtistId = data.artist?.id || '';
      return (
        res.status === 201 &&
        data.profile?.isArtist === true &&
        data.artist?.ownerId === artistUserId &&
        Boolean(createdArtistId)
      );
    });

    await assert('Journey 2.2: POST /api/uploads/image accepts multipart PNG buffer', async () => {
      const pngBuffer = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
        0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
        0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
        0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
        0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41,
        0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
        0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00,
        0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
        0x42, 0x60, 0x82,
      ]);
      const form = new FormData();
      form.append('file', new Blob([pngBuffer], { type: 'image/png' }), 'cover.png');

      const res = await fetch(`${baseUrl}/api/uploads/image`, {
        method: 'POST',
        headers: authHeaders(artistUserId),
        body: form,
      });
      const data = await res.json();
      uploadedCoverUrl = data.url || '';
      return (
        res.status === 200 &&
        data.success === true &&
        data.mimeType === 'image/png' &&
        uploadedCoverUrl.startsWith('data:image/png;base64,')
      );
    });

    await assert('Journey 2.3: POST /api/dashboard/albums creates album for activated artist', async () => {
      const res = await fetch(`${baseUrl}/api/dashboard/albums`, {
        method: 'POST',
        headers: authHeaders(artistUserId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          title: 'Neon Tape Echoes',
          genre: 'Ambient',
          price: 10,
          coverUrl: uploadedCoverUrl,
          moods: ['Atmospheric'],
          description: 'Recorded on a 4-track cassette deck.',
        }),
      });
      const data = await res.json();
      createdAlbumId = data.album?.id || '';
      return (
        res.status === 201 &&
        data.album?.title === 'Neon Tape Echoes' &&
        data.album?.artistId === createdArtistId &&
        Boolean(createdAlbumId)
      );
    });

    await assert('Journey 2.4: POST /api/dashboard/albums/:id/tracks adds two tracks', async () => {
      const r1 = await fetch(`${baseUrl}/api/dashboard/albums/${createdAlbumId}/tracks`, {
        method: 'POST',
        headers: authHeaders(artistUserId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ title: 'First Light', duration: 210 }),
      });
      const d1 = await r1.json();
      track1Id = d1.track?.id || '';

      const r2 = await fetch(`${baseUrl}/api/dashboard/albums/${createdAlbumId}/tracks`, {
        method: 'POST',
        headers: authHeaders(artistUserId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ title: 'Midnight Loop', duration: 245 }),
      });
      const d2 = await r2.json();
      track2Id = d2.track?.id || '';

      return (
        r1.status === 201 &&
        r2.status === 201 &&
        Boolean(track1Id) &&
        Boolean(track2Id) &&
        d1.track.trackNumber === 1 &&
        d2.track.trackNumber === 2
      );
    });

    await assert('Journey 2.5: PUT /api/dashboard/albums/:id/tracks/:trackId updates track metadata', async () => {
      const res = await fetch(
        `${baseUrl}/api/dashboard/albums/${createdAlbumId}/tracks/${track1Id}`,
        {
          method: 'PUT',
          headers: authHeaders(artistUserId, { 'Content-Type': 'application/json' }),
          body: JSON.stringify({ title: 'First Light (Extended)', duration: 225 }),
        }
      );
      const data = await res.json();
      return (
        res.status === 200 &&
        data.track?.title === 'First Light (Extended)' &&
        data.track?.duration === 225
      );
    });

    await assert('Journey 2.6: PUT /api/dashboard/albums/:id/tracks/reorder reorders tracklist', async () => {
      const res = await fetch(
        `${baseUrl}/api/dashboard/albums/${createdAlbumId}/tracks/reorder`,
        {
          method: 'PUT',
          headers: authHeaders(artistUserId, { 'Content-Type': 'application/json' }),
          body: JSON.stringify({ trackIds: [track2Id, track1Id] }),
        }
      );
      const data = await res.json();
      return (
        res.status === 200 &&
        Array.isArray(data.tracks) &&
        data.tracks.length === 2 &&
        data.tracks[0].id === track2Id &&
        data.tracks[0].trackNumber === 1 &&
        data.tracks[1].id === track1Id &&
        data.tracks[1].trackNumber === 2
      );
    });

    await assert('Journey 2.7: GET /api/dashboard/overview reflects studio albums and analytics', async () => {
      const res = await fetch(`${baseUrl}/api/dashboard/overview`, {
        headers: authHeaders(artistUserId),
      });
      const data = await res.json();
      return (
        res.status === 200 &&
        data.artist?.id === createdArtistId &&
        data.albums.some((a: any) => a.id === createdAlbumId) &&
        data.analytics?.totalAlbums === 1 &&
        data.analytics?.totalTracks === 2
      );
    });

    await assert('Journey 2.8: Public GET /api/albums/:id and GET /api/artists/:id expose created release', async () => {
      const albumRes = await fetch(`${baseUrl}/api/albums/${createdAlbumId}`);
      const albumData = await albumRes.json();

      const artistRes = await fetch(`${baseUrl}/api/artists/${createdArtistId}`);
      const artistData = await artistRes.json();

      return (
        albumRes.status === 200 &&
        albumData.album?.id === createdAlbumId &&
        albumData.album?.tracks?.[0]?.id === track2Id &&
        artistRes.status === 200 &&
        artistData.artist?.id === createdArtistId &&
        artistData.albums?.some((a: any) => a.id === createdAlbumId)
      );
    });

    // =========================================================================
    // Journey 3: Cart & Simulated Checkout
    // =========================================================================
    let vinylCartItemId = '';
    let listenerOrderId = '';

    await assert('Journey 3.1: POST /api/cart adds items for listener-one', async () => {
      const resVinyl = await fetch(`${baseUrl}/api/cart`, {
        method: 'POST',
        headers: authHeaders(listenerId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          albumId: 'album-resonance-in-grey',
          format: 'vinyl',
          quantity: 1,
        }),
      });
      const dVinyl = await resVinyl.json();
      vinylCartItemId = dVinyl.items?.[0]?.id || '';

      const resDigital = await fetch(`${baseUrl}/api/cart`, {
        method: 'POST',
        headers: authHeaders(listenerId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          albumId: 'album-blue-velvet-nocturne',
          format: 'digital',
          quantity: 1,
        }),
      });
      const dDigital = await resDigital.json();

      return (
        resVinyl.status === 201 &&
        Boolean(vinylCartItemId) &&
        resDigital.status === 201 &&
        dDigital.items.length === 2
      );
    });

    await assert('Journey 3.2: PUT /api/cart/:itemId updates cart item quantity', async () => {
      const res = await fetch(`${baseUrl}/api/cart/${vinylCartItemId}`, {
        method: 'PUT',
        headers: authHeaders(listenerId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ quantity: 2 }),
      });
      const data = await res.json();
      const updatedItem = data.items?.find((i: any) => i.id === vinylCartItemId);
      return res.status === 200 && updatedItem?.quantity === 2 && data.itemCount === 3;
    });

    await assert('Journey 3.3: POST /api/orders/checkout rejects real payment fields (cardNumber) with HTTP 400', async () => {
      const res = await fetch(`${baseUrl}/api/orders/checkout`, {
        method: 'POST',
        headers: authHeaders(listenerId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          buyerEmail: 'listener@needle.fm',
          cardNumber: '4242424242424242',
        }),
      });
      const data = await res.json();
      return res.status === 400 && data.success === false;
    });

    await assert('Journey 3.4: POST /api/orders/checkout completes simulated checkout', async () => {
      const res = await fetch(`${baseUrl}/api/orders/checkout`, {
        method: 'POST',
        headers: authHeaders(listenerId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          buyerEmail: 'listener@needle.fm',
          tipAmount: 3,
        }),
      });
      const data = await res.json();
      listenerOrderId = data.order?.id || '';
      return (
        res.status === 201 &&
        data.isSimulated === true &&
        data.order?.isSimulated === true &&
        data.order?.status === 'simulated_completed' &&
        Boolean(listenerOrderId)
      );
    });

    await assert('Journey 3.5: Duplicate digital checkout returns HTTP 409', async () => {
      const res = await fetch(`${baseUrl}/api/orders/checkout`, {
        method: 'POST',
        headers: authHeaders(listenerId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          buyerEmail: 'listener@needle.fm',
          items: [{ albumId: 'album-blue-velvet-nocturne', format: 'digital' }],
        }),
      });
      const data = await res.json();
      return res.status === 409 && data.success === false;
    });

    await assert('Journey 3.6: GET /api/orders and GET /api/collection reflect completed checkout', async () => {
      const ordersRes = await fetch(`${baseUrl}/api/orders`, {
        headers: authHeaders(listenerId),
      });
      const ordersData = await ordersRes.json();

      const collRes = await fetch(`${baseUrl}/api/collection`, {
        headers: authHeaders(listenerId),
      });
      const collData = await collRes.json();

      return (
        ordersRes.status === 200 &&
        ordersData.orders.some((o: any) => o.id === listenerOrderId) &&
        collRes.status === 200 &&
        collData.collection.some(
          (c: any) => c.albumId === '20000000-0000-4000-8000-000000000001'
        ) &&
        collData.collection.some((c: any) => c.album?.slug === 'album-blue-velvet-nocturne')
      );
    });

    // =========================================================================
    // Journey 4: Social & Public Profile
    // =========================================================================
    let listenerCommentId = '';

    await assert('Journey 4.1: POST /api/social/follow/:artistId follows artist', async () => {
      const res = await fetch(`${baseUrl}/api/social/follow/artist-sora-drift`, {
        method: 'POST',
        headers: authHeaders(listenerId),
      });
      const data = await res.json();
      return res.status === 200 && data.isFollowing === true && data.followerCount > 0;
    });

    await assert('Journey 4.2: POST /api/social/like/:albumId likes album', async () => {
      const res = await fetch(`${baseUrl}/api/social/like/album-resonance-in-grey`, {
        method: 'POST',
        headers: authHeaders(listenerId),
      });
      const data = await res.json();
      return res.status === 200 && data.isLiked === true && data.likeCount >= 1;
    });

    await assert('Journey 4.3: POST /api/social/comments/:albumId posts review comment', async () => {
      const res = await fetch(`${baseUrl}/api/social/comments/album-resonance-in-grey`, {
        method: 'POST',
        headers: authHeaders(listenerId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          content: 'Analog tape warmth shines through every track.',
          rating: 5,
        }),
      });
      const data = await res.json();
      listenerCommentId = data.comment?.id || '';
      return (
        res.status === 201 &&
        Boolean(listenerCommentId) &&
        data.comment?.rating === 5
      );
    });

    await assert('Journey 4.4: PUT /api/profiles/me (publicCollection: true) exposes collection on GET /api/profiles/:username', async () => {
      const updateRes = await fetch(`${baseUrl}/api/profiles/me`, {
        method: 'PUT',
        headers: authHeaders(listenerId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          publicCollection: true,
          bio: 'Late-night vinyl collector',
        }),
      });
      const updateData = await updateRes.json();
      listenerUsername = updateData.profile?.username || listenerUsername;

      const publicRes = await fetch(`${baseUrl}/api/profiles/${listenerUsername}`);
      const publicData = await publicRes.json();

      return (
        updateRes.status === 200 &&
        updateData.profile?.publicCollection === true &&
        publicRes.status === 200 &&
        publicData.collectionPrivate === false &&
        Array.isArray(publicData.collection) &&
        publicData.collection.length >= 2
      );
    });

    // =========================================================================
    // Journey 5: Cross-User Permissions & Auth Enforcement
    // =========================================================================
    const intruderId = 'intruder-user';

    await assert('Journey 5.1: Unauthenticated protected routes return HTTP 401', async () => {
      const checks = await Promise.all([
        fetch(`${baseUrl}/api/cart`),
        fetch(`${baseUrl}/api/orders`),
        fetch(`${baseUrl}/api/dashboard/overview`),
        fetch(`${baseUrl}/api/profiles/activate-artist`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'Unauthorized Artist' }),
        }),
      ]);
      return checks.every((res) => res.status === 401);
    });

    await assert('Journey 5.2: Intruder cannot view listener-one order (GET /api/orders/:id -> 403)', async () => {
      const res = await fetch(`${baseUrl}/api/orders/${listenerOrderId}`, {
        headers: authHeaders(intruderId),
      });
      return res.status === 403;
    });

    await assert('Journey 5.3: Intruder cannot update or delete artist-one album (403/404)', async () => {
      // Activate intruder as their own artist so album-ownership check is also exercised directly
      await fetch(`${baseUrl}/api/profiles/activate-artist`, {
        method: 'POST',
        headers: authHeaders(intruderId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ name: 'Intruder Studio' }),
      });

      const putRes = await fetch(`${baseUrl}/api/dashboard/albums/${createdAlbumId}`, {
        method: 'PUT',
        headers: authHeaders(intruderId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ title: 'Hijacked Title' }),
      });

      const delRes = await fetch(`${baseUrl}/api/dashboard/albums/${createdAlbumId}`, {
        method: 'DELETE',
        headers: authHeaders(intruderId),
      });

      return (
        (putRes.status === 403 || putRes.status === 404) &&
        (delRes.status === 403 || delRes.status === 404)
      );
    });

    await assert('Journey 5.4: Intruder cannot delete listener-one comment (DELETE -> 403)', async () => {
      const res = await fetch(
        `${baseUrl}/api/social/comments/album-resonance-in-grey/${listenerCommentId}`,
        {
          method: 'DELETE',
          headers: authHeaders(intruderId),
        }
      );
      return res.status === 403;
    });

    await assert('Journey 5.5: Private collection hides collection from intruder-user', async () => {
      const hideRes = await fetch(`${baseUrl}/api/profiles/me`, {
        method: 'PUT',
        headers: authHeaders(listenerId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ publicCollection: false }),
      });

      const viewRes = await fetch(`${baseUrl}/api/profiles/${listenerUsername}`, {
        headers: authHeaders(intruderId),
      });
      const viewData = await viewRes.json();

      return (
        hideRes.status === 200 &&
        viewRes.status === 200 &&
        viewData.collectionPrivate === true &&
        viewData.collection === undefined
      );
    });

    // =========================================================================
    // Journey 6: Artist Applications & Admin Review Workflow
    // =========================================================================
    const applicantId = 'applicant-user';
    const adminId = 'admin-super';
    let applicationId = '';

    await assert('Journey 6.1: Listener submits artist application (POST /api/applications)', async () => {
      const res = await fetch(`${baseUrl}/api/applications`, {
        method: 'POST',
        headers: authHeaders(applicantId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          artistName: 'The North Echo',
          artistType: 'band',
          bio: 'Post-rock trio from Iceland crafting expansive ambient guitars.',
          location: 'Reykjavik',
          genres: ['Ambient', 'Post-Rock'],
          website: 'https://thenorthecho.is',
          contactEmail: 'contact@thenorthecho.is',
          reasonForJoining: 'Want to sell direct-to-fan vinyl and digital albums.',
        }),
      });
      const data = await res.json();
      applicationId = data.data?.id;

      return (
        res.status === 201 &&
        data.success === true &&
        data.data?.status === 'submitted' &&
        Boolean(applicationId)
      );
    });

    await assert('Journey 6.2: Applicant checks status (GET /api/applications/me)', async () => {
      const res = await fetch(`${baseUrl}/api/applications/me`, {
        headers: authHeaders(applicantId),
      });
      const data = await res.json();
      return (
        res.status === 200 &&
        data.success === true &&
        data.data?.id === applicationId &&
        data.data?.status === 'submitted'
      );
    });

    await assert('Journey 6.3: Non-admin cannot access admin panel (GET /api/admin/stats -> 403)', async () => {
      const res = await fetch(`${baseUrl}/api/admin/stats`, {
        headers: authHeaders(applicantId),
      });
      return res.status === 403;
    });

    await assert('Journey 6.4: Admin views applications and platform stats', async () => {
      const appsRes = await fetch(`${baseUrl}/api/applications`, {
        headers: authHeaders(adminId),
      });
      const appsData = await appsRes.json();

      const statsRes = await fetch(`${baseUrl}/api/admin/stats`, {
        headers: authHeaders(adminId),
      });
      const statsData = await statsRes.json();

      return (
        appsRes.status === 200 &&
        appsData.success === true &&
        Array.isArray(appsData.data) &&
        statsRes.status === 200 &&
        statsData.success === true &&
        statsData.data?.totalUsers !== undefined
      );
    });

    await assert('Journey 6.5: Admin approves application (PUT /api/applications/:id)', async () => {
      const res = await fetch(`${baseUrl}/api/applications/${applicationId}`, {
        method: 'PUT',
        headers: authHeaders(adminId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          action: 'approve',
          reviewNote: 'Welcome to Needle! Your music aligns well with our curated marketplace.',
        }),
      });
      const data = await res.json();

      const auditRes = await fetch(`${baseUrl}/api/admin/audit-logs`, {
        headers: authHeaders(adminId),
      });
      const auditData = await auditRes.json();

      return (
        res.status === 200 &&
        data.success === true &&
        data.data?.status === 'approved' &&
        auditRes.status === 200 &&
        Array.isArray(auditData.data)
      );
    });

    await assert('Journey 6.6: Approved applicant activates artist profile (POST /api/profiles/activate-artist)', async () => {
      const res = await fetch(`${baseUrl}/api/profiles/activate-artist`, {
        method: 'POST',
        headers: authHeaders(applicantId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          name: 'The Echo Collective',
          bio: 'Approved indie rock quartet',
          location: 'Austin, TX',
          genres: ['Indie Rock'],
        }),
      });
      const data = await res.json();
      return (
        (res.status === 200 || res.status === 201) &&
        data.success === true &&
        data.profile?.isArtist === true &&
        Boolean(data.artist?.id)
      );
    });

    // =========================================================================
    // Journey 7: Product Management (Merchandise, Variants, Inventory)
    // =========================================================================
    const approvedArtistId = 'artist-approved-seller';
    let createdProductId = '';
    let createdVariantId = '';

    await assert('Journey 7.1: Approved artist creates merchandise product (POST /api/products)', async () => {
      const res = await fetch(`${baseUrl}/api/products`, {
        method: 'POST',
        headers: authHeaders(approvedArtistId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          title: 'Resonance Tour Heavyweight T-Shirt',
          productType: 'tshirt',
          price: 32.0,
          description: '100% organic cotton vintage wash tour shirt.',
          genre: 'Ambient',
          shippingRequired: true,
          visibility: 'public',
        }),
      });
      const data = await res.json();
      createdProductId = data.data?.id;

      return (
        res.status === 201 &&
        data.success === true &&
        data.data?.title === 'Resonance Tour Heavyweight T-Shirt' &&
        Boolean(createdProductId)
      );
    });

    await assert('Journey 7.2: Artist adds product variant with inventory (POST /api/products/:id/variants)', async () => {
      const res = await fetch(`${baseUrl}/api/products/${createdProductId}/variants`, {
        method: 'POST',
        headers: authHeaders(approvedArtistId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          title: 'Size Large / Charcoal',
          size: 'L',
          color: 'Charcoal',
          sku: 'RTH-TS-L',
          stockQuantity: 45,
        }),
      });
      const data = await res.json();
      createdVariantId = data.data?.id;

      return (
        res.status === 201 &&
        data.success === true &&
        data.data?.sku === 'RTH-TS-L' &&
        data.data?.inventory?.quantityAvailable === 45
      );
    });

    await assert('Journey 7.3: Public listener views product with variants (GET /api/products/:id)', async () => {
      const res = await fetch(`${baseUrl}/api/products/${createdProductId}`);
      const data = await res.json();

      return (
        res.status === 200 &&
        data.success === true &&
        data.data?.id === createdProductId &&
        Array.isArray(data.data?.variants) &&
        data.data.variants.length >= 1
      );
    });

    // =========================================================================
    // Journey 8: Community, Social & Engagement Features
    // =========================================================================
    let playlistId = '';
    let privateStreamToken = '';
    let downloadCodeStr = '';

    await assert('Journey 8.1: Listener creates playlist and adds track', async () => {
      const createRes = await fetch(`${baseUrl}/api/playlists`, {
        method: 'POST',
        headers: authHeaders(listenerId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          title: 'Late Night Focus',
          description: 'Deep ambient and instrumental tracks for midnight sessions.',
          isPublic: true,
        }),
      });
      const createData = await createRes.json();
      playlistId = createData.data?.id;

      const addTrackRes = await fetch(`${baseUrl}/api/playlists/${playlistId}/tracks`, {
        method: 'POST',
        headers: authHeaders(listenerId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          trackId: 'track-resonance-01',
          albumId: 'album-resonance-in-grey',
        }),
      });
      const addTrackData = await addTrackRes.json();

      const getRes = await fetch(`${baseUrl}/api/playlists/${playlistId}`);
      const getData = await getRes.json();

      return (
        createRes.status === 201 &&
        addTrackRes.status === 201 &&
        getRes.status === 200 &&
        getData.data?.tracks?.length === 1
      );
    });

    await assert('Journey 8.2: Album reviews (POST /api/social/albums/:id/reviews & GET)', async () => {
      const postRes = await fetch(`${baseUrl}/api/social/albums/album-resonance-in-grey/reviews`, {
        method: 'POST',
        headers: authHeaders(listenerId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          rating: 5,
          title: 'A masterpiece of subtle textures',
          body: 'The tape saturation and ocean field recordings create an unreal listening space.',
        }),
      });
      const postData = await postRes.json();

      const getRes = await fetch(`${baseUrl}/api/social/albums/album-resonance-in-grey/reviews`);
      const getData = await getRes.json();

      return (
        postRes.status === 201 &&
        postData.success === true &&
        postData.data?.rating === 5 &&
        getRes.status === 200 &&
        Array.isArray(getData.data) &&
        getData.data.length >= 1
      );
    });

    await assert('Journey 8.3: Artist download codes generation and listener redemption', async () => {
      const codeRes = await fetch(`${baseUrl}/api/engagement/download-codes`, {
        method: 'POST',
        headers: authHeaders(approvedArtistId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          albumId: 'album-resonance-in-grey',
          batchName: 'Press Review Batch',
          code: 'PRESS-DEMO-2026',
        }),
      });
      const codeData = await codeRes.json();
      downloadCodeStr = codeData.data?.code;

      const redeemRes = await fetch(`${baseUrl}/api/engagement/download-codes/redeem`, {
        method: 'POST',
        headers: authHeaders('press-reviewer-01', { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ code: downloadCodeStr }),
      });
      const redeemData = await redeemRes.json();

      return (
        codeRes.status === 201 &&
        redeemRes.status === 200 &&
        redeemData.success === true
      );
    });

    await assert('Journey 8.4: Private stream links create & resolve', async () => {
      const streamRes = await fetch(`${baseUrl}/api/engagement/private-streams`, {
        method: 'POST',
        headers: authHeaders(approvedArtistId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          albumId: 'album-resonance-in-grey',
          label: 'Exclusive Radio Premier',
          maxPlays: 10,
        }),
      });
      const streamData = await streamRes.json();
      privateStreamToken = streamData.data?.token;

      const resolveRes = await fetch(`${baseUrl}/api/engagement/private-streams/${privateStreamToken}`);
      const resolveData = await resolveRes.json();

      return (
        streamRes.status === 201 &&
        Boolean(privateStreamToken) &&
        resolveRes.status === 200 &&
        resolveData.success === true
      );
    });

    await assert('Journey 8.5: Listening party creation and join', async () => {
      const partyRes = await fetch(`${baseUrl}/api/engagement/parties`, {
        method: 'POST',
        headers: authHeaders(approvedArtistId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          albumId: 'album-resonance-in-grey',
          title: 'Album Release Listening Session',
          description: 'Join the artist live for playback and discussion.',
          scheduledStartAt: new Date(Date.now() + 3600000).toISOString(),
        }),
      });
      const partyData = await partyRes.json();
      const partyId = partyData.data?.id;

      const joinRes = await fetch(`${baseUrl}/api/engagement/parties/${partyId}/join`, {
        method: 'POST',
        headers: authHeaders(listenerId),
      });

      return (
        partyRes.status === 201 &&
        joinRes.status === 200
      );
    });

    await assert('Journey 8.6: Simulated artist subscriptions tier creation and subscribe', async () => {
      const tierRes = await fetch(`${baseUrl}/api/engagement/tiers`, {
        method: 'POST',
        headers: authHeaders(approvedArtistId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          name: 'Inner Circle Club',
          priceMonthly: 8.0,
          description: 'Direct artist access, monthly unreleased demos, cassette club discount.',
          perks: ['Exclusive monthly stems', 'Direct Q&A access', '15% merch discount'],
        }),
      });
      const tierData = await tierRes.json();
      const tierId = tierData.data?.id;

      const subRes = await fetch(`${baseUrl}/api/engagement/subscriptions`, {
        method: 'POST',
        headers: authHeaders(listenerId, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ tierId }),
      });
      const subData = await subRes.json();

      return (
        tierRes.status === 201 &&
        subRes.status === 201 &&
        subData.isSimulated === true
      );
    });
  } finally {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  }

  console.log(`\nTests finished: ${passed} passed, ${failed} failed.`);
  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch((err) => {
  console.error('Fatal test runner error:', err);
  if (server) {
    server.close(() => process.exit(1));
  } else {
    process.exit(1);
  }
});
