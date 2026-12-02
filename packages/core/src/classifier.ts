import type { FailureKind, FailingStep } from './types.js';

interface Rule {
  kind: FailureKind;
  patterns: RegExp[];
}

const RULES: Rule[] = [
  {
    kind: 'dependency',
    patterns: [
      /\bcannot find module\b/i,
      /\bmodule not found\b/i,
      /\bmissing (?:dependency|package|module)\b/i,
      /\bnpm (?:ERR|error)\b/i,
      /\bpnpm (?:ERR|error)\b/i,
      /\byarn (?:error|ERR)\b/i,
      /\bcould not resolve\b/i,
      /\bENOTFOUND\b/,
      /\bECONNREFUSED\b/,
      /\bETIMEDOUT\b/,
      /\bnetwork (?:error|timeout)\b/i,
      /\bregistry\b/i,
      /\bno such package\b/i,
      /\bpeer (?:dependency|dep)\b/i,
      /\bERR_PNPM_\w+/,
      /\bERR_MODULE_NOT_FOUND\b/,
    ],
  },
  {
    kind: 'typecheck',
    patterns: [
      /\bTS\d{3,4}\b/,
      /\btype error\b/i,
      /\btypecheck\b/i,
      /\btype checking\b/i,
      /\btype mismatch\b/i,
      /\bcannot assign\b/i,
      /\bproperty .* does not exist\b/i,
      /\btypescript\b/i,
    ],
  },
  {
    kind: 'lint',
    patterns: [
      /\blint(?:er|ing)?\b/i,
      /\bESLint\b/,
      /\bESLint:\b/,
      /\bprettier\b/i,
      /\bstylelint\b/i,
      /\bno-unused-vars\b/i,
      /\bno-console\b/i,
      /\bviolation\b/i,
      /\bwarning.*(?:eslint|lint)\b/i,
    ],
  },
  {
    kind: 'test',
    patterns: [
      /\btest(?:s|ing)?\b/i,
      /\bspec\b/i,
      /\bFAIL\b/,
      /\bAssertionError\b/,
      /\bexpect\(/,
      /\bjest\b/i,
      /\bvitest\b/i,
      /\bmocha\b/i,
      /\bfailing test\b/i,
      /\btests? failed\b/i,
      /\bshould (?:work|pass|be|equal|match)\b/i,
    ],
  },
  {
    kind: 'build',
    patterns: [
      /\bbuild(?:ing| failed| error)?\b/i,
      /\bcompil(?:e|ation|er)\b/i,
      /\bwebpack\b/i,
      /\brollup\b/i,
      /\bvite\b/i,
      /\bparcel\b/i,
      /\bdist\b/i,
      /\bbundle\b/i,
      /\btranspil/i,
      /\bsyntax error\b/i,
      /\bparse error\b/i,
      /\bmodule parse failed\b/i,
    ],
  },
  {
    kind: 'infra',
    patterns: [
      /\binfra(?:structure|structure error)?\b/i,
      /\btimeout\b/i,
      /\btimed out\b/i,
      /\bconnection refused\b/i,
      /\bconnection reset\b/i,
      /\bpermission denied\b/i,
      /\bdisk (?:full|space)\b/i,
      /\bout of memory\b/i,
      /\bOOM\b/,
      /\bENOMEM\b/,
      /\bENOSPC\b/,
      /\bservice unavailable\b/i,
      /\b503\b/,
      /\b502\b/,
      /\b504\b/,
      /\bfatal:/i,
      /\bpanic\b/i,
    ],
  },
];

function textOf(step: FailingStep, failingCommand?: string): string {
  return [step.name, failingCommand ?? '', ...step.errorLines, step.excerpt].join('\n');
}

export function classify(step: FailingStep, failingCommand?: string): FailureKind {
  const text = textOf(step, failingCommand);
  const scores = new Map<FailureKind, number>();
  for (const rule of RULES) {
    let score = 0;
    for (const re of rule.patterns) {
      const matches = text.match(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'));
      if (matches) score += matches.length;
    }
    if (score > 0) scores.set(rule.kind, score);
  }
  if (scores.size === 0) return 'unknown';
  let best: FailureKind = 'unknown';
  let bestScore = 0;
  for (const [kind, score] of scores) {
    if (score > bestScore) { best = kind; bestScore = score; }
  }
  return best;
}
