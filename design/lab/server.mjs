// The lab server as a function, so the tools can start their own copy on a free port.
// /lab/ is the tool, /lab/d/<item>/<page>.html is a page drawn on request, the rest is design/ as files.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { ROOT, find, registry } from './collections.mjs';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.md': 'text/plain; charset=utf-8',
  '.tsv': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

const PRODUCT = [
  ['/product/', '../static'],
  ['/static/', '../static'],
  ['/preview/designs/', '../preview/designs'],
];

const OS = ['mac', 'win', 'linux'];

/** The file for a URL path, or null when it is outside its folder or does not exist. */
const fileOf = pathname => {
  // These folders are part of the product. /product/ and /static/ are its static/ folder with the fonts, /preview/designs/ has the invoice designs.
  const [url, folder] = PRODUCT.find(([u]) => pathname.startsWith(u)) ?? [
    '',
    ROOT,
  ];
  const base = path.resolve(ROOT, folder);
  const rest = `/${pathname.slice(url.length)}`;
  const file = path.resolve(base, `.${rest}`);
  if (file !== base && !file.startsWith(base + path.sep)) return null;
  const target =
    fs.existsSync(file) && fs.statSync(file).isDirectory()
      ? path.join(file, 'index.html')
      : file;
  return fs.existsSync(target) ? target : null;
};

const send = (res, code, type, body) => {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
  res.end(body);
};
const go = (res, location) => {
  res.writeHead(302, { Location: location });
  res.end();
};

const handle = (req, res) => {
  const url = new URL(req.url, 'http://lab');
  const pathname = path.posix.normalize(decodeURIComponent(url.pathname));
  if (pathname === '/') return go(res, '/lab/');
  if (pathname === '/lab/' || pathname === '/lab')
    return send(
      res,
      200,
      TYPES['.html'],
      fs.readFileSync(path.join(ROOT, 'lab/ui/index.html'))
    );
  if (pathname === '/lab/registry.json')
    return send(res, 200, TYPES['.json'], JSON.stringify(registry()));
  const drawn = pathname.match(/^\/lab\/d\/([a-z0-9-]+)\/([a-z0-9-]+)\.html$/);
  if (drawn) {
    const hit = find(drawn[1]);
    if (
      !hit?.c.render ||
      !hit.pages.includes(drawn[2]) ||
      hit.c.urlOf(drawn[1], drawn[2]) !== pathname
    )
      return send(res, 404, 'text/plain', 'No such page');
    return send(
      res,
      200,
      TYPES['.html'],
      hit.c.render(drawn[1], drawn[2], {
        dark: url.searchParams.get('mode') === 'dark',
        os: OS.includes(url.searchParams.get('os'))
          ? url.searchParams.get('os')
          : 'mac',
      })
    );
  }
  const file = fileOf(pathname);
  if (!file) return send(res, 404, 'text/plain', 'Not found');
  if (
    path.basename(file) === 'index.html' &&
    !pathname.endsWith('/') &&
    !pathname.endsWith('.html')
  )
    return go(res, `${encodeURI(pathname)}/`);
  const type = TYPES[path.extname(file)] ?? 'application/octet-stream';
  // Inside the lab, a page made of files gets the same link and key behaviour as a drawn page.
  if (
    path.extname(file) === '.html' &&
    req.headers['sec-fetch-dest'] === 'iframe'
  ) {
    const html = fs.readFileSync(file, 'utf8');
    return send(
      res,
      200,
      type,
      html.includes('data-lab-page')
        ? html
        : `${html}<script src="/lab/ui/page.js" data-lab-page defer></script>`
    );
  }
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
  return fs.createReadStream(file).pipe(res);
};

/** Starts the lab on 127.0.0.1. Port 0 picks a free port. */
export const start = (port = 0) =>
  new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        handle(req, res);
      } catch (error) {
        console.error(req.url, error.stack.split('\n').slice(0, 3).join('\n'));
        if (!res.headersSent)
          send(
            res,
            500,
            'text/plain',
            'The page failed to render. See the server log.'
          );
        else res.end();
      }
    });
    server.on('error', reject);
    server.listen(port, '127.0.0.1', () =>
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` })
    );
  });
