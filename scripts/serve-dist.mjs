// Minimal static server for dist/ that behaves like GitHub Pages: /path/ serves
// /path/index.html, /path redirects to /path/ when that folder exists, unknown URLs get
// dist/404.html with status 404. Used by the browser tests and Lighthouse runs.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, resolve, normalize } from 'node:path';

const root = resolve('dist');
const port = Number(process.env.PORT || 4322);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };

async function isFile(p) { try { return (await stat(p)).isFile(); } catch { return false; } }
async function isDir(p) { try { return (await stat(p)).isDirectory(); } catch { return false; } }

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let path = decodeURIComponent(url.pathname);
  const file = normalize(join(root, path));
  if (!file.startsWith(root)) { res.writeHead(400).end(); return; }
  let target = null;
  if (path.endsWith('/') && (await isFile(join(file, 'index.html')))) target = join(file, 'index.html');
  else if (await isFile(file)) target = file;
  else if (await isDir(file)) { res.writeHead(301, { location: path + '/' + url.search }).end(); return; }
  if (!target) {
    res.writeHead(404, { 'content-type': types['.html'] }).end(await readFile(join(root, '404.html')));
    return;
  }
  res.writeHead(200, { 'content-type': types[extname(target)] ?? 'application/octet-stream' }).end(await readFile(target));
}).listen(port, () => console.log(`Serving dist/ on http://localhost:${port}/`));
