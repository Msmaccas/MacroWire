import path from 'path';
import { FixtureMacroProvider, FixtureMarketProvider } from '@macrowire/providers';
import { MacroWorkflow } from '@macrowire/workflows';
import { generateWatchlistImplications } from '@macrowire/reports';

describe('Reports', () => {
  const originalDataDir = process.env.DATA_DIR;
  afterEach(() => {
    process.env.DATA_DIR = originalDataDir;
  });

  test('generateWatchlistImplications returns correct statements', async () => {
    process.env.DATA_DIR = path.join(process.cwd(), 'fixtures', 'raw');
    const macroProvider = new FixtureMacroProvider('events.json');
    const marketProvider = new FixtureMarketProvider('proxies.json');
    const workflow = new MacroWorkflow(macroProvider, marketProvider);
    const result = await workflow.run();
    const summary = generateWatchlistImplications(result, ['Tech', 'Energy', 'Airlines']);
    expect(summary).toContain('Tech');
    expect(summary).toContain('Energy');
    expect(summary).toContain('Airlines');
  });
});