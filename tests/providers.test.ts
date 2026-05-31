import path from 'path';
import { FixtureMacroProvider, FixtureMarketProvider } from '@macrowire/providers';
import { TransmissionState } from '@macrowire/core';

describe('Providers', () => {
  const originalDataDir = process.env.DATA_DIR;

  afterEach(() => {
    // Restore original DATA_DIR to avoid side effects between tests
    process.env.DATA_DIR = originalDataDir;
  });

  test('load raw fixtures correctly', async () => {
    // Use default fixtures under fixtures/raw
    const macroProvider = new FixtureMacroProvider();
    const marketProvider = new FixtureMarketProvider();
    const eventsResult = await macroProvider.fetchMacroEvents();
    const snapshotResult = await marketProvider.fetchMarketSnapshot();
    expect(eventsResult.value.length).toBe(3);
    expect(eventsResult.state).toBe(TransmissionState.OK);
    expect(snapshotResult.state).toBe(TransmissionState.OK);
    expect(Object.keys(snapshotResult.value.sectors).length).toBeGreaterThan(0);
  });

  test('invalid fixtures produce low confidence', async () => {
    // Point DATA_DIR to fixtures/hostile to load invalid files
    process.env.DATA_DIR = path.join(process.cwd(), 'fixtures', 'hostile');
    const macroProvider = new FixtureMacroProvider('invalid_events.json');
    const marketProvider = new FixtureMarketProvider('invalid_proxies.json');
    const eventsResult = await macroProvider.fetchMacroEvents();
    const snapshotResult = await marketProvider.fetchMarketSnapshot();
    expect(eventsResult.state).toBe(TransmissionState.LOW_CONFIDENCE);
    expect(eventsResult.value.length).toBe(0);
    // Snapshot should also signal low confidence and provide default empty values
    expect(snapshotResult.state).toBe(TransmissionState.LOW_CONFIDENCE);
    expect(snapshotResult.value.sectors).toEqual({});
  });
});