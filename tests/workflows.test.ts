import path from 'path';
import { FixtureMacroProvider, FixtureMarketProvider } from '@macrowire/providers';
import { MacroWorkflow } from '@macrowire/workflows';
import { TransmissionState } from '@macrowire/core';

describe('Workflow', () => {
  const originalDataDir = process.env.DATA_DIR;
  afterEach(() => {
    process.env.DATA_DIR = originalDataDir;
  });

  test('Workflow produces expected states and summarises correctly with raw fixtures', async () => {
    // Ensure the data provider reads from fixtures/raw
    process.env.DATA_DIR = path.join(process.cwd(), 'fixtures', 'raw');
    const macroProvider = new FixtureMacroProvider('events.json');
    const marketProvider = new FixtureMarketProvider('proxies.json');
    const workflow = new MacroWorkflow(macroProvider, marketProvider);
    const result = await workflow.run();
    const edges = result.analysis.realised.value;
    // Expect six edges corresponding to the three events and their mappings
    expect(edges.length).toBe(6);
    // Build a helper to find edge by target
    const findEdge = (target: string) => edges.find(e => e.target === target);
    // CPI_SURPRISE expected strong reactions on Tech (-) and Energy (+)
    const techEdge = findEdge('Tech');
    expect(techEdge?.state).toBe(TransmissionState.STRONG);
    const energyEdge = edges.filter(e => e.target === 'Energy')[0];
    expect(energyEdge?.state).toBe(TransmissionState.STRONG);
    // LABOUR_SURPRISE expected weak reactions on Consumer Discretionary and Utilities
    const discEdge = findEdge('Consumer Discretionary');
    expect(discEdge?.state).toBe(TransmissionState.WEAK);
    const utilitiesEdge = findEdge('Utilities');
    expect(utilitiesEdge?.state).toBe(TransmissionState.WEAK);
    // OIL_SHOCK expected strong reactions on Airlines and Energy
    const airlineEdge = findEdge('Airlines');
    expect(airlineEdge?.state).toBe(TransmissionState.STRONG);
    // Check that the note summarises strong and weak transmissions
    const note = result.note.value;
    expect(note).toContain('Strong transmissions');
    expect(note).toContain('Weak transmissions');
  });
});