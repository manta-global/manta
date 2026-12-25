// Ticket: a travel ticket across the top of the sheet. The main part has From and To in large type with the dates; the stub has the amount.
// The outline, the two notches and the tear line are one drawn shape (an SVG path). The lines of the document follow below it.
import { grid, headline, isDoc, pageOf, sums } from './common.mjs';

const NB = '\u00a0';
const p = v => (v ? `<p>${v}</p>` : '');
const TEXT = {
  en: { to: 'To', seller: 'Seller', client: 'Client' },
  de: { to: 'An', seller: 'Verkäufer', client: 'Kunde' },
};

// The geometry of the ticket in px. W follows the sheet, so that the drawing is never stretched.
const H = 244;
const STUB = 214;
const R = 12; // notch
const C = 10; // corner scallop

/** One shape: the outline with notches and scalloped corners, the tinted stub, and the dashed tear line between the notches. */
const shape = W => {
  const tx = W - STUB;
  const outline = `M${C} 0H${tx - R}A${R} ${R} 0 0 0 ${tx + R} 0H${W - C}A${C} ${C} 0 0 0 ${W} ${C}V${H - C}A${C} ${C} 0 0 0 ${W - C} ${H}H${tx + R}A${R} ${R} 0 0 0 ${tx - R} ${H}H${C}A${C} ${C} 0 0 0 0 ${H - C}V${C}A${C} ${C} 0 0 0 ${C} 0Z`;
  const stub = `M${tx} ${R}A${R} ${R} 0 0 0 ${tx + R} 0H${W - C}A${C} ${C} 0 0 0 ${W} ${C}V${H - C}A${C} ${C} 0 0 0 ${W - C} ${H}H${tx + R}A${R} ${R} 0 0 0 ${tx} ${H - R}Z`;
  return `<svg class="k-shape" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><path class="k-main" d="${outline}"/><path class="k-stub" d="${stub}"/><path class="k-edge" d="${outline}"/><path class="k-tear" d="M${tx} ${R + 7}V${H - R - 7}"/></svg>`;
};

const party = (label, c, lines) =>
  `<div class="k-party"><span class="k-k">${label}</span><b>${c}</b>${lines.map(p).join('')}</div>`;

const ticket = (m, h, W) => {
  const T = TEXT[m.lang];
  const s = m.seller,
    b = m.buyer;
  const dl = [
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' && m.termText ? [[m.M.terms, m.termText]] : []),
  ];
  const toFull = m.opt.showRecipient
    ? party(T.to, b.company || b.person, [
        ...(b.company ? [b.person] : []),
        ...b.address.slice(0, 2),
      ])
    : '';
  const size = h.amount.length <= 9 ? 32 : h.amount.length <= 11 ? 27 : 22;
  const logo = m.opt.showLogo
    ? `<span class="k-logo">${m.opt.logo ?? m.mark(true)}</span>`
    : '';
  return `<section class="k-ticket" style="width:${W}px;height:${H}px">${shape(W)}<div class="k-body" style="width:${W - STUB}px"><p class="k-title"><b>${m.title}${m.number ? `${NB}${m.number}` : ''}</b>${logo}</p><div class="k-route">${party(m.M.from, s.company, s.address.slice(0, 2))}<svg class="k-arrow" viewBox="0 0 28 12" width="28" height="12" aria-hidden="true"><path d="M1 6H26M21 1.5L26 6 21 10.5"/></svg>${m.opt.showRecipient ? toFull : ''}</div><dl class="k-dates">${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div><div class="k-end" style="width:${STUB}px"><p class="k-k">${h.label}</p><p class="k-amount" style="font-size:${size}px">${h.amount}</p><p class="k-by"><span>${h.byLabel}</span><b>${h.by}</b></p>${h.sub ? `<p class="k-sub">${h.sub}</p>` : ''}<p class="k-num"><span>${m.title}</span>${m.number || m.invoice?.number ? `<b>${m.number || m.invoice.number}</b>` : ''}</p></div></section>${m.meta
    .filter(x => x.text)
    .map(x => `<p class="k-lede">${x.text}</p>`)
    .join('')}`;
};

const details = m => {
  const T = TEXT[m.lang];
  const s = m.seller,
    b = m.buyer;
  const showBank = !/^(estimate|receipt|creditNote)$/.test(m.kind);
  const ref = m.number || m.invoice?.number;
  const cols = [
    showBank
      ? `<div><h2>${m.M.payTo}</h2><p class="k-iban"><b>${s.ibanOnly.replace(/ /g, NB)}</b></p><p>BIC ${s.bicOnly}</p>${ref ? `<p>${m.M.reference}: ${ref}</p>` : ''}</div>`
      : '',
    `<div><h2>${T.seller}</h2>${p(s.person)}${p(s.email)}${p(s.phone)}${p(s.taxId)}${p(s.vatId)}</div>`,
    m.opt.showRecipient
      ? `<div><h2>${T.client}</h2>${b.address.map(p).join('')}${p(b.email)}${p(b.vatId)}${m.opt.showBuyerReference ? p(b.buyerRef) : ''}</div>`
      : '',
  ].filter(Boolean);
  return `<div class="k-details" style="--n:${cols.length}">${cols.join('')}</div>`;
};

const letter = m =>
  m.letter
    ? `<div class="k-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';
const aging = m =>
  m.buckets
    ? `<dl class="k-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';
const sign = m =>
  m.kind === 'estimate'
    ? `<div class="k-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div>`
    : '';

export default {
  caps: { solo: 12, first: 15, mid: 30, last: 15 },
  capsLetter: { solo: 9, first: 13, mid: 26, last: 13 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? ['item', 'qty', 'price', 'net'] : undefined,
      cls: 'k-tbl',
    });
    const W = m.opt.size === 'letter' ? 744 : 722;
    const foot = `<footer class="k-foot"><span>${m.seller.company}</span><span>${pageOf(m, pg)}</span></footer>`;
    const end = pg.last
      ? `<div class="k-end2"><dl class="k-sums">${sums(m)}</dl></div>${sign(m)}${details(m)}${m.note ? `<p class="k-note">${m.note}</p>` : ''}`
      : '';
    if (pg.i > 0)
      return `<div class="k-sheet"><header class="k-run"><b>${m.title}${NB}${m.number}</b><span>${m.seller.company}</span></header>${html}${end}${foot}</div>`;
    const h = headline(m);
    return `<div class="k-sheet">${ticket(m, h, W)}${letter(m)}${aging(m)}<div class="k-lines">${html}</div>${end}${foot}</div>`;
  },
};
