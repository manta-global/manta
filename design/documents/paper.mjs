// paper(template, doc, options) -> HTML of the sheets of one document: <article class="paper"> for each page.
// Styles: design/documents/css/paper.css (every rule under .paper, so app pages can load it too).
//
//   template  'minimal' | 'business' (built, from preview/templates) | 'carbon' | 'pelagic' | 'counter' | 'letter' (new)
//   doc       a document of shared/data.mjs: { kind: 'invoice'|'estimate'|'creditNote', number, client (id or client object), issued, due, lines, discount, off, vat, tax, subtotal, total, payments, paid, balance, currency, note, credits }
//             or the planned kinds: 'reminder' { invoice, issued }, 'statement' { items, issued }, 'receipt' { invoice, payment }
//   options   size 'a4' | 'letter'; lang 'en' | 'de'; dateFormat, separator ('commaDot'|'dotComma'), placement ('before'|'after'); useSymbol;
//             accent (hex, minimal and business), fontSize ('100'..'500', minimal and business), logoSize (percent), align ('top'|'middle'|'bottom'),
//             showLogo, showRecipient, showBuyerReference, logo (HTML for the logo), seller (default: the business of data.mjs), perPage ({ solo, first, mid, last }).
// A document with many lines runs over more than one sheet: page numbers, the carried subtotal and the repeated table head.
import { model, paginate } from './model.mjs';
import minimal from './templates/minimal.mjs';
import business from './templates/business.mjs';
import carbon from './templates/carbon.mjs';
import pelagic from './templates/pelagic.mjs';
import counter from './templates/counter.mjs';
import letter from './templates/letter.mjs';

export const TEMPLATES = {
  minimal,
  business,
  carbon,
  pelagic,
  counter,
  letter,
};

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
