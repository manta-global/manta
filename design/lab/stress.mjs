// node design/lab/stress.mjs [design,design|all] [case,case|all] [picture folder]
// Prints difficult documents (stress/cases.mjs) with the code of the product: long texts, 60 lines, 8 decimals, all languages, missing
// facts. It reports text that is cut off or covered, facts that are missing and labels without a value. With a folder it also saves a
// picture of each document.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { build } from 'vite';
import { DESIGN_IDS } from '../../preview/designs/catalog.mjs';
import { CASES } from './stress/cases.mjs';

const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
const pick = (arg, all) => (!arg || arg === 'all' ? all : arg.split(','));
const designs = pick(args[0], [...DESIGN_IDS]);
const cases = pick(args[1], Object.keys(CASES));
const folder = args[2] && path.resolve(args[2]);
const here = import.meta.dirname;
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'manta-stress-'));

await build({
  root: path.join(here, '../..'),
  configFile: false,
  logLevel: 'error',
  build: {
    outDir: out,
    emptyOutDir: true,
    minify: false,
    rollupOptions: { input: path.join(here, 'stress/index.html') },
  },
});

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
};
const server = http
  .createServer((req, res) => {
    const file = path.join(
      out,
      path.normalize(new URL(req.url, 'http://x').pathname)
    );
    if (
      !file.startsWith(out + path.sep) ||
      !fs.existsSync(file) ||
      !fs.statSync(file).isFile()
    ) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream',
    });
    fs.createReadStream(file).pipe(res);
  })
  .listen(0, '127.0.0.1');
await new Promise(resolve => server.once('listening', resolve));

if (folder) fs.mkdirSync(folder, { recursive: true });
const browser = await chromium.launch();
const queue = [...designs];
let bad = 0;
const print = (name, results) => {
  const faulty = results.filter(r => r.found.length);
  bad += faulty.length;
  console.log(
    `${name}: ${faulty.length ? `${faulty.length} of ${results.length} documents with faults` : 'ok'}`
  );
  for (const { key, counts, found } of faulty)
    console.log(
      `  ${key} [${counts}] ${found.slice(0, 5).join(' | ')}${found.length > 5 ? ` | +${found.length - 5}` : ''}`
    );
};
const work = async () => {
  const page = await browser.newPage({
    viewport: { width: 794, height: 1123 },
  });
  page.setDefaultTimeout(120000);
  await page.addInitScript(() => {
    window.manta = { settings: { get: () => 'en' } };
  });
  await page.goto(
    `http://127.0.0.1:${server.address().port}/design/lab/stress/index.html`
  );
  await page.waitForFunction(() => window.ready);
  for (let name; (name = queue.shift());) {
    const results = [];
    for (const key of cases) {
      const { counts, found } = await page
        .evaluate(([n, c]) => window.draw(n, c), [name, CASES[key]])
        .catch(error => ({
          counts: [],
          found: [String(error.message).split('\n')[0]],
        }));
      results.push({ key, counts, found });
      if (folder)
        await page.screenshot({
          path: path.join(folder, `${name}-${key}.png`),
          fullPage: true,
        });
    }
    print(name, results);
  }
  await page.close();
};
try {
  await Promise.all(Array.from({ length: Math.min(4, designs.length) }, work));
} finally {
  await browser.close();
  server.close();
  server.closeAllConnections();
  fs.rmSync(out, { recursive: true, force: true });
}
console.log(`\n${designs.length * cases.length} documents, ${bad} with faults`);
