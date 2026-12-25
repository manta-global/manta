// paper(template, doc, options) -> HTML of the sheets of one document: <article class="paper"> for each page.
// Styles: css/paper.css (the sheet and the first six templates) and css/<template>.css (the others). Every rule is under .paper, so app pages can load them too.
//
//   template  the name of a file in templates/. minimal and business are built (preview/templates); the others are new.
//   doc       a document of shared/data.mjs: { kind: 'invoice'|'estimate'|'creditNote', number, client (id or client object), issued, due, lines, discount, off, vat, tax, subtotal, total, payments, paid, balance, currency, note, credits }
//             or the planned kinds: 'reminder' { invoice, issued }, 'statement' { items, issued }, 'receipt' { invoice, payment }
//   options   size 'a4' | 'letter'; lang 'en' | 'de'; dateFormat, separator ('commaDot'|'dotComma'), placement ('before'|'after'); useSymbol;
//             accent (hex, minimal and business), fontSize ('100'..'500', minimal and business), logoSize (percent), align ('top'|'middle'|'bottom'),
//             showLogo, showRecipient, showBuyerReference, logo (HTML for the logo), seller (default: the business of data.mjs), perPage ({ solo, first, mid, last }).
// A document with many lines runs over more than one sheet: page numbers, the carried subtotal and the repeated table head.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { model, paginate } from './model.mjs';

const DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'templates'
);
/** Every file in templates/ is one template. common.mjs holds the shared parts. */
export const TEMPLATES = Object.fromEntries(
  await Promise.all(
    fs
      .readdirSync(DIR)
      .filter(f => f.endsWith('.mjs') && f !== 'common.mjs')
      .map(async f => [
        path.basename(f, '.mjs'),
        (await import(path.join(DIR, f))).default,
      ])
  )
);

export const paper = (template, doc, options = {}) => {
  const tpl = TEMPLATES[template];
  if (!tpl) throw new Error(`No template "${template}"`);
  const m = model(doc, options);
  const letterSize = m.opt.size === 'letter';
  const caps = {
    ...(typeof tpl.caps === 'function' ? tpl.caps(m) : tpl.caps),
    ...(letterSize && tpl.capsLetter),
    ...options.perPage,
  };
  // The caps are for three sums (subtotal, tax, total). A discount or a part payment makes the block taller: each row takes the place of one line.
  const more = options.perPage ? 0 : Math.max(0, m.sums.length - 3);
  caps.solo = Math.max(1, caps.solo - more);
  caps.last = Math.max(1, caps.last - more);
  const chunks = /^(invoice|estimate|creditNote)$/.test(m.kind)
    ? paginate(m.rows, caps)
    : [m.rows];
  let before = 0;
  return chunks
    .map((rows, i) => {
      const sum = rows.reduce((all, r) => all + (r.raw ?? 0), 0);
      const last = i === chunks.length - 1;
      const pg = {
        i,
        of: chunks.length,
        rows,
        last,
        first: i === 0,
        carryIn: i > 0 ? m.carry(Math.round(before * 100) / 100) : '',
        carryOut: last ? '' : m.carry(Math.round((before + sum) * 100) / 100),
      };
      before += sum;
      return `<article class="paper" data-template="${template}" data-size="${m.opt.size}" data-kind="${m.kind}" data-page="${i + 1}" lang="${m.lang}">${tpl.sheet(m, pg)}</article>`;
    })
    .join('\n');
};
