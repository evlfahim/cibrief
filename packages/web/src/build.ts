#!/usr/bin/env node
/**
 * Build the web page: generate a brief from a CI log (or the embedded sample)
 * and write a self-contained dist/index.html using the same renderer as the CLI.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateBrief, renderHtml } from '@cibrief/core';
import { SAMPLE_LOG } from './sample.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const webRoot = resolve(here, '..');

function arg(flag: string): string | undefined {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const logPath = arg('--log');
const outPath = arg('--out') ?? join(webRoot, 'dist', 'index.html');

function fail(msg: string): never {
  console.error(`Error: ${msg}`);
  process.exit(1);
}

let log: string;
if (logPath) {
  const resolved = resolve(logPath);
  if (!existsSync(resolved)) fail(`log file not found: ${logPath}`);
  try {
    log = readFileSync(resolved, 'utf8');
  } catch (err) {
    fail(`could not read log file ${logPath}: ${(err as Error).message}`);
  }
} else {
  log = SAMPLE_LOG;
}

const brief = generateBrief({
  log,
  failingCommand: arg('--failing-command') ?? 'npm test',
  context: { branch: arg('--branch') ?? 'main', prNumber: arg('--pr') ? parseInt(arg('--pr')!, 10) : undefined },
});

mkdirSync(resolve(outPath, '..'), { recursive: true });
writeFileSync(outPath, renderHtml(brief));
console.log(`Wrote web brief to ${outPath}`);
