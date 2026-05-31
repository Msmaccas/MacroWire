#!/usr/bin/env node
// Smoke test script for MacroWire. This script runs the pipeline once using the
// compiled JavaScript output and prints a morning note summarising the results.
// It patches Node's module resolution to understand our internal package
// aliases (e.g. '@macrowire/core').

const Module = require('module');
const path = require('path');

// Patch module resolution to map '@macrowire/<pkg>' to the compiled dist files.
const originalResolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request.startsWith('@macrowire/')) {
    const parts = request.split('/');
    const pkg = parts[1];
    return path.join(__dirname, '..', 'packages', pkg, 'dist', 'index.js');
  }
  return originalResolveFilename.call(this, request, parent, isMain, options);
};

async function main() {
  try {
    // Load compiled modules from dist directories via require. These will use
    // the alias mapping we defined above.
    const providers = require('../packages/providers/dist/index.js');
    const workflows = require('../packages/workflows/dist/index.js');
    const reports = require('../packages/reports/dist/index.js');
    const { FixtureMacroProvider, FixtureMarketProvider } = providers;
    const { MacroWorkflow } = workflows;
    const { generateMorningNote } = reports;
    // Instantiate providers and workflow
    const macroProvider = new FixtureMacroProvider('events.json');
    const marketProvider = new FixtureMarketProvider('proxies.json');
    const workflow = new MacroWorkflow(macroProvider, marketProvider);
    // Run the pipeline
    const result = await workflow.run();
    // Generate the morning note
    const note = generateMorningNote(result);
    console.log('--- MacroWire Smoke Test Output ---');
    console.log(`Timestamp: ${result.timestamp}`);
    console.log('Morning Note:\n');
    console.log(note);
  } catch (err) {
    console.error('Smoke test failed:', err);
    process.exit(1);
  }
}

main();