// Counter: the amount and the date first, very large, on a pale green block. The lines follow, plainly.
import {
  grid,
  hasBank,
  headline,
  isDoc,
  lineOf,
  pageOf,
  refOf,
} from '../common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];

const dot = (...parts) => parts.filter(Boolean).join(' · ');
// A long amount or date takes a smaller size so that it fits its column.
const BIG = 64;
const fit = (text, size) =>
  text.length > 10 ? Math.max(9, Math.floor((size * 10) / text.length)) : size;

/** The block at the top: what to pay and by when. */
const panel = m => {
  const d = m.doc,
    M = m.M;
  const a = headline(m);
  const name = m.opt.showRecipient ? m.buyer.company || m.buyer.person : '';
  let sub = '';
  if (m.kind === 'invoice')
    sub =
      a.state === 'part'
        ? a.sub
        : dot(`${m.title} ${m.number}`, a.state === 'paid' ? '' : m.termText);
  else if (m.kind === 'estimate')
    sub = dot(`${m.title} ${m.number}`, m.date(d.issued));
  else if (m.kind === 'creditNote') sub = m.meta.find(x => x.text)?.text ?? '';
  else if (m.kind === 'reminder')
    sub = dot(
      `${M.invoiceNo} ${m.invoice.number}`,
      m.t('document:overdue', { count: m.over })
    );
  else if (m.kind === 'statement')
    sub = dot(name, `${m.rows.length} ${M.open.toLowerCase()}`);
  else sub = dot(`${M.forInvoice} ${m.invoice.number}`, m.payment.method);
  const long = a.by.length > 10 ? ' k-long' : '';
  return `<section class="k-panel" aria-label="${a.label}"><div class="k-amount"><p class="k-lab">${a.label}</p><p class="k-big" style="font-size:${fit(a.amount, BIG)}px">${a.amount}</p><p class="k-sub">${sub}</p></div><div class="k-date"><p class="k-lab">${a.byLabel}</p><p class="k-big k-mid${long}">${a.by}</p></div></section>`;
};

const top = (m, pg) => {
  const s = m.seller;
  const right =
    pg.i > 0
      ? `${m.title} <span class="nb">${m.number}</span> · ${pageOf(m, pg)}`
      : `${m.title}${m.number ? ` <span class="nb">${m.number}</span>` : ''}`;
  return `<header class="k-top"><div class="k-brand"><span class="k-logo">${m.logo(true)}</span><b>${s.company}</b></div><p class="k-doc">${right}</p></header>`;
};

const info = m => {
  const b = m.buyer;
  const dates = m.meta
    .map(x =>
      x.text
        ? `<p>${x.text}</p>`
        : `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`
    )
    .join('');
  const terms =
    m.kind === 'invoice' && m.termText
      ? `<div><dt>${m.M.terms}</dt><dd>${m.termText}</dd></div>`
      : '';
  const refs = (
    m.opt.showRecipient ? [m.opt.showBuyerReference && b.buyerRef, b.vatId] : []
  )
    .filter(Boolean)
    .map(lineOf)
    .join('');
  return `<section class="k-info">${m.opt.showRecipient ? `<div><h2>${m.t('preview:common:billedTo')}</h2><p class="k-strong">${b.company || b.person}</p>${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${lineOf(b.email)}</div>` : ''}<div><h2>${m.M.dates}</h2><dl>${dates}${terms}</dl>${refs ? `<div class="k-refs">${refs}</div>` : ''}</div></section>`;
};

const letter = m =>
  m.letter
    ? `<div class="k-letter">${[m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(lineOf).join('')}</div>`
    : '';
const aging = m =>
  m.buckets
    ? `<dl class="k-aging">${m.buckets.map(b => `<div><dt>${b.label}</dt><dd>${b.value}</dd></div>`).join('')}</dl>`
    : '';

const sums = (m, pg) => {
  if (!pg.last) return '';
  const s = m.seller;
  const rows = m.sums
    .map(
      x =>
        `<div class="k-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  const pay =
    m.kind === 'estimate'
      ? `<div class="k-pay k-sign"><h2>${m.M.accepted}</h2><div class="k-line"><span>${m.M.signature}</span></div><div class="k-line k-short"><span>${m.M.date}</span></div></div>`
      : m.kind === 'receipt' || m.kind === 'creditNote'
        ? '<div></div>'
        : hasBank(m)
          ? `<div class="k-pay"><h2>${m.M.payTo}</h2><p class="k-iban">${s.iban}</p>${s.bic || refOf(m) ? `<p>${dot(s.bic, refOf(m) && `${m.M.reference}: ${refOf(m)}`)}</p>` : ''}</div>`
          : '<div></div>';
  return `<section class="k-end">${pay}<dl class="k-sums">${rows}</dl></section>${m.note ? `<p class="k-note">${m.note}</p>` : ''}`;
};

export default {
  caps: { solo: 7, first: 10, mid: 16, last: 12 },
  capsLetter: { solo: 6, first: 9, mid: 15, last: 12 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'k-tbl',
    });
    const first = pg.i === 0;
    return `<div class="k-sheet">${top(m, pg)}${first ? panel(m) + info(m) + letter(m) + aging(m) : ''}${first && m.rows.length && isDoc(m) ? `<h2 class="k-h">${m.M.items}</h2>` : ''}${html}${sums(m, pg)}<footer class="k-foot"><span>${dot(m.seller.company, ...m.seller.address, m.seller.email, ...[m.seller.taxId, m.seller.vatId].map(x => x && `<span class="nb">${x}</span>`))}</span><span>${pageOf(m, pg)}</span></footer></div>`;
  },
};
