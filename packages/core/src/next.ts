/**
 * Next-action generator: produce rerun, open-file and inspect-log commands.
 */

import type { ChangedFile, NextAction } from './types.js';

export interface NextActionInput {
  repro: string;
  failingCommand?: string;
  changedFiles?: ChangedFile[];
  errorLines?: string[];
  excerpt?: string;
  env?: Record<string, string>;
  context?: { prNumber?: number; branch?: string; commitSha?: string };
}

const FILE_RE = /([\w./-]+\.(?:ts|tsx|js|jsx|mjs|cjs|py|rs|go|java|rb|php|cs|json|yml|yaml|toml|md))/i;

function firstFile(input: NextActionInput): string | undefined {
  const text = [...(input.errorLines ?? []), input.excerpt ?? ''].join('\n');
  const m = text.match(FILE_RE);
  if (m) return m[1];
  if (input.changedFiles && input.changedFiles.length) return input.changedFiles[0].path;
  return undefined;
}

function inspectLog(input: NextActionInput): string {
  const env = input.env ?? {};
  const runId = env.GITHUB_RUN_ID || env.CI_RUN_ID || env.BUILD_ID;
  if (runId) {
    if (env.GITHUB_SERVER_URL && env.GITHUB_REPOSITORY) {
      return `open https://${env.GITHUB_SERVER_URL.replace(/^https?:\/\//, '')}/${env.GITHUB_REPOSITORY}/actions/runs/${runId}`;
    }
    return `inspect CI run ${runId}`;
  }
  if (input.context?.prNumber) return `open PR #${input.context.prNumber} checks`;
  return 'inspect CI log';
}

export function buildNextAction(input: NextActionInput): NextAction {
  const rerun = input.repro?.trim() || input.failingCommand?.trim() || 'npm test';
  const file = firstFile(input);
  const openFile = file ? `open ${file}` : undefined;
  const inspectLogCmd = inspectLog(input);
  const summary = file
    ? `Rerun with \`${rerun}\`, then open ${file}`
    : `Rerun with \`${rerun}\` and inspect the log`;
  return { rerun, openFile, inspectLog: inspectLogCmd, summary };
}
