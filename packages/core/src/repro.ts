/**
 * Repro builder: derive the smallest rerun command from package scripts
 * and the failing command.
 */

export interface ReproInput {
  failingCommand?: string;
  scripts?: Record<string, string>;
  /** Error lines / excerpt to mine for a failing file path. */
  errorLines?: string[];
  excerpt?: string;
}

const RUNNER_PATTERNS: Array<{ re: RegExp; cmd: (target: string) => string }> = [
  { re: /\bvitest\b/i, cmd: (t) => `npx vitest run ${t}` },
  { re: /\bjest\b/i, cmd: (t) => `npx jest ${t}` },
  { re: /\bmocha\b/i, cmd: (t) => `npx mocha ${t}` },
  { re: /\b(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?test\b/i, cmd: (t) => `npm test -- ${t}` },
  { re: /\bpytest\b/i, cmd: (t) => `pytest ${t}` },
  { re: /\bcargo\s+test\b/i, cmd: (t) => `cargo test ${t}` },
];

const FILE_RE = /([\w./-]+\.(?:test|spec)\.[jt]sx?|test_[\w./-]+\.py)/i;

function detectRunner(text: string): RegExp | undefined {
  for (const { re } of RUNNER_PATTERNS) if (re.test(text)) return re;
  return undefined;
}

function findFile(text: string): string | undefined {
  const m = text.match(FILE_RE);
  return m ? m[1] : undefined;
}

function scriptNameFromCommand(cmd: string): string | undefined {
  const m = cmd.match(/^(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?([\w:-]+)/i);
  if (!m) return undefined;
  const name = m[1];
  if (['install', 'ci', 'i', 'run'].includes(name)) return undefined;
  return name;
}

export function buildRepro(input: ReproInput): string {
  const { failingCommand, scripts, errorLines, excerpt } = input;
  const text = [failingCommand ?? '', ...(errorLines ?? []), excerpt ?? ''].join('\n');

  // 1. Targeted rerun when a failing file is found.
  const file = findFile(text);
  if (file) {
    const testScript = scripts?.test ?? '';
    const scriptRunner = detectRunner(testScript);
    const runnerRe = detectRunner(text) ?? scriptRunner;
    if (runnerRe) {
      const entry = RUNNER_PATTERNS.find((r) => r.re === runnerRe);
      if (entry) {
        // For npm test, prefer the underlying runner from the script.
        if (/^(npm|pnpm|yarn|bun)\s/i.test(entry.cmd(file)) && /vitest|jest|mocha/i.test(testScript)) {
          const m = testScript.match(/(vitest|jest|mocha)/i);
          if (m) return `npx ${m[1].toLowerCase()} run ${file}`;
        }
        return entry.cmd(file);
      }
    }
  }

  // 2. Map failing command to its package script.
  if (failingCommand && scripts) {
    const name = scriptNameFromCommand(failingCommand);
    if (name && scripts[name]) {
      const runner = /^(npm|pnpm|yarn|bun)\s/i.test(failingCommand) ? failingCommand.split(/\s+/)[0] : 'npm';
      return `${runner} run ${name}`;
    }
  }

  // 3. Fall back to the raw failing command.
  if (failingCommand) return failingCommand.trim();

  // 4. Last resort: the test script if present.
  if (scripts && scripts.test) return 'npm test';
  return 'npm test';
}
