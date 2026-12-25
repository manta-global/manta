// Crate: marks on a shipping crate. Heavy corner angles frame the head, the number is stencilled in very large letters,
// the parties are FROM and TO marks. Under the head, one band gives the amount and the date. The lines are a packing list.
import { grid, headline, isDoc, pageOf } from './common.mjs';

const KEYS = ['n', 'item', 'qty', 'price', 'net'];
const NB = '\u00a0';
const TEXT = {
  en: { from: 'From', to: 'To', customer: 'To' },
  de: { from: 'Von', to: 'An', customer: 'An' },
};
const p = v => (v ? `<p>${v}</p>` : '');

/** Width (em) of Saira Stencil One, rough: used only to fit the number to the width of the head. */
const fit = (text, width, max) =>
  Math.min(
    max,
    Math.floor(
      width / [...text].reduce((sum, c) => sum + (c === '-' ? 0.39 : 0.61), 0)
    )
  );

const marks = m => {
  const T = TEXT[m.lang],
    s = m.seller,
    b = m.buyer;
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  const from = `<section class="c-mark"><h2>${T.from}</h2><p class="c-who">${s.company}</p>${p(s.person)}${s.address.map(p).join('')}${p(s.email)}${p(s.taxId)}${p(s.vatId)}</section>`;
  const to = m.opt.showRecipient
    ? `<section class="c-mark"><h2>${T.to}</h2><p class="c-who">${b.company || b.person}</p>${b.company ? p(b.person) : ''}${b.address.map(p).join('')}${p(b.email)}${refs.map(p).join('')}</section>`
    : '<section class="c-mark"></section>';
  return `<div class="c-marks">${from}${to}</div>`;
};

const letter = m =>
  m.letter
    ? `<div class="c-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';

const aging = m =>
  m.buckets
    ? `<dl class="c-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const end = (m, pg) => {
  if (!pg.last) return '';
  const T = TEXT[m.lang],
    s = m.seller;
  const rows = m.sums
    .map(
      x =>
        `<div class="c-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  const pays =
    !/^(estimate|receipt|creditNote)$/.test(m.kind) &&
    !(m.kind === 'invoice' && m.doc.payments?.length && m.doc.balance === 0);
  const ref = m.number || m.invoice?.number;
  const bank = pays
    ? `<section class="c-bank"><h2>${m.M.payTo}</h2><p class="c-iban">${s.ibanOnly.replace(/ /g, NB)}</p><p>BIC${NB}${s.bicOnly}${ref ? ` · ${m.M.reference}${NB}${ref}` : ''}</p></section>`
    : '';
  const sign =
    m.kind === 'estimate'
      ? `<div class="c-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div>`
      : '';
  return `<div class="c-end"><div class="c-left">${bank}${m.note ? `<p class="c-note">${m.note}</p>` : ''}</div><dl class="c-sums">${rows}</dl></div>${sign}`;
};

export default {
  caps: { solo: 9, first: 13, mid: 24, last: 16 },
  capsLetter: { solo: 7, first: 11, mid: 22, last: 14 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'c-tbl',
    });
    const first = pg.i === 0;
    const id = m.number || m.invoice?.number || m.title;
    const small = id === m.title ? '' : m.title;
    let head;
    if (first) {
      const { label, amount, byLabel: rl, by: rv, sub } = headline(m);
      const logo = m.opt.showLogo
        ? `<span class="c-logo">${m.opt.logo ?? m.mark(true)}</span>`
        : '';
      const dl = [
        ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
        ...(m.kind === 'invoice' ? [[m.M.terms, m.termText]] : []),
      ];
      const texts = m.meta
        .filter(x => x.text)
        .map(x => `<p>${x.text}</p>`)
        .join('');
      head = `<header class="c-head"><i class="c-a1"></i><i class="c-a2"></i><i class="c-a3"></i><i class="c-a4"></i>
<div class="c-row">${small ? `<p class="c-kind">${small}</p>` : '<span></span>'}${logo}</div>
<h1 class="c-number" style="font-size:${fit(id, 640, 140)}px">${id}</h1>${marks(m)}</header>
<section class="c-band"><div><p class="c-lab">${label}</p><p class="c-amount" style="font-size:${amount.length > 11 ? 38 : 46}px">${amount}</p>${sub ? `<p class="c-sub">${sub}</p>` : ''}</div><div class="c-by"><p class="c-lab">${rl}</p><p class="c-date">${rv}</p></div></section>
<dl class="c-meta">${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts ? `<div class="c-texts">${texts}</div>` : ''}${letter(m)}${aging(m)}`;
    } else {
      head = `<header class="c-run"><h1>${id}</h1><p>${m.title} · ${pageOf(m, pg)}</p></header>`;
    }
    return `<div class="c-sheet">${head}<div class="c-lines">${html}</div>${end(m, pg)}</div>`;
  },
};
