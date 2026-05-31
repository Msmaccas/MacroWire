import { MacroInterpreterAgent, CrossAssetAnalystAgent, SynthesisLeadAgent } from '@macrowire/agents';
import { MacroEventType, TransmissionState } from '@macrowire/core';

describe('Agents', () => {
  test('MacroInterpreterAgent produces expected paths', () => {
    const agent = new MacroInterpreterAgent();
    const events = [
      { id: 'x', type: MacroEventType.CPI_SURPRISE, timestamp: new Date().toISOString() }
    ];
    const artifact = agent.interpret(events);
    expect(artifact.value.length).toBeGreaterThan(0);
    const first = artifact.value[0];
    expect(first.eventType).toBe(MacroEventType.CPI_SURPRISE);
    expect(first.target).toBeDefined();
    expect(first.expectedSign).toBeDefined();
    expect(artifact.confidence).toBeGreaterThan(0);
  });

  test('CrossAssetAnalystAgent evaluates expected paths correctly', () => {
    const crossAgent = new CrossAssetAnalystAgent();
    const expectedPaths = [
      {
        eventType: MacroEventType.OIL_SHOCK,
        target: 'Energy',
        expectedSign: 1,
        rationale: 'test'
      },
      {
        eventType: MacroEventType.OIL_SHOCK,
        target: 'Airlines',
        expectedSign: -1,
        rationale: 'test'
      }
    ];
    const snapshot = {
      timestamp: new Date().toISOString(),
      rates: {},
      fx: {},
      sectors: {
        Energy: 0.04,
        Airlines: -0.03
      },
      commodities: {}
    };
    const result = crossAgent.evaluate(expectedPaths, snapshot);
    expect(result.value.length).toBe(2);
    const energyEdge = result.value.find(e => e.target === 'Energy');
    expect(energyEdge?.state).toBe(TransmissionState.STRONG);
    const airlinesEdge = result.value.find(e => e.target === 'Airlines');
    expect(airlinesEdge?.state).toBe(TransmissionState.STRONG);
  });

  test('SynthesisLeadAgent summarises transmissions', () => {
    const synth = new SynthesisLeadAgent();
    const analysis = {
      expected: {
        value: [],
        confidence: 1,
        rationale: '',
        warnings: [],
        ruleId: '',
        ruleVersion: ''
      },
      realised: {
        value: [
          {
            eventId: 'event1',
            target: 'Tech',
            expectedSign: -1,
            observedChange: -0.04,
            state: TransmissionState.STRONG,
            commentary: ''
          },
          {
            eventId: 'event2',
            target: 'Utilities',
            expectedSign: -1,
            observedChange: -0.009,
            state: TransmissionState.DELAYED,
            commentary: ''
          }
        ],
        confidence: 1,
        rationale: '',
        warnings: [],
        ruleId: '',
        ruleVersion: ''
      }
    };
    const note = synth.synthesise(analysis);
    expect(typeof note.value).toBe('string');
    expect(note.value).toContain('Strong transmissions');
    expect(note.value).toContain('Delayed');
  });
});