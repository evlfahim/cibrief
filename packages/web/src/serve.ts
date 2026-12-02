#!/usr/bin/env node
/** Tiny static server for the built web page. */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '..', 'dist');
const explicitPort = process.argv[2] !== undefined ? parseInt(process.argv[2], 10) : undefined;
const DEFAULT_PORT = 4173;
const MAX_ATTEMPTS = 20;

const MIME: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json' };

function handler(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) {
  const url = (req.url ?? '/').split('?')[0];
  const rel = url === '/' ? 'index.html' : url.replace(/^\/+/, '');
  const file = join(root, rel);
  if (!existsSync(file)) { res.writeHead(404); res.end('Not found'); return; }
  res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
}

function listen(port: number): Promise<number> {
  return new Promise((resolvePromise, reject) => {
    const server = createServer(handler);
    server.once('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'EADDRINUSE') reject(err);
      else reject(err);
    });
    server.listen(port, () => {
      // keep server alive; store on global so we can log
      (globalThis as any).__cibriefServer = server;
      resolvePromise(port);
    });
  });
}

async function main() {
  if (explicitPort !== undefined && (Number.isNaN(explicitPort) || explicitPort < 1 || explicitPort > 65535)) {
    console.error(`Error: invalid port: ${process.argv[2]}`);
    process.exit(1);
  }
  if (explicitPort !== undefined) {
    try {
      await listen(explicitPort);
      console.log(`CIBrief web: http://localhost:${explicitPort}/`);
    } catch {
      console.error(`Error: port ${explicitPort} is already in use. Pass a different port: node dist-src/serve.js <port>`);
      process.exit(1);
    }
    return;
  }
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const port = DEFAULT_PORT + attempt;
    try {
      await listen(port);
      if (port !== DEFAULT_PORT) console.log(`Port ${DEFAULT_PORT} in use; using ${port} instead.`);
      console.log(`CIBrief web: http://localhost:${port}/`);
      return;
    } catch {
      continue;
    }
  }
  console.error(`Error: no free port found in range ${DEFAULT_PORT}-${DEFAULT_PORT + MAX_ATTEMPTS - 1}. Pass a port: node dist-src/serve.js <port>`);
  process.exit(1);
}

main();
