// Folio: a page of a well made book. Narrow text block, running head, old style figures in the text and lining
// tabular figures in the table. Terms, tax numbers and bank details are numbered footnotes under a short rule.
import { grid, isDoc, lineOf, pageOf } from './common.mjs';

const TEXT = {
  en: { accepted: 'Accepted by', note: 'Note' },
  de: { accepted: 'Angenommen von', note: 'Hinweis' },
};
const sup = n => `<sup class="f-fn">${n}</sup>`;
const nobr = s => `<span class="f-nb">${s}</span>`;

/** The footnotes of this document: the key says where the mark stands, `on` on which sheet the note is printed. */
const notesOf = m => {
  const s = m.seller;
  const list = [];
  const tax = [s.taxId, s.vatId].filter(Boolean).join('; ');
  if (tax) list.push({ k: 'tax', text: `${tax}.`, on: 'first' });
  if (m.kind === 'invoice' && m.termText)
    list.push({
      k: 'terms',
      text: `${m.M.terms}: ${m.termText}.`,
      on: 'first',
    });
  if (/^(invoice|reminder|statement)$/.test(m.kind) && s.ibanOnly)
    list.push({
      k: 'bank',
      text: `${m.M.bankDetails}: IBAN ${nobr(s.ibanOnly)}, BIC ${nobr(s.bicOnly)}.`,
      on: 'last',
    });
  return list.map((n, i) => ({ ...n, n: i + 1 }));
};

const head = (m, pg) =>
  `<header class="f-run"><span>${m.seller.company}</span><span>${m.title}${m.number ? ` ${m.number}` : ''}</span><span>${pageOf(m, pg)}</span></header>`;

const opening = (m, mark) => {
  const s = m.seller;
  const contact = [s.street, s.zipCity, s.email, s.phone]
    .filter(Boolean)
    .join(', ');
  return `<section class="f-open"><h1>${m.title}</h1>${m.number ? `<p class="f-no">${m.number}</p>` : ''}<p class="f-by"><b>${s.company}</b>${mark('tax')}<br>${contact}</p></section>`;
};

const client = m => {
  const b = m.buyer;
  if (!m.opt.showRecipient) return '';
  const extra = [m.opt.showBuyerReference && b.buyerRef, b.vatId]
    .filter(Boolean)
    .map(x => `<p class="f-ref">${x}</p>`)
    .join('');
  return `<section class="f-to"><p class="f-lab">${m.t('preview:common:billedTo')}</p><p><b>${b.company || b.person}</b></p>${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${extra}</section>`;
};

const dates = (m, mark) => {
  const parts = m.meta.map(x =>
    x.text
      ? x.text
      : `${x.label} <span class="f-d">${x.value}</span>${x.k === 'due' ? mark('terms') : ''}`
  );
  return parts.length ? `<p class="f-dates">${parts.join(' · ')}</p>` : '';
};

const prose = m =>
  m.letter
    ? `<section class="f-prose">${[m.letter.hello, ...m.letter.paragraphs].filter(Boolean).map(lineOf).join('')}<p class="f-bye">${m.letter.bye ? `${m.letter.bye}<br><i>${m.letter.who}</i>` : ''}</p></section>`
    : '';

const aging = m =>
  m.buckets
    ? `<dl class="f-aging">${m.buckets.map(b => `<div><dt>${b.label}</dt><dd>${b.value}</dd></div>`).join('')}</dl>`
    : '';

const sums = (m, mark) => {
  const last = m.sums.at(-1).k;
  return `<dl class="f-sums">${m.sums
    .map(
      s =>
        `<div class="f-sum${s.k === 'total' ? ' f-total' : ''}${s.k === last ? ' f-final' : ''}" data-k="${s.k}"><dt>${s.label}${s.k === last ? mark('bank') : ''}${s.note ? `<small>${s.note}</small>` : ''}</dt><dd>${s.neg ? '−' : ''}${s.value}</dd></div>`
    )
    .join('')}</dl>`;
};

const sign = m =>
  m.kind === 'estimate'
    ? `<div class="f-sign"><p>${TEXT[m.lang].accepted}</p><div><span>${m.M.signature}</span><span>${m.M.signDate}</span></div></div>`
    : '';

export default {
  caps: { solo: 7, first: 10, mid: 18, last: 12 },
  capsLetter: { solo: 6, first: 8, mid: 16, last: 10 },
  sheet: (m, pg) => {
    const notes = notesOf(m);
    const shown = notes.filter(
      n => (n.on === 'first' && pg.first) || (n.on === 'last' && pg.last)
    );
    const mark = k => {
      const n = shown.find(x => x.k === k);
      return n ? sup(n.n) : '';
    };
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? ['item', 'qty', 'price', 'net'] : undefined,
      cls: 'f-tbl',
    });
    const body = pg.first
      ? opening(m, mark) + client(m) + dates(m, mark) + prose(m) + aging(m)
      : '';
    const end = pg.last
      ? `${sums(m, mark)}${sign(m)}${m.note ? `<p class="f-text"><i>${m.note}</i></p>` : ''}`
      : '';
    const foot = shown.length
      ? `<footer class="f-notes">${shown.map(n => `<p><sup>${n.n}</sup>${n.text}</p>`).join('')}</footer>`
      : '';
    return `<div class="f-sheet">${head(m, pg)}<div class="f-body">${body}${html}${end}</div>${foot}</div>`;
  },
};
