import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cliPath = fileURLToPath(new URL('../dist/cli.js', import.meta.url));

describe('cli brief', () => {
  let dir: string;
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'cibrief-cli-'));
    writeFileSync(join(dir, 'ci.log'), [
      '$ npm test',
      'FAIL src/foo.test.ts',
      'Error: expected 1 to equal 2',
      'exit code 1',
    ].join('\n'));
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('writes an HTML brief', () => {
    const out = join(dir, 'brief.html');
    execSync(`node ${cliPath} brief --log ${join(dir, 'ci.log')} --out ${out} --repo ${dir}`, { stdio: 'pipe' });
    expect(existsSync(out)).toBe(true);
    const html = readFileSync(out, 'utf8');
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('npm test');
  });

  it('writes a Markdown brief', () => {
    const out = join(dir, 'brief.md');
    execSync(`node ${cliPath} brief --log ${join(dir, 'ci.log')} --out ${out} --repo ${dir}`, { stdio: 'pipe' });
    const md = readFileSync(out, 'utf8');
    expect(md).toContain('# ');
    expect(md).toContain('## Repro');
  });
});

describe('cli error handling', () => {
  let dir: string;
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'cibrief-cli-err-'));
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('exits 1 with a clear message when --log is missing', () => {
    let err: any;
    try {
      execSync(`node ${cliPath} brief --log ${join(dir, 'nope.log')} --out ${join(dir, 'b.html')} --repo ${dir}`, { stdio: 'pipe' });
    } catch (e: any) { err = e; }
    expect(err).toBeTruthy();
    expect(err.status).toBe(1);
    expect(String(err.stderr)).toContain('log file not found');
  });

  it('exits 1 with a clear message for invalid --format', () => {
    const log = join(dir, 'ok.log');
    writeFileSync(log, '$ npm test\nError: boom\n');
    let err: any;
    try {
      execSync(`node ${cliPath} brief --log ${log} --out ${join(dir, 'b.html')} --repo ${dir} --format bogus`, { stdio: 'pipe' });
    } catch (e: any) { err = e; }
    expect(err).toBeTruthy();
    expect(err.status).toBe(1);
    expect(String(err.stderr)).toContain('invalid --format');
  });
});

describe('cli git repo warning', () => {
  let dir: string;
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'cibrief-cli-norepo-'));
    writeFileSync(join(dir, 'ci.log'), '$ npm test\nError: boom\n');
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('warns when --repo is not a git repo', () => {
    const out = join(dir, 'brief.html');
    let err: any;
    try {
      execSync(`node ${cliPath} brief --log ${join(dir, 'ci.log')} --out ${out} --repo ${dir}`, { stdio: 'pipe' });
    } catch (e: any) { err = e; }
    expect(existsSync(out)).toBe(true);
    const r = spawnSync('node', [cliPath, 'brief', '--log', join(dir, 'ci.log'), '--out', out, '--repo', dir], { encoding: 'utf8' });
    expect(r.status).toBe(0);
    expect(r.stderr).toContain('not a git repository');
  });
});
