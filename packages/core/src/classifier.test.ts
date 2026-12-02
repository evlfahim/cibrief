import { describe, it, expect } from 'vitest';
import { classify } from './classifier.js';
import type { FailingStep } from './types.js';

function step(partial: Partial<FailingStep>): FailingStep {
  return { name: '', errorLines: [], excerpt: '', ...partial };
}

describe('classify', () => {
  it('classifies test failures', () => {
    const s = step({ name: 'npm test', errorLines: ['FAIL src/a.test.ts', 'AssertionError: expected 1 to be 2'] });
    expect(classify(s)).toBe('test');
  });
  it('classifies typecheck failures', () => {
    const s = step({ name: 'tsc --noEmit', errorLines: ['src/a.ts(1,5): error TS2322: Type X is not assignable'] });
    expect(classify(s)).toBe('typecheck');
  });
  it('classifies lint failures', () => {
    const s = step({ name: 'eslint .', errorLines: ['src/a.ts:3:7 error no-unused-vars'] });
    expect(classify(s)).toBe('lint');
  });
  it('classifies dependency failures', () => {
    const s = step({ name: 'pnpm install', errorLines: ['ERR_PNPM_NO_MATCHING_VERSION: No matching version found'] });
    expect(classify(s)).toBe('dependency');
  });
  it('classifies build failures', () => {
    const s = step({ name: 'npm run build', errorLines: ['Module parse failed: Unexpected token'] });
    expect(classify(s)).toBe('build');
  });
  it('classifies infra failures', () => {
    const s = step({ name: 'ci', errorLines: ['Error: timeout exceeded while waiting for service'] });
    expect(classify(s)).toBe('infra');
  });
  it('returns unknown for empty step', () => {
    expect(classify(step({}))).toBe('unknown');
  });
});
