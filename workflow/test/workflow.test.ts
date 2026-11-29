import assert from 'node:assert';
import { executeDiscoveryPipeline, musicDiscoveryFlow } from '../src/discoveryWorkflow.js';
import { Mood, Genre } from '../src/types.js';

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => Promise<void>) {
  try {
    process.stdout.write(`  Testing: ${name}... `);
    await fn();
    console.log('✅ PASS');
    passed++;
  } catch (err: any) {
    console.log('❌ FAIL');
    console.error(`    ${err?.message || err}`);
    if (err?.stack) {
      console.error(err.stack.split('\n').slice(1, 4).join('\n'));
    }
    failed++;
  }
}

async function runTests() {
  console.log('\n============================================================');
  console.log('       NEEDLE WORKFLOW & DISCOVERY PIPELINE TEST SUITE       ');
  console.log('============================================================\n');

  await test('Render Workflows flow registration structure', async () => {
    assert.strictEqual(typeof musicDiscoveryFlow, 'object', 'musicDiscoveryFlow must be defined');
    assert.strictEqual(musicDiscoveryFlow.name, 'musicDiscoveryWorkflow', 'Flow name must match registered name');
    assert.strictEqual(typeof musicDiscoveryFlow.func, 'function', 'Flow must have an underlying execution func');
  });

  await test('Execute discovery for Dreamy + Ambient', async () => {
    const res = await executeDiscoveryPipeline({
      mood: 'Dreamy',
      genre: 'Ambient'
    });

    assert.ok(res.runId.startsWith('rnd-wf-'), 'runId must have rnd-wf- prefix');
    assert.strictEqual(res.mood, 'Dreamy');
    assert.strictEqual(res.genre, 'Ambient');
    assert.ok(res.primaryRecommendation, 'Must have primaryRecommendation');
    assert.strictEqual(res.primaryRecommendation.album.id, 'album-resonance-in-grey');
    assert.ok(res.primaryRecommendation.matchScore >= 80, 'Match score should be high for exact fit');
    assert.strictEqual(res.primaryRecommendation.highlights.length, 3, 'Must have 3 highlights');
    assert.ok(res.primaryRecommendation.recommendedTrack.audioUrl.length > 0, 'Must have valid audio preview');
  });

  await test('Execute discovery for Energetic + Indie Rock', async () => {
    const res = await executeDiscoveryPipeline({
      mood: 'Energetic',
      genre: 'Indie Rock'
    });

    assert.strictEqual(res.mood, 'Energetic');
    assert.strictEqual(res.genre, 'Indie Rock');
    const primary = res.primaryRecommendation;
    assert.ok(['album-glass-houses', 'album-neon-veranda'].includes(primary.album.id));
    assert.ok(primary.matchScore >= 80);
  });

  await test('Execute discovery for Calm (without genre constraint)', async () => {
    const res = await executeDiscoveryPipeline({
      mood: 'Calm'
    });

    assert.strictEqual(res.mood, 'Calm');
    assert.strictEqual(res.genre, undefined);
    assert.ok(res.primaryRecommendation.album.moods.includes('Calm'), 'Recommended album must contain Calm mood');
    assert.ok(res.runnerUpRecommendations.length > 0, 'Must return runner-up recommendations');
  });

  await test('History exclusion filter prevents returning excluded albums', async () => {
    const excluded = ['album-resonance-in-grey', 'album-tidal-memories'];
    const res = await executeDiscoveryPipeline({
      mood: 'Dreamy',
      genre: 'Ambient',
      excludedAlbumIds: excluded
    });

    assert.ok(!excluded.includes(res.primaryRecommendation.album.id), 'Primary recommendation must NOT be in excluded list');
    for (const runnerUp of res.runnerUpRecommendations) {
      assert.ok(!excluded.includes(runnerUp.album.id), 'Runner-up recommendations must NOT be in excluded list');
    }
  });

  await test('Exclusion relaxation when entire catalogue is excluded', async () => {
    const allAlbumIds = [
      'album-resonance-in-grey',
      'album-tidal-memories',
      'album-glass-houses',
      'album-neon-veranda',
      'album-modular-sunsets',
      'album-subsurface-echoes',
      'album-blue-velvet-nocturne',
      'album-monks-pendulum',
      'album-midnight-rain-cassette',
      'album-coffee-and-static',
      'album-cathedrals-of-rust',
      'album-static-and-wildflowers',
      'album-pine-needle-solitude',
      'album-lanterns-bitter-creek',
      'album-abandoned-satellite',
      'album-dissolving-frequency'
    ];

    const res = await executeDiscoveryPipeline({
      mood: 'Focused',
      genre: 'Lo-fi',
      excludedAlbumIds: allAlbumIds
    });

    assert.ok(res.primaryRecommendation, 'Should gracefully return recommendation even when all items were excluded');
    assert.ok(res.pipelineStages[1].details?.includes('cycled'), 'Stage 2 should record catalogue cycle relaxation');
  });

  await test('Multi-stage telemetry contains all 5 completed stages', async () => {
    const res = await executeDiscoveryPipeline({
      mood: 'Atmospheric',
      genre: 'Experimental'
    });

    assert.strictEqual(res.pipelineStages.length, 5, 'Must have exactly 5 pipeline stages');
    for (const stage of res.pipelineStages) {
      assert.strictEqual(stage.status, 'completed', 'Stage must be marked completed');
      assert.ok(stage.durationMs >= 0, 'Stage duration must be non-negative');
      assert.ok(stage.stage.length > 0, 'Stage name must be populated');
      assert.ok(stage.description.length > 0, 'Stage description must be populated');
    }
  });

  await test('Acoustic profile and editorial rationale synthesis', async () => {
    const res = await executeDiscoveryPipeline({
      mood: 'Melancholic',
      genre: 'Jazz'
    });

    const exp = res.primaryRecommendation.explanation;
    assert.ok(exp.includes('Melancholic'), 'Explanation must mention the mood');
    assert.ok(exp.includes('The Solomon Trio') || exp.includes('Blue Velvet Nocturne'), 'Explanation must reference album/artist');
    assert.ok(res.curatorNote.length > 20, 'Curator note must be substantive');
  });

  console.log('\n------------------------------------------------------------');
  console.log(`Test Results: ${passed} passed, ${failed} failed`);
  console.log('------------------------------------------------------------\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((e) => {
  console.error('Fatal test execution failure:', e);
  process.exit(1);
});
