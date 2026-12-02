import { describe, it, expect } from 'vitest';
import { parseCodeowners, resolveOwner } from './owner.js';

const CODEOWNERS = `
# comment
* @org/core
/packages/core/** @org/core-team
/packages/cli/** @org/cli-team
*.md @org/docs
`;

describe('parseCodeowners', () => {
  it('parses entries and skips comments', () => {
    const e = parseCodeowners(CODEOWNERS);
    expect(e.length).toBe(4);
    expect(e[0].handles).toEqual(['@org/core']);
  });
});

describe('resolveOwner', () => {
  it('matches changed files via CODEOWNERS', () => {
    const o = resolveOwner({
      codeowners: CODEOWNERS,
      changedFiles: [{ path: 'packages/core/src/a.ts' }, { path: 'packages/core/src/b.ts' }],
    });
    expect(o.source).toBe('codeowners');
    expect(o.handle).toBe('@org/core-team');
  });
  it('falls back to commit author', () => {
    const o = resolveOwner({ codeowners: '/packages/core/** @org/core-team', changedFiles: [{ path: 'random.txt' }], commitAuthor: '@alice' });
    expect(o.source).toBe('commit-author');
    expect(o.handle).toBe('@alice');
  });
  it('returns unknown when nothing matches', () => {
    const o = resolveOwner({});
    expect(o.source).toBe('unknown');
  });
  it('picks the most-matched owner across files', () => {
    const o = resolveOwner({
      codeowners: CODEOWNERS,
      changedFiles: [{ path: 'packages/core/a.ts' }, { path: 'packages/cli/b.ts' }, { path: 'packages/core/c.ts' }],
    });
    expect(o.handle).toBe('@org/core-team');
  });
});
