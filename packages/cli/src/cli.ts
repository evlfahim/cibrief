#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execSync } from 'node:child_process';
import { generateBrief, renderHtml, renderMarkdown } from '@cibrief/core';
import type { CIBriefInput, ChangedFile } from '@cibrief/core';

interface Args {
  command?: string;
  flags: Record<string, string | boolean>;
}

function parseArgs(argv: string[]): Args {
  const flags: Record<string, string | boolean> = {};
  let command: string | undefined;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) { flags[key] = next; i++; }
      else flags[key] = true;
    } else if (!command) command = a;
  }
  return { command, flags };
}

function git(repo: string, args: string): string | undefined {
  try {
    return execSync(`git ${args}`, { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch { return undefined; }
}

function readPackageScripts(repo: string): Record<string, string> | undefined {
  const p = join(repo, 'package.json');
  if (!existsSync(p)) return undefined;
  try {
    const pkg = JSON.parse(readFileSync(p, 'utf8'));
    return pkg.scripts;
  } catch { return undefined; }
}

function readCodeowners(repo: string): string | undefined {
  for (const p of ['.github/CODEOWNERS', 'CODEOWNERS', '.github/codeowners']) {
    const full = join(repo, p);
    if (existsSync(full)) return readFileSync(full, 'utf8');
  }
  return undefined;
}

function readChangedFiles(repo: string): ChangedFile[] | undefined {
  const out = git(repo, 'diff --name-only HEAD') ?? git(repo, 'diff --name-only');
  if (!out) return undefined;
  return out.split('\n').map((l) => l.trim()).filter(Boolean).map((path) => ({ path, status: 'modified' as const }));
}

function usage(): never {
  console.error(`Usage:
  cibrief brief --log <file> --out <file> [--format html|markdown] [--repo <dir>]
                [--failing-command <cmd>] [--pr <n>] [--branch <name>] [--commit-sha <sha>]

Reads a CI log, git state and CODEOWNERS from the repo and writes a one-page brief.`);
  process.exit(2);
}

function fail(msg: string): never {
  console.error(`Error: ${msg}`);
  process.exit(1);
}

function cmdBrief(flags: Record<string, string | boolean>): void {
  const logPath = flags.log as string | undefined;
  const outPath = flags.out as string | undefined;
  if (!logPath || !outPath) usage();
  const fmt = (flags.format as string) ?? (resolve(outPath).endsWith('.md') || resolve(outPath).endsWith('.markdown') ? 'markdown' : 'html');
  if (fmt !== 'html' && fmt !== 'markdown') fail(`invalid --format "${fmt}" (expected "html" or "markdown")`);
  const repo = resolve((flags.repo as string) ?? process.cwd());
  const isGitRepo = git(repo, 'rev-parse --is-inside-work-tree') === 'true';
  if (!isGitRepo) {
    console.error(`Warning: ${repo} is not a git repository; branch/commit/author context will be missing.`);
  }
  const resolvedLog = resolve(logPath);
  if (!existsSync(resolvedLog)) fail(`log file not found: ${logPath}`);
  let log: string;
  try {
    log = readFileSync(resolvedLog, 'utf8');
  } catch (err) {
    fail(`could not read log file ${logPath}: ${(err as Error).message}`);
  }

  const branch = (flags.branch as string) ?? git(repo, 'rev-parse --abbrev-ref HEAD');
  const commitSha = (flags['commit-sha'] as string) ?? git(repo, 'rev-parse HEAD');
  const commitAuthor = git(repo, 'log -1 --format=%an <%ae>') ?? git(repo, 'log -1 --format=%an');
  const prNumber = flags.pr ? parseInt(flags.pr as string, 10) : undefined;

  const input: CIBriefInput = {
    log,
    failingCommand: flags['failing-command'] as string | undefined,
    scripts: readPackageScripts(repo),
    codeowners: readCodeowners(repo),
    changedFiles: readChangedFiles(repo),
    commitAuthor,
    repoRoot: repo,
    env: { ...process.env } as Record<string, string>,
    context: {
      prNumber: prNumber && !isNaN(prNumber) ? prNumber : undefined,
      branch: branch || undefined,
      commitSha: commitSha || undefined,
    },
  };

  const brief = generateBrief(input);
  const out = resolve(outPath);
  const content = fmt === 'markdown' ? renderMarkdown(brief) : renderHtml(brief);
  writeFileSync(out, content);
  console.log(`Wrote ${fmt} brief to ${out}`);
}

const { command, flags } = parseArgs(process.argv.slice(2));
if (command === 'brief') cmdBrief(flags);
else if (command === '--help' || command === '-h' || command === 'help' || !command) usage();
else { console.error(`Unknown command: ${command}`); usage(); }
