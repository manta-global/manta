// render(look, page) -> HTML. Nothing is written to disk. Each file in pages/ is one group of pages.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const files = fs
  .readdirSync(path.join(HERE, 'pages'))
  .filter(f => f.endsWith('.mjs'));
export const GROUPS = (
  await Promise.all(files.map(f => import(path.join(HERE, 'pages', f))))
)
  .map(m => m.default)
  .sort((a, b) => a.order - b.order);

/** Styles that only one group of app pages needs: css/app-<group>.css. */
const APP_CSS = fs
  .readdirSync(path.join(HERE, 'css'))
  .filter(f => /^app-.*\.css$/.test(f))
  .map(f => f.slice(0, -4));

/** The colours of the product itself, so the current look cannot differ from the app. */
const productTokens = () => {
  const css = fs.readFileSync(
    path.join(HERE, '../../ui/styles/globals.css'),
    'utf8'
  );
  const [light, dark] = [...css.matchAll(/:root \{([\s\S]*?)\n\s*\}/g)].map(
    m => m[1]
  );
  return `<style>:root{${light}}\n:root[data-mode="dark"]{${dark}}</style>`;
};
const css = file => `<link rel="stylesheet" href="/looks/${file}.css">`;

export const render = (look, key, { dark = false, os = 'mac' } = {}) => {
  const group = GROUPS.find(g => g.pages.some(p => p.key === key));
  const page = group.pages.find(p => p.key === key);
  const { title, body, cls = '' } = page.draw(look, { dark, os });
  return `<!doctype html>
<html lang="en" data-look="${look.id}" data-area="${group.area}" data-page="${key}" data-os="${os}"${dark ? ' data-mode="dark"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title} · ${look.name}</title>
${css('css/fonts')}
${productTokens()}
${css('css/app')}
${({ app: APP_CSS, install: [...APP_CSS, 'install'] }[group.area] ?? [group.area]).map(f => css(`css/${f}`)).join('\n')}
${css(`skins/${look.id}`)}
<script src="/lab/ui/page.js" data-lab-page defer></script>
</head>
<body class="${cls}">
${body}
</body>
</html>`;
};
