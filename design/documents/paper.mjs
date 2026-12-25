// paper(template, doc, options) -> HTML of the sheets of one document: <article class="paper"> for each page.
// The designs of the product are in preview/designs. Minimal and Business are React in the product (preview/templates);
// templates/ has a copy of them as plain HTML. Styles: stylesOf(template).
//
//   template  the name of a design
//   doc       a document of shared/data.mjs: { kind: 'invoice'|'estimate'|'creditNote', number, client (id or client object), issued, due, lines, discount, off, vat, tax, subtotal, total, payments, paid, balance, currency, note, credits }
//             or the planned kinds: 'reminder' { invoice, issued }, 'statement' { items, issued }, 'receipt' { invoice, payment }
//   options   size 'a4' | 'letter'; lang 'en' | 'de'; dateFormat, separator ('commaDot'|'dotComma'), placement ('before'|'after'); useSymbol;
//             accent (hex, minimal and business), fontSize ('100'..'500', minimal and business), logoSize (percent), align ('top'|'middle'|'bottom'),
//             showLogo, showRecipient, showBuyerReference, logo (HTML for the logo), seller (default: the business of data.mjs), perPage ({ solo, first, mid, last }).
// The lab knows how many lines fit on a sheet (caps). The product measures it, because its texts have any length.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sheets } from '../../preview/designs/sheets.mjs';
import { model } from './model.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const BUILT = path.join(here, 'templates');
const DESIGNS = path.join(here, '../../preview/designs/templates');
const load = dir =>
  Promise.all(
    fs
      .readdirSync(dir)
      .map(async f => [
        path.basename(f, '.mjs'),
        (await import(path.join(dir, f))).default,
      ])
  );
/** Every file in the two folders is one template. */
export const TEMPLATES = Object.fromEntries([
  ...(await load(BUILT)),
  ...(await load(DESIGNS)),
]);

/** The style sheets that a template needs, as paths on the lab server. */
export const stylesOf = template => [
  '/preview/designs/css/fonts.css',
  '/preview/designs/css/sheet.css',
  fs.existsSync(path.join(BUILT, `${template}.mjs`))
    ? '/documents/css/paper.css'
    : `/preview/designs/css/${template}.css`,
];

/** Lines on each sheet. caps: solo (one sheet with the totals), first, mid, last (the sheet that ends with the totals). */
const split = (n, { solo, first, mid, last }) => {
  if (n <= solo) return [n];
  const counts = [Math.min(first, n)];
  let rest = n - counts[0];
  while (rest > last) {
    counts.push(Math.min(mid, rest));
    rest -= counts.at(-1);
  }
  return [...counts, rest];
};

export const paper = (template, doc, options = {}) => {
  const tpl = TEMPLATES[template];
  if (!tpl) throw new Error(`No template "${template}"`);
  const m = model(doc, options);
  const caps = {
    ...(typeof tpl.caps === 'function' ? tpl.caps(m) : tpl.caps),
    ...(m.opt.size === 'letter' && tpl.capsLetter),
    ...options.perPage,
  };
  // The caps are for three sums (subtotal, tax, total). A discount or a part payment makes the block taller: each row takes the place of one line.
  const more = options.perPage ? 0 : Math.max(0, m.sums.length - 3);
  caps.solo = Math.max(1, caps.solo - more);
  caps.last = Math.max(1, caps.last - more);
  const counts = /^(invoice|estimate|creditNote)$/.test(m.kind)
    ? split(m.rows.length, caps)
    : [m.rows.length];
  return sheets(template, tpl, m, counts).join('\n');
};
