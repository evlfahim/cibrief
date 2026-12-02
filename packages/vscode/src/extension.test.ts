import { describe, it, expect } from 'vitest';
import { activate, buildBrief, renderBriefHtml } from './extension.js';

const SAMPLE_LOG = `npm test
FAIL src/foo.test.ts
  ✕ should work
Error: expected true to be false
✖ 1 failed
`;

describe('vscode extension', () => {
  it('activates without vscode module', async () => {
    await expect(activate()).resolves.toBeUndefined();
  });

  it('builds a brief from raw input', () => {
    const brief = buildBrief({ log: SAMPLE_LOG, failingCommand: 'npm test' });
    expect(brief.headline).toBeTruthy();
    expect(brief.kind).toBe('test');
  });

  it('renders a self-contained HTML brief', () => {
    const brief = buildBrief({ log: SAMPLE_LOG, failingCommand: 'npm test' });
    const html = renderBriefHtml(brief);
    expect(html).toContain('<html');
    expect(html).toContain('CIBrief');
  });
});
