import http from 'http';
import { createApp } from '../server/src/app';
import { Album, CollectionItem } from '../server/src/types';

interface TestStepResult {
  step: string;
  name: string;
  passed: boolean;
  details: string;
  data?: any;
}

export async function runCoreLoopVerification(): Promise<{
  passed: boolean;
  results: TestStepResult[];
}> {
  const app = createApp();
  const server = http.createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const port = (server.address() as any).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const results: TestStepResult[] = [];
  let allPassed = true;

  try {
    // ---------------------------------------------------------
    // STEP 1: DISCOVER
    // ---------------------------------------------------------
    // 1.1 Discover Hero & Catalogue
    const resAlbums = await fetch(`${baseUrl}/api/albums`);
    const dataAlbums = await resAlbums.json();
    const step1_1Passed =
      resAlbums.ok &&
      Array.isArray(dataAlbums.data) &&
      dataAlbums.data.length >= 16;
    results.push({
      step: 'Step 1: Discover',
      name: 'Catalogue Retrieval',
      passed: step1_1Passed,
      details: step1_1Passed
        ? `Successfully discovered ${dataAlbums.data.length} albums in initial catalogue`
        : 'Failed to retrieve catalogue',
      data: { count: dataAlbums.data?.length }
    });
    if (!step1_1Passed) allPassed = false;

    // 1.2 Discover with Genre Filtering
    const resGenre = await fetch(`${baseUrl}/api/albums?genre=Ambient`);
    const dataGenre = await resGenre.json();
    const step1_2Passed =
      resGenre.ok &&
      dataGenre.data.length > 0 &&
      dataGenre.data.every(
        (a: Album) =>
          a.genre === 'Ambient' || a.secondaryGenres?.includes('Ambient')
      );
    results.push({
      step: 'Step 1: Discover',
      name: 'Genre Filter (Ambient)',
      passed: step1_2Passed,
      details: step1_2Passed
        ? `Found ${dataGenre.data.length} albums matching genre 'Ambient'`
        : 'Genre filter failed',
      data: { count: dataGenre.data?.length }
    });
    if (!step1_2Passed) allPassed = false;

    // 1.3 Discover with Mood Filtering
    const resMood = await fetch(`${baseUrl}/api/albums?mood=Dreamy`);
    const dataMood = await resMood.json();
    const step1_3Passed =
      resMood.ok &&
      dataMood.data.length > 0 &&
      dataMood.data.every((a: Album) => a.moods.includes('Dreamy'));
    results.push({
      step: 'Step 1: Discover',
      name: 'Mood Filter (Dreamy)',
      passed: step1_3Passed,
      details: step1_3Passed
        ? `Found ${dataMood.data.length} albums matching mood 'Dreamy'`
        : 'Mood filter failed',
      data: { count: dataMood.data?.length }
    });
    if (!step1_3Passed) allPassed = false;

    // ---------------------------------------------------------
    // STEP 2: EXPLORE
    // ---------------------------------------------------------
    const targetAlbumId = dataAlbums.data[0].id;
    const resDetail = await fetch(`${baseUrl}/api/albums/${targetAlbumId}`);
    const dataDetail = await resDetail.json();
    const album: Album = dataDetail.data;

    const step2Passed =
      resDetail.ok &&
      album &&
      album.id === targetAlbumId &&
      Array.isArray(album.tracks) &&
      album.tracks.length > 0 &&
      album.artistName &&
      album.description &&
      album.price > 0;

    results.push({
      step: 'Step 2: Explore',
      name: 'Album Detail Inspection',
      passed: step2Passed,
      details: step2Passed
        ? `Inspected "${album.title}" by ${album.artistName}: ${album.tracks.length} tracks, price: $${album.price}`
        : 'Album detail retrieval failed',
      data: { title: album?.title, trackCount: album?.tracks?.length, price: album?.price }
    });
    if (!step2Passed) allPassed = false;

    // ---------------------------------------------------------
    // STEP 3: LISTEN
    // ---------------------------------------------------------
    const track = album.tracks[0];
    const hasAudio =
      track &&
      ((track.audioUrl && track.audioUrl.startsWith('http')) ||
        (track.previewUrl && track.previewUrl.startsWith('http')));

    const step3Passed = Boolean(hasAudio && track.duration > 0);
    results.push({
      step: 'Step 3: Listen',
      name: 'Global Audio Playback Capability',
      passed: step3Passed,
      details: step3Passed
        ? `Track "${track.title}" has valid audio preview stream (${track.duration}s): ${track.audioUrl || track.previewUrl}`
        : 'Track audio preview URL missing or invalid',
      data: { trackTitle: track?.title, duration: track?.duration, url: track?.audioUrl || track?.previewUrl }
    });
    if (!step3Passed) allPassed = false;

    // ---------------------------------------------------------
    // STEP 4: SAVE (WISHLIST)
    // ---------------------------------------------------------
    // Check initial wishlist
    const resWishlistInitial = await fetch(`${baseUrl}/api/wishlist`);
    const dataWishlistInitial = await resWishlistInitial.json();

    // Toggle save on target album
    const resToggleSave = await fetch(`${baseUrl}/api/wishlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ albumId: targetAlbumId })
    });
    const dataToggle = await resToggleSave.json();

    // Verify it is saved / removed according to returned status
    const resWishlistAfter = await fetch(`${baseUrl}/api/wishlist`);
    const dataWishlistAfter = await resWishlistAfter.json();
    const isNowSaved = dataWishlistAfter.data.some((item: any) => item.albumId === targetAlbumId);

    const step4Passed = resToggleSave.ok && (dataToggle.isWishlisted === isNowSaved);
    results.push({
      step: 'Step 4: Save',
      name: 'Wishlist Toggle & Sync',
      passed: step4Passed,
      details: step4Passed
        ? `Successfully toggled saved state for album "${album.title}" (isWishlisted = ${dataToggle.isWishlisted})`
        : 'Wishlist toggle failed',
      data: { isWishlisted: dataToggle.isWishlisted }
    });
    if (!step4Passed) allPassed = false;

    // ---------------------------------------------------------
    // STEP 5: PURCHASE (SIMULATED CHECKOUT & COLLECTION)
    // ---------------------------------------------------------
    const purchasePayload = {
      albumId: targetAlbumId,
      format: 'vinyl',
      pricePaid: album.vinylPrice || 26.0,
      currency: 'USD',
      buyerEmail: 'fan@needle.audio'
    };

    const resPurchase = await fetch(`${baseUrl}/api/collection`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(purchasePayload)
    });
    const dataPurchase = await resPurchase.json();

    // Check collection
    const resCollection = await fetch(`${baseUrl}/api/collection`);
    const dataCollection = await resCollection.json();
    const inCollection = dataCollection.data.some(
      (c: CollectionItem) => c.albumId === targetAlbumId && c.format === 'vinyl'
    );

    const step5Passed = resPurchase.ok && inCollection && dataPurchase.success;
    results.push({
      step: 'Step 5: Purchase',
      name: 'Simulated Direct-to-Artist Checkout & Collection Grid',
      passed: step5Passed,
      details: step5Passed
        ? `Successfully executed simulated purchase of "${album.title}" (Vinyl, $${purchasePayload.pricePaid}). Verified present in fan Collection.`
        : 'Purchase or collection verification failed',
      data: { orderId: dataPurchase.data?.id, collectionTotal: dataCollection.data?.length }
    });
    if (!step5Passed) allPassed = false;

  } finally {
    server.close();
  }

  return { passed: allPassed, results };
}

if (require.main === module) {
  (async () => {
    console.log('=== RUNNING 5-STEP CORE LOOP VERIFICATION ===');
    const res = await runCoreLoopVerification();
    console.log(`\nOverall Core Loop Status: ${res.passed ? 'PASSED' : 'FAILED'}\n`);
    for (const r of res.results) {
      console.log(`[${r.passed ? 'PASS' : 'FAIL'}] ${r.step} - ${r.name}`);
      console.log(`   ${r.details}`);
    }
  })();
}
