// Poster: the amount is the headline, as wide as the sheet, in heavy condensed letters. Below it: three columns of facts and a compact table.
// Black ink only. The font size of the amount follows the width of its characters, so a long amount still fills the sheet and never overflows.
import { grid, headline, isDoc, pageOf } from './common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const TEXT = {
  en: { note: 'Note', dates: 'Dates', client: 'Billed to' },
  de: {
    note: 'Hinweis',
    dates: 'Daten',
    client: 'Rechnung an',
  },
};
const NB = '\u00a0';
const p = v => (v ? `<p>${v}</p>` : '');

// Advance widths (em) of Big Shoulders at weight 900, measured in Chromium. Unknown characters count as a wide digit.
const ADVANCE = {
  0: 0.526,
  1: 0.289,
  2: 0.505,
  3: 0.509,
  4: 0.534,
  5: 0.526,
  6: 0.518,
  7: 0.49,
  8: 0.52,
  9: 0.518,
  ',': 0.27,
  '.': 0.25,
  '€': 0.581,
  $: 0.506,
  '£': 0.546,
  '¥': 0.464,
  ' ': 0.22,
  '\u00a0': 0.22,
};
const MAX = 190;
const sizeOf = (text, width) =>
  Math.min(
    MAX,
    Math.floor(
      (width * 0.995) /
        [...text].reduce((sum, c) => sum + (ADVANCE[c] ?? 0.55), 0)
    )
  );

const facts = (m, pg) => {
  const T = TEXT[m.lang];
  const s = m.seller,
    b = m.buyer;
  const block = (h, body) =>
    `<section class="x-fact"><h2>${h}</h2>${body}</section>`;
  const from = block(
    m.M.from,
    `<p><b>${s.company}</b></p>${p(s.person)}${s.address.map(p).join('')}${p(s.email)}${p(s.phone)}`
  );
  const to = m.opt.showRecipient
    ? block(
        T.client,
        `<p><b>${b.company || b.person}</b></p>${b.company ? p(b.person) : ''}${b.address.map(p).join('')}${p(b.email)}`
      )
    : '';
  const dl = [
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => p(x.text))
    .join('');
  const dates = block(
    T.dates,
    `<dl>${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts}`
  );
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  const showBank = !/^(estimate|receipt|creditNote)$/.test(m.kind);
  const ref = m.number || m.invoice?.number;
  const pay = block(
    showBank ? m.M.payTo : m.M.taxDetails,
    `${showBank ? `<p class="x-iban"><b>${s.ibanOnly.replace(/ /g, NB)}</b></p><p>${s.bicOnly}${ref ? ` · ${m.M.reference} ${ref}` : ''}</p>` : ''}${p(s.taxId)}${p(s.vatId)}${refs.map(p).join('')}`
  );
  return `<div class="x-facts">${from}${to}<div>${dates}${pay}</div></div>`;
};

const letter = m =>
  m.letter
    ? `<div class="x-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';

const aging = m =>
  m.buckets
    ? `<dl class="x-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const sums = (m, pg) => {
  if (!pg.last) return '';
  const rows = m.sums
    .map(
      x =>
        `<div class="x-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  return `<div class="x-end">${m.note ? `<p class="x-note">${m.note}</p>` : ''}<dl class="x-sums">${rows}</dl></div>`;
};

const sign = (m, pg) => {
  if (!pg.last) return '';
  return m.kind === 'estimate'
    ? `<div class="x-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div>`
    : '';
};

export default {
  caps: { solo: 9, first: 12, mid: 24, last: 14 },
  capsLetter: { solo: 7, first: 10, mid: 22, last: 12 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'x-tbl',
    });
    const first = pg.i === 0;
    const s = m.seller;
    const logo = m.opt.showLogo
      ? `<span class="x-logo">${m.opt.logo ?? m.mark(true)}</span>`
      : '';
    let head;
    if (first) {
      const { label, amount, byLabel: rl, by: rv, sub } = headline(m);
      head = `<header class="x-top"><p class="x-title">${m.title}${m.number ? `${NB}${m.number}` : ''}</p>${logo}</header>
<section class="x-hero" aria-label="${label}"><p class="x-cap"><span>${label}</span><span>${rl}${NB}${rv}</span></p><p class="x-amount" style="font-size:${sizeOf(amount, m.opt.size === 'letter' ? 756 : 734)}px">${amount}</p>${sub ? `<p class="x-sub">${sub}</p>` : ''}</section>`;
    } else {
      head = `<header class="x-top x-run"><p class="x-title">${m.title}${NB}${m.number}</p></header>`;
    }
    const body = first ? facts(m, pg) + letter(m) + aging(m) : '';
    return `<div class="x-sheet">${head}${body}<div class="x-lines">${html}</div>${sums(m, pg)}${sign(m, pg)}<footer class="x-foot"><span>${s.company}</span><span>${pageOf(m, pg)}</span></footer></div>`;
  },
};
