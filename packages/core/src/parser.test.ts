import { describe, it, expect } from 'vitest';
import { parseLog } from './parser.js';

const SAMPLE = `
$ npm test
> vitest run

 FAIL  src/foo.test.ts
  × should work
    AssertionError: expected 1 to be 2

Test Files  1 failed (1)
      Tests  1 failed (1)

exit code: 1
`;

describe('parseLog', () => {
  it('extracts exit code and error lines', () => {
    const { step } = parseLog(SAMPLE, 'npm test');
    expect(step.exitCode).toBe(1);
    expect(step.errorLines.length).toBeGreaterThan(0);
    expect(step.errorLines.some((l) => /AssertionError/.test(l))).toBe(true);
  });
  it('extracts failing step name', () => {
    const { step } = parseLog(SAMPLE, 'npm test');
    expect(step.name).toBeTruthy();
  });
  it('extracts changed files from diff lines', () => {
    const log = `diff --git a/src/a.ts b/src/a.ts\ndiff --git a/src/b.ts b/src/b.ts\n`;
    const { changedFiles } = parseLog(log);
    expect(changedFiles.map((f) => f.path)).toEqual(['src/a.ts', 'src/b.ts']);
  });
  it('handles empty log', () => {
    const { step, changedFiles } = parseLog('');
    expect(step.name).toBe('unknown');
    expect(changedFiles).toEqual([]);
  });
});
