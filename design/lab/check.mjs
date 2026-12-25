// node design/lab/check.mjs [item or collection, ...]   Opens every page and every saved version and reports:
// failed requests, script errors, outside requests, sideways scroll, and, for drawn pages, text under the WCAG AA contrast.
// On a printed sheet it also reports text that the paper cuts off and text that covers other text.
import { inspect } from './inspect.mjs';
import { allPages, savedPages, withBrowser } from './tools.mjs';
const only = process.argv.slice(2).join(',') || undefined;
const sizes = ({ c, page, group }) => {
  const { dark } = c.groups.find(g => g.key === group);
  if (Array.isArray(page.frame))
    return [[...page.frame, false], ...(dark ? [[...page.frame, true]] : [])];
  return [
    [360, 800, false],
    [800, 560, false],
    [1440, 900, false],
    ...(dark
      ? [
          [390, 844, true],
          [1440, 900, true],
        ]
      : []),
  ];
};
const views = [...allPages(only), ...savedPages(only)].flatMap(job =>
  sizes(job).map(([w, h, dark]) => ({ ...job, w, h, dark }))
);

const found = {};
const add = (id, key, kind, text) => {
  ((found[id] ??= {})[`${kind}: ${text}`] ??= new Set()).add(key);
};
await withBrowser(views, 8, async ({ browser, base, next }) => {
  const page = await browser.newPage();
  let job;
  page.on('pageerror', e => add(job.id, job.page.key, 'script', e.message));
  page.on('response', r => {
    if (r.status() >= 400)
      add(
        job.id,
        job.page.key,
        'request',
        `${r.status()} ${new URL(r.url()).pathname}`
      );
  });
  page.on('request', r => {
    const url = r.url();
    if (url.startsWith('data:') || url.startsWith('blob:')) return;
    if (!url.startsWith(base)) add(job.id, job.page.key, 'outside', url);
    else if (job.saved && !url.startsWith(`${base}/archive/`))
      add(job.id, job.page.key, 'not in the archive', new URL(url).pathname);
  });
  for (; (job = next());) {
    await page.setViewportSize({ width: job.w, height: job.h });
    await page.goto(`${base}${job.url}${job.dark ? '?mode=dark' : ''}`, {
      waitUntil: 'load',
    });
    const at = `${job.page.key}${job.dark ? '@dark' : ''}@${job.w}`;
    const { wide, low, sheet } = await page.evaluate(
      inspect,
      job.url.startsWith('/lab/d/')
    );
    if (wide > 0) add(job.id, at, 'scroll', `page is wider than ${job.w}`);
    for (const t of low) add(job.id, at, 'contrast', t);
    for (const t of sheet) add(job.id, at, 'sheet', t);
  }
});
for (const id of Object.keys(found).sort()) {
  console.log(`\n${id}`);
  for (const [what, where] of Object.entries(found[id]))
    console.log(
      `  ${what}  [${[...where].slice(0, 4).join(', ')}${where.size > 4 ? ` +${where.size - 4}` : ''}]`
    );
}
console.log(
  `\n${views.length} views, ${Object.keys(found).length} designs with findings`
);
process.exitCode = Object.keys(found).length ? 1 : 0;
