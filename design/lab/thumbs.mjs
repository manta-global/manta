// node design/lab/thumbs.mjs [item or collection, ...]   The small pictures on the overview (lab/thumbs/<item>-<kind>.webp), and those of
// the template picker in the app (static/imgs/templates/<name>.webp). Needs cwebp.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, allPages, withBrowser } from './tools.mjs';
const PICKER = path.join(ROOT, '../static/imgs/templates');
const pages = allPages(process.argv.slice(2).join(',') || undefined);
// A collection says which page each picture shows; null means the first page of the item.
const jobs = [...new Map(pages.map(p => [p.id, p])).values()].flatMap(first =>
  Object.entries(first.c.thumbs).map(([kind, [key, width, height, out]]) => ({
    ...(pages.find(p => p.id === first.id && p.page.key === key) ?? first),
    kind,
    width,
    height,
    out,
  }))
);
fs.mkdirSync(path.join(ROOT, 'lab/thumbs'), { recursive: true });
await withBrowser(jobs, 6, async ({ browser, base, next }) => {
  for (let job; (job = next());) {
    const page = await browser.newPage({
      viewport: { width: job.width, height: job.height },
      reducedMotion: 'reduce',
    });
    await page.goto(base + job.url, { waitUntil: 'networkidle' });
    if (job.item.shot)
      await page
        .locator(job.item.shot)
        .first()
        .evaluate(el => {
          el.scrollIntoView({ block: 'start', behavior: 'instant' });
        });
    const png = `/tmp/lab-thumb-${job.id}-${job.kind}.png`;
    await page.screenshot({ path: png, animations: 'disabled' });
    const save = (quality, width, file) =>
      execFileSync('cwebp', [
        '-quiet',
        '-q',
        quality,
        '-resize',
        String(width),
        '0',
        png,
        '-o',
        file,
      ]);
    save(
      '74',
      job.out,
      path.join(ROOT, `lab/thumbs/${job.id}-${job.kind}.webp`)
    );
    if (job.c.key === 'documents')
      save('72', 320, path.join(PICKER, `${job.id.replace('doc-', '')}.webp`));
    await page.close();
  }
});
console.log(`${jobs.length} pictures`);
