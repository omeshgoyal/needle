import { startTaskServer } from '@renderinc/sdk/workflows';
import { musicDiscoveryFlow } from './discoveryWorkflow.js';

console.log('[Needle Render Workflow Worker] Initializing...');
console.log(`[Needle Render Workflow Worker] Flow registered: "${musicDiscoveryFlow.name}"`);

async function runWorker() {
  const socketPath = process.env.RENDER_SDK_SOCKET_PATH;
  const isRenderWorkflowEnv = !!socketPath;

  console.log(`[Needle Render Workflow Worker] Environment check: RENDER_SDK_SOCKET_PATH=${socketPath || '(not set)'}`);

  if (isRenderWorkflowEnv) {
    console.log('[Needle Render Workflow Worker] Connecting to Render Workflow task server socket...');
    try {
      await startTaskServer();
      console.log('[Needle Render Workflow Worker] Task server active and listening for runs.');
    } catch (err: any) {
      console.error('[Needle Render Workflow Worker] Error running task server:', err?.message || err);
      process.exit(1);
    }
  } else {
    console.log('[Needle Render Workflow Worker] Running in standalone background daemon mode.');
    console.log('[Needle Render Workflow Worker] Ready to execute discovery flows on demand.');

    // Keep process alive if started as a persistent background worker
    setInterval(() => {
      // Heartbeat
      if (process.env.DEBUG_WORKER) {
        console.log(`[Needle Render Workflow Worker] Heartbeat ping ${new Date().toISOString()}`);
      }
    }, 60000);
  }
}

// Auto-run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runWorker().catch((err) => {
    console.error('Fatal worker exception:', err);
    process.exit(1);
  });
}

export { runWorker };
