import { WorkflowDiscoverResponse, PipelineStageRecord } from '../types.js';
import { Stage1Output } from './stage1Validation.js';
import { Stage2Output } from './stage2Filter.js';
import { Stage3Output } from './stage3Scoring.js';
import { Stage4Output } from './stage4Editorial.js';

export function executeStage5Assembly(
  stage1: Stage1Output,
  stage2: Stage2Output,
  stage3: Stage3Output,
  stage4: Stage4Output,
  overallStartTime: number
): WorkflowDiscoverResponse {
  const stage5StartTime = Date.now();
  const totalExecutionTimeMs = Math.max(1, Date.now() - overallStartTime);
  const stage5DurationMs = Math.max(1, Date.now() - stage5StartTime);

  const stage5Record: PipelineStageRecord = {
    stage: '5. Response Packaging & Workflow Telemetry',
    description: 'Compiled final discovery payload with end-to-end execution metrics, structured stages, and deterministic recommendation envelope.',
    status: 'completed',
    durationMs: stage5DurationMs,
    details: `Completed in ${totalExecutionTimeMs}ms total pipeline duration. Emitted primary recommendation + ${stage4.runnerUpResults.length} alternatives.`
  };

  const allStages: PipelineStageRecord[] = [
    stage1.stageRecord,
    stage2.stageRecord,
    stage3.stageRecord,
    stage4.stageRecord,
    stage5Record
  ];

  const runId = `rnd-wf-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

  return {
    runId,
    timestamp: new Date().toISOString(),
    mood: stage1.validatedMood,
    genre: stage1.validatedGenre,
    pipelineStages: allStages,
    primaryRecommendation: stage4.primaryResult,
    runnerUpRecommendations: stage4.runnerUpResults,
    curatorNote: stage4.curatorNote,
    metrics: {
      candidatesEvaluated: stage2.totalCatalogueCount,
      candidatesFilteredOut: stage2.excludedCount,
      executionTimeMs: totalExecutionTimeMs,
      algorithmVersion: '1.4.0-render-workflows'
    }
  };
}
