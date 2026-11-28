#!/usr/bin/env node
/**
 * Serves the production build (ohif/platform/app/dist) the way a deployment
 * would: static files with SPA fallback, and /pacs/* proxied to Orthanc.
 * Used by CI so performance is measured on the shipped bundle, not on a
 * dev server that is still compiling.
 *
 *   node scripts/serve-dist.mjs [--port 3000] [--pacs http://localhost:8042] [--dist <build dir>]
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : dflt;
};
const port = Number(opt('port', 3000));
const pacs = new URL(opt('pacs', 'http://localhost:8042'));
const repoRoot = fileURLToPath(new URL('..', import.meta.url));
// --dist serves another build (CI serves main's build beside the PR's to compare them).
const root = path.resolve(opt('dist', path.join(repoRoot, 'ohif/platform/app/dist')));

if (!fs.existsSync(path.join(root, 'index.html'))) {
  console.error(`No build at ${root}. Run pnpm build first.`);
  process.exit(1);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.map': 'application/json',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
};

function proxy(req, res) {
  const target = req.url.replace(/^\/pacs/, '') || '/';
  const upstream = http.request(
    {
      hostname: pacs.hostname,
      port: pacs.port || 80,
      path: target,
      method: req.method,
      headers: { ...req.headers, host: pacs.host },
    },
    up => {
      res.writeHead(up.statusCode ?? 502, up.headers);
      up.pipe(res);
    }
  );
  upstream.on('error', err => {
    res.writeHead(502, { 'content-type': 'text/plain' });
    res.end(`PACS proxy error: ${err.message}`);
  });
  req.pipe(upstream);
}

function serveFile(res, file) {
  const ext = path.extname(file).toLowerCase();
  const immutable = /\.[0-9a-f]{8,}\./.test(path.basename(file));
  res.writeHead(200, {
    'content-type': TYPES[ext] ?? 'application/octet-stream',
    'cache-control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  fs.createReadStream(file).pipe(res);
}

http
  .createServer((req, res) => {
    if (req.url.startsWith('/pacs/')) return proxy(req, res);
    let urlPath;
    try {
      urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    } catch {
      // Malformed percent-encoding must not take the server down.
      res.writeHead(400, { 'content-type': 'text/plain' }).end('Bad request');
      return;
    }
    const file = path.normalize(path.join(root, urlPath));
    // Stay inside dist/ (a bare prefix check would also allow e.g. dist-old/).
    if (file !== root && !file.startsWith(root + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    fs.stat(file, (err, st) => {
      if (!err && st.isFile()) return serveFile(res, file);
      // Client-side routes (/, /reading?...) fall back to the app shell.
      if (!path.extname(urlPath)) return serveFile(res, path.join(root, 'index.html'));
      res.writeHead(404).end();
    });
  })
  .listen(port, () => console.log(`Leniewer build on http://localhost:${port} (PACS ${pacs.origin})`));
