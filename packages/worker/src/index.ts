import { FixtureMacroProvider, FixtureMarketProvider } from '@macrowire/providers';
import { MacroWorkflow } from '@macrowire/workflows';

const macroProvider = new FixtureMacroProvider();
const marketProvider = new FixtureMarketProvider();
const workflow = new MacroWorkflow(macroProvider, marketProvider);

async function runOnce() {
  try {
    const result = await workflow.run();
    console.log(`[Worker] Run at ${result.timestamp}: ${result.note.value}`);
  } catch (err) {
    console.error('[Worker] Error during run:', err);
  }
}

// Determine interval in milliseconds from environment variable or default to 60 seconds
const intervalMs = process.env.WORKER_INTERVAL_MS
  ? parseInt(process.env.WORKER_INTERVAL_MS, 10)
  : 60_000;

// Immediately run once
runOnce().catch(err => console.error(err));

// Schedule periodic runs
setInterval(() => {
  runOnce().catch(err => console.error(err));
}, intervalMs);