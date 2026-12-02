import { describe, it, expect } from 'vitest';
import { buildRepro } from './repro.js';

describe('buildRepro', () => {
  it('targets a failing test file with vitest', () => {
    const r = buildRepro({ failingCommand: 'npm test', scripts: { test: 'vitest run' }, errorLines: ['FAIL src/foo.test.ts'], excerpt: '' });
    expect(r).toBe('npx vitest run src/foo.test.ts');
  });

  it('maps failing command to package script', () => {
    const r = buildRepro({ failingCommand: 'npm run build', scripts: { build: 'tsc' } });
    expect(r).toBe('npm run build');
  });

  it('falls back to raw failing command', () => {
    expect(buildRepro({ failingCommand: 'make check' })).toBe('make check');
  });

  it('falls back to npm test when nothing known', () => {
    expect(buildRepro({})).toBe('npm test');
  });

  it('uses pytest for python tests', () => {
    const r = buildRepro({ failingCommand: 'pytest', errorLines: ['test_foo.py::test_bar FAILED'] });
    expect(r).toBe('pytest test_foo.py');
  });
});
