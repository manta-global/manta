// Facts: the construction of a food label (a frame, bars of three weights, hairline rows) used as an invoice.
// Heading, facts per invoice, lines, sums, and the big total in the place of the calorie line. Black only.
import { grid, isDoc, lineOf, pageOf } from './common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const TEXT = {
  en: { from: 'From', dates: 'Dates' },
  de: { from: 'Von', dates: 'Daten' },
};

/** The amount that matters most: what to pay, what is credited or what was received. */
const headline = m => {
  const last = m.sums.at(-1);
  const total = m.sums.find(s => s.k === 'total');
  if (m.kind === 'receipt') return total;
  if (last.k === 'balance' && last.raw === 0) return total;
  return last;
};

const when = (m, h) => {
  const M = m.M,
    d = m.doc;
  if (m.kind === 'invoice')
    return d.payments?.length && h.k === 'total'
      ? `${M.paid} ${m.date(d.payments.at(-1).date)}`
      : `${M.payBy} ${m.date(d.due)} · ${m.termText}`;
  if (m.kind === 'estimate') return `${M.validFor} ${m.date(d.due)}`;
  if (m.kind === 'reminder') return `${M.payBy} ${m.payBy}`;
  if (m.kind === 'statement') return `${M.asOf} ${m.date(d.issued)}`;
  if (m.kind === 'receipt') return m.date(m.payment.date);
  return '';
};

const ref = m => m.number || m.invoice?.number || '';

const title = (m, pg) => {
  if (pg.i > 0)
    return `<header class="f-title f-run"><h1>${m.title} ${m.number}</h1><p class="f-no">${pageOf(m, pg)}</p></header><i class="f-b2" aria-hidden="true"></i>`;
  const logo = m.opt.showLogo
    ? `<span class="f-logo">${m.opt.logo ?? m.mark(true)}</span>`
    : '';
  return `<header class="f-title"><div><h1>${m.title}</h1><p class="f-no">${ref(m)}</p></div>${logo}</header>`;
};

const parties = m => {
  const s = m.seller,
    b = m.buyer,
    T = TEXT[m.lang];
  const from = `<div class="f-who"><h2>${T.from}</h2><p class="f-strong">${s.company}</p>${s.address.map(lineOf).join('')}${lineOf(s.email)}${lineOf(s.phone)}${lineOf(s.taxId)}${lineOf(s.vatId)}</div>`;
  const to = m.opt.showRecipient
    ? `<div class="f-who"><h2>${m.t('preview:common:billedTo')}</h2><p class="f-strong">${b.company || b.person}</p>${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${lineOf(b.email)}${lineOf(b.vatId)}${m.opt.showBuyerReference ? lineOf(b.buyerRef) : ''}</div>`
    : '';
  const pairs = [
    ...m.meta.filter(x => !x.text),
    ...(m.kind === 'invoice' ? [{ label: m.M.terms, value: m.termText }] : []),
  ];
  const dates = `<dl class="f-pairs">${pairs.map(x => `<div class="f-p"><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`;
  const credit = m.meta
    .filter(x => x.text)
    .map(x => `<p class="f-cred">${x.text}</p>`)
    .join('');
  return `<section class="f-facts"><div class="f-two">${from}${to}</div>${dates}${credit}</section>`;
};

const big = m => {
  const h = headline(m);
  return `<i class="f-b3" aria-hidden="true"></i><section class="f-big" aria-label="${h.label}"><div><p class="f-lab">${h.label}</p><p class="f-by">${when(m, h)}</p></div><p class="f-amt">${h.value}</p></section><i class="f-b2" aria-hidden="true"></i>`;
};

const letter = m =>
  m.letter
    ? `<div class="f-letter">${[m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(lineOf).join('')}</div>`
    : '';

const aging = m =>
  m.buckets
    ? `<dl class="f-aging">${m.buckets.map(b => `<div><dt>${b.label}</dt><dd>${b.value}</dd></div>`).join('')}</dl>`
    : '';

const sums = (m, pg) => {
  if (!pg.last) return '';
  const rows = m.sums
    .map(x => {
      const sub = x.k === 'discount' ? ' f-sub' : '';
      return `<div class="f-p f-s${sub}" data-k="${x.k}"><dt>${x.label}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>${x.note ? `<p class="f-n">${x.note}</p>` : ''}`;
    })
    .join('');
  return `<i class="f-b2" aria-hidden="true"></i><dl class="f-sums">${rows}</dl>`;
};

const foot = (m, pg) => {
  if (!pg.last) return '';
  const s = m.seller,
    M = m.M;
  const pay = /^(invoice|reminder|statement)$/.test(m.kind)
    ? `<div class="f-pay"><h2>${M.bankDetails}</h2><p class="f-iban">${s.ibanOnly}</p><p>${s.bicOnly}${ref(m) ? ` · ${M.reference}: ${ref(m)}` : ''}</p><p>${s.company}</p></div>`
    : m.kind === 'estimate'
      ? `<div class="f-pay f-sign"><h2>${M.accepted}</h2><p class="f-line"><span>${M.signature}</span></p><p class="f-line"><span>${M.signDate}</span></p></div>`
      : '';
  const note = m.note ? `<p class="f-note">${m.note}</p>` : '';
  return `<footer class="f-foot"><i class="f-b3" aria-hidden="true"></i>${pay}${note}</footer>`;
};

export default {
  caps: { solo: 8, first: 12, mid: 20, last: 10 },
  capsLetter: { solo: 6, first: 8, mid: 14, last: 7 },
  sheet: (m, pg) => {
    const first = pg.i === 0;
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'f-tbl',
    });
    return `<div class="f-sheet${pg.last ? '' : ' f-full'}"><div class="f-label">${title(m, pg)}${first ? parties(m) + big(m) + letter(m) : ''}<div class="f-lines">${m.rows.length ? html : ''}${first ? aging(m) : ''}</div>${sums(m, pg)}${foot(m, pg)}</div></div>`;
  },
};
