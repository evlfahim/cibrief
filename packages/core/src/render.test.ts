import { describe, it, expect } from 'vitest';
import { generateBrief } from './brief.js';
import { renderMarkdown } from './render-markdown.js';
import { renderHtml } from './render-html.js';

const LOG = `
$ npm test
> vitest run
FAIL  src/foo.test.ts
Error: expected 1 to be 2
AssertionError: expected 1 to be 2
exit code 1
`;

const input = {
  log: LOG,
  failingCommand: 'npm test',
  changedFiles: [{ path: 'src/foo.test.ts', additions: 3, deletions: 1 }],
  codeowners: 'src/** @team/core\n',
  commitAuthor: '@dev',
  scripts: { test: 'vitest run' },
  context: { prNumber: 42, branch: 'feat/x', commitSha: 'abcdef1234567890' },
  env: { GITHUB_RUN_ID: '123', GITHUB_REPOSITORY: 'org/repo', GITHUB_SERVER_URL: 'https://github.com' },
};

describe('generateBrief', () => {
  it('produces a complete brief', () => {
    const b = generateBrief(input, new Date('2026-01-01T00:00:00Z'));
    expect(b.status).toBe('failed');
    expect(b.kind).toBe('test');
    expect(b.owner.handle).toBe('@team/core');
    expect(b.repro).toContain('vitest');
    expect(b.nextAction.rerun).toBeTruthy();
    expect(b.generatedAt).toBe('2026-01-01T00:00:00.000Z');
    expect(b.context.prNumber).toBe(42);
  });
});

describe('renderMarkdown', () => {
  it('renders headline, sections and owner', () => {
    const b = generateBrief(input);
    const md = renderMarkdown(b);
    expect(md).toContain('# ');
    expect(md).toContain('## Likely cause');
    expect(md).toContain('## Repro');
    expect(md).toContain('@team/core');
    expect(md).toContain('## Next action');
    expect(md).toContain('src/foo.test.ts');
  });
});

describe('renderHtml', () => {
  it('renders a self-contained html document', () => {
    const b = generateBrief(input);
    const html = renderHtml(b);
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('<style>');
    expect(html).toContain('@team/core');
    expect(html).toContain('src/foo.test.ts');
    expect(html).not.toContain('<script src=');
  });

  it('escapes HTML in error lines', () => {
    const b = generateBrief({ log: 'Error: <script>alert(1)</script>\nexit code 1', failingCommand: 'npm test' });
    const html = renderHtml(b);
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
  });
});
