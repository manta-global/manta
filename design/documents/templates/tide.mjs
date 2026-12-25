// Tide: white space and the text at the top, a sea chart at the foot. About 38 thin lines come from a formula (sums of sines);
// their waves grow toward the bottom edge. The lines stop at a clear window that holds the bank details, so no text lies over a line.
import { grid, headline, isDoc, pageOf } from './common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const NB = '\u00a0';
const TEXT = {
  en: {
    client: 'Billed to',
    seller: 'From',
    pageHint: 'continued',
  },
  de: {
    client: 'Rechnung an',
    seller: 'Von',
    pageHint: 'Fortsetzung',
  },
};
const p = v => (v ? `<p>${v}</p>` : '');

// ----- the sea: a few calm lines at the top, a clear band for the bank details, then the swells that rise toward the foot -----
const SEA = { w: 744, h: 258, step: 4, calm: 6, swell: 24 };
const BAND = { y: 34, h: 84 };

/** y of line i at x. Every line follows one field, so the lines run side by side and do not cross. */
const wave = (i, x) => {
  const calm = i < SEA.calm;
  const j = calm ? i : i - SEA.calm;
  const t = calm ? 0 : j / (SEA.swell - 1);
  const base = calm ? 2 + j * 5 : BAND.y + BAND.h + 8 + j * 4.3;
  const amp = calm ? 0.7 : 0.9 + 17 * t ** 1.15;
  return (
    base +
    amp *
      (Math.sin(x * 0.0165 + i * 0.05 + 0.8) +
        0.55 * Math.sin(x * 0.039 - i * 0.035 + 2.1) +
        0.25 * Math.sin(x * 0.0095 + i * 0.03))
  );
};

const sea = (() => {
  const paths = [];
  for (let i = 0; i < SEA.calm + SEA.swell; i++) {
    let d = '';
    for (let x = 0; x <= SEA.w; x += SEA.step)
      d += `${x ? 'L' : 'M'}${x} ${wave(i, x).toFixed(1)}`;
    paths.push(`<path d="${d}"/>`);
  }
  return `<svg viewBox="0 0 ${SEA.w} ${SEA.h}" width="${SEA.w}" height="${SEA.h}" aria-hidden="true">${paths.join('')}</svg>`;
})();

const parties = m => {
  const T = TEXT[m.lang],
    s = m.seller,
    b = m.buyer;
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  const logo = m.opt.showLogo
    ? `<span class="t-logo">${m.opt.logo ?? m.mark(true)}</span>`
    : '';
  const from = `<section><h2>${T.seller}</h2><p class="t-name">${logo}${s.company}</p>${p(s.person)}${s.address.map(p).join('')}${p(s.email)}${p(s.taxId)}${p(s.vatId)}</section>`;
  const to = m.opt.showRecipient
    ? `<section><h2>${/^(statement|receipt)$/.test(m.kind) ? m.M.customer : T.client}</h2><p class="t-name">${b.company || b.person}</p>${b.company ? p(b.person) : ''}${b.address.map(p).join('')}${p(b.email)}${refs.map(p).join('')}</section>`
    : '<section></section>';
  return `<div class="t-parties">${from}${to}</div>`;
};

const letter = m =>
  m.letter
    ? `<div class="t-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';

const aging = m =>
  m.buckets
    ? `<dl class="t-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const sums = (m, pg) => {
  if (!pg.last) return '';
  const rows = m.sums
    .map(
      x =>
        `<div class="t-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  return `<div class="t-end">${m.note ? `<p class="t-note">${m.note}</p>` : '<span></span>'}<dl class="t-sums">${rows}</dl></div>`;
};

/** The text in the clear window of the sea. */
const windowText = (m, pg) => {
  const T = TEXT[m.lang],
    s = m.seller;
  const page = pg.of > 1 ? `<span>${pageOf(m, pg)}</span>` : '';
  if (!pg.last)
    return `<p class="t-wname">${s.company}${page}</p><p>${T.pageHint}</p>`;
  if (m.kind === 'estimate')
    return `<div class="t-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div>`;
  if (/^(receipt|creditNote)$/.test(m.kind))
    return `<p class="t-wname">${s.company}${page}</p>${p(s.taxId)}${p(s.vatId)}`;
  const ref = m.number || m.invoice?.number;
  const settled =
    m.kind === 'invoice' && m.doc.payments?.length && m.doc.balance === 0;
  if (settled)
    return `<p class="t-wname">${s.company}${page}</p>${p(s.taxId)}${p(s.vatId)}`;
  return `<p class="t-wname">${m.M.payTo} ${s.company}${page}</p><p class="t-iban">${s.ibanOnly.replace(/ /g, NB)}</p><p>BIC${NB}${s.bicOnly}${ref ? ` · ${m.M.reference}${NB}${ref}` : ''}</p>`;
};

export default {
  caps: { solo: 8, first: 10, mid: 18, last: 15 },
  capsLetter: { solo: 6, first: 8, mid: 15, last: 13 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 't-tbl',
    });
    const first = pg.i === 0;
    let head;
    if (first) {
      const { label, amount, byLabel: rl, by: rv, sub } = headline(m);
      const dl = [
        ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
        ...(m.kind === 'invoice' ? [[m.M.terms, m.termText]] : []),
      ];
      const texts = m.meta
        .filter(x => x.text)
        .map(x => p(x.text))
        .join('');
      head = `<header class="t-head"><div class="t-id"><h1>${m.title}</h1>${m.number ? `<p class="t-no">${m.number}</p>` : ''}<dl>${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts}</div>
<div class="t-hero"><p class="t-cap">${label}</p><p class="t-amount" style="font-size:${amount.length > 11 ? 29 : 34}px">${amount}</p><p class="t-by"><span>${rl}</span> <b>${rv}</b></p>${sub ? `<p class="t-sub">${sub}</p>` : ''}</div></header>${parties(m)}${letter(m)}${aging(m)}`;
    } else {
      head = `<header class="t-run"><h1>${m.title}${NB}${m.number}</h1><p>${pageOf(m, pg)}</p></header>`;
    }
    return `<div class="t-sheet">${head}<div class="t-lines">${html}</div>${sums(m, pg)}<div class="t-sea" aria-hidden="false">${sea}<div class="t-window" style="top:${BAND.y}px;height:${BAND.h}px">${windowText(m, pg)}</div></div></div>`;
  },
};
