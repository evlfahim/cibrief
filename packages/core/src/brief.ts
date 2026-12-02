/**
 * Brief generator: wire parser, classifier, repro, owner and next-action
 * into a single one-page Brief.
 */

import type { Brief, CIBriefInput, FailureKind } from './types.js';
import { parseLog } from './parser.js';
import { classify } from './classifier.js';
import { buildRepro } from './repro.js';
import { resolveOwner } from './owner.js';
import { buildNextAction } from './next.js';

const KIND_LABEL: Record<FailureKind, string> = {
  test: 'Test failure',
  build: 'Build failure',
  lint: 'Lint failure',
  typecheck: 'Typecheck failure',
  dependency: 'Dependency failure',
  infra: 'Infrastructure failure',
  unknown: 'Unknown failure',
};

function likelyCause(kind: FailureKind, errorLines: string[], excerpt: string): string {
  const first = errorLines[0];
  if (first) return `${KIND_LABEL[kind]}: ${first}`;
  const excerptLine = excerpt.split('\n').map((l) => l.trim()).find((l) => l);
  if (excerptLine) return `${KIND_LABEL[kind]}: ${excerptLine}`;
  return `${KIND_LABEL[kind]} — see the log excerpt below.`;
}

export function generateBrief(input: CIBriefInput, now: Date = new Date()): Brief {
  const { step, changedFiles: parsedFiles } = parseLog(input.log ?? '', input.failingCommand);
  const changedFiles = input.changedFiles && input.changedFiles.length ? input.changedFiles : parsedFiles;
  const kind = classify(step, input.failingCommand);
  const repro = buildRepro({
    failingCommand: input.failingCommand,
    scripts: input.scripts,
    errorLines: step.errorLines,
    excerpt: step.excerpt,
  });
  const owner = resolveOwner({
    codeowners: input.codeowners,
    changedFiles,
    commitAuthor: input.commitAuthor,
  });
  const nextAction = buildNextAction({
    repro,
    failingCommand: input.failingCommand,
    changedFiles,
    errorLines: step.errorLines,
    excerpt: step.excerpt,
    env: input.env,
    context: input.context,
  });

  const status: Brief['status'] =
    step.exitCode !== undefined ? (step.exitCode === 0 ? 'passed' : 'failed') : 'unknown';

  const headline =
    status === 'passed'
      ? `${step.name} passed`
      : `${step.name} failed${step.exitCode !== undefined ? ` (exit ${step.exitCode})` : ''}`;

  return {
    headline,
    status,
    kind,
    step,
    likelyCause: likelyCause(kind, step.errorLines, step.excerpt),
    repro,
    owner,
    nextAction,
    changedFiles,
    generatedAt: now.toISOString(),
    context: {
      prNumber: input.context?.prNumber,
      branch: input.context?.branch,
      commitSha: input.context?.commitSha,
      repoRoot: input.repoRoot,
    },
  };
}
