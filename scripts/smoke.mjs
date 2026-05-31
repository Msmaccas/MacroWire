#!/usr/bin/env node
// Smoke test script for MacroWire. This script runs the pipeline once using the
// compiled JavaScript output and prints a morning note summarising the results.

import { fileURLToPath } from 'url';
import path from 'path';

async function main() {
  try {
    // Resolve paths relative to this script
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    // Load compiled modules from dist directories
    const providers = await import(path.join(__dirname, '..', 'packages', 'providers', 'dist', 'index.js'));
    const workflows = await import(path.join(__dirname, '..', 'packages', 'workflows', 'dist', 'index.js'));
    const reports = await import(path.join(__dirname, '..', 'packages', 'reports', 'dist', 'index.js'));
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