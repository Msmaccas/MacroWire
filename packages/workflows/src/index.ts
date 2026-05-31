import {
  ProviderResult,
  MacroEvent,
  MarketSnapshot,
  TransmissionState
} from '@macrowire/core';
import { MacroProvider, MarketDataProvider } from '@macrowire/providers';
import {
  MacroInterpreterAgent,
  CrossAssetAnalystAgent,
  SynthesisLeadAgent,
  TransmissionAnalysis,
  AgentArtifact
} from '@macrowire/agents';

/**
 * The result of a single workflow run, including provider outputs, analysis, note, and timestamp.
 */
export interface WorkflowResult {
  timestamp: string;
  events: ProviderResult<MacroEvent[]>;
  snapshot: ProviderResult<MarketSnapshot>;
  analysis: TransmissionAnalysis;
  note: AgentArtifact<string>;
}

/**
 * MacroWorkflow orchestrates data providers and agents to turn macro events into human‑readable insights.
 */
export class MacroWorkflow {
  private readonly interpreter: MacroInterpreterAgent;
  private readonly analyst: CrossAssetAnalystAgent;
  private readonly synthesiser: SynthesisLeadAgent;
  private readonly ledger: WorkflowResult[] = [];

  constructor(
    private readonly macroProvider: MacroProvider,
    private readonly marketProvider: MarketDataProvider
  ) {
    this.interpreter = new MacroInterpreterAgent();
    this.analyst = new CrossAssetAnalystAgent();
    this.synthesiser = new SynthesisLeadAgent();
  }

  /**
   * Run the full workflow once: fetch data, interpret, evaluate, synthesise, and store ledger entry.
   */
  public async run(): Promise<WorkflowResult> {
    // Fetch macro events and market data in parallel.
    const [eventsResult, snapshotResult] = await Promise.all([
      this.macroProvider.fetchMacroEvents(),
      this.marketProvider.fetchMarketSnapshot()
    ]);
    const events = eventsResult.value;
    const snapshot = snapshotResult.value;

    // Interpret expected paths.
    const expectedPathsArtifact = this.interpreter.interpret(events);
    // Evaluate realised transmissions.
    const realisedEdgesArtifact = this.analyst.evaluate(expectedPathsArtifact.value, snapshot);
    const analysis: TransmissionAnalysis = {
      expected: expectedPathsArtifact,
      realised: realisedEdgesArtifact
    };
    // Synthesise note.
    const note = this.synthesiser.synthesise(analysis);
    const result: WorkflowResult = {
      timestamp: new Date().toISOString(),
      events: eventsResult,
      snapshot: snapshotResult,
      analysis,
      note
    };
    // Append to ledger.
    this.ledger.push(result);
    // Keep only the latest 10 entries.
    if (this.ledger.length > 10) {
      this.ledger.shift();
    }
    return result;
  }

  /**
   * Return the ledger of past runs. Useful for looking back at previous transmissions.
   */
  public getLedger(): WorkflowResult[] {
    return this.ledger.slice();
  }

  /**
   * Expose the interpreter for testing or advanced inspection.
   */
  public getInterpreter(): MacroInterpreterAgent {
    return this.interpreter;
  }
}