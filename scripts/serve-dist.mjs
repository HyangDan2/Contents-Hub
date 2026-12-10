#!/usr/bin/env node
// serve-dist.mjs — static file server for a built app, mounted at /Contents-Hub/.
// Used by the browser QA script and for local preview of a release-like build.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';

const args = process.argv.slice(2);
const dirArg = args.indexOf('--dir');
const portArg = args.indexOf('--port');
const ROOT = join(process.cwd(), dirArg >= 0 ? args[dirArg + 1] : 'web/dist');
const PORT = portArg >= 0 ? Number(args[portArg + 1]) : 8081;
const BASE = '/Contents-Hub/';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.lrc': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', 'http://localhost');
    let pathname = decodeURIComponent(url.pathname);
    if (!pathname.startsWith(BASE)) {
      res.writeHead(302, { location: BASE });
      res.end();
      return;
    }
    let rel = pathname.slice(BASE.length);
    if (rel === '' || rel.endsWith('/')) rel += 'index.html';
    const filePath = join(ROOT, normalize(rel).replace(/^(\.\.[/\\])+/, ''));
    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403);
      res.end('forbidden');
      return;
    }
    let body;
    try {
      const info = await stat(filePath);
      if (!info.isFile()) throw new Error('not a file');
      body = await readFile(filePath);
    } catch {
      // SPA fallback: unknown paths get index.html (HashRouter resolves the route)
      body = await readFile(join(ROOT, 'index.html'));
      res.writeHead(200, { 'content-type': MIME['.html'] });
      res.end(body);
      return;
    }
    res.writeHead(200, {
      'content-type': MIME[extname(filePath)] ?? 'application/octet-stream',
      'cache-control': 'no-store',
    });
    res.end(body);
  } catch (error) {
    res.writeHead(500);
    res.end(String(error));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`serving ${ROOT} at http://127.0.0.1:${PORT}${BASE}`);
});
