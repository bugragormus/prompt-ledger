import { describe, expect, it } from 'vitest';
import { INITIAL_DEMO_DATA } from '../data/seed';
import { buildBailoCardExport, exportWorkspaceAsBailoJson } from './bailoExport';
import { buildPythonSnippet, buildTypeScriptSnippet } from './snippets';

describe('Bailo-compatible JSON export', () => {
  it('exports a single feature card with model, prompt, cost, and guardrails', () => {
    const project = INITIAL_DEMO_DATA.projects[0];
    const card = INITIAL_DEMO_DATA.cards[0];
    const exported = buildBailoCardExport(project, card, INITIAL_DEMO_DATA.prompts, INITIAL_DEMO_DATA.guardrails);

    expect(exported.schemaVersion).toBe('bailo-compatible/v1');
    expect(exported.metadata.overview.name).toBe(card.name);
    expect(exported.metadata.modelRuntime.modelId).toBe(card.modelId);
    expect(exported.metadata.activePrompt?.versionNumber).toBe(2);
    expect(exported.metadata.costEstimate?.monthlyTotalUsd).toBeGreaterThan(0);
  });

  it('flags critical HTTP 400 issues inside exported Carbon XHIGH card', () => {
    const bundle = JSON.parse(exportWorkspaceAsBailoJson(INITIAL_DEMO_DATA));
    const carbon = bundle.modelCards.find((m: { metadata: { overview: { slug: string } } }) =>
      m.metadata.overview.slug === 'deep-architecture-reviewer',
    );
    expect(bundle.modelCardCount).toBe(INITIAL_DEMO_DATA.cards.length);
    expect(carbon.metadata.guardrails.liveCriticalIssues.length).toBeGreaterThan(0);
  });
});

describe('Interactions API snippets', () => {
  it('includes HTTP 400 warning comments when card config is invalid', () => {
    const carbonCard = INITIAL_DEMO_DATA.cards.find((c) => c.slug === 'deep-architecture-reviewer')!;
    const py = buildPythonSnippet(carbonCard);
    const ts = buildTypeScriptSnippet(carbonCard);

    expect(py).toContain('# WARNING [HTTP_400]');
    expect(py).toContain('background=True');
    expect(ts).toContain('// WARNING [HTTP_400]');
    expect(ts).toContain('background: true');
  });
});
