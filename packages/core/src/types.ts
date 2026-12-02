/** Failure categories produced by the classifier. */
export type FailureKind =
  | 'test'
  | 'build'
  | 'lint'
  | 'typecheck'
  | 'dependency'
  | 'infra'
  | 'unknown';

/** A single changed file with its diff stats (optional). */
export interface ChangedFile {
  path: string;
  additions?: number;
  deletions?: number;
  status?: 'added' | 'modified' | 'deleted' | 'renamed' | 'unknown';
}

/** A single CODEOWNERS-matched owner entry. */
export interface Owner {
  /** Pattern or file path the owner matched. */
  pattern: string;
  /** Owner handle (e.g. @team/name or @user). */
  handle: string;
  /** Where the owner came from. */
  source: 'codeowners' | 'commit-author' | 'unknown';
}

/** A parsed failing step extracted from CI logs. */
export interface FailingStep {
  /** Name of the step/command that failed (e.g. "npm test"). */
  name: string;
  /** Exit code if detected. */
  exitCode?: number;
  /** Error lines extracted from the log (most relevant first). */
  errorLines: string[];
  /** Raw log excerpt around the failure. */
  excerpt: string;
}

/** The next action suggested to the engineer. */
export interface NextAction {
  /** Rerun the failing test/command. */
  rerun?: string;
  /** Open the failing file (or first changed file). */
  openFile?: string;
  /** Inspect the log (or CI run). */
  inspectLog?: string;
  /** Human-readable one-line summary of the suggested action. */
  summary: string;
}

/** Input to the brief generator. All fields optional except log text. */
export interface CIBriefInput {
  /** Raw CI log text. */
  log: string;
  /** The failing command, if known (e.g. "npm test"). */
  failingCommand?: string;
  /** Changed files in the PR/commit. */
  changedFiles?: ChangedFile[];
  /** CODEOWNERS contents (raw text). */
  codeowners?: string;
  /** Latest commit author (fallback owner). */
  commitAuthor?: string;
  /** Package scripts (name -> command) for repro generation. */
  scripts?: Record<string, string>;
  /** Working directory of the repo (for display). */
  repoRoot?: string;
  /** CI environment variables (e.g. CI, GITHUB_RUN_ID). */
  env?: Record<string, string>;
  /** Optional PR/branch context. */
  context?: {
    prNumber?: number;
    branch?: string;
    commitSha?: string;
  };
}

/** The generated one-page brief. */
export interface Brief {
  /** One-line headline. */
  headline: string;
  /** Overall status. */
  status: 'failed' | 'passed' | 'unknown';
  /** Failure classification. */
  kind: FailureKind;
  /** Failing step details. */
  step: FailingStep;
  /** Likely cause (short sentence). */
  likelyCause: string;
  /** Repro command. */
  repro: string;
  /** Owner. */
  owner: Owner;
  /** Next action. */
  nextAction: NextAction;
  /** Changed files. */
  changedFiles: ChangedFile[];
  /** Timestamp of generation (ISO). */
  generatedAt: string;
  /** Source context. */
  context: {
    prNumber?: number;
    branch?: string;
    commitSha?: string;
    repoRoot?: string;
  };
}
