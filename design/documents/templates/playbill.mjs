// Playbill: a theatre bill of the 19th century. The head is a centred stack of lines, each one fitted to the width of the sheet
// with measured character widths (like poster.mjs), and double rules between the groups. The lines and the sums follow in a plain table.
import {
  S,
  buyerRefs,
  grid,
  hasBank,
  headline,
  isDoc,
  logo,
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
    dates: 'Dates',
    open: 'Open invoices',
  },
  de: {
    billed: 'Rechnung an',
    holder: 'Kontoinhaber',
    sign: 'Zur Annahme hier unterschreiben und datieren.',
    dates: 'Daten',
    open: 'Offene Rechnungen',
  },
};

// Advance widths (em) measured in Chromium at weight 400. Unknown characters count as wide ones.
const CHARS =
  '0123456789 ,.\'-–−/:;&()+€$£¥%·ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzÄÖÜäöüßÉÈÁÀÅÇÑØÆŒéèáàâêîôûçñøæœ!?@#*"_';
const table = widths =>
  Object.fromEntries([...CHARS].map((c, i) => [c, widths[i]]));
const FONT = {
  slab: table([
    0.732, 0.522, 0.649, 0.623, 0.694, 0.651, 0.693, 0.648, 0.7, 0.693, 0.3,
    0.245, 0.244, 0.193, 0.389, 0.553, 0.54, 0.423, 0.244, 0.245, 0.828, 0.374,
    0.374, 0.576, 0.721, 0.684, 0.632, 0.767, 0.885, 0.204, 0.806, 0.775, 0.722,
    0.804, 0.713, 0.632, 0.782, 0.84, 0.42, 0.666, 0.835, 0.653, 1.143, 0.942,
    0.792, 0.738, 0.81, 0.8, 0.674, 0.78, 0.781, 0.786, 1.207, 0.8, 0.776,
    0.689, 0.615, 0.662, 0.562, 0.658, 0.594, 0.384, 0.654, 0.696, 0.346, 0.313,
    0.678, 0.35, 1.042, 0.696, 0.632, 0.658, 0.652, 0.527, 0.519, 0.451, 0.686,
    0.651, 0.956, 0.636, 0.632, 0.568, 0.806, 0.792, 0.781, 0.615, 0.632, 0.686,
    0.709, 0.713, 0.713, 0.806, 0.806, 0.806, 0.722, 0.942, 0.792, 1.138, 1.107,
    0.594, 0.594, 0.615, 0.615, 0.615, 0.594, 0.346, 0.632, 0.686, 0.562, 0.696,
    0.632, 0.905, 0.948, 0.339, 0.63, 1.148, 0.732, 0.409, 0.356, 0.6,
  ]),
  gothic: table([
    0.354, 0.24, 0.363, 0.352, 0.351, 0.342, 0.342, 0.307, 0.34, 0.342, 0.154,
    0.151, 0.157, 0.151, 0.217, 0.394, 0.379, 0.352, 0.177, 0.177, 0.423, 0.274,
    0.274, 0.518, 0.397, 0.306, 0.423, 0.358, 0.5, 0.105, 0.389, 0.364, 0.358,
    0.372, 0.327, 0.301, 0.363, 0.38, 0.188, 0.212, 0.375, 0.295, 0.484, 0.395,
    0.358, 0.352, 0.358, 0.357, 0.338, 0.332, 0.368, 0.362, 0.512, 0.374, 0.358,
    0.316, 0.32, 0.304, 0.299, 0.32, 0.301, 0.234, 0.345, 0.314, 0.161, 0.168,
    0.304, 0.161, 0.471, 0.309, 0.299, 0.304, 0.304, 0.237, 0.3, 0.232, 0.309,
    0.293, 0.437, 0.301, 0.301, 0.296, 0.389, 0.358, 0.368, 0.32, 0.299, 0.309,
    0.35, 0.307, 0.327, 0.389, 0.389, 0.389, 0.358, 0.395, 0.358, 0.567, 0.505,
    0.301, 0.301, 0.32, 0.32, 0.32, 0.301, 0.181, 0.299, 0.309, 0.299, 0.309,
    0.299, 0.473, 0.467, 0.177, 0.343, 0.426, 0.614, 0.331, 0.26, 0.591,
  ]),
};

/** One head line: the text in capitals, its font size set so that the line fills the width (never above max). */
const stackLine = (m, font, text, { width, max, track = 0, cls = '' }) => {
  const shown = plain(text)
    .replace(/\u00a0/g, ' ')
    .toUpperCase();
  const em = [...shown].reduce(
    (sum, c) => sum + (FONT[font][c] ?? 0.65) + track,
    0
  );
  const size = Math.max(12, Math.min(max, Math.floor((width * 0.985) / em)));
  return `<p class="pb-l pb-${font} ${cls}" style="font-size:${size}px;letter-spacing:${track}em">${m.esc(shown)}</p>`;
};
const rule = () =>
  '<div class="pb-rule" aria-hidden="true"><i></i><b></b><i></i></div>';
const flank = text =>
  `<p class="pb-flank"><i></i><span>${text}</span><i></i></p>`;
const p = v => (v ? `<p>${v}</p>` : '');

const head = (m, pg) => {
  const T = TEXT[m.lang];
  const s = m.seller,
    b = m.buyer;
  const W = m.opt.size === 'letter' ? 744 : 722;
  // A statement also carries the letter, the age of the debt and a longer table, so its head is smaller.
  const z = m.kind === 'statement' ? 0.72 : 1;
  const fit = (font, text, max, track = 0, cls = '') =>
    stackLine(m, font, text, {
      width: W,
      max: Math.round(max * z),
      track,
      cls,
    });
  const a = headline(m);
  const mark = m.opt.showLogo
    ? `<span class="pb-logo">${logo(m, true)}</span>`
    : '';
  if (pg.i > 0)
    return `<header class="pb-head pb-run">${fit('slab', s.company, 26)}${fit('gothic', `${m.title}${m.number ? `${NB}${m.number}` : ''} · ${pageOf(m, pg)}`, 22, 0.06)}${rule()}</header>`;
  const who = b.company || b.person;
  const iss = [
    s.address.join(' · '),
    [s.taxId, s.vatId].filter(Boolean).join(' · '),
    [s.email, s.phone].filter(Boolean).join(' · '),
  ];
  const client = m.opt.showRecipient
    ? `${flank(T.billed)}${fit('gothic', who, 36, 0.03)}<div class="pb-small">${b.company ? p(b.person) : ''}${p(b.address.join(' · '))}${buyerRefs(m).map(p).join('')}</div>`
    : '';
  return `<header class="pb-head">${mark}${rule()}${fit('slab', s.company, 50)}<div class="pb-small">${iss.map(p).join('')}</div>${rule()}${fit('gothic', `${m.title}${m.number ? `${NB}${m.number}` : ''}`, 44, 0.05)}${flank(a.label)}${fit('slab', a.amount, 84, 0, 'pb-amount')}${a.sub ? `<p class="pb-sub">${a.sub}</p>` : ''}${rule()}${fit('gothic', `${a.byLabel}${NB}${a.by}`, 60, 0.04, 'pb-when')}${rule()}${client}</header>`;
};

const detail = (m, pg) => {
  if (pg.i > 0) return '';
  const T = TEXT[m.lang];
  const dl = [
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' && m.termText ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => `<span>${x.text}</span>`)
    .join('');
  const letter = m.letter
    ? `<div class="pb-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';
  const aging = m.buckets
    ? `<dl class="pb-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';
  return `<div class="pb-dates">${dl.map(([k, v]) => `<span>${k} <b>${v}</b></span>`).join('')}${texts}</div>${letter}${aging}`;
};

const foot = (m, pg) => {
  if (!pg.last) return '';
  const T = TEXT[m.lang];
  const s = m.seller;
  const pay = hasBank(m)
    ? `<div class="pb-pay">${rule()}${flank(m.M.payTo)}${stackLine(m, 'gothic', s.ibanOnly, { width: m.opt.size === 'letter' ? 744 : 722, max: 38, track: 0.06 })}<p>BIC ${s.bicOnly} · ${T.holder}: ${s.company}${refOf(m) ? ` · ${m.M.reference}: <b>${refOf(m)}</b>` : ''}</p></div>`
    : '';
  const sign =
    m.kind === 'estimate'
      ? `<div class="pb-sign"><p>${T.sign}</p><div><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div></div>`
      : '';
  return `<div class="pb-end">${m.note ? `<p class="pb-note">${m.note}</p>` : ''}${sign}${pay}</div>`;
};

export default {
  caps: { solo: 6, first: 14, mid: 26, last: 12 },
  capsLetter: { solo: 4, first: 10, mid: 22, last: 9 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'pb-tbl',
    });
    const sum = pg.last
      ? `<dl class="pb-sums${m.kind === 'invoice' && S(m, 'balance') ? ' has-bal' : ''}">${sums(m)}</dl>`
      : '';
    return `<div class="pb-sheet">${head(m, pg)}${detail(m, pg)}<div class="pb-lines">${html}</div>${sum}${foot(m, pg)}${pg.of > 1 ? `<footer class="pb-foot">${m.seller.company} · ${pageOf(m, pg)}</footer>` : ''}</div>`;
  },
};
