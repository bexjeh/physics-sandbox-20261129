// Tumbleworks — a tiny static server for local play-testing only. It serves
// game/ at http://localhost:8080 so the game opens in a desktop browser with
// no network request. Not part of the graded entry. PORT overrides the port;
// responses carry no-cache headers so a re-shoot never serves a stale game.
// HEAD answers with the same headers and no body, so a probe can check a
// file exists without downloading it.

import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, 'game');
const port = Number(process.env.PORT ?? 8080);
const types: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json',
};

const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  const file = join(root, path === '/' ? 'index.html' : path);
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404);
    res.end('not found');
    return;
  }
  const headers = {
    'content-type': types[extname(file)] ?? 'application/octet-stream',
    'content-length': String(statSync(file).size),
    'cache-control': 'no-store',
  };
  res.writeHead(200, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  res.end(readFileSync(file));
});

server.listen(port, () => {
  console.log(`Tumbleworks at http://localhost:${port} (game/ served, ?shot=cover|flight|bridge|goal stages a screenshot scene)`);
});
