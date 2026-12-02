#!/usr/bin/env node
/** Tiny static server for the built web page. */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '..', 'dist');
const port = parseInt(process.argv[2] ?? '4173', 10);

const MIME: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json' };

createServer((req, res) => {
  const url = (req.url ?? '/').split('?')[0];
  const rel = url === '/' ? 'index.html' : url.replace(/^\/+/, '');
  const file = join(root, rel);
  if (!existsSync(file)) { res.writeHead(404); res.end('Not found'); return; }
  res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
}).listen(port, () => console.log(`CIBrief web: http://localhost:${port}/`));
