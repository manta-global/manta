// Tiles: a band of seven square wall tiles across the top, drawn as thin lines in one blue. The seller stands on the plain tile in the middle.
// Below it the amount, then two columns: the facts at the left, the lines at the right. A row of small tiles closes the sheet.
import { grid, hasBank, headline, isDoc, pageOf, sums } from '../common.mjs';

const NB = '\u00a0';
const p = v => (v ? `<p>${v}</p>` : '');
// Two tiles in a 100 x 100 box. Both are symmetric; stroke only, apart from a few dots.
const DEFS = `<svg class="t-defs" width="0" height="0" aria-hidden="true"><defs>
<g id="tl-corner" fill="none" stroke="#1d4f9c" stroke-width="1.4"><path d="M3 15A12 12 0 0 0 15 3M3 25A22 22 0 0 0 25 3"/><circle cx="9.5" cy="9.5" r="1.7" fill="#1d4f9c" stroke="none"/></g>
<g id="tl-a" fill="none" stroke="#1d4f9c" stroke-width="1.4"><rect x="3" y="3" width="94" height="94"/><use href="#tl-corner"/><use href="#tl-corner" transform="rotate(90 50 50)"/><use href="#tl-corner" transform="rotate(180 50 50)"/><use href="#tl-corner" transform="rotate(270 50 50)"/><circle cx="50" cy="50" r="25"/><circle cx="50" cy="50" r="6"/><ellipse cx="50" cy="50" rx="5" ry="20"/><ellipse cx="50" cy="50" rx="5" ry="20" transform="rotate(45 50 50)"/><ellipse cx="50" cy="50" rx="5" ry="20" transform="rotate(90 50 50)"/><ellipse cx="50" cy="50" rx="5" ry="20" transform="rotate(135 50 50)"/><circle cx="50" cy="50" r="2" fill="#1d4f9c" stroke="none"/></g>
<g id="tl-b" fill="none" stroke="#1d4f9c" stroke-width="1.4"><rect x="3" y="3" width="94" height="94"/><path d="M50 9L91 50 50 91 9 50Z"/><path d="M50 21L79 50 50 79 21 50Z"/><circle cx="50" cy="40" r="10"/><circle cx="60" cy="50" r="10"/><circle cx="50" cy="60" r="10"/><circle cx="40" cy="50" r="10"/><circle cx="50" cy="50" r="2" fill="#1d4f9c" stroke="none"/><circle cx="12" cy="12" r="2.4" fill="#1d4f9c" stroke="none"/><circle cx="88" cy="12" r="2.4" fill="#1d4f9c" stroke="none"/><circle cx="12" cy="88" r="2.4" fill="#1d4f9c" stroke="none"/><circle cx="88" cy="88" r="2.4" fill="#1d4f9c" stroke="none"/></g>
<pattern id="tl-small" width="22" height="22" patternUnits="userSpaceOnUse" fill="none" stroke="#1d4f9c" stroke-width="1.2"><rect x="1" y="1" width="20" height="20"/><path d="M11 4L18 11 11 18 4 11Z"/><circle cx="11" cy="11" r="1.4" fill="#1d4f9c" stroke="none"/></pattern>
</defs></svg>`;

const tile = id =>
  `<svg class="t-tile" viewBox="0 0 100 100" aria-hidden="true"><use href="#tl-${id}"/></svg>`;
// 34 small tiles across, so that no tile is cut off at the edge.
const row = (m, pg, mini) =>
  `<svg class="t-row${mini ? ' t-mini' : ''}" viewBox="0 0 748 22" aria-hidden="true"><rect width="748" height="22" fill="url(#tl-small)"/></svg>`;

const band = m => {
  const s = m.seller;
  const logo = m.opt.showLogo
    ? `<span class="t-logo">${m.logo(true)}</span>`
    : '';
  // The name stands on one square tile: a long name is set smaller.
  const n = s.company.length;
  const size = n <= 22 ? 17 : n <= 45 ? 12 : 9;
  const mid = `<div class="t-seller" style="font-size:${size}px;line-height:${size + 1}px;--tl-logo:${n <= 45 ? 24 : 16}px">${logo}<b>${s.company}</b></div>`;
  return `<div class="t-band">${tile('a')}${tile('b')}${tile('a')}${mid}${tile('a')}${tile('b')}${tile('a')}</div>`;
};

const facts = (m, pg, h) => {
  const T = m.M;
  const s = m.seller,
    b = m.buyer;
  const block = (title, body) =>
    `<section class="t-fact"><h2>${title}</h2>${body}</section>`;
  const dl = [
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' && m.termText ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => p(x.text))
    .join('');
  const from = block(
    m.M.from,
    `${p(s.person)}${s.address.map(p).join('')}${p(s.email)}${p(s.phone)}`
  );
  const to = m.opt.showRecipient
    ? block(
        T.billedTo,
        `<p><b>${b.company || b.person}</b></p>${b.company ? p(b.person) : ''}${b.address.map(p).join('')}${p(b.email)}${p(b.vatId)}${m.opt.showBuyerReference ? p(b.buyerRef) : ''}`
      )
    : '';
  const dates = block(
    T.dates,
    `<dl>${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts}`
  );
  const showBank = hasBank(m);
  const ref = m.number || m.invoice?.number;
  const pay = showBank
    ? block(
        m.M.payTo,
        `<p class="t-iban"><b>${s.iban.replace(/ /g, NB)}</b></p>${p(s.bic && `BIC ${s.bic}`)}${ref ? `<p>${m.M.reference}: ${ref}</p>` : ''}`
      )
    : '';
  const ids = p(s.taxId) + p(s.vatId);
  const tax = ids && block(T.tax, ids);
  return `<aside class="t-facts">${from}${to}${dates}${pay}${tax}</aside>`;
};

const letter = m =>
  m.letter
    ? `<div class="t-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';
const aging = m =>
  m.buckets
    ? `<dl class="t-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const sign = (m, pg) =>
  pg.last && m.kind === 'estimate'
    ? `<div class="t-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.date}</span></div></div>`
    : '';

export default {
  caps: { solo: 10, first: 14, mid: 20, last: 14 },
  capsLetter: { solo: 8, first: 12, mid: 17, last: 12 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? ['item', 'qty', 'price', 'net'] : undefined,
      cls: 't-tbl',
    });
    const title = `${m.title}${m.number ? `${NB}${m.number}` : ''}`;
    const foot = `${row(m, pg)}<footer class="t-foot"><span>${m.seller.company}</span><span>${pageOf(m, pg)}</span></footer>`;
    const end = pg.last
      ? `<dl class="t-sums">${sums(m)}</dl>${m.note ? `<p class="t-note">${m.note}</p>` : ''}${sign(m, pg)}`
      : '';
    if (pg.i > 0)
      return `<div class="t-sheet">${DEFS}${row(m, pg, true)}<header class="t-run"><h1>${title}</h1></header><div class="t-lines">${html}${end}</div>${foot}</div>`;
    const h = headline(m);
    return `<div class="t-sheet">${DEFS}${band(m)}<header class="t-head"><h1>${title}</h1><div class="t-due"><p class="t-k">${h.label}</p><p class="t-amount">${h.amount}</p><p class="t-by"><span>${h.byLabel}</span> <b>${h.by}</b></p></div></header><div class="t-cols">${facts(m, pg, h)}<main class="t-main">${letter(m)}${aging(m)}<div class="t-lines">${html}${end}</div></main></div>${foot}</div>`;
  },
};
