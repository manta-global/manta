// node design/lab/shot.mjs <item,item> <page,page | all> <width,width> [outDir]   Screenshots for a visual check. "page@dark" for dark, "page@win" and "page@linux" for the other windows.
import fs from 'node:fs';
import path from 'node:path';
import { allPages, withBrowser } from './tools.mjs';
const [ids, pages = 'all', widths = '1440', out = '/tmp/lab-shots'] =
  process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const wanted = pages.split(',').map(p => {
  const [key, ...on] = p.split('@');
  return {
    key,
    dark: on.includes('dark'),
    os: on.find(o => o !== 'dark') ?? '',
  };
});
const jobs = allPages(ids).flatMap(job =>
  (pages === 'all'
    ? [{ dark: false, os: '' }]
    : wanted.filter(w => w.key === job.page.key)
  ).flatMap(({ dark, os }) =>
    widths.split(',').map(w => ({ ...job, dark, os, w: Number(w) }))
  )
);
await withBrowser(jobs, 4, async ({ browser, base, next }) => {
  for (let job; (job = next());) {
    const fixed = Array.isArray(job.page.frame);
    const [width, height] = fixed
      ? job.page.frame
      : [job.w, { 390: 844, 800: 560, 820: 1180, 1920: 1080 }[job.w] ?? 900];
    const page = await browser.newPage({ viewport: { width, height } });
    const res = await page.goto(
      `${base}${job.url}?${new URLSearchParams({ ...(job.dark ? { mode: 'dark' } : {}), ...(job.os ? { os: job.os } : {}) })}`,
      { waitUntil: 'networkidle' }
    );
    if (!res.ok()) {
      console.error(`FAILED ${res.status()} ${job.url}`);
      process.exitCode = 1;
      await page.close();
      continue;
    }
    const file = path.join(
      out,
      `${job.id}-${job.page.key}${job.dark ? '-dark' : ''}${job.os && `-${job.os}`}-${width}.png`
    );
    await page.screenshot({
      path: file,
      fullPage: !fixed,
      animations: 'disabled',
    });
    console.log(file);
    await page.close();
  }
});
