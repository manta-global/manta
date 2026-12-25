// Folder: a file folder that fills the sheet. Its outline and its three tabs are one drawn path (SVG, sharp corners).
// The front tab (buff) holds the title, number and client; the two tabs behind it hold the date and the amount.
import {
  S,
  buyerRefs,
  grid,
  hasBank,
  headline,
  isDoc,
  pageOf,
  refOf,
  settled,
  sums,
} from '../common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const NB = '\u00a0';
// Geometry of the outline, in px of the sheet. The outline sits 20 px inside the paper edge.
const EDGE = 20;
const TAB = { top: 20, base: 90, back: 32, slant: 16, gap: 14 };
const FRONT_END = 316;
const BACK_END = 552;
const p = v => (v ? `<p>${v}</p>` : '');

/** The outline as one path: the folder with its front tab, then the two tabs behind it. All lines sit on whole pixels so they stay crisp. */
const shape = (W, H) => {
  const right = W - EDGE;
  const bottom = H - EDGE;
  const { top, base, back, slant, gap } = TAB;
  const b1 = FRONT_END + gap;
  const c1 = BACK_END + gap;
  return {
    outline:
      `M${EDGE} ${bottom}V${top}H${FRONT_END - slant}L${FRONT_END} ${base}H${right}V${bottom}Z` +
      `M${b1} ${base}L${b1 + slant} ${back}H${BACK_END - slant}L${BACK_END} ${base}` +
      `M${c1} ${base}L${c1 + slant} ${back}H${right}V${base}`,
    front: `M${EDGE} ${top}H${FRONT_END - slant}L${FRONT_END} ${base}H${EDGE}Z`,
    tabs: [
      { x: EDGE, w: FRONT_END - EDGE - slant, y: top },
      { x: b1 + slant, w: BACK_END - b1 - 2 * slant, y: back },
      { x: c1 + slant, w: right - c1 - slant, y: back },
    ],
  };
};

const outline = (W, H) => {
  const g = shape(W, H);
  return `<svg class="fo-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="fo-buff" d="${g.front}"/><path class="fo-line" d="${g.outline}"/></svg>`;
};

/** A font size that keeps a short text inside a tab: width in px, em width per character (an Asian character is a full em). */
const sizeFor = (text, width, max, em = 0.6, min = 11) => {
  const chars = [...text.replace(/<[^>]*>/g, '')];
  const ems = chars.reduce((n, c) => n + (c > '\u2e80' ? 1 : em), 0);
  return Math.max(min, Math.min(max, Math.floor(width / Math.max(1, ems))));
};

const tabs = (m, pg, W) => {
  const g = shape(W, 0);
  const a = headline(m);
  const [front, mid, end] = g.tabs;
  const who = m.buyer.company || m.buyer.person;
  const plainWho = who.replace(/&amp;/g, '&');
  // A long name takes two lines of a smaller size.
  const lines = sizeFor(plainWho, front.w - 14, 13.5, 0.52) > 11 ? 1 : 1.8;
  const title = `${m.title}${m.number ? `${NB}${m.number}` : ''}`;
  const at = (t, cls, html) =>
    `<div class="fo-tab ${cls}" style="left:${t.x}px;top:${t.y}px;width:${t.w}px;height:${TAB.base - t.y}px">${html}</div>`;
  return (
    at(
      front,
      'fo-t1',
      `<p class="fo-title" style="font-size:${sizeFor(title, front.w - 14, 27, 0.58)}px">${title}</p>${m.opt.showRecipient && who ? `<p class="fo-client" style="font-size:${sizeFor(plainWho, (front.w - 14) * lines, 13.5, 0.52, 9)}px">${who}</p>` : ''}`
    ) +
    at(
      mid,
      'fo-t2',
      `<p class="fo-lab">${a.byLabel}</p><p class="fo-val" style="font-size:${sizeFor(a.by, mid.w, 26)}px">${a.by}</p>`
    ) +
    at(
      end,
      'fo-t3',
      `<p class="fo-lab">${a.label}</p><p class="fo-val fo-amount" style="font-size:${sizeFor(a.amount, end.w - 6, 30)}px">${a.amount}</p>`
    )
  );
};

const parties = (m, pg) => {
  const T = m.M;
  const s = m.seller,
    b = m.buyer;
  const from = `<section><h2>${m.M.from}</h2><span class="fo-logo">${m.logo(true)}</span><p><b>${s.company}</b></p>${p(s.person)}${s.address.map(p).join('')}${p(s.email)}${p(s.phone)}${p(s.taxId)}${p(s.vatId)}</section>`;
  const who = b.company || b.person;
  const to = m.opt.showRecipient
    ? `<section><h2>${T.billedTo}</h2>${who ? `<p><b>${who}</b></p>` : ''}${b.company ? p(b.person) : ''}${b.address.map(p).join('')}${p(b.email)}${buyerRefs(m).map(p).join('')}</section>`
    : '';
  const dl = [
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' && m.termText ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => `<span>${x.text}</span>`)
    .join('');
  return `<div class="fo-who">${from}${to}</div><div class="fo-dates">${dl.map(([k, v]) => `<span>${k} <b>${v}</b></span>`).join('')}${texts}</div>`;
};

const letter = m =>
  m.letter
    ? `<div class="fo-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';

const aging = m =>
  m.buckets
    ? `<dl class="fo-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const label = (m, pg) => {
  const T = m.M;
  const s = m.seller;
  if (hasBank(m))
    return `<section class="fo-pay"><h2>${m.M.payTo}</h2><p class="fo-iban">${s.iban.replace(/ /g, NB)}</p>${s.bic ? `<p>BIC ${s.bic}</p>` : ''}${s.account ? `<p>${T.holder}: ${s.account}</p>` : ''}${refOf(m) ? `<p>${m.M.reference}: <b>${refOf(m)}</b></p>` : ''}</section>`;
  if (m.kind === 'estimate')
    return `<section class="fo-sign"><p>${T.sign}</p><div><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.date}</span></div></div></section>`;
  return '';
};

export default {
  caps: { solo: 14, first: 15, mid: 24, last: 16 },
  capsLetter: { solo: 12, first: 13, mid: 22, last: 14 },
  sheet: (m, pg) => {
    const W = m.opt.size === 'letter' ? 816 : 794;
    const H = m.opt.size === 'letter' ? 1056 : 1123;
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'fo-tbl',
    });
    const first = pg.i === 0;
    const end = pg.last
      ? `<div class="fo-end"><div class="fo-left">${label(m, pg)}${m.note ? `<p class="fo-note">${m.note}</p>` : ''}</div><dl class="fo-sums${m.kind === 'invoice' && S(m, 'balance') ? ' has-bal' : ''}">${sums(m)}</dl></div>`
      : '';
    return `<div class="fo-sheet">${outline(W, H)}${tabs(m, pg, W)}<div class="fo-body">${first ? parties(m, pg) + letter(m) + aging(m) : ''}<div class="fo-lines">${html}</div>${end}${pg.of > 1 ? `<footer class="fo-foot"><span>${m.seller.company}</span><span>${pageOf(m, pg)}</span></footer>` : ''}</div></div>`;
  },
};
