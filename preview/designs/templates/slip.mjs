// Slip: the invoice on top, a payment slip to tear off at the foot, behind a dotted cut line.
// The slip carries payee, IBAN, BIC, reference, amount and date in boxes. Where nothing is to be paid it becomes
// an acceptance to sign (estimate) or a confirmation stub (paid invoice). Credit notes and receipts have no slip.
import {
  grid,
  hasBank,
  headline,
  isDoc,
  lineOf,
  pageOf,
  plain,
} from '../common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const S = (m, k) => m.sums.find(s => s.k === k);

const SCISSORS =
  '<svg class="s-scissors" viewBox="0 0 24 16" width="24" height="16" aria-hidden="true"><circle cx="4.5" cy="3.6" r="2.6"/><circle cx="4.5" cy="12.4" r="2.6"/><path d="M6.8 4.9 23 12.6M6.8 11.1 23 3.4"/></svg>';

const groups = (text, size) =>
  (text.replace(/\s+/g, '').match(new RegExp(`.{1,${size}}`, 'g')) ?? [])
    .map(g => `<span class="s-g">${g}</span>`)
    .join('');
const bicGroups = bic => {
  const t = bic.replace(/\s+/g, '');
  const parts = [
    t.slice(0, 4),
    t.slice(4, 6),
    t.slice(6, 8),
    t.slice(8),
  ].filter(Boolean);
  return parts.map(g => `<span class="s-g">${g}</span>`).join('');
};
/** A value that is longer than its box gets a smaller size: px at most, room is the width in px. Never below 11. */
const fit = (value, px, room) =>
  `<span style="font-size:${Math.max(11, Math.min(px, Math.floor(room / (plain(value).length * 0.6))))}px">${value}</span>`;
const box = (label, value, cls = '') =>
  `<div class="s-box ${cls}"><span class="s-k">${label}</span><span class="s-v">${value}</span></div>`;

/** What the lower part of the sheet is, for this document. */
const slipOf = m => {
  const d = m.doc;
  if (m.kind === 'estimate') return 'accept';
  if (m.kind === 'reminder' || m.kind === 'statement') return 'pay';
  if (m.kind === 'invoice') return d.balance > 0 ? 'pay' : 'stub';
  return null;
};

const amountOf = m => {
  if (m.kind === 'reminder') return m.money(m.invoice.balance);
  if (m.kind === 'statement') return S(m, 'total').value;
  return (S(m, 'balance') ?? S(m, 'total')).value;
};
const referenceOf = m =>
  m.kind === 'reminder'
    ? m.invoice.number
    : m.kind === 'statement'
      ? m.rows.map(r => `<span class="s-nb">${r.n}</span>`).join(' ')
      : m.number;

const cutLine = m =>
  `<div class="s-cut">${SCISSORS}<i></i><span>${m.M.slip.cut}</span></div>`;

const paySlip = m => {
  const T = m.M,
    s = m.seller,
    b = m.buyer;
  const { byLabel, by } = headline(m);
  const ref = referenceOf(m);
  return `<section class="s-slip" data-slip="pay">${cutLine(m)}<div class="s-slipbody"><div class="s-left"><h2>${T.slip.title}</h2><div><span class="s-k">${T.slip.payee}</span><p><b>${s.company}</b></p>${s.address.map(lineOf).join('')}</div>${m.opt.showRecipient ? `<div><span class="s-k">${T.slip.payer}</span><p><b>${b.company || b.person}</b></p>${b.company ? lineOf(b.person) : ''}</div>` : ''}</div><div class="s-fields">${box(m.M.payTo, s.company, 's-wide')}${s.iban ? box('IBAN', groups(s.iban, 4), 's-wide s-iban') : ''}<div class="s-pair">${s.bic ? box('BIC', bicGroups(s.bic), 's-bic') : ''}${box(byLabel, by, 's-date')}</div><div class="s-pair s-last">${ref ? box(m.M.reference, ref, 's-ref') : ''}${box(m.M.amount, fit(amountOf(m), 24, 250), 's-amount')}</div></div></div></section>`;
};

const acceptSlip = m => {
  const T = m.M,
    s = m.seller;
  const { byLabel, by } = headline(m);
  return `<section class="s-slip" data-slip="accept">${cutLine(m)}<div class="s-slipbody"><div class="s-left"><h2>${T.acceptance}</h2><div><span class="s-k">${T.slip.sendBack}</span><p><b>${s.company}</b></p>${s.address.map(lineOf).join('')}${lineOf(s.email)}</div></div><div class="s-fields"><div class="s-trio">${m.number ? box(m.title, m.number, 's-ref') : ''}${box(S(m, 'total').label, fit(S(m, 'total').value, 17, 140), 's-amount-sm')}${box(byLabel, by, 's-date')}</div><div class="s-sign"><div class="s-box s-signbox"><span class="s-k">${T.slip.acceptedBy}</span></div><div class="s-box s-signdate"><span class="s-k">${m.M.date}</span></div></div></div></div></section>`;
};

const stubSlip = m => {
  const T = m.M,
    d = m.doc;
  const last = d.payments.at(-1);
  return `<section class="s-slip s-stub" data-slip="stub">${cutLine(m)}<div class="s-slipbody"><div class="s-left"><h2>${T.slip.confirmation}</h2><p>${T.slip.nothingDue}</p></div><div class="s-fields"><div class="s-quad">${m.number ? box(m.title, m.number, 's-ref') : ''}${box(S(m, 'paid').label, fit(m.money(d.paid), 17, 227), 's-amount-sm')}${box(m.M.date, m.date(last.date), 's-date')}${last.method ? box(m.M.method, last.method, 's-method') : ''}</div></div></div></section>`;
};

const slip = (m, pg) => {
  if (!pg.last) return '';
  const kind = slipOf(m);
  return kind === 'pay'
    ? paySlip(m)
    : kind === 'accept'
      ? acceptSlip(m)
      : kind === 'stub'
        ? stubSlip(m)
        : '';
};

/** The amount at the top right: who pays how much by when, at one glance. */
const figure = m => {
  const { label, amount, byLabel, by } = headline(m);
  return `<div class="s-figure"><p class="s-fl">${label}</p><p class="s-fv">${fit(amount, 30, 380)}</p><p class="s-fs">${byLabel} ${by}</p></div>`;
};

const head = (m, pg) => {
  const no =
    m.number ||
    (m.invoice ? `${m.M.invoiceNo} ${m.invoice.number}` : m.date(m.doc.issued));
  const logo =
    m.opt.showLogo !== false
      ? `<span class="s-logo">${m.logo(true)}</span>`
      : '';
  if (pg.i > 0)
    return `<header class="s-run"><b>${m.seller.company}</b><span>${m.title} ${no}</span><span>${pageOf(m, pg)}</span></header>`;
  return `<header class="s-head"><div class="s-ti">${logo}<div><h1>${m.title}</h1><p class="s-no">${no}</p></div></div>${figure(m)}</header>`;
};

const facts = m => {
  const s = m.seller,
    b = m.buyer,
    T = m.M;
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
  const nb = v => `<span class="s-nb">${v}</span>`;
  const refs = [
    m.opt.showBuyerReference &&
      b.buyerRefValue &&
      m.labelled(m.t('preview:einvoice:buyerReference'), nb(b.buyerRefValue)),
    b.vatIdValue &&
      m.labelled(m.t('preview:tax:recipientTaxId'), nb(b.vatIdValue)),
  ]
    .filter(Boolean)
    .map(lineOf)
    .join('');
  return `<section class="s-facts${m.opt.showRecipient ? '' : ' s-two'}"><div><h2>${T.from}</h2><p><b>${s.company}</b></p>${s.address.map(lineOf).join('')}${lineOf(s.taxId)}${lineOf(s.vatId)}</div>${m.opt.showRecipient ? `<div><h2>${m.t('preview:common:billedTo')}</h2><p><b>${b.company || b.person}</b></p>${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${refs}</div>` : ''}<div><h2>${T.dates}</h2><dl>${dates}${terms}</dl></div></section>`;
};

const letter = m =>
  m.letter
    ? `<div class="s-letter">${[m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(lineOf).join('')}</div>`
    : '';
const aging = m =>
  m.buckets
    ? `<dl class="s-aging">${m.buckets.map(b => `<div><dt>${b.label}</dt><dd>${b.value}</dd></div>`).join('')}</dl>`
    : '';

const sums = (m, pg) => {
  if (!pg.last) return '';
  return `<dl class="s-sums">${m.sums.map(x => `<div class="s-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`).join('')}</dl>`;
};

const bank = (m, pg) => {
  const s = m.seller;
  if (!pg.last || !s.iban || slipOf(m) === 'pay') return '';
  if (!hasBank(m)) return '';
  return `<div class="s-bank"><span class="s-k">${m.M.bankDetails}</span><p>IBAN ${s.iban}</p>${s.bic ? `<p>BIC ${s.bic}</p>` : ''}</div>`;
};

export default {
  caps: { solo: 11, first: 18, mid: 24, last: 6 },
  capsLetter: { solo: 8, first: 17, mid: 22, last: 5 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 's-tbl',
    });
    const first = pg.i === 0;
    const T = m.M;
    const s = m.seller;
    const hasSlip = slipOf(m) && pg.last;
    const pointer =
      !pg.last && slipOf(m) === 'pay' && pg.of > 1
        ? `<p class="s-pointer">${T.slip.last}</p>`
        : '';
    const end = pg.last
      ? `<div class="s-end"><div class="s-endl">${bank(m, pg)}${m.note ? `<p class="s-note">${m.note}</p>` : ''}</div>${sums(m, pg)}</div>`
      : pointer;
    const foot = hasSlip
      ? ''
      : `<footer class="s-foot"><span>${[s.company, s.email, s.phone].filter(Boolean).join(' · ')}</span><span>${pageOf(m, pg)}</span></footer>`;
    return `<div class="s-sheet${hasSlip ? ' has-slip' : ''}"><div class="s-top">${head(m, pg)}${first ? facts(m) + letter(m) + aging(m) : ''}<div class="s-main">${html}${end}</div></div>${foot}${slip(m, pg)}</div>`;
  },
};
