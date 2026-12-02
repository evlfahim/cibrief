/**
 * Owner resolver: match changed files against CODEOWNERS, fall back to the
 * latest commit author, then to 'unknown'.
 */

import type { ChangedFile, Owner } from './types.js';

interface CodeownersEntry {
  pattern: string;
  handles: string[];
}

/** Parse CODEOWNERS text into entries (last matching pattern wins). */
export function parseCodeowners(text: string): CodeownersEntry[] {
  const entries: CodeownersEntry[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const parts = line.split(/\s+/);
    const pattern = parts[0];
    const handles = parts.slice(1).filter((p) => p.startsWith('@'));
    if (pattern && handles.length) entries.push({ pattern, handles });
  }
  return entries;
}

function patternToRegex(pattern: string): RegExp {
  // Normalize leading slash; support ** and * globs.
  let p = pattern.replace(/^\//, '');
  if (p.endsWith('/**')) {
    const base = p.slice(0, -3).replace(/[.+^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`^${base}(/|$)`);
  }
  const re = p
    .split('/')
    .map((seg) =>
      seg === '**'
        ? '.*'
        : seg.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*'),
    )
    .join('/');
  return new RegExp(`^${re}$`);
}

function matchFile(entries: CodeownersEntry[], filePath: string): CodeownersEntry | undefined {
  const norm = filePath.replace(/^\.\//, '');
  let best: CodeownersEntry | undefined;
  for (const e of entries) {
    if (patternToRegex(e.pattern).test(norm)) best = e; // last match wins
  }
  return best;
}

export interface ResolveOwnerInput {
  codeowners?: string;
  changedFiles?: ChangedFile[];
  commitAuthor?: string;
}

export function resolveOwner(input: ResolveOwnerInput): Owner {
  const { codeowners, changedFiles, commitAuthor } = input;
  if (codeowners && changedFiles && changedFiles.length) {
    const entries = parseCodeowners(codeowners);
    // Count matches across changed files; most-matched owner wins.
    const counts = new Map<string, { pattern: string; count: number }>();
    for (const f of changedFiles) {
      const m = matchFile(entries, f.path);
      if (m) {
        for (const h of m.handles) {
          const key = h;
          const cur = counts.get(key);
          if (cur) cur.count++;
          else counts.set(key, { pattern: m.pattern, count: 1 });
        }
      }
    }
    if (counts.size) {
      let top: { handle: string; pattern: string; count: number } | undefined;
      for (const [handle, v] of counts) {
        if (!top || v.count > top.count) top = { handle, pattern: v.pattern, count: v.count };
      }
      if (top) return { pattern: top.pattern, handle: top.handle, source: 'codeowners' };
    }
  }
  if (commitAuthor && commitAuthor.trim()) {
    return { pattern: 'commit', handle: commitAuthor.trim(), source: 'commit-author' };
  }
  return { pattern: 'unknown', handle: 'unknown', source: 'unknown' };
}
