// Core type definitions for MacroWire

/** Enumeration of macro event types that the system can ingest. */
export enum MacroEventType {
  CPI_SURPRISE = 'CPI_SURPRISE',
  LABOUR_SURPRISE = 'LABOUR_SURPRISE',
  OIL_SHOCK = 'OIL_SHOCK',
  CREDIT_STRESS = 'CREDIT_STRESS',
  TERM_PREMIUM_MOVE = 'TERM_PREMIUM_MOVE',
  FISCAL_HEADLINE = 'FISCAL_HEADLINE'
}

/**
 * Explicit states used throughout the platform to represent data quality and transmission strength.
 * Additional states (BROKEN, DELAYED, STRONG, WEAK) are defined here for transmission evaluation.
 */
export enum TransmissionState {
  UNKNOWN = 'UNKNOWN',
  NOT_AVAILABLE = 'NOT_AVAILABLE',
  LOW_CONFIDENCE = 'LOW_CONFIDENCE',
  MANUAL_REVIEW = 'MANUAL_REVIEW',
  OK = 'OK',
  /** Transmission reversed or contradicted expectations */
  BROKEN = 'BROKEN',
  /** Transmission occurred later than expected */
  DELAYED = 'DELAYED',
  /** Transmission strength exceeds threshold */
  STRONG = 'STRONG',
  /** Transmission occurs but is weak */
  WEAK = 'WEAK'
}

/** Macro event structure capturing the basics of a data release or policy surprise. */
export interface MacroEvent {
  /** Unique identifier for the event */
  id: string;
  /** Type of event */
  type: MacroEventType;
  /** Timestamp when the event occurred (ISO string) */
  timestamp: string;
  /** Expected value (numeric) if available */
  expected?: number;
  /** Actual value observed */
  actual?: number;
  /** Currency or region associated with the event */
  symbol?: string;
  /** Additional metadata */
  metadata?: Record<string, unknown>;
}

/** Expected transmission path between a macro node and a market node. */
export interface ExpectedPath {
  /** Macro event type driving the path */
  eventType: MacroEventType;
  /** Market node identifier (e.g., sector code, factor name, ticker) */
  target: string;
  /** Expected sign of the effect: +1 for positive impact, -1 for negative */
  expectedSign: number;
  /** Narrative description of the expected mechanism */
  rationale: string;
}

/** Representation of an observed transmission between a macro event and a market node. */
export interface TransmissionEdge {
  eventId: string;
  target: string;
  expectedSign: number;
  observedChange?: number;
  state: TransmissionState;
  /** Optional details about why the state was assigned */
  commentary?: string;
}

/** Provider result structure. All data providers return this wrapper. */
export interface ProviderResult<T> {
  source: string;
  providerTimestamp: string;
  receivedTimestamp: string;
  confidence: number;
  state: TransmissionState;
  warnings: string[];
  schemaVersion: string;
  missingDataReason?: string;
  value: T;
}

/** Minimal representation of a market proxy sample for evaluating transmissions. */
export interface MarketSnapshot {
  timestamp: string;
  rates: Record<string, number>;
  fx: Record<string, number>;
  sectors: Record<string, number>;
  commodities: Record<string, number>;
}
