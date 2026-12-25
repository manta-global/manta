// Timetable: a dense timetable for long invoices. A thin head with all facts in one table row, the lines in two columns (read down the first, then the second)
// with a band on every second line, and all sums in one row at the foot. A short invoice uses one wide column on ruled rows instead.
import { grid, headline, isDoc, lineOf, pageOf } from './common.mjs';

const NB = '\u00a0';
const TEXT = {
  en: { from: 'From', to: 'Billed to', no: 'No.' },
  de: { from: 'Von', to: 'Rechnung an', no: 'Nr.' },
};
/** Up to this many lines a sheet uses one column; more lines use two. */
const ONE = 14;
/** A short invoice is drawn on at least this many ruled rows. */
const MIN_ROWS = 12;

const cell = (label, value, cls = '') =>
  `<td class="${cls}"><span class="tt-k">${label}</span>${value}</td>`;

const factsRow = m => {
  const T = TEXT[m.lang];
  const s = m.seller,
    b = m.buyer;
  const dl = [
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' && m.termText ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => x.text)
    .join(' ');
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  const from = cell(
    T.from,
    `<b>${s.company}</b>${s.address.map(lineOf).join('')}${lineOf(s.taxId)}${lineOf(s.vatId)}`,
    'tt-party'
  );
  const to = m.opt.showRecipient
    ? cell(
        T.to,
        `<b>${b.company || b.person}</b>${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${refs.map(lineOf).join('')}`,
        'tt-party'
      )
    : '';
  const dates = dl.map(([k, v]) => cell(k, `<b>${v}</b>`, 'tt-date')).join('');
  const extra = texts ? cell('', texts, 'tt-date') : '';
  return `<table class="tt-facts"><tbody><tr>${from}${to}${dates}${extra}</tr></tbody></table>`;
};

const letter = m =>
  m.letter
    ? `<div class="tt-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye} ${m.letter.who}`].filter(Boolean).map(lineOf).join('')}</div>`
    : '';

const aging = m =>
  m.buckets
    ? `<dl class="tt-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const row = (r, wide) =>
  `<li><span class="tt-n">${r.n}</span><span class="tt-name"><b>${r.name}</b>${wide && r.desc ? ` <i>${r.desc}</i>` : ''}</span><span class="tt-q">${r.qty}</span><span class="tt-p">${r.price}</span><span class="tt-net">${r.net}</span></li>`;
/** Row height in px: a sheet with few lines gets taller rows, so that it is filled and still reads well. */
const heightOf = (count, size, two) =>
  Math.min(
    two ? 40 : 48,
    Math.max(20, Math.floor((size === 'letter' ? 560 : 640) / count))
  );
const blank = () => '<li class="tt-blank" aria-hidden="true"></li>';

/** The lines of an invoice, estimate or credit note: one wide column or two columns. */
const lines = (m, pg) => {
  const T = TEXT[m.lang];
  const head = `<p class="tt-h"><span class="tt-n">${T.no}</span><span class="tt-name">${m.M.description}</span><span class="tt-q">${m.M.quantity}</span><span class="tt-p">${m.M.unitPrice}</span><span class="tt-net">${m.M.amount}</span></p>`;
  const carry = (label, v) =>
    `<p class="tt-carry"><span>${label}</span><b>${v}</b></p>`;
  const rows = pg.rows;
  const two = rows.length > ONE;
  const rh = heightOf(
    two ? Math.ceil(rows.length / 2) : Math.max(rows.length, MIN_ROWS),
    m.opt.size,
    two
  );
  let cols;
  if (two) {
    const half = Math.ceil(rows.length / 2);
    cols = [rows.slice(0, half), rows.slice(half)].map(
      part =>
        `<div class="tt-col">${head}<ol>${part.map(r => row(r)).join('')}</ol></div>`
    );
  } else {
    const pad =
      pg.last && !pg.carryOut
        ? Array.from({ length: Math.max(0, MIN_ROWS - rows.length) }, blank)
        : [];
    cols = [
      `<div class="tt-col">${head}<ol>${rows.map(r => row(r, true)).join('')}${pad.join('')}</ol></div>`,
    ];
  }
  return `<div class="tt-lines" data-cols="${two ? 2 : 1}" style="--rh:${rh}px">${pg.carryIn ? carry(m.M.brought, pg.carryIn) : ''}<div class="tt-cols">${cols.join('')}</div>${pg.carryOut ? carry(m.M.carried, pg.carryOut) : ''}</div>`;
};

const foot = (m, pg) => {
  if (!pg.last) return '';
  const T = TEXT[m.lang];
  const s = m.seller;
  const cells = m.sums
    .map(
      x =>
        `<div class="tt-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  const showBank = !/^(estimate|receipt|creditNote)$/.test(m.kind);
  const ref = m.number || m.invoice?.number;
  const bank = showBank
    ? `<section class="tt-bank"><h2>${m.M.payTo}</h2><p><b>${s.company}</b> · <b class="tt-iban">${s.ibanOnly.replace(/ /g, NB)}</b> · BIC ${s.bicOnly}${ref ? ` · ${m.M.reference} ${ref}` : ''}</p></section>`
    : '';
  const sign =
    m.kind === 'estimate'
      ? `<div class="tt-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div>`
      : '';
  return `<dl class="tt-sums" data-n="${m.sums.length}">${cells}</dl>${bank}${m.note ? `<p class="tt-note">${m.note}</p>` : ''}${sign}`;
};

export default {
  caps: { solo: 40, first: 44, mid: 56, last: 36 },
  capsLetter: { solo: 36, first: 40, mid: 54, last: 32 },
  sheet: (m, pg) => {
    const first = pg.i === 0;
    const logo = m.opt.showLogo
      ? `<span class="tt-logo">${m.opt.logo ?? m.mark(true)}</span>`
      : '';
    let head;
    if (first) {
      const { label, amount, byLabel: rl, by: rv } = headline(m);
      head = `<header class="tt-top"><p class="tt-title">${logo}<span>${m.title}${m.number ? `${NB}${m.number}` : ''}</span></p><p class="tt-ask"><span>${label}</span><b>${amount}</b></p><p class="tt-ask tt-when"><span>${rl}</span><b>${rv}</b></p></header>${factsRow(m)}${letter(m)}${aging(m)}`;
    } else {
      head = `<header class="tt-top tt-run"><p class="tt-title">${logo}<span>${m.title}${NB}${m.number}</span></p><p>${m.seller.company}</p></header>`;
    }
    let body;
    if (isDoc(m)) body = lines(m, pg);
    else {
      const { html } = grid(m, pg, { cls: 'tt-tbl' });
      body = `<div class="tt-lines">${html}</div>`;
    }
    return `<div class="tt-sheet">${head}${body}${foot(m, pg)}<footer class="tt-foot"><span>${m.seller.company}</span><span>${pageOf(m, pg)}</span></footer></div>`;
  },
};
