import { WorkflowResult } from '@macrowire/workflows';
import { TransmissionState, TransmissionEdge } from '@macrowire/core';

/**
 * Generate a simple morning note from a workflow result. This uses the synthesised note from the run.
 */
export function generateMorningNote(run: WorkflowResult): string {
  return run.note.value;
}

/**
 * Generate a watchlist‑specific implication summary. It filters the realised edges for the given watchlist names
 * and describes whether they show strong, weak, delayed or broken reactions.
 */
export function generateWatchlistImplications(run: WorkflowResult, watchlist: string[]): string {
  const edges = run.analysis.realised.value;
  const filtered = edges.filter(edge => watchlist.includes(edge.target));
  if (filtered.length === 0) {
    return 'No watchlist names have registered any significant reaction yet.';
  }
  const parts: string[] = [];
  filtered.forEach(edge => {
    const direction = edge.observedChange !== undefined ? edge.observedChange.toFixed(2) : 'n/a';
    let descriptor: string;
    switch (edge.state) {
      case TransmissionState.STRONG:
        descriptor = 'is strongly reacting';
        break;
      case TransmissionState.WEAK:
        descriptor = 'is mildly reacting';
        break;
      case TransmissionState.DELAYED:
        descriptor = 'has not yet reacted';
        break;
      case TransmissionState.BROKEN:
        descriptor = 'is moving against expectations';
        break;
      default:
        descriptor = 'shows no clear reaction';
    }
    parts.push(`${edge.target} ${descriptor} (${direction})`);
  });
  return parts.join('; ') + '.';
}

/**
 * Generate a report summarising the last N runs in the ledger.
 */
export function generateLedgerReport(ledger: WorkflowResult[]): string {
  if (ledger.length === 0) {
    return 'No historical runs available yet.';
  }
  const lines = ledger.map(run => {
    const date = new Date(run.timestamp).toLocaleString();
    const summary = run.note.value;
    return `Run ${date}: ${summary}`;
  });
  return lines.join('\n');
}