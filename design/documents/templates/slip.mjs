// Slip: the invoice on top, a payment slip to tear off at the foot, behind a dotted cut line.
// The slip carries payee, IBAN, BIC, reference, amount and date in boxes. Where nothing is to be paid it becomes
// an acceptance to sign (estimate) or a confirmation stub (paid invoice). Credit notes and receipts have no slip.
import { grid, isDoc, lineOf, pageOf } from './common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const TEXT = {
  en: {
    cut: 'Cut along the line',
    slip: 'Payment slip',
    payer: 'Payer',
    payTo: 'Payee',
    bic: 'BIC',
    acceptance: 'Acceptance',
    sendBack: 'Sign and send back to',
    acceptedBy: 'Accepted by, signature',
    confirmation: 'Confirmation',
    nothingDue: 'Nothing is due. Keep this part for your records.',
    slipLast: 'The payment slip is on the last sheet.',
    total: 'Total',
    from: 'From',
    dates: 'Dates',
  },
  de: {
    cut: 'Hier abtrennen',
    slip: 'Zahlschein',
    payer: 'Zahler',
    payTo: 'Empfänger',
    bic: 'BIC',
    acceptance: 'Annahme',
    sendBack: 'Unterschrieben zurücksenden an',
    acceptedBy: 'Angenommen von, Unterschrift',
    confirmation: 'Bestätigung',
    nothingDue: 'Es ist nichts offen. Bitte für Ihre Unterlagen aufbewahren.',
    slipLast: 'Der Zahlschein steht auf dem letzten Blatt.',
    total: 'Gesamt',
    from: 'Von',
    dates: 'Daten',
  },
};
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
  `<div class="s-cut">${SCISSORS}<i></i><span>${TEXT[m.lang].cut}</span></div>`;

const paySlip = m => {
  const T = TEXT[m.lang],
    s = m.seller,
    b = m.buyer;
  const by =
    m.kind === 'reminder'
      ? [m.M.payBy, m.payBy]
      : m.kind === 'statement'
        ? [m.M.asOf, m.date(m.doc.issued)]
        : [m.M.payBy, m.date(m.doc.due)];
  return `<section class="s-slip" data-slip="pay">${cutLine(m)}<div class="s-slipbody"><div class="s-left"><h2>${T.slip}</h2><div><span class="s-k">${T.payTo}</span><p><b>${s.company}</b></p>${s.address.map(lineOf).join('')}</div>${m.opt.showRecipient ? `<div><span class="s-k">${T.payer}</span><p><b>${b.company || b.person}</b></p>${b.company ? lineOf(b.person) : ''}</div>` : ''}</div><div class="s-fields">${box(m.M.payTo, s.company, 's-wide')}${box('IBAN', groups(s.ibanOnly, 4), 's-wide s-iban')}<div class="s-pair">${box(T.bic, bicGroups(s.bicOnly), 's-bic')}${box(by[0], by[1], 's-date')}</div><div class="s-pair s-last">${box(m.M.reference, referenceOf(m), 's-ref')}${box(m.M.amount, amountOf(m), 's-amount')}</div></div></div></section>`;
};

const acceptSlip = m => {
  const T = TEXT[m.lang],
    s = m.seller;
  return `<section class="s-slip" data-slip="accept">${cutLine(m)}<div class="s-slipbody"><div class="s-left"><h2>${T.acceptance}</h2><div><span class="s-k">${T.sendBack}</span><p><b>${s.company}</b></p>${s.address.map(lineOf).join('')}${lineOf(s.email)}</div></div><div class="s-fields"><div class="s-trio">${box(m.title, m.number, 's-ref')}${box(S(m, 'total').label, S(m, 'total').value, 's-amount-sm')}${box(m.M.validFor, m.date(m.doc.due), 's-date')}</div><div class="s-sign"><div class="s-box s-signbox"><span class="s-k">${T.acceptedBy}</span></div><div class="s-box s-signdate"><span class="s-k">${m.M.signDate}</span></div></div></div></div></section>`;
};

const stubSlip = m => {
  const T = TEXT[m.lang],
    d = m.doc;
  const last = d.payments.at(-1);
  return `<section class="s-slip s-stub" data-slip="stub">${cutLine(m)}<div class="s-slipbody"><div class="s-left"><h2>${T.confirmation}</h2><p>${T.nothingDue}</p></div><div class="s-fields"><div class="s-quad">${box(m.title, m.number, 's-ref')}${box(m.M.received, m.money(d.paid), 's-amount-sm')}${box(m.M.date, m.date(last.date), 's-date')}${box(m.M.method, last.method, 's-method')}</div></div></div></section>`;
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
  const d = m.doc,
    total = S(m, 'total'),
    M = m.M;
  let label = total?.label,
    value = total?.value,
    sub = '';
  if (m.kind === 'invoice') {
    const open = d.balance > 0;
    label = open ? M.amountDue : total.label;
    value = open ? (S(m, 'balance') ?? total).value : total.value;
    sub = open
      ? `${M.payBy} ${m.date(d.due)}`
      : `${M.paid} ${m.date(d.payments.at(-1).date)}`;
  } else if (m.kind === 'estimate') {
    label = M.estimateTotal;
    sub = `${M.validFor} ${m.date(d.due)}`;
  } else if (m.kind === 'reminder') {
    label = M.openAmount;
    value = m.money(m.invoice.balance);
    sub = `${M.payBy} ${m.payBy}`;
  } else if (m.kind === 'statement') {
    sub = `${M.asOf} ${m.date(d.issued)}`;
  } else if (m.kind === 'receipt') {
    sub = `${m.date(m.payment.date)} · ${m.payment.method}`;
  }
  return `<div class="s-figure"><p class="s-fl">${label}</p><p class="s-fv">${value}</p>${sub ? `<p class="s-fs">${sub}</p>` : ''}</div>`;
};

const head = (m, pg) => {
  const no =
    m.number ||
    (m.invoice ? `${m.M.invoiceNo} ${m.invoice.number}` : m.date(m.doc.issued));
  const logo =
    m.opt.showLogo !== false
      ? `<span class="s-logo">${m.opt.logo ?? m.mark(true)}</span>`
      : '';
  if (pg.i > 0)
    return `<header class="s-run"><b>${m.seller.company}</b><span>${m.title} ${no}</span><span>${pageOf(m, pg)}</span></header>`;
  return `<header class="s-head"><div class="s-ti">${logo}<div><h1>${m.title}</h1><p class="s-no">${no}</p></div></div>${figure(m)}</header>`;
};

const facts = m => {
  const s = m.seller,
    b = m.buyer,
    T = TEXT[m.lang];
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
  return `<section class="s-facts"><div><h2>${T.from}</h2><p><b>${s.company}</b></p>${s.address.map(lineOf).join('')}${lineOf(s.taxId)}${lineOf(s.vatId)}</div>${m.opt.showRecipient ? `<div><h2>${m.t('preview:common:billedTo')}</h2><p><b>${b.company || b.person}</b></p>${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${refs}</div>` : '<div></div>'}<div><h2>${T.dates}</h2><dl>${dates}${terms}</dl></div></section>`;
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
  if (!pg.last || !s.ibanOnly || slipOf(m) === 'pay') return '';
  if (/^(creditNote|receipt|estimate)$/.test(m.kind)) return '';
  return `<div class="s-bank"><span class="s-k">${m.M.bankDetails}</span><p>IBAN ${s.ibanOnly}</p><p>BIC ${s.bicOnly}</p></div>`;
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
    const T = TEXT[m.lang];
    const s = m.seller;
    const hasSlip = slipOf(m) && pg.last;
    const pointer =
      !pg.last && slipOf(m) === 'pay' && pg.of > 1
        ? `<p class="s-pointer">${T.slipLast}</p>`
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
