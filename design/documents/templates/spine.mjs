// Spine: the title runs up the left edge in huge letters, like the spine of a book. Everything else stands to the right of it.
// The title is set in the widest cut of Archivo when it is short and in narrower cuts when it is long, so that it always fits the height of the sheet.
import { grid, headline, isDoc, lineOf, pageOf } from './common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const NB = '\u00a0';
const TEXT = {
  en: { from: 'From', to: 'Billed to', dates: 'Dates' },
  de: { from: 'Von', to: 'Rechnung an', dates: 'Daten' },
};

/** The width of the title letters (font-stretch, percent) and the size (px), from the number of characters. */
const spineOf = title => {
  const n = title.length;
  if (n <= 7) return [125, 118];
  if (n <= 10) return [112, 118];
  if (n <= 12) return [100, 118];
  if (n <= 15) return [80, 118];
  return [62, 118];
};

const facts = m => {
  const T = TEXT[m.lang];
  const s = m.seller,
    b = m.buyer;
  const dl = [
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' && m.termText ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => lineOf(x.text))
    .join('');
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  const from = `<section><h2>${T.from}</h2><p><b>${s.company}</b></p>${s.address.map(lineOf).join('')}${lineOf(s.taxId)}${lineOf(s.vatId)}</section>`;
  const to = m.opt.showRecipient
    ? `<section><h2>${T.to}</h2><p><b>${b.company || b.person}</b></p>${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${refs.map(lineOf).join('')}</section>`
    : '';
  const dates = `<dl class="sp-dates">${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts ? `<div class="sp-credit">${texts}</div>` : ''}`;
  return `<div class="sp-facts">${from}${to}</div>${dates}`;
};

const letter = m =>
  m.letter
    ? `<div class="sp-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(lineOf).join('')}</div>`
    : '';

const aging = m =>
  m.buckets
    ? `<dl class="sp-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const foot = (m, pg) => {
  if (!pg.last) return '';
  const T = TEXT[m.lang];
  const s = m.seller;
  const rows = m.sums
    .map(
      x =>
        `<div class="sp-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  const showBank = !/^(estimate|receipt|creditNote)$/.test(m.kind);
  const ref = m.number || m.invoice?.number;
  const bank = showBank
    ? `<section class="sp-bank"><h2>${m.M.payTo}</h2><p><b>${s.company}</b></p><p class="sp-iban">${s.ibanOnly.replace(/ /g, NB)}</p><p>BIC ${s.bicOnly}${ref ? ` · ${m.M.reference} ${ref}` : ''}</p></section>`
    : '';
  const sign =
    m.kind === 'estimate'
      ? `<div class="sp-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div>`
      : '';
  return `<div class="sp-end"><div class="sp-left">${bank}${m.note ? `<p class="sp-note">${m.note}</p>` : ''}</div><dl class="sp-sums">${rows}</dl></div>${sign}`;
};

export default {
  caps: { solo: 7, first: 12, mid: 20, last: 14 },
  capsLetter: { solo: 5, first: 9, mid: 18, last: 11 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'sp-tbl',
    });
    const first = pg.i === 0;
    const [stretch, size] = spineOf(m.title);
    const spine = `<div class="sp-spine" aria-label="${m.title}${m.number ? ` ${m.number}` : ''}"><p class="sp-title" style="font-stretch:${stretch}%;font-size:${size}px">${m.title}</p>${m.number ? `<p class="sp-no">${m.number}</p>` : ''}</div>`;
    const logo = m.opt.showLogo
      ? `<span class="sp-logo">${m.opt.logo ?? m.mark(true)}</span>`
      : '';
    let head;
    if (first) {
      const { label, amount, byLabel: rl, by: rv, sub } = headline(m);
      head = `<header class="sp-top">${logo}<b>${m.seller.company}</b></header>
<section class="sp-hero"><p class="sp-label">${label}</p><p class="sp-amount">${amount}</p><p class="sp-by"><span>${rl}</span> <b>${rv}</b></p>${sub ? `<p class="sp-sub">${sub}</p>` : ''}</section>`;
    } else {
      head = `<header class="sp-top sp-run"><b>${m.seller.company}</b><span>${pageOf(m, pg)}</span></header>`;
    }
    const body = first ? facts(m) + letter(m) + aging(m) : '';
    return `<div class="sp-sheet">${spine}<div class="sp-main">${head}${body}<div class="sp-lines">${html}</div>${foot(m, pg)}<footer class="sp-foot"><span>${first ? pageOf(m, pg) : ''}</span></footer></div></div>`;
  },
};
