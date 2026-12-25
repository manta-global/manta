// Usage: node scripts/make-mac-icon.mjs   (macOS only, writes build/icon.icns)
import { chromium } from '@playwright/test';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const root = fileURLToPath(new URL('..', import.meta.url));

// Apple icon grid on a 1024 canvas. The free margin holds the shadow.
const CANVAS = 1024;
const TILE = 824;
const RADIUS = TILE * 0.224;
const inset = (CANVAS - TILE) / 2;
const logo = await readFile(
  path.join(root, 'static/imgs/default_logo.svg'),
  'utf8'
);
// The manta takes 56% of the tile. At 32 px and below it would blur to a
// triangle, so those pictures get a larger one.
const mark = size => {
  const width = TILE * (size <= 32 ? 0.76 : 0.56);
  const height = (width * 198) / 244;
  return logo.replace(
    /<svg[^>]*>/,
    `<svg x="${(CANVAS - width) / 2}" y="${(CANVAS - height) / 2}" width="${width}" height="${height}" viewBox="0 0 244 198">`
  );
};
const tile = `x="${inset}" y="${inset}" width="${TILE}" height="${TILE}" rx="${RADIUS}"`;
const icon =
  size => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${CANVAS} ${CANVAS}" style="display:block">
  <defs>
    <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.18" stop-color="#fefefe"/><stop offset="0.5" stop-color="#f9f9f9"/><stop offset="1" stop-color="#f7f7f7"/>
    </linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dy="12" stdDeviation="16" flood-opacity="0.22"/>
    </filter>
  </defs>
  <rect ${tile} fill="url(#ground)" filter="url(#shadow)"/>
  <rect x="${inset + 1}" y="${inset + 1}" width="${TILE - 2}" height="${TILE - 2}" rx="${RADIUS - 1}" fill="none" stroke="#000" stroke-opacity="0.07" stroke-width="2"/>
  ${mark(size)}
</svg>`;

const work = await mkdtemp(path.join(tmpdir(), 'manta-icon-'));
let browser;
try {
  const iconset = path.join(work, 'icon.iconset');
  await mkdir(iconset);
  browser = await chromium.launch();
  const page = await browser.newPage();
  for (const points of [16, 32, 128, 256, 512]) {
    for (const scale of [1, 2]) {
      const size = points * scale;
      const suffix = scale === 2 ? '@2x' : '';
      await page.setViewportSize({ width: size, height: size });
      await page.setContent(`<body style="margin:0">${icon(size)}</body>`);
      await page.screenshot({
        path: path.join(iconset, `icon_${points}x${points}${suffix}.png`),
        omitBackground: true,
      });
    }
  }
  await promisify(execFile)('iconutil', [
    '-c',
    'icns',
    iconset,
    '-o',
    path.join(root, 'build/icon.icns'),
  ]);
} finally {
  await browser?.close();
  await rm(work, { recursive: true, force: true });
}
