#!/usr/bin/env node
import { executeDiscoveryPipeline } from './discoveryWorkflow.js';
import { Mood, Genre, WorkflowDiscoverRequest } from './types.js';

function parseArgs(): { request: WorkflowDiscoverRequest; jsonOutput: boolean } {
  const args = process.argv.slice(2);
  let mood: Mood = 'Dreamy';
  let genre: Genre | undefined = undefined;
  let excludedAlbumIds: string[] = [];
  let jsonOutput = false;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--help' || arg === '-h') {
      console.log(`
Needle Render Workflow CLI - Music Discovery Engine

Usage:
  npx tsx src/cli.ts [options]

Options:
  --mood <mood>         Target mood (Dreamy, Energetic, Calm, Melancholic, Focused, Atmospheric)
  --genre <genre>       Target genre (Ambient, Indie Rock, Electronic, Jazz, Lo-fi, Alternative, Folk, Experimental)
  --exclude <id,id,...> Comma-separated album IDs to exclude from recommendation
  --json                Output raw JSON payload
  --help, -h            Show this help message

Examples:
  npx tsx src/cli.ts --mood Dreamy --genre Ambient
  npx tsx src/cli.ts --mood Energetic --genre "Indie Rock"
  npx tsx src/cli.ts --mood Melancholic --exclude album-resonance-in-grey,album-tidal-memories
`);
      process.exit(0);
    }

    if (arg === '--mood' && args[i + 1]) {
      mood = args[++i] as Mood;
    } else if (arg === '--genre' && args[i + 1]) {
      genre = args[++i] as Genre;
    } else if (arg === '--exclude' && args[i + 1]) {
      excludedAlbumIds = args[++i].split(',').map((s: string) => s.trim()).filter(Boolean);
    } else if (arg === '--json') {
      jsonOutput = true;
    } else if (arg.startsWith('{')) {
      // Direct JSON input argument
      try {
        const parsed = JSON.parse(arg);
        if (parsed.mood) mood = parsed.mood;
        if (parsed.genre) genre = parsed.genre;
        if (parsed.excludedAlbumIds) excludedAlbumIds = parsed.excludedAlbumIds;
      } catch (_e) {
        // ignore
      }
    }
  }

  return {
    request: {
      mood,
      genre,
      excludedAlbumIds
    },
    jsonOutput
  };
}

async function main() {
  const { request, jsonOutput } = parseArgs();

  try {
    const response = await executeDiscoveryPipeline(request);

    if (jsonOutput) {
      console.log(JSON.stringify(response, null, 2));
      return;
    }

    console.log('\n============================================================');
    console.log('   NEEDLE MUSIC DISCOVERY PIPELINE (Render Workflow)       ');
    console.log('============================================================');
    console.log(`Run ID:      ${response.runId}`);
    console.log(`Timestamp:   ${response.timestamp}`);
    console.log(`Input Mood:  ${response.mood}`);
    console.log(`Input Genre: ${response.genre || '(Any)'}`);
    console.log('------------------------------------------------------------');
    console.log('PIPELINE EXECUTION STAGES:');
    response.pipelineStages.forEach((s) => {
      console.log(`  [✓] ${s.stage} (${s.durationMs}ms)`);
      console.log(`      ${s.details}`);
    });
    console.log('------------------------------------------------------------');
    console.log('★ PRIMARY RECOMMENDATION:');
    const p = response.primaryRecommendation;
    console.log(`  Album:       ${p.album.title}`);
    console.log(`  Artist:      ${p.album.artistName}`);
    console.log(`  Genre:       ${p.album.genre} (${p.album.secondaryGenres.join(', ')})`);
    console.log(`  Match Score: ${p.matchScore}%`);
    console.log(`  Key Track:   "${p.recommendedTrack.title}" (${Math.floor(p.recommendedTrack.duration / 60)}:${(p.recommendedTrack.duration % 60).toString().padStart(2, '0')})`);
    console.log(`  Audio Preview: ${p.recommendedTrack.audioUrl}`);
    console.log(`  Highlights:`);
    p.highlights.forEach((h) => console.log(`    - ${h}`));
    console.log(`\n  Editorial Explanation:`);
    console.log(`    "${p.explanation}"`);

    if (response.runnerUpRecommendations.length > 0) {
      console.log('------------------------------------------------------------');
      console.log('RUNNER-UP DISCOVERIES:');
      response.runnerUpRecommendations.forEach((r, idx) => {
        console.log(`  ${idx + 1}. "${r.album.title}" by ${r.album.artistName} [${r.matchScore}% match] - Genre: ${r.album.genre}`);
      });
    }

    console.log('------------------------------------------------------------');
    console.log(`Curator Note: ${response.curatorNote}`);
    if (response.metrics) {
      console.log(`Metrics: Evaluated ${response.metrics.candidatesEvaluated} items, filtered ${response.metrics.candidatesFilteredOut}, took ${response.metrics.executionTimeMs}ms`);
    }
    console.log('============================================================\n');
  } catch (err: any) {
    console.error('Workflow execution error:', err?.message || err);
    process.exit(1);
  }
}

main();
