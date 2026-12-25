// Monogram: the first letter of the company as a very large wine-red ornament at the top left; seller, client and the amount stand to its right.
// The letter is a measured SVG: its size follows the width of its ink, so wide letters (M, W) and narrow ones (I, J) both sit on the margin.
import {
  S,
  buyerRefs,
  grid,
  hasBank,
  headline,
  isDoc,
  pageOf,
  plain,
  refOf,
  settled,
  sums,
} from './common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const NB = '\u00a0';
const TEXT = {
  en: {
    billed: 'Billed to',
    holder: 'Account holder',
    sign: 'To accept, sign and date here.',
  },
  de: {
    billed: 'Rechnung an',
    holder: 'Kontoinhaber',
    sign: 'Zur Annahme hier unterschreiben und datieren.',
  },
};

// Ink box of each capital in Abril Fatface, per 1000 units of font size: [left, right, above the baseline, below the baseline].
const INK = {
  A: [6, 688, 706, 0],
  B: [21, 633, 700, 0],
  C: [41, 627, 711, 10],
  D: [21, 714, 700, 0],
  E: [21, 578, 700, 0],
  F: [21, 551, 700, 0],
  G: [41, 690, 711, 10],
  H: [21, 728, 700, 0],
  I: [25, 330, 700, 0],
  J: [26, 501, 700, 9],
  K: [25, 723, 700, 0],
  L: [21, 570, 700, 0],
  M: [25, 815, 700, 0],
  N: [25, 645, 700, 0],
  O: [41, 707, 711, 10],
  P: [15, 608, 700, 0],
  Q: [41, 707, 711, 235],
  R: [15, 695, 700, 10],
  S: [51, 559, 711, 10],
  T: [36, 646, 700, 0],
  U: [21, 667, 700, 10],
  V: [6, 679, 700, 10],
  W: [6, 1009, 700, 10],
  X: [-6, 700, 700, 0],
  Y: [6, 635, 700, 0],
  Z: [48, 572, 700, 0],
  Ä: [6, 688, 894, 0],
  Ö: [41, 707, 894, 10],
  Ü: [21, 667, 894, 10],
  É: [21, 578, 905, 0],
  È: [21, 578, 905, 0],
  Á: [6, 688, 905, 0],
  À: [6, 688, 905, 0],
  Å: [6, 688, 918, 0],
  Ç: [41, 627, 711, 249],
  Ñ: [25, 645, 895, 0],
  Ø: [41, 707, 769, 74],
  Æ: [6, 987, 700, 0],
  Œ: [41, 999, 711, 10],
  0: [30, 634, 711, 10],
  1: [15, 400, 711, 0],
  2: [35, 522, 711, 0],
  3: [30, 543, 711, 10],
  4: [5, 578, 700, 0],
  5: [16, 510, 709, 10],
  6: [34, 595, 711, 10],
  7: [41, 500, 700, 10],
  8: [25, 586, 711, 10],
  9: [23, 584, 711, 10],
};
const WIDE = [25, 815, 700, 0];

/** The first letter of the company name. The name is HTML-escaped, so decode it first; skip anything that is not a letter or digit. */
export const letterOf = company => {
  const text = [...plain(company).trim()];
  const first = text.find(c => /[\p{L}\p{N}]/u.test(c)) ?? text[0] ?? 'M';
  return [...first.toUpperCase()][0];
};

/** The letter as an SVG sized by its ink: cap height cap px, but never wider than maxWidth. */
const monogram = (m, cap, maxWidth) => {
  const ch = letterOf(m.seller.company);
  const [l, r, up, down] = INK[ch] ?? WIDE;
  const size = Math.min(cap / 0.7, maxWidth / ((r - l) / 1000));
  const w = Math.ceil(((r - l) * size) / 1000);
  const h = Math.ceil(((up + down) * size) / 1000);
  return {
    w,
    svg: `<svg class="mo-letter" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><text x="${((-l * size) / 1000).toFixed(1)}" y="${((up * size) / 1000).toFixed(1)}" font-size="${size.toFixed(1)}">${m.esc(ch)}</text></svg>`,
  };
};

const p = v => (v ? `<p>${v}</p>` : '');

const who = m => {
  const T = TEXT[m.lang];
  const s = m.seller,
    b = m.buyer;
  const ids = [s.taxId, s.vatId].filter(Boolean).join(' · ');
  const from = `<section><h2>${m.M.from}</h2><p><b>${s.company}</b></p>${p(s.person)}${p(s.address.join(', '))}${p([s.email, s.phone].filter(Boolean).join(' · '))}${p(ids)}</section>`;
  const to = m.opt.showRecipient
    ? `<section><h2>${T.billed}</h2><p><b>${b.company || b.person}</b></p>${b.company ? p(b.person) : ''}${p(b.address.join(', '))}${p(b.email)}${buyerRefs(m).map(p).join('')}</section>`
    : '';
  return `<div class="mo-who">${from}${to}</div>`;
};

const answerBlock = m => {
  const a = headline(m);
  const dl = [
    ...m.meta.filter(x => !x.text).map(x => `${x.label} <b>${x.value}</b>`),
    ...(m.kind === 'invoice' && m.termText
      ? [`${m.M.terms} <b>${m.termText}</b>`]
      : []),
    ...m.meta.filter(x => x.text).map(x => x.text),
  ];
  return `<section class="mo-answer"><p class="mo-lab">${a.label}</p><p class="mo-amount">${a.amount}</p>${a.sub ? `<p class="mo-sub">${a.sub}</p>` : ''}<p class="mo-lab">${a.byLabel}</p><p class="mo-date">${a.by}</p><p class="mo-dates">${dl.join(' · ')}</p></section>`;
};

const letterText = m =>
  m.letter
    ? `<div class="mo-text">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';

const aging = m =>
  m.buckets
    ? `<dl class="mo-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const end = (m, pg) => {
  if (!pg.last) return '';
  const T = TEXT[m.lang];
  const s = m.seller;
  const left = hasBank(m)
    ? `<section class="mo-pay"><h2>${m.M.payTo}</h2><p class="mo-iban">${s.ibanOnly.replace(/ /g, NB)}</p><p>BIC ${s.bicOnly}</p><p>${T.holder}: ${s.company}</p>${refOf(m) ? `<p>${m.M.reference}: <b>${refOf(m)}</b></p>` : ''}</section>`
    : m.kind === 'estimate'
      ? `<section class="mo-sign"><p>${T.sign}</p><div><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div></section>`
      : '<div></div>';
  return `<div class="mo-end"><div>${left}${m.note ? `<p class="mo-note">${m.note}</p>` : ''}</div><dl class="mo-sums${m.kind === 'invoice' && S(m, 'balance') ? ' has-bal' : ''}">${sums(m)}</dl></div>`;
};

export default {
  caps: { solo: 12, first: 15, mid: 26, last: 16 },
  capsLetter: { solo: 10, first: 13, mid: 24, last: 14 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'mo-tbl',
    });
    const letter =
      pg.i === 0 ? monogram(m, 300, m.opt.size === 'letter' ? 340 : 330) : null;
    const title = `${m.title}${m.number ? `${NB}${m.number}` : ''}`;
    let head;
    if (letter)
      head = `<header class="mo-head" style="grid-template-columns:${letter.w}px 1fr">${letter.svg}<div class="mo-right"><h1>${title}</h1>${answerBlock(m)}${who(m)}</div></header>${letterText(m)}${aging(m)}`;
    else {
      const small = monogram(m, 38, 60);
      head = `<header class="mo-run">${small.svg}<p class="mo-title">${title}</p><p>${m.seller.company}</p></header>`;
    }
    return `<div class="mo-sheet">${head}<div class="mo-lines">${html}</div>${end(m, pg)}${pg.of > 1 ? `<footer class="mo-foot"><span>${m.seller.company}</span><span>${pageOf(m, pg)}</span></footer>` : ''}</div>`;
  },
};
