// Catalogue: a museum catalogue. Each line is an entry with a large ochre number, its name, a description and the price.
// The entries stand in two columns (down the first, then down the second) and never break across a column.
// With one to three entries they get the full width and larger type, so the page looks planned.
import { pageOf } from './common.mjs';

const TEXT = {
  en: {
    to: 'Billed to',
    details: 'Details',
    tax: 'Tax',
    entries: 'Items',
    total: 'Total',
  },
  de: {
    to: 'Rechnung an',
    details: 'Angaben',
    tax: 'Steuer',
    entries: 'Positionen',
    total: 'Gesamt',
  },
};
const NB = '\u00a0';
const p = v => (v ? `<p>${v}</p>` : '');
const S = (m, k) => m.sums.find(s => s.k === k);

/** The big amount at the top right: [label, amount, small line]. */
const lead = m => {
  const d = m.doc,
    M = m.M;
  const total = S(m, 'total'),
    paid = S(m, 'paid'),
    balance = S(m, 'balance');
  if (m.kind === 'invoice') {
    if (paid && d.balance === 0)
      return [
        total.label,
        total.value,
        `${M.paid} ${m.date(d.payments.at(-1).date)}`,
      ];
    return [
      M.amountDue,
      (balance ?? total).value,
      `${M.payBy} ${m.date(d.due)}`,
    ];
  }
  if (m.kind === 'estimate')
    return [M.estimateTotal, total.value, `${M.validFor} ${m.date(d.due)}`];
  if (m.kind === 'creditNote')
    return [total.label, total.value, `${M.forInvoice} ${d.credits}`];
  if (m.kind === 'reminder')
    return [M.openAmount, total.value, `${M.payBy} ${m.payBy}`];
  if (m.kind === 'statement')
    return [total.label, total.value, `${M.asOf} ${m.date(d.issued)}`];
  return [
    M.received,
    total.value,
    `${m.date(m.payment.date)} · ${m.payment.method}`,
  ];
};

/** One entry: number, name, description, and the line of figures. Other kinds fill the same shape from their cells. */
const entry = (m, r, i) => {
  const c = m.cols,
    k = r.cells;
  let desc = r.desc,
    sub = '',
    amt = r.amt;
  if (m.kind === 'reminder' || m.kind === 'statement') {
    desc = `${c[1].label} ${k[1]} · ${c[2].label} ${k[2]} · ${c[3].label}: ${k[3]}`;
  } else if (m.kind === 'receipt') {
    desc = `${c[0].label} ${r.n}`;
  } else {
    sub = `${r.qty} × ${r.price}`;
  }
  const num = /^\d+$/.test(r.n) ? r.n : String(i + 1).padStart(2, '0');
  return `<li class="ct-entry"><span class="ct-n">${num}</span><p class="ct-nm">${r.name}</p>${desc ? `<p class="ct-ds">${desc}</p>` : ''}<p class="ct-pr"><span>${sub}</span><b>${amt}</b></p></li>`;
};

const parties = m => {
  const T = TEXT[m.lang];
  const s = m.seller,
    b = m.buyer;
  const logo = m.opt.showLogo
    ? `<span class="ct-logo">${m.opt.logo ?? m.mark(true)}</span>`
    : '';
  const from = `<section><h2>${m.M.from}</h2><p class="ct-name">${logo}${s.company}</p>${p(s.person)}${s.address.map(p).join('')}${p(s.email)}${p(s.phone)}</section>`;
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  const to = m.opt.showRecipient
    ? `<section><h2>${T.to}</h2><p class="ct-name">${b.company || b.person}</p>${b.company ? p(b.person) : ''}${b.address.map(p).join('')}${p(b.email)}${refs.map(p).join('')}</section>`
    : '';
  const dl = [
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => p(x.text))
    .join('');
  const info = `<section><h2>${T.details}</h2><dl>${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts}</section>`;
  return `<div class="ct-parties">${from}${to}${info}</div>`;
};

const letter = m =>
  m.letter
    ? `<div class="ct-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';
const aging = m =>
  m.buckets
    ? `<dl class="ct-cells ct-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

/** The wide foot: the sums run across the sheet, the total is the last and the largest. Then the note, the bank and the tax numbers. */
const foot = (m, pg) => {
  if (!pg.last) return '';
  const T = TEXT[m.lang];
  const s = m.seller;
  const cells = m.sums
    .map(
      x =>
        `<div data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  const showBank = !/^(estimate|receipt|creditNote)$/.test(m.kind);
  const ref = m.number || m.invoice?.number;
  const bank = showBank
    ? `<section><h2>${m.M.payTo}</h2><p class="ct-iban">${s.ibanOnly.replace(/ /g, NB)}</p><p>${s.bicOnly}</p>${ref ? `<p>${m.M.reference}${NB}${ref}</p>` : ''}</section>`
    : '';
  const note = m.note
    ? `<section><h2>${m.M.message}</h2><p>${m.note}</p></section>`
    : '';
  const tax = `<section><h2>${T.tax}</h2>${p(s.taxId)}${p(s.vatId)}</section>`;
  const sign =
    m.kind === 'estimate'
      ? `<div class="ct-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div>`
      : '';
  return `<div class="ct-foot"><dl class="ct-cells ct-sums">${cells}</dl><div class="ct-more">${note}${bank}${tax}</div>${sign}</div>`;
};

export default {
  caps: { solo: 13, first: 14, mid: 22, last: 14 },
  capsLetter: { solo: 11, first: 12, mid: 20, last: 12 },
  sheet: (m, pg) => {
    const s = m.seller;
    const first = pg.i === 0;
    const few = pg.last && first && pg.rows.length <= 3;
    const [lab, amount, sub] = lead(m);
    const top = first
      ? `<header class="ct-top"><div><h1>${m.title}</h1>${m.number ? `<p class="ct-no">${m.number}</p>` : ''}</div><div class="ct-lead"><p class="ct-lab">${lab}</p><p class="ct-amt">${amount}</p><p>${sub}</p></div></header>${parties(m)}`
      : `<header class="ct-top ct-run"><h1>${m.title}</h1><p class="ct-no">${m.number}</p></header>`;
    const items = pg.rows.map((r, i) => entry(m, r, i)).join('');
    const carryIn = pg.carryIn
      ? `<p class="ct-carry">${m.M.brought}<b>${pg.carryIn}</b></p>`
      : '';
    const carryOut = pg.carryOut
      ? `<p class="ct-carry">${m.M.carried}<b>${pg.carryOut}</b></p>`
      : '';
    const body = first ? letter(m) + aging(m) : '';
    return `<div class="ct-sheet${few ? ' ct-few' : ''}">${top}<div class="ct-main">${body}${carryIn}<ol class="ct-entries">${items}</ol>${carryOut}${foot(m, pg)}</div><footer class="ct-pg"><span>${s.company}</span><span>${pageOf(m, pg)}</span></footer></div>`;
  },
};
