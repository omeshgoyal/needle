import { flow, type FlowContext } from '@renderinc/sdk/workflows';
import {
  WorkflowDiscoverRequest,
  WorkflowDiscoverResponse,
  Album
} from './types.js';
import { loadCatalogue } from './data/catalogue.js';
import { executeStage1Validation } from './stages/stage1Validation.js';
import { executeStage2Filter } from './stages/stage2Filter.js';
import { executeStage3Scoring } from './stages/stage3Scoring.js';
import { executeStage4Editorial } from './stages/stage4Editorial.js';
import { executeStage5Assembly } from './stages/stage5Assembly.js';

/**
 * Render Workflow Flow Definition for Needle Music Discovery.
 * Follows Render Workflows TypeScript SDK conventions: durable steps via ctx.step.
 */
export const musicDiscoveryFlow = flow(
  {
    name: 'musicDiscoveryWorkflow'
  },
  async function runMusicDiscoveryWorkflow(
    ctx: FlowContext,
    request: WorkflowDiscoverRequest,
    customCatalogue?: Album[]
  ): Promise<WorkflowDiscoverResponse> {
    const overallStartTime = Date.now();

    // Step 1: Catalogue Retrieval
    const catalogue = await ctx.step('loadCatalogue', async () => {
      return customCatalogue && customCatalogue.length > 0
        ? customCatalogue
        : await loadCatalogue();
    });

    // Step 2: Preference Validation & Acoustic Vector Resolution
    const stage1 = await ctx.step('stage1Validation', () => {
      return executeStage1Validation(request, Date.now());
    });

    // Step 3: History Exclusion Gate
    const stage2 = await ctx.step('stage2Filter', () => {
      return executeStage2Filter(catalogue, stage1, Date.now());
    });

    // Step 4: Multi-Factor Affinity Scoring
    const stage3 = await ctx.step('stage3Scoring', () => {
      return executeStage3Scoring(stage1, stage2, Date.now());
    });

    // Step 5: Editorial Rationale & Preview Track Synthesis
    const stage4 = await ctx.step('stage4Editorial', () => {
      return executeStage4Editorial(stage1, stage3, Date.now());
    });

    // Step 6: Response Assembly & Telemetry Packaging
    const finalResponse = await ctx.step('stage5Assembly', () => {
      return executeStage5Assembly(stage1, stage2, stage3, stage4, overallStartTime);
    });

    return finalResponse;
  }
);

/**
 * Direct Executable Discovery Pipeline for Needle.
 * Used by Express Backend route /api/workflow/discover, local CLI, and automated tests.
 * Runs all stages in-process and outputs the exact same structured telemetry as Render Workflow.
 */
export async function executeDiscoveryPipeline(
  request: WorkflowDiscoverRequest,
  customCatalogue?: Album[]
): Promise<WorkflowDiscoverResponse> {
  const overallStartTime = Date.now();

  const catalogue = customCatalogue && customCatalogue.length > 0
    ? customCatalogue
    : await loadCatalogue();

  const s1Start = Date.now();
  const stage1 = executeStage1Validation(request, s1Start);

  const s2Start = Date.now();
  const stage2 = executeStage2Filter(catalogue, stage1, s2Start);

  const s3Start = Date.now();
  const stage3 = executeStage3Scoring(stage1, stage2, s3Start);

  const s4Start = Date.now();
  const stage4 = executeStage4Editorial(stage1, stage3, s4Start);

  const finalResponse = executeStage5Assembly(
    stage1,
    stage2,
    stage3,
    stage4,
    overallStartTime
  );

  return finalResponse;
}
