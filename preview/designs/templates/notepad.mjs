// Notepad: a page from a dotted pad. Every baseline sits on the dot grid (24px rows). Headings and the total are in
// handwriting (Kalam), the total of the document has a pen ring around it that is drawn once by hand.
import { grid, hasBank, isDoc, pageOf, settled } from '../common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const NB = '\u00a0';
const p = v => (v ? `<p>${v}</p>` : '');
const S = (m, k) => m.sums.find(s => s.k === k);

/** One loop of a pen: it starts at the left, runs clockwise, crosses its start and ends a little inside. Never a perfect ellipse. */
const RING =
  'M23 21C44 8 104 4 160 6C212 8 250 17 254 35C258 55 214 69 148 71C86 72 24 65 9 47C-3 31 22 14 62 9C92 5 128 3 150 4';
const ring = (label, amount) =>
  `<div class="np-ring"><p class="np-cap">${label}</p><div class="np-total"><svg viewBox="0 0 262 78" width="250" height="68" preserveAspectRatio="none" aria-hidden="true"><path d="${RING}"/></svg><p style="font-size:${Math.min(30, Math.floor(205 / (0.55 * amount.length)))}px">${amount}</p></div></div>`;

/** What stands in the right column: the ringed amount, a few facts, and whether the seller's bank is shown. */
const facts = m => {
  const d = m.doc,
    M = m.M;
  const total = S(m, 'total'),
    paid = S(m, 'paid'),
    balance = S(m, 'balance');
  const meta = m.meta
    .filter(
      x =>
        !x.text &&
        !(x.k === 'due' && !settled(m) && /^(invoice|estimate)$/.test(m.kind))
    )
    .map(x => [x.label, x.value]);
  const texts = m.meta.filter(x => x.text).map(x => x.text);
  const terms =
    m.kind === 'invoice' && m.termText ? [[M.terms, m.termText]] : [];
  const est =
    m.kind === 'estimate' && d.due ? [[M.validFor, m.date(d.due)]] : [];
  const payBy = d.due ? [[M.payBy, m.date(d.due)]] : [];
  if (m.kind === 'invoice') {
    if (settled(m)) {
      const last = d.payments.at(-1);
      return {
        amount: [total.label, total.value],
        rows: [
          [M.paid, m.date(last.date)],
          ...meta,
          ...terms,
          ...(last.method ? [[M.method, last.method]] : []),
        ],
        texts,
        bank: false,
      };
    }
    return {
      amount: [M.amountDue, (balance ?? total).value],
      rows: [...payBy, ...meta, ...terms],
      texts,
      bank: hasBank(m) && (m.number || NB),
    };
  }
  if (m.kind === 'estimate')
    return {
      amount: [M.estimateTotal, total.value],
      rows: [...est, ...meta],
      texts,
      bank: false,
    };
  if (m.kind === 'creditNote')
    return {
      amount: [total.label, total.value],
      rows: meta,
      texts,
      bank: false,
    };
  if (m.kind === 'reminder')
    return {
      amount: [M.openAmount, total.value],
      rows: [[M.payBy, m.payBy], ...meta, [M.daysOver, String(m.over)]],
      texts,
      bank: m.invoice.number,
    };
  if (m.kind === 'statement')
    return { amount: [total.label, total.value], rows: meta, texts, bank: NB };
  return { amount: [M.received, total.value], rows: meta, texts, bank: false };
};

const head = m => {
  const T = m.M;
  const s = m.seller,
    b = m.buyer;
  const f = facts(m);
  const from = `<section><h2>${m.M.from}</h2><p class="np-name">${s.company}</p>${p(s.person)}${s.address.map(p).join('')}${p(s.email)}${p(s.phone)}</section>`;
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  const to = m.opt.showRecipient
    ? `<section><h2>${T.billedTo}</h2>${b.company || b.person ? `<p class="np-name">${b.company || b.person}</p>` : ''}${b.company ? p(b.person) : ''}${b.address.map(p).join('')}${p(b.email)}${refs.map(p).join('')}</section>`
    : '';
  const bank = f.bank
    ? `<h2>${m.M.payTo}</h2><p class="np-iban">${s.iban.replace(/ /g, NB)}</p>${p([s.bic, f.bank.trim() && `<span class="nb">${m.M.reference}${NB}${f.bank}</span>`].filter(Boolean).join(`${NB}·${NB}`))}`
    : '';
  const right = `<section class="np-right">${ring(...f.amount)}<dl>${f.rows.map(([k, v], i) => `<div${i === 0 ? ' class="np-first"' : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${f.texts.map(p).join('')}${bank}</section>`;
  return `<div class="np-head">${from}${to}${right}</div>`;
};

const letter = m =>
  m.letter
    ? `<div class="np-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';
const aging = m =>
  m.buckets
    ? `<dl class="np-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const sums = (m, pg) => {
  if (!pg.last) return '';
  const rows = m.sums
    .map(
      x =>
        `<div class="np-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  return `<div class="np-end">${m.note ? `<p class="np-note">${m.note}</p>` : ''}<dl class="np-sums">${rows}</dl></div>`;
};
const sign = (m, pg) =>
  pg.last && m.kind === 'estimate'
    ? `<div class="np-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.date}</span></div></div>`
    : '';

export default {
  caps: { solo: 9, first: 11, mid: 17, last: 14 },
  capsLetter: { solo: 8, first: 10, mid: 15, last: 12 },
  sheet: (m, pg) => {
    const s = m.seller;
    const first = pg.i === 0;
    const logo = m.opt.showLogo
      ? `<span class="np-logo">${m.logo(true)}</span>`
      : '';
    const top = first
      ? `<header class="np-top"><h1>${m.title}</h1>${m.number ? `<p class="np-no">${logo}${m.number}</p>` : `<p class="np-no">${logo}</p>`}</header>${head(m)}`
      : `<header class="np-top np-run"><h1>${m.title}</h1>${m.number ? `<p class="np-no">${m.number}</p>` : ''}</header>`;
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'np-tbl',
    });
    const body = first ? letter(m) + aging(m) : '';
    return `<div class="np-sheet"><i class="np-hole"></i><i class="np-hole"></i>${top}<div class="np-main">${body}${html}${sums(m, pg)}${sign(m, pg)}</div><footer class="np-foot"><span>${[s.company, s.taxId, s.vatId].filter(Boolean).join(' · ')}</span><span>${pageOf(m, pg)}</span></footer></div>`;
  },
};
