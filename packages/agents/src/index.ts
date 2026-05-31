import {
  MacroEvent,
  MacroEventType,
  MarketSnapshot,
  ExpectedPath,
  TransmissionEdge,
  TransmissionState
} from '@macrowire/core';

/**
 * Artifact returned by each agent containing both structured output and metadata.
 */
export interface AgentArtifact<T> {
  /** The primary data produced by the agent. */
  value: T;
  /** Confidence score between 0 and 1. */
  confidence: number;
  /** Freeform rationale explaining why the agent produced this result. */
  rationale: string;
  /** List of warnings or caveats generated during processing. */
  warnings: string[];
  /** Identifier for the rule or algorithm used. */
  ruleId: string;
  /** Version of the rule or algorithm used. */
  ruleVersion: string;
  /** Suggested next action if manual review or follow‑up is needed. */
  nextAction?: string;
}

/**
 * Output of the transmission evaluation, containing expected paths and realised edges.
 */
export interface TransmissionAnalysis {
  expected: AgentArtifact<ExpectedPath[]>;
  realised: AgentArtifact<TransmissionEdge[]>;
}

/**
 * A macro interpreter that maps raw macro events to expected transmission paths.
 * It uses a simple heuristic mapping of event types to sectors and assets.
 */
export class MacroInterpreterAgent {
  private readonly mappings: Record<MacroEventType, ExpectedPath[]> = {
    [MacroEventType.CPI_SURPRISE]: [
      {
        eventType: MacroEventType.CPI_SURPRISE,
        target: 'Tech',
        expectedSign: -1,
        rationale: 'Higher inflation surprises tend to pressure long‑duration growth sectors such as technology due to rising discount rates.'
      },
      {
        eventType: MacroEventType.CPI_SURPRISE,
        target: 'Energy',
        expectedSign: 1,
        rationale: 'Inflation surprises are often associated with commodity price strength, benefiting energy names.'
      }
    ],
    [MacroEventType.LABOUR_SURPRISE]: [
      {
        eventType: MacroEventType.LABOUR_SURPRISE,
        target: 'Consumer Discretionary',
        expectedSign: 1,
        rationale: 'Strong labour surprises support disposable income and discretionary spending.'
      },
      {
        eventType: MacroEventType.LABOUR_SURPRISE,
        target: 'Utilities',
        expectedSign: -1,
        rationale: 'A strong labour market can push rates higher, pressuring defensive yield sectors.'
      }
    ],
    [MacroEventType.OIL_SHOCK]: [
      {
        eventType: MacroEventType.OIL_SHOCK,
        target: 'Airlines',
        expectedSign: -1,
        rationale: 'Rising oil prices squeeze airline margins, hurting share prices.'
      },
      {
        eventType: MacroEventType.OIL_SHOCK,
        target: 'Energy',
        expectedSign: 1,
        rationale: 'Oil shocks directly benefit energy producers through higher revenues.'
      }
    ],
    [MacroEventType.CREDIT_STRESS]: [
      {
        eventType: MacroEventType.CREDIT_STRESS,
        target: 'Financials',
        expectedSign: -1,
        rationale: 'Credit stress undermines banks and financial intermediaries due to default risks.'
      },
      {
        eventType: MacroEventType.CREDIT_STRESS,
        target: 'Gold',
        expectedSign: 1,
        rationale: 'During credit stress investors may flock to safe‑haven assets such as gold.'
      }
    ],
    [MacroEventType.TERM_PREMIUM_MOVE]: [
      {
        eventType: MacroEventType.TERM_PREMIUM_MOVE,
        target: 'Real Estate',
        expectedSign: -1,
        rationale: 'An increase in the term premium lifts long‑term yields, pressuring interest‑rate sensitive sectors like real estate.'
      }
    ],
    [MacroEventType.FISCAL_HEADLINE]: [
      {
        eventType: MacroEventType.FISCAL_HEADLINE,
        target: 'Defence',
        expectedSign: 1,
        rationale: 'Fiscal headlines involving defence spending support defence contractors.'
      }
    ]
  };

  /**
   * Interpret macro events into expected transmission paths. Multiple events can generate multiple paths.
   */
  public interpret(events: MacroEvent[]): AgentArtifact<ExpectedPath[]> {
    const paths: ExpectedPath[] = [];
    const warnings: string[] = [];
    events.forEach(event => {
      const eventMappings = this.mappings[event.type];
      if (eventMappings) {
        // Clone each mapping and attach rationale
        eventMappings.forEach(mapping => {
          paths.push({ ...mapping });
        });
      } else {
        warnings.push(`No mapping defined for event type ${event.type}`);
      }
    });
    return {
      value: paths,
      confidence: paths.length > 0 ? 1.0 : 0.0,
      rationale: paths.length > 0
        ? 'Used static heuristic mappings to derive expected sector impacts.'
        : 'No expected paths could be derived for the provided events.',
      warnings,
      ruleId: 'macroInterpreter/staticMappings',
      ruleVersion: '1.0.0',
      nextAction: warnings.length > 0 ? 'Review unhandled event types' : undefined
    };
  }
}

/**
 * A cross‑asset analyst that evaluates realised market movements against expected paths.
 */
export class CrossAssetAnalystAgent {
  /**
   * Evaluate the expected paths against a market snapshot to classify transmission edges.
   * @param expectedPaths List of expected transmission paths
   * @param snapshot Latest market snapshot containing proxies for sectors/commodities
   */
  public evaluate(expectedPaths: ExpectedPath[], snapshot: MarketSnapshot): AgentArtifact<TransmissionEdge[]> {
    const edges: TransmissionEdge[] = [];
    const warnings: string[] = [];
    expectedPaths.forEach(path => {
      // Determine observed change from market snapshot. If not available, mark state as NOT_AVAILABLE.
      let observedChange: number | undefined;
      let state: TransmissionState;
      // Look for the target in sectors first, fallback to commodities or rates.
      if (snapshot.sectors && path.target in snapshot.sectors) {
        observedChange = snapshot.sectors[path.target];
      } else if (snapshot.commodities && path.target in snapshot.commodities) {
        observedChange = snapshot.commodities[path.target];
      } else if (snapshot.rates && path.target in snapshot.rates) {
        observedChange = snapshot.rates[path.target];
      } else {
        state = TransmissionState.NOT_AVAILABLE;
        edges.push({
          eventId: path.eventType,
          target: path.target,
          expectedSign: path.expectedSign,
          state,
          commentary: 'No market data available for target'
        });
        return;
      }

      // If observedChange is undefined, treat as unknown.
      if (observedChange === undefined) {
        state = TransmissionState.UNKNOWN;
        edges.push({
          eventId: path.eventType,
          target: path.target,
          expectedSign: path.expectedSign,
          state,
          commentary: 'Market change undefined'
        });
        return;
      }

      // Evaluate sign and magnitude relative to expectedSign
      const signMatch = Math.sign(observedChange) === Math.sign(path.expectedSign);
      const magnitude = Math.abs(observedChange);
      if (!signMatch) {
        state = TransmissionState.BROKEN;
      } else {
        // Determine strength thresholds: >3% strong, 1–3% weak, <1% delayed/weak
        if (magnitude >= 0.03) {
          state = TransmissionState.STRONG;
        } else if (magnitude >= 0.01) {
          state = TransmissionState.WEAK;
        } else {
          state = TransmissionState.DELAYED;
        }
      }
      edges.push({
        eventId: path.eventType,
        target: path.target,
        expectedSign: path.expectedSign,
        observedChange,
        state,
        commentary: signMatch
          ? `Observed change ${observedChange.toFixed(4)} with expected sign ${path.expectedSign}`
          : `Observed sign ${observedChange.toFixed(4)} contradicts expected sign ${path.expectedSign}`
      });
    });
    return {
      value: edges,
      confidence: edges.length > 0 ? 1.0 : 0.0,
      rationale: 'Compared expected paths to market snapshot values using simple threshold rules.',
      warnings,
      ruleId: 'crossAssetAnalyst/simpleComparison',
      ruleVersion: '1.0.0',
      nextAction: undefined
    };
  }
}

/**
 * The synthesis lead combines expected and realised transmission information into a cohesive summary.
 */
export class SynthesisLeadAgent {
  /**
   * Synthesise a narrative from expected and realised edges. It highlights strong, weak, delayed and broken links.
   */
  public synthesise(analysis: TransmissionAnalysis): AgentArtifact<string> {
    const edges = analysis.realised.value;
    const summaries: string[] = [];
    const byState: Record<TransmissionState, TransmissionEdge[]> = {
      [TransmissionState.STRONG]: [],
      [TransmissionState.WEAK]: [],
      [TransmissionState.DELAYED]: [],
      [TransmissionState.BROKEN]: [],
      [TransmissionState.UNKNOWN]: [],
      [TransmissionState.NOT_AVAILABLE]: [],
      [TransmissionState.LOW_CONFIDENCE]: [],
      [TransmissionState.MANUAL_REVIEW]: [],
      [TransmissionState.OK]: []
    };
    edges.forEach(edge => {
      byState[edge.state] = byState[edge.state] || [];
      byState[edge.state].push(edge);
    });
    if (byState[TransmissionState.STRONG].length > 0) {
      summaries.push(
        `Strong transmissions: ${byState[TransmissionState.STRONG]
          .map(e => `${e.target} reacted ${e.observedChange !== undefined ? e.observedChange.toFixed(2) : ''}`)
          .join(', ')}.`
      );
    }
    if (byState[TransmissionState.WEAK].length > 0) {
      summaries.push(
        `Weak transmissions: ${byState[TransmissionState.WEAK]
          .map(e => `${e.target} moved slightly (${e.observedChange !== undefined ? e.observedChange.toFixed(2) : ''})`)
          .join(', ')}.`
      );
    }
    if (byState[TransmissionState.DELAYED].length > 0) {
      summaries.push(
        `Delayed or muted reactions: ${byState[TransmissionState.DELAYED]
          .map(e => e.target)
          .join(', ')} need more time to confirm.`
      );
    }
    if (byState[TransmissionState.BROKEN].length > 0) {
      summaries.push(
        `Broken transmissions: ${byState[TransmissionState.BROKEN]
          .map(e => `${e.target} moved against expectations (${e.observedChange !== undefined ? e.observedChange.toFixed(2) : ''})`)
          .join(', ')}.`
      );
    }
    if (summaries.length === 0) {
      summaries.push('No significant transmissions detected.');
    }
    const note = summaries.join(' ');
    return {
      value: note,
      confidence: 1.0,
      rationale: 'Grouped transmissions by state and summarised into human‑readable sentences.',
      warnings: [],
      ruleId: 'synthesisLead/summary',
      ruleVersion: '1.0.0',
      nextAction: undefined
    };
  }
}