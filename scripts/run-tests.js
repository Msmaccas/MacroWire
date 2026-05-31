// A minimal test runner to verify the core functionality of the MacroWire project.
// This script is invoked via `npm test`. It imports the compiled code from the
// various packages and executes a small suite of assertions. If any assertion
// fails, the script will exit with a non‑zero exit code. The goal is not to
// emulate a full‑featured test framework but to ensure that the core logic
// behaves as expected and that integration between modules works correctly.

const assert = require('assert');

// Patch Node's module resolution to handle our internal package aliases. The compiled
// JavaScript produced by TypeScript still contains imports like
// require('@macrowire/core'), which Node cannot resolve by default because
// there is no corresponding entry in node_modules. To avoid rewriting the
// compiled output or relying on external tooling, we intercept module resolution
// calls and map '@macrowire/<pkg>' to the appropriate compiled file under
// packages/<pkg>/dist/index.js. This logic only applies within this test
// runner and does not affect production code executed via `npm start`.
const Module = require('module');
const path = require('path');
const originalResolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request.startsWith('@macrowire/')) {
    const parts = request.split('/');
    const pkg = parts[1];
    // Compute the absolute path to the compiled index.js of the requested package
    const resolved = path.join(__dirname, '..', 'packages', pkg, 'dist', 'index.js');
    return resolved;
  }
  return originalResolveFilename.call(this, request, parent, isMain, options);
};

async function run() {
  let failures = 0;

  // Helper to wrap tests and capture failures.
  async function test(name, fn) {
    try {
      await fn();
      console.log(`✓ ${name}`);
    } catch (err) {
      failures++;
      console.error(`✗ ${name}`);
      console.error(err);
    }
  }

  // Import compiled modules. We require from the dist folder because tests
  // execute after `npm run build`. The compiled modules use CommonJS format.
  const core = require('../packages/core/dist/index.js');
  const data = require('../packages/data/dist/index.js');
  const providers = require('../packages/providers/dist/index.js');
  const agents = require('../packages/agents/dist/index.js');
  const workflows = require('../packages/workflows/dist/index.js');
  const reports = require('../packages/reports/dist/index.js');

  // Test providers on valid and invalid data.
  await test('Providers load raw fixtures correctly', async () => {
    // Ensure DATA_DIR is not set so default fixtures are used.
    delete process.env.DATA_DIR;
    const macroProvider = new providers.FixtureMacroProvider();
    const marketProvider = new providers.FixtureMarketProvider();
    const eventsResult = await macroProvider.fetchMacroEvents();
    const snapshotResult = await marketProvider.fetchMarketSnapshot();
    assert.strictEqual(eventsResult.state, core.TransmissionState.OK);
    assert.ok(Array.isArray(eventsResult.value));
    assert.ok(eventsResult.value.length > 0);
    assert.strictEqual(snapshotResult.state, core.TransmissionState.OK);
    assert.ok(typeof snapshotResult.value === 'object');
    assert.ok(Object.keys(snapshotResult.value.sectors).length > 0);
  });

  await test('Providers handle invalid fixtures with low confidence', async () => {
    // Point DATA_DIR to fixtures/hostile to load invalid files
    const path = require('path');
    process.env.DATA_DIR = path.join(process.cwd(), 'fixtures', 'hostile');
    const macroProvider = new providers.FixtureMacroProvider('invalid_events.json');
    const marketProvider = new providers.FixtureMarketProvider('invalid_proxies.json');
    const eventsResult = await macroProvider.fetchMacroEvents();
    const snapshotResult = await marketProvider.fetchMarketSnapshot();
    assert.strictEqual(eventsResult.state, core.TransmissionState.LOW_CONFIDENCE);
    assert.ok(Array.isArray(eventsResult.value));
    assert.strictEqual(eventsResult.value.length, 0);
    assert.strictEqual(snapshotResult.state, core.TransmissionState.LOW_CONFIDENCE);
    assert.ok(Object.keys(snapshotResult.value.sectors).length === 0);
  });

  // Test agents on a sample event and snapshot.
  await test('Agents map and evaluate transmissions', async () => {
    const interpreter = new agents.MacroInterpreterAgent();
    // Create a simple macro event object. Use a type from the core enums.
    const events = [
      { id: 'evt1', type: core.MacroEventType.CPI_SURPRISE, timestamp: new Date().toISOString(), value: 0.05 }
    ];
    const expected = interpreter.interpret(events);
    assert.ok(Array.isArray(expected.value));
    assert.ok(expected.value.length > 0);
    // Create a simple market snapshot reflecting sectors in the expected mapping.
    const snapshot = {
      timestamp: new Date().toISOString(),
      rates: {},
      fx: {},
      sectors: { Tech: -0.04, Energy: 0.05 },
      commodities: {}
    };
    const analyst = new agents.CrossAssetAnalystAgent();
    const edges = analyst.evaluate(expected.value, snapshot);
    assert.ok(Array.isArray(edges.value));
    assert.ok(edges.value.length > 0);
    // At least one edge should be strong or weak given the magnitudes above.
    const states = edges.value.map(e => e.state);
    assert.ok(states.includes(core.TransmissionState.STRONG) || states.includes(core.TransmissionState.WEAK));
  });

  // Test workflow integration.
  await test('Workflow runs and produces ledger entries', async () => {
    delete process.env.DATA_DIR;
    const macroProvider = new providers.FixtureMacroProvider();
    const marketProvider = new providers.FixtureMarketProvider();
    const workflow = new workflows.MacroWorkflow(macroProvider, marketProvider);
    const result = await workflow.run();
    assert.ok(result.events.value.length > 0);
    assert.ok(result.snapshot.value);
    assert.ok(result.analysis.expected.value.length > 0);
    assert.ok(result.analysis.realised.value.length > 0);
    assert.ok(typeof result.note.value === 'string');
    const ledger = workflow.getLedger();
    assert.ok(Array.isArray(ledger));
    assert.strictEqual(ledger.length, 1);
  });

  // Test report generation on a workflow run
  await test('Reports generate morning note and watchlist summary', async () => {
    delete process.env.DATA_DIR;
    const macroProvider = new providers.FixtureMacroProvider();
    const marketProvider = new providers.FixtureMarketProvider();
    const workflow = new workflows.MacroWorkflow(macroProvider, marketProvider);
    const runResult = await workflow.run();
    const note = reports.generateMorningNote(runResult);
    assert.ok(typeof note === 'string');
    assert.ok(note.length > 0);
    // Use watchlist of 2 names and check summary object has entries for each
    const watchlist = ['Tech', 'Energy'];
    const summary = reports.generateWatchlistImplications(runResult, watchlist);
    // The summary should be a non-empty string mentioning each watchlist name.
    assert.ok(typeof summary === 'string');
    assert.ok(summary.length > 0);
    watchlist.forEach(name => {
      assert.ok(summary.includes(name));
    });
  });

  // Finish
  if (failures > 0) {
    console.error(`${failures} test(s) failed`);
    process.exit(1);
  } else {
    console.log('All tests passed');
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});