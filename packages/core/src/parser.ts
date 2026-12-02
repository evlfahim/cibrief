import type { ChangedFile, FailingStep } from './types.js';

const ERROR_PATTERNS = [
  /\berror\b/i,
  /\bfailed\b/i,
  /\bfailed\s+(test|suite|spec|build|step)/i,
  /\bFAIL\b/,
  /\bError:/,
  /\bERROR\b/,
  /\bexception\b/i,
  /\bpanic\b/i,
  /\bfatal\b/i,
  /\bcannot\b/i,
  /\bnot found\b/i,
  /\bAssertionError\b/,
  /\bSyntaxError\b/,
  /\bTypeError\b/,
  /\bReferenceError\b/,
  /\bTS\d{3,4}\b/,
  /\bERR_[A-Z_]+\b/,
  /\bERR_PNPM_\w+/,
];

const EXIT_CODE_PATTERNS = [
  /exit(?:ed| code| status)?[:= ]+(\d+)/i,
  /exit code[:= ]+(\d+)/i,
  /process completed with exit code[:= ]+(\d+)/i,
  /command failed with exit code[:= ]+(\d+)/i,
  /\b(\d+)\s*(?:exited|exited with)\b/i,
  /\bcode[:= ]+(\d+)\b/i,
];

const STEP_PATTERNS = [
  /^\s*(?:\$|>)\s*(.+)$/,
  /^\s*(?:run|running|step|script)[:\s]+(.+)$/i,
  /^\s*(?:Run|Execute|Executing)\s+(.+)$/i,
  /^\s*(?:npm|pnpm|yarn|npx|node|cargo|go|make|pytest|vitest|tsc)\b.*$/,
];

function extractExitCode(lines: string[]): number | undefined {
  for (let i = lines.length - 1; i >= 0; i--) {
    for (const re of EXIT_CODE_PATTERNS) {
      const m = lines[i].match(re);
      if (m) {
        const n = parseInt(m[1], 10);
        if (!isNaN(n) && n >= 0 && n < 1000) return n;
      }
    }
  }
  return undefined;
}

function extractErrorLines(lines: string[], max = 8): string[] {
  const hits: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (ERROR_PATTERNS.some((re) => re.test(trimmed))) hits.push(trimmed);
  }
  // dedupe preserving order
  const seen = new Set<string>();
  const out: string[] = [];
  for (const h of hits) {
    if (!seen.has(h)) { seen.add(h); out.push(h); }
    if (out.length >= max) break;
  }
  return out;
}

function extractStepName(lines: string[], fallback?: string): string {
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i].trim();
    if (!line) continue;
    for (const re of STEP_PATTERNS) {
      const m = line.match(re);
      if (m) {
        const name = (m[1] ?? line).trim();
        if (name && !/^(error|fail|warn|info|ok|pass)\b/i.test(name)) return name;
      }
      if (/^(npm|pnpm|yarn|npx|node|cargo|go|make|pytest|vitest|tsc)\b/.test(line)) return line;
    }
  }
  return fallback ?? 'unknown';
}

function extractChangedFiles(lines: string[]): ChangedFile[] {
  const files: ChangedFile[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    let m = line.match(/^diff --git a\/(.+?) b\/(.+)$/);
    if (m) {
      const path = m[2];
      if (!seen.has(path)) { seen.add(path); files.push({ path, status: 'modified' }); }
      continue;
    }
    m = line.match(/^(?:modified|added|deleted|renamed):\s+(.+)$/i);
    if (m) {
      const path = m[1].trim();
      if (!seen.has(path)) { seen.add(path); files.push({ path, status: 'modified' }); }
      continue;
    }
    m = line.match(/^(.+?)\s+\|\s+\d+\s*(?:\+|-)/);
    if (m && /\.[a-z0-9]+$/i.test(m[1])) {
      const path = m[1].trim();
      if (!seen.has(path)) { seen.add(path); files.push({ path, status: 'modified' }); }
    }
  }
  return files;
}

export function parseLog(log: string, failingCommand?: string): {
  step: FailingStep;
  changedFiles: ChangedFile[];
} {
  const lines = log.split(/\r?\n/);
  const exitCode = extractExitCode(lines);
  const errorLines = extractErrorLines(lines);
  const name = extractStepName(lines, failingCommand);
  const changedFiles = extractChangedFiles(lines);

  // excerpt: last ~25 lines around first error (or tail)
  const firstErrorIdx = lines.findIndex((l) => ERROR_PATTERNS.some((re) => re.test(l)));
  const start = firstErrorIdx >= 0 ? Math.max(0, firstErrorIdx - 5) : Math.max(0, lines.length - 25);
  const excerpt = lines.slice(start, Math.min(lines.length, start + 25)).join('\n').trim();

  const step: FailingStep = { name, exitCode, errorLines, excerpt };
  return { step, changedFiles };
}
