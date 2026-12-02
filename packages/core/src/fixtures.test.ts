import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseLog } from './parser.js';
import { classify } from './classifier.js';
import { resolveOwner, parseCodeowners } from './owner.js';
import { generateBrief } from './brief.js';
import { renderMarkdown } from './render-markdown.js';
import { renderHtml } from './render-html.js';

const here = dirname(fileURLToPath(import.meta.url));
const fixture = (name: string) => readFileSync(join(here, '..', 'test', 'fixtures', name), 'utf8');

describe('fixture-based parser', () => {
  it('parses test-failure fixture', () => {
    const { step } = parseLog(fixture('test-failure.log'), 'npm test');
    expect(step.exitCode).toBe(1);
    expect(step.errorLines.some((l) => /AssertionError/.test(l))).toBe(true);
  });
  it('parses typecheck-failure fixture', () => {
    const { step } = parseLog(fixture('typecheck-failure.log'), 'npx tsc --noEmit');
    expect(step.exitCode).toBe(2);
    expect(step.errorLines.some((l) => /TS2322/.test(l))).toBe(true);
  });
  it('parses changed files fixture', () => {
    const { changedFiles } = parseLog(fixture('changed-files.txt'));
    expect(changedFiles.map((f) => f.path)).toEqual(['src/foo.ts', 'src/bar.ts']);
  });
});

describe('fixture-based classifier', () => {
  const cases: Array<[string, string]> = [
    ['test-failure.log', 'test'],
    ['typecheck-failure.log', 'typecheck'],
    ['lint-failure.log', 'lint'],
    ['dependency-failure.log', 'dependency'],
    ['infra-failure.log', 'infra'],
    ['build-failure.log', 'build'],
  ];
  for (const [file, kind] of cases) {
    it(`classifies ${file} as ${kind}`, () => {
      const { step } = parseLog(fixture(file));
      expect(classify(step)).toBe(kind);
    });
  }
});

describe('fixture-based owner lookup', () => {
  it('parses CODEOWNERS fixture', () => {
    const entries = parseCodeowners(fixture('codeowners.txt'));
    expect(entries.length).toBe(4);
  });
  it('resolves owner from CODEOWNERS fixture', () => {
    const o = resolveOwner({
      codeowners: fixture('codeowners.txt'),
      changedFiles: [{ path: 'packages/core/src/a.ts' }, { path: 'packages/core/src/b.ts' }],
    });
    expect(o.source).toBe('codeowners');
    expect(o.handle).toBe('@org/core-team');
  });
  it('falls back to commit author when no match', () => {
    const o = resolveOwner({
      codeowners: fixture('codeowners.txt'),
      changedFiles: [{ path: 'src/foo.test.ts' }],
      commitAuthor: '@alice',
    });
    expect(o.source).toBe('commit-author');
    expect(o.handle).toBe('@alice');
  });
});

describe('fixture-based renderer', () => {
  const input = {
    log: fixture('test-failure.log'),
    failingCommand: 'npm test',
    changedFiles: [{ path: 'packages/core/src/a.ts' }],
    codeowners: fixture('codeowners.txt'),
    commitAuthor: '@dev',
    scripts: { test: 'vitest run' },
    context: { prNumber: 7, branch: 'feat/x' },
  };
  it('generates a brief from fixture log', () => {
    const b = generateBrief(input, new Date('2026-01-01T00:00:00Z'));
    expect(b.kind).toBe('test');
    expect(b.status).toBe('failed');
    expect(b.owner.handle).toBe('@org/core-team');
  });
  it('renders markdown and html from fixture brief', () => {
    const b = generateBrief(input);
    const md = renderMarkdown(b);
    const html = renderHtml(b);
    expect(md).toContain('## Likely cause');
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('@org/core-team');
  });
});

describe('fixture-based parser (build)', () => {
  it('parses build-failure fixture', () => {
    const { step } = parseLog(fixture('build-failure.log'), 'npm run build');
    expect(step.errorLines.some((l) => /SyntaxError/.test(l))).toBe(true);
  });
});

describe('fixture-based renderer details', () => {
  it('markdown contains repro, owner and next action', () => {
    const b = generateBrief({
      log: fixture('test-failure.log'),
      failingCommand: 'npm test',
      changedFiles: [{ path: 'packages/core/src/a.ts' }],
      codeowners: fixture('codeowners.txt'),
      scripts: { test: 'vitest run' },
      context: { prNumber: 7 },
    });
    const md = renderMarkdown(b);
    expect(md).toContain('@org/core-team');
    expect(md).toMatch(/repro|next/i);
  });
  it('html escapes fixture content', () => {
    const b = generateBrief({
      log: fixture('test-failure.log'),
      failingCommand: 'npm test',
      changedFiles: [{ path: 'packages/core/src/a.ts' }],
      codeowners: fixture('codeowners.txt'),
      scripts: { test: 'vitest run' },
    });
    const html = renderHtml(b);
    expect(html).not.toContain('<script>alert');
    expect(html).toContain('<!doctype html>');
  });
});

describe('fixture-based parser (infra/dependency)', () => {
  it('parses infra-failure fixture', () => {
    const { step } = parseLog(fixture('infra-failure.log'));
    expect(step.errorLines.length).toBeGreaterThan(0);
  });
  it('parses dependency-failure fixture', () => {
    const { step } = parseLog(fixture('dependency-failure.log'));
    expect(step.errorLines.some((l) => /left-pad|ERR_PNPM/.test(l))).toBe(true);
  });
});
