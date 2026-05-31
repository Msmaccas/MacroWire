import fs from 'fs';
import path from 'path';
import { ProviderResult, MacroEvent, MarketSnapshot, TransmissionState } from '@macrowire/core';

/**
 * Resolve the absolute path to a fixture file based on the DATA_DIR environment variable.
 * Defaults to `fixtures/raw` if DATA_DIR is not set.
 */
function resolveFixture(filename: string): string {
  const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'fixtures', 'raw');
  return path.isAbsolute(filename) ? filename : path.join(dataDir, filename);
}

/** Safely read and parse a JSON file. */
function readJsonFile(filePath: string): unknown {
  try {
    const data = fs.readFileSync(filePath, { encoding: 'utf-8' });
    return JSON.parse(data);
  } catch (err) {
    throw new Error(`Failed to read or parse JSON file at ${filePath}: ${(err as Error).message}`);
  }
}

/** Validate that an unknown value is an array of MacroEvent objects. */
function isMacroEventArray(value: unknown): value is MacroEvent[] {
  return Array.isArray(value) && value.every(item =>
    typeof item === 'object' && item !== null &&
    typeof (item as any).id === 'string' &&
    typeof (item as any).type === 'string' &&
    typeof (item as any).timestamp === 'string'
  );
}

/** Validate that an unknown value is a MarketSnapshot. */
function isMarketSnapshot(value: unknown): value is MarketSnapshot {
  return typeof value === 'object' && value !== null &&
    typeof (value as any).timestamp === 'string' &&
    typeof (value as any).rates === 'object' &&
    typeof (value as any).fx === 'object' &&
    typeof (value as any).sectors === 'object' &&
    typeof (value as any).commodities === 'object';
}

/** Load macro events from a fixture file and wrap them in a ProviderResult. */
export function loadEvents(filename = 'events.json'): ProviderResult<MacroEvent[]> {
  const filePath = resolveFixture(filename);
  const raw = readJsonFile(filePath);
  let events: MacroEvent[];
  let state = TransmissionState.OK;
  let warnings: string[] = [];
  if (isMacroEventArray(raw)) {
    events = raw;
  } else {
    state = TransmissionState.LOW_CONFIDENCE;
    warnings.push('Invalid event data format');
    events = [];
  }
  return {
    source: 'fixtures',
    providerTimestamp: new Date().toISOString(),
    receivedTimestamp: new Date().toISOString(),
    confidence: state === TransmissionState.OK ? 1.0 : 0.0,
    state,
    warnings,
    schemaVersion: '1.0',
    value: events
  };
}

/** Load market snapshot from a fixture file and wrap it in a ProviderResult. */
export function loadMarketSnapshot(filename = 'proxies.json'): ProviderResult<MarketSnapshot> {
  const filePath = resolveFixture(filename);
  const raw = readJsonFile(filePath);
  let snapshot: MarketSnapshot | null = null;
  let state = TransmissionState.OK;
  let warnings: string[] = [];
  if (isMarketSnapshot(raw)) {
    snapshot = raw;
  } else {
    state = TransmissionState.LOW_CONFIDENCE;
    warnings.push('Invalid market snapshot format');
    snapshot = {
      timestamp: new Date().toISOString(),
      rates: {},
      fx: {},
      sectors: {},
      commodities: {}
    };
  }
  return {
    source: 'fixtures',
    providerTimestamp: new Date().toISOString(),
    receivedTimestamp: new Date().toISOString(),
    confidence: state === TransmissionState.OK ? 1.0 : 0.0,
    state,
    warnings,
    schemaVersion: '1.0',
    value: snapshot
  };
}
