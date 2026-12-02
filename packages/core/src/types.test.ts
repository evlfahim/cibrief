import { describe, it, expect } from 'vitest';
import type { CIBriefInput, Brief, FailureKind, NextAction, Owner, FailingStep } from './index.js';

describe('types', () => {
  it('accepts a full CIBriefInput', () => {
    const input: CIBriefInput = {
      log: 'error: boom',
      failingCommand: 'npm test',
      changedFiles: [{ path: 'src/a.ts', additions: 1, deletions: 0, status: 'modified' }],
      codeowners: '* @team/core',
      commitAuthor: '@dev',
      scripts: { test: 'vitest run' },
      repoRoot: '/repo',
      env: { CI: 'true' },
      context: { prNumber: 1, branch: 'feat', commitSha: 'abc' },
    };
    expect(input.log).toBe('error: boom');
  });
  it('accepts a full Brief', () => {
    const kind: FailureKind = 'test';
    const step: FailingStep = { name: 'npm test', exitCode: 1, errorLines: ['x'], excerpt: 'x' };
    const owner: Owner = { pattern: '*', handle: '@team/core', source: 'codeowners' };
    const nextAction: NextAction = { rerun: 'npm test', summary: 'rerun' };
    const brief: Brief = {
      headline: 'h', status: 'failed', kind, step, likelyCause: 'c', repro: 'npm test',
      owner, nextAction, changedFiles: [], generatedAt: new Date().toISOString(),
      context: { prNumber: 1 },
    };
    expect(brief.kind).toBe('test');
  });
});
