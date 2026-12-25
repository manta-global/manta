// Counter: the amount and the date first, very large, on a pale green block. The lines follow, plainly.
import { grid, isDoc, lineOf, pageOf } from './common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const S = (m, k) => m.sums.find(s => s.k === k);

/** The block at the top: what to pay and by when. */
const panel = m => {
  const d = m.doc,
    M = m.M;
  const total = S(m, 'total'),
    paid = S(m, 'paid'),
    balance = S(m, 'balance');
  let left,
    right,
    sub = '';
  if (m.kind === 'invoice') {
    const settled = paid && d.balance === 0;
    left = [
      settled ? total.label : M.amountDue,
      settled ? total.value : (balance ?? total).value,
    ];
    right = settled
      ? [M.paid, m.date(d.payments.at(-1).date)]
      : [M.payBy, m.date(d.due)];
    sub =
      paid && !settled
        ? `${total.label} ${total.value} · ${paid.label} ${paid.value}`
        : settled
          ? `${m.title} ${d.number}`
          : `${m.title} ${d.number} · ${m.termText}`;
  } else if (m.kind === 'estimate') {
    left = [M.estimateTotal, total.value];
    right = [M.validFor, m.date(d.due)];
    sub = `${m.title} ${d.number} · ${m.date(d.issued)}`;
  } else if (m.kind === 'creditNote') {
    left = [total.label, total.value];
    right = [M.forInvoice, d.credits];
    sub = m.meta.find(x => x.text)?.text ?? '';
  } else if (m.kind === 'reminder') {
    left = [M.openAmount, total.value];
    right = [M.payBy, m.payBy];
    sub = `${M.invoiceNo} ${m.invoice.number} · ${m.over} days overdue`;
  } else if (m.kind === 'statement') {
    left = [total.label, total.value];
    right = [M.asOf, m.date(d.issued)];
    sub = `${m.client.company || m.client.name} · ${m.rows.length} ${M.open.toLowerCase()}`;
  } else {
    left = [M.received, total.value];
    right = [M.date, m.date(m.payment.date)];
    sub = `${M.forInvoice} ${m.invoice.number} · ${m.payment.method}`;
  }
  return `<section class="k-panel" aria-label="${left[0]}"><div class="k-amount"><p class="k-lab">${left[0]}</p><p class="k-big">${left[1]}</p><p class="k-sub">${sub}</p></div><div class="k-date"><p class="k-lab">${right[0]}</p><p class="k-big k-mid">${right[1]}</p></div></section>`;
};

const top = (m, pg) => {
  const s = m.seller;
  const right =
    pg.i > 0
      ? `${m.title} ${m.number} · ${pageOf(m, pg)}`
      : `${m.title}${m.number ? ` ${m.number}` : ''}`;
  return `<header class="k-top"><div class="k-brand"><span class="k-logo">${m.opt.logo ?? m.mark(true)}</span><b>${s.company}</b></div><p class="k-doc">${right}</p></header>`;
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
    m.kind === 'invoice'
      ? `<div><dt>${m.M.terms}</dt><dd>${m.termText}</dd></div>`
      : '';
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId]
    .filter(Boolean)
    .map(lineOf)
    .join('');
  return `<section class="k-info">${m.opt.showRecipient ? `<div><h2>${m.t('preview:common:billedTo')}</h2><p class="k-strong">${b.company || b.person}</p>${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${lineOf(b.email)}</div>` : ''}<div><h2>${m.M.dates ?? (m.lang === 'de' ? 'Daten' : 'Dates')}</h2><dl>${dates}${terms}</dl>${refs ? `<div class="k-refs">${refs}</div>` : ''}</div></section>`;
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
      ? `<div class="k-pay k-sign"><h2>${m.M.accepted}</h2><div class="k-line"><span>${m.M.signature}</span></div><div class="k-line k-short"><span>${m.M.signDate}</span></div></div>`
      : m.kind === 'receipt' || m.kind === 'creditNote'
        ? '<div></div>'
        : `<div class="k-pay"><h2>${m.M.payTo}</h2><p class="k-iban">${s.ibanOnly}</p><p>${s.bicOnly}${m.number || m.invoice ? ` · ${m.M.reference}: ${m.number || m.invoice.number}` : ''}</p></div>`;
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
    return `<div class="k-sheet">${top(m, pg)}${first ? panel(m) + info(m) + letter(m) + aging(m) : ''}${first && m.rows.length && isDoc(m) ? `<h2 class="k-h">${m.lang === 'de' ? 'Positionen' : 'Items'}</h2>` : ''}${html}${sums(m, pg)}<footer class="k-foot"><span>${[m.seller.company, ...m.seller.address, m.seller.email, m.seller.taxId, m.seller.vatId].filter(Boolean).join(' · ')}</span><span>${pageOf(m, pg)}</span></footer></div>`;
  },
};
