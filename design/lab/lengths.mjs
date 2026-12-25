// node design/lab/lengths.mjs [template,template]   Prints invoices of 1 to 45 lines (A4 and Letter, en and de, with and without
// a discount and a part payment) and reports text that the sheet cuts off or that covers other text. It also measures how many
// lines fit on each kind of sheet: the largest safe `caps` of a template.
import fs from 'node:fs';
import { TEMPLATES, paper } from '../documents/paper.mjs';
import { DOCS } from '../documents/samples.mjs';
import { inspect } from './inspect.mjs';
import { withBrowser } from './tools.mjs';

const names =
  process.argv[2]?.replace(/doc-/g, '').split(',') ?? Object.keys(TEMPLATES);
const ROLES = ['solo', 'first', 'mid', 'last'];
const cents = n => Math.round(n * 100) / 100;
const docOf = (n, full, from = 0) => {
  const all = DOCS.long.lines;
  const lines = Array.from(
    { length: n },
    (_, i) => all[(i + from) % all.length]
  );
  const subtotal = cents(lines.reduce((sum, l) => sum + l.total, 0));
  const off = full ? cents(subtotal * 0.05) : 0;
  const tax = cents((subtotal - off) * 0.19);
  const total = cents(subtotal - off + tax);
  const paid = { date: '2026-12-21', amount: 100, method: 'Bank transfer' };
  return {
    ...DOCS.long,
    ...{ lines, subtotal, off, tax, total },
    ...(full && {
      discount: 5,
      payments: [paid],
      paid: 100,
      balance: cents(total - 100),
    }),
  };
};
/** One kind of sheet with k lines: the caps that make it, the number of lines, and which sheet to look at. */
const SHEET = {
  solo: k => [{ solo: k }, k, 0],
  first: k => [{ solo: 0, first: k, mid: 1, last: 99 }, k + 1, 0],
  mid: k => [{ solo: 0, first: 1, mid: k, last: 0 }, k + 1, 1],
  last: k => [{ solo: 0, first: 1, last: k }, k + 1, 1],
};

let bad = 0,
  made = 0;
const jobs = names.flatMap(t => ['a4', 'letter'].map(size => ({ t, size })));
await withBrowser(jobs, 6, async ({ browser, base, next }) => {
  const page = await browser.newPage({
    viewport: { width: 816, height: 1130 },
  });
  let css;
  await page.route('**/blank', r =>
    r.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><meta charset="utf-8">${css}<body style="margin:0"></body>`,
    })
  );
  /** The first fault of the document, or of one sheet of it. */
  const fault = async (html, sheet) => {
    made++;
    await page.evaluate(
      async ([markup, i]) => {
        document.body.innerHTML = markup;
        const all = [...document.querySelectorAll('.paper')];
        if (i !== undefined) all.forEach((s, at) => at !== i && s.remove());
        document.body.getBoundingClientRect();
        await document.fonts.ready;
      },
      [html, sheet]
    );
    return (await page.evaluate(inspect, false)).sheet[0];
  };
  for (let job; (job = next());) {
    const { t, size } = job;
    css = ['paper', t]
      .filter(f =>
        fs.existsSync(new URL(`../documents/css/${f}.css`, import.meta.url))
      )
      .map(f => `<link rel="stylesheet" href="/documents/css/${f}.css">`)
      .join('');
    await page.goto(`${base}/blank`, { waitUntil: 'load' });
    const faults = [];
    for (const lang of ['en', 'de'])
      for (const full of [false, true])
        for (let n = 1; n <= 45; n++) {
          const text = await fault(paper(t, docOf(n, full), { size, lang }));
          if (text) faults.push([`${n} ${lang}${full ? ' full' : ''}`, text]);
        }
    const fits = async (role, k, full) => {
      const [perPage, n, sheet] = SHEET[role](k);
      for (const lang of ['de', 'en'])
        for (const from of [0, 5, 11])
          if (
            await fault(
              paper(t, docOf(n, full, from), { size, lang, perPage }),
              sheet
            )
          )
            return false;
      return true;
    };
    const most = async (role, full) => {
      let low = 0,
        high = 60;
      while (high - low > 1) {
        const k = (low + high) >> 1;
        if (await fits(role, k, full)) low = k;
        else high = k;
      }
      return low;
    };
    const safe = {};
    for (const role of ROLES) {
      safe[role] = await most(role, false);
      // paper.mjs takes one line off for each extra sum, and a full document has three.
      if (role === 'solo' || role === 'last')
        safe[role] = Math.min(safe[role], (await most(role, true)) + 3);
    }
    const tpl = TEMPLATES[t];
    const now = { ...tpl.caps, ...(size === 'letter' && tpl.capsLetter) };
    bad += faults.length;
    console.log(
      `${t} ${size}: ${ROLES.map(r => `${r} ${now[r]} of ${safe[r]}${now[r] > safe[r] ? ' TOO HIGH' : ''}`).join(', ')}${
        faults.length
          ? `\n  ${faults.length} faulty documents, lines ${faults
              .map(f => f[0])
              .slice(0, 12)
              .join(' | ')}: ${faults[0][1]}`
          : ''
      }`
    );
  }
});
console.log(`\n${made} documents, ${bad} with faults`);
process.exitCode = bad ? 1 : 0;
