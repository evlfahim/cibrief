import { describe, it, expect } from 'vitest';
import { buildNextAction } from './next.js';

describe('buildNextAction', () => {
  it('returns rerun, open-file and inspect-log', () => {
    const a = buildNextAction({
      repro: 'npx vitest run src/foo.test.ts',
      errorLines: ['Error in src/foo.test.ts: expected 1'],
      changedFiles: [{ path: 'src/foo.ts' }],
    });
    expect(a.rerun).toBe('npx vitest run src/foo.test.ts');
    expect(a.openFile).toBe('open src/foo.test.ts');
    expect(a.inspectLog).toBeTruthy();
    expect(a.summary).toContain('npx vitest');
  });

  it('falls back to first changed file when no file in errors', () => {
    const a = buildNextAction({
      repro: 'npm test',
      changedFiles: [{ path: 'src/bar.ts' }],
    });
    expect(a.openFile).toBe('open src/bar.ts');
  });

  it('builds GitHub run URL from env', () => {
    const a = buildNextAction({
      repro: 'npm test',
      env: { GITHUB_RUN_ID: '123', GITHUB_SERVER_URL: 'https://github.com', GITHUB_REPOSITORY: 'o/r' },
    });
    expect(a.inspectLog).toContain('actions/runs/123');
  });

  it('falls back to PR context when no run id', () => {
    const a = buildNextAction({ repro: 'npm test', context: { prNumber: 7 } });
    expect(a.inspectLog).toContain('#7');
  });

  it('uses failing command when repro missing', () => {
    const a = buildNextAction({ repro: '', failingCommand: 'npm run build' });
    expect(a.rerun).toBe('npm run build');
  });
});
