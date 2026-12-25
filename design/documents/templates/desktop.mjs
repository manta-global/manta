// Desktop: the windows of an early computer screen, in black and white on a fine dot ground. Each part of the document is one window with a striped title bar.
// The windows stand in two columns and overlap nothing; the lines take the full width. Pixelify Sans for title bars and the amounts, Work Sans for the text.
import { grid, headline, isDoc, pageOf, sums } from './common.mjs';

const NB = '\u00a0';
const p = v => (v ? `<p>${v}</p>` : '');
const TEXT = {
  en: {
    to: 'Billed to',
    dates: 'Dates',
    items: 'Items',
    note: 'Note',
    accept: 'Accept',
    age: 'Open items by age',
    message: 'Message',
    tax: 'Tax',
  },
  de: {
    to: 'Rechnung an',
    dates: 'Daten',
    items: 'Positionen',
    note: 'Hinweis',
    accept: 'Annahme',
    age: 'Offene Posten nach Alter',
    message: 'Nachricht',
    tax: 'Steuer',
  },
};

/** One window. The close square is only a drawing; nothing in the paper can be pressed. */
const win = (title, body, cls = '') =>
  `<section class="d-win ${cls}"><header class="d-bar"><i class="d-close"></i><h2>${title}</h2></header><div class="d-in">${body}</div></section>`;

const amountWindow = (m, h) => {
  const size = h.amount.length <= 9 ? 54 : h.amount.length <= 11 ? 46 : 38;
  return win(
    `${m.title}${m.number ? `${NB}<span class="d-n">${m.number}</span>` : ''}`,
    `<p class="d-k">${h.label}</p><p class="d-amount" style="font-size:${size}px">${h.amount}</p><p class="d-by"><span>${h.byLabel}</span> <b>${h.by}</b></p>${h.sub ? `<p class="d-sub">${h.sub}</p>` : ''}`,
    'd-hero'
  );
};

const datesWindow = (m, T) => {
  const dl = [
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' && m.termText ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => p(x.text))
    .join('');
  return win(
    T.dates,
    `<dl>${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts}`
  );
};

const sellerWindow = (m, T) => {
  const s = m.seller;
  const logo = m.opt.showLogo
    ? `<span class="d-logo">${m.opt.logo ?? m.mark(true)}</span>`
    : '';
  return win(
    m.M.from,
    `<div class="d-who">${logo}<b>${s.company}</b></div>${p(s.person)}${s.address.map(p).join('')}${p(s.email)}${p(s.phone)}${p(s.taxId)}${p(s.vatId)}`
  );
};

const buyerWindow = (m, T) => {
  if (!m.opt.showRecipient) return '';
  const b = m.buyer;
  return win(
    T.to,
    `<p><b>${b.company || b.person}</b></p>${b.company ? p(b.person) : ''}${b.address.map(p).join('')}${p(b.email)}${p(b.vatId)}${m.opt.showBuyerReference ? p(b.buyerRef) : ''}`
  );
};

const payWindow = (m, T) => {
  const s = m.seller;
  const ref = m.number || m.invoice?.number;
  return win(
    m.M.payTo,
    `<p class="d-iban"><b>${s.ibanOnly.replace(/ /g, NB)}</b></p><p>BIC ${s.bicOnly}</p>${ref ? `<p>${m.M.reference}: ${ref}</p>` : ''}`
  );
};

const acceptWindow = (m, T) =>
  win(
    T.accept,
    `<div class="d-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div>`
  );

const letterWindow = (m, T) =>
  m.letter
    ? win(
        T.message,
        [
          m.letter.subject && `<b>${m.letter.subject}</b>`,
          m.letter.hello,
          ...m.letter.paragraphs,
          m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`,
        ]
          .filter(Boolean)
          .map(p)
          .join(''),
        'd-wide d-letter'
      )
    : '';

const agingWindow = (m, T) =>
  m.buckets
    ? win(
        T.age,
        `<dl class="d-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`,
        'd-wide'
      )
    : '';

export default {
  caps: { solo: 9, first: 14, mid: 28, last: 14 },
  capsLetter: { solo: 7, first: 12, mid: 24, last: 12 },
  sheet: (m, pg) => {
    const T = TEXT[m.lang];
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? ['item', 'qty', 'price', 'net'] : undefined,
      cls: 'd-tbl',
    });
    const end = pg.last ? `<dl class="d-sums">${sums(m)}</dl>` : '';
    const foot = `<footer class="d-foot"><span>${m.seller.company}</span><span>${pageOf(m, pg)}</span></footer>`;
    const showBank = !/^(estimate|receipt|creditNote)$/.test(m.kind);
    const lower = !pg.last
      ? ''
      : `<div class="d-two">${showBank ? payWindow(m, T) : ''}${m.kind === 'estimate' ? acceptWindow(m, T) : ''}${m.note ? win(T.note, p(m.note)) : ''}</div>`;
    if (pg.i > 0)
      return `<div class="d-sheet">${win(`${m.title}${NB}<span class="d-n">${m.number} · ${pageOf(m, pg)}</span>`, html + end, 'd-wide d-items')}${lower}${foot}</div>`;
    const h = headline(m);
    return `<div class="d-sheet"><div class="d-two d-top">${amountWindow(m, h)}${datesWindow(m, T)}</div><div class="d-two">${sellerWindow(m, T)}${buyerWindow(m, T)}</div>${letterWindow(m, T)}${pg.last ? agingWindow(m, T) : ''}${win(T.items, html + end, 'd-wide d-items')}${lower}${foot}</div>`;
  },
};
