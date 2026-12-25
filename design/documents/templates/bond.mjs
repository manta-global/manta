// Bond: a share certificate. The border and the rosette are drawn from formulas (sine curves around the sheet, a ring of waves and a ring of petals),
// each from one path that is used again and again. The amount stands in the clear centre of the rosette.
import { grid, headline, isDoc, lineOf, pageOf } from './common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const NB = '\u00a0';
const TEXT = {
  en: { from: 'From', to: 'Billed to', dates: 'Dates' },
  de: { from: 'Von', to: 'Rechnung an', dates: 'Daten' },
};
const INK = '#1f5a3c';

/* ----- the drawing ----- */
const f = n => String(Math.round(n * 100) / 100);
/** A sine wave of length len along x: n whole periods of about `period`, as one path of cubic curves. Amplitude a. */
const wave = (len, a, period) => {
  const n = Math.max(1, Math.round(len / period));
  const h = len / n / 2;
  const c = (a * 4) / 3;
  let d = `M0 0c${f(h / 3)} ${f(-c)} ${f((2 * h) / 3)} ${f(-c)} ${f(h)} 0`;
  for (let k = 1; k < 2 * n; k++)
    d += `s${f((2 * h) / 3)} ${f(k % 2 ? c : -c)} ${f(h)} 0`;
  return d;
};
/** A ring of waves: radius r(t) = 100 + a sin(n t), n waves around, one closed path. */
const ring = (n, a) => {
  const steps = n * 12;
  const pts = Array.from({ length: steps }, (_, k) => {
    const t = (k / steps) * 2 * Math.PI;
    const r = 100 + a * Math.sin(n * t);
    return `${(r * Math.cos(t)).toFixed(1)} ${(r * Math.sin(t)).toFixed(1)}`;
  });
  return `M${pts.join(' ')}z`;
};
const RING_N = 24;
const sideOf = (len, id) =>
  `<path id="${id}a" d="${wave(len, 8, 24)}"/><use href="#${id}a" transform="scale(1 -1)"/><path id="${id}b" d="${wave(len, 3, 8)}"/><use href="#${id}b" transform="scale(1 -1)"/>`;

/** The whole drawing of one sheet: border and, on the first sheet, the rosette. cx, cy: the centre of the rosette. */
const drawing = (W, H, rosette) => {
  const id = `bd${W}x${H}`;
  const o = 40; // the inner corner of the border
  const corner = [
    [26, 26],
    [W - 26, 26],
    [26, H - 26],
    [W - 26, H - 26],
  ]
    .map(
      ([x, y]) =>
        `<use href="#${id}r" transform="translate(${x} ${y}) scale(.125)"/><use href="#${id}r" transform="translate(${x} ${y}) rotate(${f(180 / RING_N)}) scale(.125)"/><use href="#${id}r" transform="translate(${x} ${y}) scale(.07)"/>`
    )
    .join('');
  const [cx, cy] = [W - 56 - 120, 56 + 120];
  const ros = rosette
    ? `<g transform="translate(${cx} ${cy})"><use href="#${id}r" transform="scale(1.12)"/><use href="#${id}r" transform="rotate(${f(180 / RING_N)}) scale(1.12)"/><use href="#${id}r" transform="scale(.78)"/><use href="#${id}r" transform="rotate(${f(180 / RING_N)}) scale(.78)"/>${Array.from({ length: 40 }, (_, k) => `<use href="#${id}e" transform="rotate(${k * 9})"/>`).join('')}<circle r="72" fill="#fff" stroke="none"/><circle r="73.5"/></g>`
    : '';
  return `<svg class="bd-art" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><defs><g id="${id}h">${sideOf(W - 2 * o, id + 'h')}</g><g id="${id}v">${sideOf(H - 2 * o, id + 'v')}</g><path id="${id}r" d="${ring(RING_N, 6)}" vector-effect="non-scaling-stroke"/><ellipse id="${id}e" cx="94" rx="12" ry="20" vector-effect="non-scaling-stroke"/></defs><g fill="none" stroke="${INK}" stroke-width=".55"><rect x="12" y="12" width="${W - 24}" height="${H - 24}"/><rect x="${o}" y="${o}" width="${W - 2 * o}" height="${H - 2 * o}"/><use href="#${id}h" transform="translate(${o} 26)"/><use href="#${id}h" transform="translate(${o} ${H - 26})"/><use href="#${id}v" transform="translate(26 ${o}) rotate(90)"/><use href="#${id}v" transform="translate(${W - 26} ${o}) rotate(90)"/>${corner}${ros}</g></svg>`;
};

const sizeOf = amount => {
  const n = amount.replace(/&[a-z]+;/g, 'x').length;
  return Math.max(15, Math.min(30, Math.floor(128 / (n * 0.56))));
};

const parties = m => {
  const T = TEXT[m.lang];
  const s = m.seller,
    b = m.buyer;
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  const from = `<section><h2>${T.from}</h2><p><b>${s.company}</b></p>${s.address.map(lineOf).join('')}${lineOf(s.taxId)}${lineOf(s.vatId)}</section>`;
  const to = m.opt.showRecipient
    ? `<section><h2>${T.to}</h2><p><b>${b.company || b.person}</b></p>${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${refs.map(lineOf).join('')}</section>`
    : '';
  return `<div class="bd-parties">${from}${to}</div>`;
};

const dates = m => {
  const dl = [
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' && m.termText ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => lineOf(x.text))
    .join('');
  return `<dl class="bd-dates">${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts ? `<div class="bd-credit">${texts}</div>` : ''}`;
};

const letter = m =>
  m.letter
    ? `<div class="bd-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(lineOf).join('')}</div>`
    : '';

const aging = m =>
  m.buckets
    ? `<dl class="bd-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const foot = (m, pg) => {
  if (!pg.last) return '';
  const T = TEXT[m.lang];
  const s = m.seller;
  const rows = m.sums
    .map(
      x =>
        `<div class="bd-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  const showBank = !/^(estimate|receipt|creditNote)$/.test(m.kind);
  const ref = m.number || m.invoice?.number;
  const bank = showBank
    ? `<section class="bd-bank"><h2>${m.M.payTo}</h2><p><b>${s.company}</b></p><p class="bd-iban">${s.ibanOnly.replace(/ /g, NB)}</p><p>BIC ${s.bicOnly}${ref ? ` · ${m.M.reference} ${ref}` : ''}</p></section>`
    : '';
  const sign =
    m.kind === 'estimate'
      ? `<div class="bd-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div>`
      : '';
  return `<div class="bd-end"><div class="bd-left">${bank}${m.note ? `<p class="bd-note">${m.note}</p>` : ''}</div><dl class="bd-sums">${rows}</dl></div>${sign}`;
};

export default {
  caps: { solo: 10, first: 14, mid: 19, last: 16 },
  capsLetter: { solo: 9, first: 12, mid: 18, last: 14 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'bd-tbl',
    });
    const first = pg.i === 0;
    const W = m.opt.size === 'letter' ? 816 : 794;
    const H = m.opt.size === 'letter' ? 1056 : 1123;
    const logo = m.opt.showLogo
      ? `<span class="bd-logo">${m.opt.logo ?? m.mark(true)}</span>`
      : '';
    let head;
    if (first) {
      const { label, amount, byLabel: rl, by: rv } = headline(m);
      head = `<header class="bd-head"><div class="bd-who">${logo}<h1 class="bd-title">${m.title}</h1>${m.number ? `<p class="bd-no">${m.number}</p>` : ''}${parties(m)}</div>
<div class="bd-rosette" role="group" aria-label="${label}"><p class="bd-label">${label}</p><p class="bd-amount" style="font-size:${sizeOf(amount)}px">${amount}</p><p class="bd-by">${rl}${NB}<b>${rv}</b></p></div></header>${dates(m)}${letter(m)}${aging(m)}`;
    } else {
      head = `<header class="bd-run"><h1>${m.title}${NB}${m.number}</h1><p>${m.seller.company}</p></header>`;
    }
    return `<div class="bd-sheet">${drawing(W, H, first)}<div class="bd-page">${head}<div class="bd-lines">${html}</div>${foot(m, pg)}<footer class="bd-foot"><span>${m.seller.company}</span><span>${pageOf(m, pg)}</span></footer></div></div>`;
  },
};
