// Airmail: a frame of slanted red and blue stripes (hard edges, drawn in CSS), the seller small at the top left,
// a perforated stamp at the top right that holds the amount and the date, the client large in the middle and the lines below.
import { grid, headline, isDoc, pageOf } from './common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const NB = '\u00a0';
const TEXT = {
  en: {
    bill: {
      invoice: 'Billed to',
      estimate: 'Prepared for',
      creditNote: 'Credit to',
      receipt: 'Received from',
    },
    seller: 'From',
  },
  de: {
    bill: {
      invoice: 'Rechnung an',
      estimate: 'Angebot für',
      creditNote: 'Gutschrift an',
      receipt: 'Erhalten von',
    },
    seller: 'Von',
  },
};
const p = v => (v ? `<p>${v}</p>` : '');

/** The outline of a stamp: a rectangle whose edges have round bites, like perforation. */
const stamp = (w, h) => {
  const r = 3.4;
  const bites = len => {
    const n = Math.round(len / 11);
    const gap = len / n;
    return { n, gap };
  };
  const top = bites(w),
    side = bites(h);
  let d = 'M0 0';
  for (let i = 0; i < top.n; i++) {
    const c = (i + 0.5) * top.gap;
    d += `H${(c - r).toFixed(2)}A${r} ${r} 0 0 0 ${(c + r).toFixed(2)} 0`;
  }
  d += `H${w}`;
  for (let i = 0; i < side.n; i++) {
    const c = (i + 0.5) * side.gap;
    d += `V${(c - r).toFixed(2)}A${r} ${r} 0 0 0 ${w} ${(c + r).toFixed(2)}`;
  }
  d += `V${h}`;
  for (let i = top.n - 1; i >= 0; i--) {
    const c = (i + 0.5) * top.gap;
    d += `H${(c + r).toFixed(2)}A${r} ${r} 0 0 0 ${(c - r).toFixed(2)} ${h}`;
  }
  d += `H0`;
  for (let i = side.n - 1; i >= 0; i--) {
    const c = (i + 0.5) * side.gap;
    d += `V${(c + r).toFixed(2)}A${r} ${r} 0 0 0 0 ${(c - r).toFixed(2)}`;
  }
  return `<svg class="am-stampbg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d}Z" fill="#fff" stroke="#000" stroke-width="1.4"/></svg>`;
};

const stampBox = (m, { label, amount, byLabel: dl, by: dv }) => {
  const W = 232,
    H = 142;
  const size = Math.min(28, Math.floor(184 / (0.6 * [...amount].length)));
  return `<div class="am-stamp" style="width:${W}px;height:${H}px">${stamp(W, H)}<div class="am-stampin"><p class="am-cap">${label}</p><p class="am-amt" style="font-size:${size}px">${amount}</p><p class="am-pay"><span>${dl}</span><b>${dv}</b></p></div></div>`;
};

const letter = m =>
  m.letter
    ? `<div class="am-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';

const buckets = m =>
  m.buckets
    ? `<dl class="am-buckets">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const facts = m => {
  const b = m.buyer;
  const skip = { receipt: ['date'], statement: ['date'] }[m.kind];
  const pairs = [
    ...m.meta
      .filter(x => !x.text && !skip?.includes(x.k))
      .map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' ? [[m.M.terms, m.termText]] : []),
    ...(m.opt.showBuyerReference && b.buyerRefValue
      ? [[m.t('preview:einvoice:buyerReference'), b.buyerRefValue]]
      : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => `<p class="am-fact-text">${x.text}</p>`)
    .join('');
  return `<dl class="am-facts">${pairs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts}`;
};

const end = (m, pg, T) => {
  if (!pg.last) return '';
  const s = m.seller;
  const showBank = !/^(estimate|receipt|creditNote)$/.test(m.kind);
  const ref = m.number || m.invoice?.number;
  const bank = showBank
    ? `<div class="am-bank"><h2>${m.M.payTo}</h2><p class="am-iban"><b>${s.ibanOnly.replace(/ /g, NB)}</b></p><p>${s.bicOnly}${ref ? ` · ${m.M.reference}${NB}${ref}` : ''}</p></div>`
    : '';
  const sign =
    m.kind === 'estimate'
      ? `<div class="am-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div>`
      : '';
  const rows = m.sums
    .map(
      x =>
        `<div class="am-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  return `<section class="am-end"><div class="am-left">${bank}${m.note ? `<p class="am-note">${m.note}</p>` : ''}</div><dl class="am-sums">${rows}</dl></section>${sign}`;
};

export default {
  caps: { solo: 9, first: 10, mid: 17, last: 15 },
  capsLetter: { solo: 7, first: 8, mid: 15, last: 14 },
  sheet: (m, pg) => {
    const T = TEXT[m.lang];
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'am-tbl',
    });
    const s = m.seller,
      b = m.buyer;
    const foot = `<footer class="am-foot"><span>${s.company}${m.number ? ` · ${m.title}${NB}${m.number}` : ''}</span><span>${pageOf(m, pg)}</span></footer>`;
    if (pg.i > 0)
      return `<div class="am-sheet"><div class="am-in"><header class="am-run"><b>${m.title}${NB}${m.number}</b><span>${pageOf(m, pg)}</span></header><div class="am-lines">${html}</div>${end(m, pg, T)}${foot}</div></div>`;
    const h = headline(m);
    const logo = m.opt.showLogo
      ? `<span class="am-logo">${m.opt.logo ?? m.mark(true)}</span>`
      : '';
    const seller = `<div class="am-from">${logo}<div><p><b>${s.company}</b></p>${s.address.slice(0, 2).map(p).join('')}${p(s.taxId)}${p(s.vatId)}</div></div>`;
    const title = `<h1>${m.title}${m.number ? `${NB}${m.number}` : ''}</h1>`;
    const refs = b.vatId ? `<p class="am-vat">${b.vatId}</p>` : '';
    const to = m.opt.showRecipient
      ? `<section class="am-to"><h2>${T.bill[m.kind] ?? m.M.customer}</h2><p class="am-co">${b.company || b.person}</p>${b.company ? `<p class="am-pe">${b.person}</p>` : ''}${b.address.map(x => `<p class="am-ad">${x}</p>`).join('')}${refs}</section>`
      : '';
    return `<div class="am-sheet"><div class="am-in"><header class="am-top"><div>${seller}${title}</div><div class="am-stampcol">${stampBox(m, h)}${h.sub ? `<p class="am-under">${h.sub}</p>` : ''}</div></header>${to}${facts(m)}${letter(m)}${buckets(m)}<div class="am-lines">${html}</div>${end(m, pg, T)}${foot}</div></div>`;
  },
};
