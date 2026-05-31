import { loadEvents, loadMarketSnapshot } from '@macrowire/data';
import {
  MacroEvent,
  MarketSnapshot,
  ProviderResult,
  TransmissionState
} from '@macrowire/core';

/**
 * Interface for a provider that supplies macro events.
 */
export interface MacroProvider {
  fetchMacroEvents(): Promise<ProviderResult<MacroEvent[]>>;
}

/**
 * Interface for a provider that supplies market snapshots.
 */
export interface MarketDataProvider {
  fetchMarketSnapshot(): Promise<ProviderResult<MarketSnapshot>>;
}

/**
 * A provider that loads macro events from fixture files. Useful for testing and the smoke path.
 */
export class FixtureMacroProvider implements MacroProvider {
  constructor(private readonly filename: string = 'events.json') {}

  async fetchMacroEvents(): Promise<ProviderResult<MacroEvent[]>> {
    // Use the synchronous loader from the data package. Wrap in a promise for consistency.
    const result = loadEvents(this.filename);
    return Promise.resolve(result);
  }
}

/**
 * A provider that loads market snapshots from fixture files. Useful for testing and the smoke path.
 */
export class FixtureMarketProvider implements MarketDataProvider {
  constructor(private readonly filename: string = 'proxies.json') {}

  async fetchMarketSnapshot(): Promise<ProviderResult<MarketSnapshot>> {
    const result = loadMarketSnapshot(this.filename);
    return Promise.resolve(result);
  }
}

/**
 * Example of a provider that returns an empty dataset to represent missing data.
 */
export class EmptyMacroProvider implements MacroProvider {
  async fetchMacroEvents(): Promise<ProviderResult<MacroEvent[]>> {
    return {
      source: 'empty',
      providerTimestamp: new Date().toISOString(),
      receivedTimestamp: new Date().toISOString(),
      confidence: 0,
      state: TransmissionState.NOT_AVAILABLE,
      warnings: ['No events available'],
      schemaVersion: '1.0',
      missingDataReason: 'provider intentionally returns empty',
      value: []
    };
  }
}

/**
 * Example of a provider that returns an empty market snapshot to represent missing data.
 */
export class EmptyMarketProvider implements MarketDataProvider {
  async fetchMarketSnapshot(): Promise<ProviderResult<MarketSnapshot>> {
    return {
      source: 'empty',
      providerTimestamp: new Date().toISOString(),
      receivedTimestamp: new Date().toISOString(),
      confidence: 0,
      state: TransmissionState.NOT_AVAILABLE,
      warnings: ['No market data available'],
      schemaVersion: '1.0',
      missingDataReason: 'provider intentionally returns empty',
      value: {
        timestamp: new Date().toISOString(),
        rates: {},
        fx: {},
        sectors: {},
        commodities: {}
      }
    };
  }
}