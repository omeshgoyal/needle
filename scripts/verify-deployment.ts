import fs from 'node:fs';
import path from 'node:path';
import { executeDiscoveryPipeline } from '../workflow/src/discoveryWorkflow.js';

let passedChecks = 0;
let totalChecks = 0;

function reportCheck(name: string, ok: boolean, details?: string) {
  totalChecks++;
  if (ok) {
    passedChecks++;
    console.log(`  [✓] PASS: ${name}${details ? ` (${details})` : ''}`);
  } else {
    console.error(`  [✗] FAIL: ${name}${details ? ` (${details})` : ''}`);
  }
}

async function verifyDeployment() {
  console.log('\n============================================================');
  console.log('       NEEDLE RENDER DEPLOYMENT & PIPELINE VERIFIER        ');
  console.log('============================================================\n');

  // Check 1: render.yaml existence and structure
  console.log('Phase 1: Render Blueprint Configuration (render.yaml)...');
  const renderYamlPath = path.resolve(__dirname, '../render.yaml');
  const yamlExists = fs.existsSync(renderYamlPath);
  reportCheck('render.yaml exists', yamlExists, renderYamlPath);

  if (yamlExists) {
    const yamlContent = fs.readFileSync(renderYamlPath, 'utf8');
    const hasServices = yamlContent.includes('services:');
    const hasWebService = yamlContent.includes('name: needle-web') && yamlContent.includes('type: web');
    const hasWorkerService = yamlContent.includes('name: needle-workflow-worker') && yamlContent.includes('type: worker');
    const hasHealthCheck = yamlContent.includes('healthCheckPath: /api/health');

    reportCheck('Blueprint declares services list', hasServices);
    reportCheck('Blueprint declares web service (needle-web)', hasWebService);
    reportCheck('Blueprint declares worker service (needle-workflow-worker)', hasWorkerService);
    reportCheck('Blueprint configures health check path (/api/health)', hasHealthCheck);
  }

  // Check 2: Render Workflow build artifacts
  console.log('\nPhase 2: Render Workflow Build Artifacts...');
  const workflowDistDir = path.resolve(__dirname, '../workflow/dist');
  const workflowDistExists = fs.existsSync(workflowDistDir);
  reportCheck('workflow/dist directory exists', workflowDistExists);

  if (workflowDistExists) {
    const hasDiscoveryJs = fs.existsSync(path.join(workflowDistDir, 'discoveryWorkflow.js'));
    const hasDiscoveryDts = fs.existsSync(path.join(workflowDistDir, 'discoveryWorkflow.d.ts'));
    const hasWorkerJs = fs.existsSync(path.join(workflowDistDir, 'worker.js'));
    const hasCliJs = fs.existsSync(path.join(workflowDistDir, 'cli.js'));

    reportCheck('Compiled discoveryWorkflow.js exists', hasDiscoveryJs);
    reportCheck('TypeScript declarations discoveryWorkflow.d.ts exist', hasDiscoveryDts);
    reportCheck('Worker entrypoint worker.js exists', hasWorkerJs);
    reportCheck('CLI tool cli.js exists', hasCliJs);
  }

  // Check 3: Functional Discovery Pipeline Execution
  console.log('\nPhase 3: Discovery Workflow Execution Scenarios...');
  const startExec = Date.now();
  const test1 = await executeDiscoveryPipeline({
    mood: 'Dreamy',
    genre: 'Ambient'
  });
  const execDuration = Date.now() - startExec;

  reportCheck('Discovery execution for Dreamy + Ambient succeeds', !!test1.primaryRecommendation);
  reportCheck(
    'Execution latency within real-time SLA (< 200ms)',
    execDuration < 200,
    `${execDuration}ms`
  );
  reportCheck(
    'All 5 pipeline telemetry stages present and completed',
    test1.pipelineStages.length === 5 && test1.pipelineStages.every((s) => s.status === 'completed'),
    `Stages: ${test1.pipelineStages.map((s) => s.durationMs + 'ms').join(', ')}`
  );

  // Check 4: History Exclusion Filtering
  const test2 = await executeDiscoveryPipeline({
    mood: 'Dreamy',
    genre: 'Ambient',
    excludedAlbumIds: [test1.primaryRecommendation.album.id]
  });

  reportCheck(
    'History exclusion prevents duplicate recommendation',
    test2.primaryRecommendation.album.id !== test1.primaryRecommendation.album.id,
    `Original: ${test1.primaryRecommendation.album.id}, New: ${test2.primaryRecommendation.album.id}`
  );

  // Check 5: Memory and Resource Footprint Analysis
  console.log('\nPhase 4: Resource & Budget Limit Compatibility...');
  const memUsage = process.memoryUsage();
  const heapUsedMB = Math.round(memUsage.heapUsed / 1024 / 1024);
  const rssMB = Math.round(memUsage.rss / 1024 / 1024);

  reportCheck(
    'Process memory RSS within Render Free Tier limit (< 512 MB)',
    rssMB < 512,
    `Current RSS: ${rssMB} MB / 512 MB Free Tier limit`
  );
  reportCheck(
    'Heap memory usage under control (< 200 MB)',
    heapUsedMB < 200,
    `Heap: ${heapUsedMB} MB`
  );

  // Check 6: Security and Environment Audit
  console.log('\nPhase 5: Environment & Security Audit...');
  const rootDir = path.resolve(__dirname, '..');
  const gitignorePath = path.join(rootDir, '.gitignore');
  const hasGitignore = fs.existsSync(gitignorePath);
  let ignoresEnv = false;

  if (hasGitignore) {
    const gitignoreContent = fs.readFileSync(gitignorePath, 'utf8');
    ignoresEnv = gitignoreContent.includes('.env');
  }

  reportCheck('.gitignore exists and protects .env files', ignoresEnv);

  console.log('\n============================================================');
  console.log(`VERIFICATION SUMMARY: ${passedChecks}/${totalChecks} checks passed`);
  console.log('============================================================\n');

  if (passedChecks < totalChecks) {
    process.exit(1);
  }
}

verifyDeployment().catch((err) => {
  console.error('Deployment verification failed:', err);
  process.exit(1);
});
