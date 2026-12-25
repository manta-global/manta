// Blocks: circle, square and quarter circle in red, blue and yellow, as in the Bauhaus workshops. Each shape heads one block of facts.
// Text is black on white or on yellow, never on a colour that is only a shape. The amount to pay stands in a yellow square.
import { grid, hasBank, headline, isDoc, pageOf, refOf } from '../common.mjs';

const KEYS = ['n', 'item', 'qty', 'price', 'net'];
const NB = '\u00a0';
const p = v => (v ? `<p>${v}</p>` : '');
const RED = '#d52b1e',
  BLUE = '#1c4f9c',
  YELLOW = '#f6c500';

/** The three shapes. size is the edge of the square they fit in. */
const SHAPES = {
  circle: (s, c) =>
    `<svg viewBox="0 0 100 100" width="${s}" height="${s}" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="${c}"/></svg>`,
  square: (s, c) =>
    `<svg viewBox="0 0 100 100" width="${s}" height="${s}" aria-hidden="true"><rect width="100" height="100" fill="${c}"/></svg>`,
  quarter: (s, c) =>
    `<svg viewBox="0 0 100 100" width="${s}" height="${s}" aria-hidden="true"><path d="M0 100V0A100 100 0 0 1 100 100Z" fill="${c}"/></svg>`,
};
const band = size =>
  `<div class="b-band">${[
    ['circle', RED],
    ['square', BLUE],
    ['quarter', YELLOW],
  ]
    .map(([k, c]) => `<span>${SHAPES[k](size, c)}</span>`)
    .join('')}</div>`;

const S = (m, k) => m.sums.find(x => x.k === k);

/** The date line under the amount: the due date, or the issue date when there is none. */
const by = m => {
  const h = headline(m);
  return `${h.byLabel} ${h.by}`;
};

/** What stands in the yellow square: [label, amount, line under]. */
const due = m => {
  const d = m.doc,
    M = m.M;
  const total = S(m, 'total'),
    paid = S(m, 'paid'),
    balance = S(m, 'balance');
  if (m.kind === 'invoice') {
    const settled = paid && d.balance === 0;
    return settled
      ? [
          total.label,
          total.value,
          `${M.paid} ${m.date(d.payments.at(-1).date)}`,
        ]
      : [
          (balance ?? total) === balance ? balance.label : M.amountDue,
          (balance ?? total).value,
          by(m),
        ];
  }
  if (m.kind === 'estimate') return [M.estimateTotal, total.value, by(m)];
  if (m.kind === 'reminder')
    return [M.openAmount, total.value, `${M.payBy} ${m.payBy}`];
  if (m.kind === 'receipt')
    return [M.received, total.value, m.date(m.payment.date)];
  return [
    total.label,
    total.value,
    m.kind === 'statement' ? `${M.asOf} ${m.date(d.issued)}` : '',
  ];
};

const blocks = m => {
  const s = m.seller,
    b = m.buyer,
    T = m.M;
  const logo = m.opt.showLogo
    ? `<span class="b-logo">${m.logo(true)}</span>`
    : '';
  const seller = `<section class="b-block"><h2>${m.M.from}</h2>${logo}<p><b>${s.company}</b></p>${p(s.person)}${s.address.map(p).join('')}${p(s.email)}${p(s.phone)}${p(s.taxId)}${p(s.vatId)}</section>`;
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId];
  const client = m.opt.showRecipient
    ? `<section class="b-block"><h2>${T.billedTo}</h2><p><b>${b.company || b.person}</b></p>${b.company ? p(b.person) : ''}${b.address.map(p).join('')}${p(b.email)}${refs.map(p).join('')}</section>`
    : '<section class="b-block"></section>';
  const dl = [
    ...(m.number ? [[m.title, m.number]] : []),
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' && m.termText ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => p(x.text))
    .join('');
  const dates = `<section class="b-block"><h2>${m.M.dates}</h2><dl>${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts}</section>`;
  return `<div class="b-blocks">${seller}${client}${dates}</div>`;
};

const letter = m =>
  m.letter
    ? `<div class="b-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';
const aging = m =>
  m.buckets
    ? `<dl class="b-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const end = (m, pg) => {
  if (!pg.last) return '';
  const T = m.M,
    s = m.seller;
  const [label, amount, sub] = due(m);
  const big = S(m, 'total') && amount;
  const rest = m.sums.filter(x => x.value !== amount || x.label !== label);
  const rows = (rest.length ? rest : [])
    .map(
      x =>
        `<div class="b-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  const pay = !hasBank(m)
    ? m.kind === 'estimate'
      ? `<div class="b-sign"><i></i><span>${m.M.accepted} · ${m.M.signature}</span><i></i><span>${m.M.date}</span></div>`
      : ''
    : `<div class="b-pay"><svg class="b-dot" viewBox="0 0 100 100" width="26" height="26" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="${BLUE}"/></svg><h2>${m.M.payTo}</h2><p class="b-iban"><b>${s.iban.replace(/ /g, NB)}</b></p>${p(s.bic)}${refOf(m) ? `<p>${m.M.reference} ${refOf(m)}</p>` : ''}</div>`;
  // A long amount gets the whole column and a size that fits it (a digit is about 0.58 em wide).
  const len = amount.replace(/&nbsp;/g, ' ').length;
  const size = Math.max(
    11,
    Math.min(26, Math.floor((len > 12 ? 190 : 158) / (len * 0.58)))
  );
  return `<div class="b-end"><div>${pay}</div><dl class="b-sums">${rows}</dl><section class="b-due${len > 12 ? ' b-wide' : ''}" aria-label="${label}"><p>${label}</p><p class="b-amount"${len > 9 ? ` style="font-size:${size}px"` : ''}>${big}</p>${sub ? `<p>${sub}</p>` : ''}</section></div>${m.note ? `<p class="b-note">${m.note}</p>` : ''}`;
};

export default {
  caps: { solo: 11, first: 15, mid: 24, last: 12 },
  capsLetter: { solo: 9, first: 11, mid: 22, last: 10 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'b-tbl',
    });
    const first = pg.i === 0;
    const head = first
      ? `${band(104)}<h1 class="b-title">${m.title}${m.number ? `<span>${NB}${m.number}</span>` : ''}</h1>`
      : `<header class="b-run">${band(34)}<p>${m.title} ${m.number}</p></header>`;
    const body = first ? blocks(m) + letter(m) + aging(m) : '';
    return `<div class="b-sheet">${head}${body}<div class="b-lines">${html}</div>${end(m, pg)}<footer class="b-foot"><span>${m.seller.company}</span><span>${pageOf(m, pg)}</span></footer></div>`;
  },
};
