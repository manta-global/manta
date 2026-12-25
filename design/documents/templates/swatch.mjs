// Swatch: a paint chart. A column of colour chips runs down the left, one chip for each line, as tall as its line and printed with the line number.
// The amount to pay has the largest chip. On a statement and a reminder the chips show the age of the debt (days past due) in a colour that grows warmer.
import { headline, isDoc, lineOf, pageOf } from './common.mjs';

const NB = '\u00a0';
const TEXT = {
  en: {
    from: 'From',
    to: 'Billed to',
    days: 'days',
    age: 'Age of the debt',
  },
  de: {
    from: 'Von',
    to: 'Rechnung an',
    days: 'Tage',
    age: 'Alter der Forderung',
  },
};
const SERIES = 8;
const bucketOf = days =>
  days <= 0 ? 0 : days <= 30 ? 1 : days <= 60 ? 2 : days <= 90 ? 3 : 4;

/** The sum that the big chip shows: what is still to pay. */
const mainSum = m => {
  const S = k => m.sums.find(s => s.k === k);
  return m.kind === 'invoice' && S('balance') && m.doc.balance > 0
    ? S('balance')
    : S('total');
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
  const dates = `<section><dl>${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts}</section>`;
  return `<div class="sw-facts">${from}${to}${dates}</div>`;
};

const letter = m =>
  m.letter
    ? `<div class="sw-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye} ${m.letter.who}`].filter(Boolean).map(lineOf).join('')}</div>`
    : '';

/** The aging of a statement as five chips in a row: the key of the colours of the rows. */
const aging = m =>
  m.buckets
    ? `<div class="sw-aging" role="list" aria-label="${TEXT[m.lang].age}">${m.buckets.map((x, k) => `<p class="sw-b" data-b="${k}" role="listitem"><span>${x.label}</span><b>${x.value}</b></p>`).join('')}</div>`
    : '';

/** The lines of an invoice, estimate or credit note. */
const docRows = (m, pg) => {
  const M = m.M;
  const head = `<p class="sw-h"><span class="sw-gap"></span><span>${M.description}</span><span class="sw-r">${M.quantity}</span><span class="sw-r">${M.unitPrice}</span><span class="sw-r">${M.amount}</span></p>`;
  const li = pg.rows.map((r, k) => {
    const c = (pg.i * 100 + k) % SERIES;
    return `<li class="sw-row"><span class="sw-chip" data-c="${c}">${r.n}</span><span class="sw-name"><b>${r.name}</b>${r.desc ? `<i>${r.desc}</i>` : ''}</span><span class="sw-r">${r.qty}</span><span class="sw-r">${r.price}</span><span class="sw-r sw-net">${r.net}</span></li>`;
  });
  return { head, li, grid: '' };
};

/** The rows of a reminder, a statement and a receipt. */
const otherRows = (m, pg) => {
  const T = TEXT[m.lang];
  const aged = m.kind === 'reminder' || m.kind === 'statement';
  const keep = m.cols
    .map((c, i) => i)
    .filter(i => !(aged && m.cols[i].k === 'days'));
  const head = `<p class="sw-h sw-o"><span class="sw-gap"></span>${keep.map(i => `<span class="${m.cols[i].num ? 'sw-r' : ''}">${m.cols[i].label}</span>`).join('')}</p>`;
  const li = pg.rows.map((r, k) => {
    let c;
    if (aged) {
      const days = m.kind === 'reminder' ? m.over : Number(r.cells[3]);
      c = `<span class="sw-chip sw-age" data-b="${m.kind === 'reminder' ? bucketOf(days) : r.bucket}"><b>${days}</b><small>${T.days}</small></span>`;
    } else
      c = `<span class="sw-chip" data-c="${k % SERIES}">${String(k + 1).padStart(2, '0')}</span>`;
    return `<li class="sw-row sw-o">${c}${keep.map(i => `<span class="${m.cols[i].num ? 'sw-r sw-net' : ''}">${r.cells[i]}</span>`).join('')}</li>`;
  });
  return { head, li };
};

const lines = (m, pg) => {
  const { head, li } = isDoc(m) ? docRows(m, pg) : otherRows(m, pg);
  const carry = (label, v) =>
    `<li class="sw-row sw-carry"><span class="sw-chip sw-plain"></span><span class="sw-name">${label}</span><b class="sw-r">${v}</b></li>`;
  if (pg.carryIn) li.unshift(carry(m.M.brought, pg.carryIn));
  if (pg.carryOut) li.push(carry(m.M.carried, pg.carryOut));
  const kind = isDoc(m) ? 'doc' : m.kind === 'receipt' ? 'receipt' : 'aged';
  return `<div class="sw-lines" data-k="${kind}">${head}<ol>${li.join('')}</ol></div>`;
};

const foot = (m, pg) => {
  if (!pg.last) return '';
  const T = TEXT[m.lang];
  const s = m.seller;
  const main = mainSum(m);
  const rest = m.sums
    .filter(x => x !== main)
    .map(
      x =>
        `<li class="sw-row sw-sum" data-k="${x.k}"><span class="sw-chip sw-plain"></span><span class="sw-name">${x.label}${x.note ? `<i>${x.note}</i>` : ''}</span><b class="sw-r sw-net">${x.neg ? '−' : ''}${x.value}</b></li>`
    )
    .join('');
  const showBank = !/^(estimate|receipt|creditNote)$/.test(m.kind);
  const ref = m.number || m.invoice?.number;
  const bank = showBank
    ? `<section class="sw-bank"><h2>${m.M.payTo}</h2><p><b>${s.company}</b></p><p class="sw-iban">${s.ibanOnly.replace(/ /g, NB)}</p><p>BIC ${s.bicOnly}${ref ? ` · ${m.M.reference} ${ref}` : ''}</p></section>`
    : '';
  const sign =
    m.kind === 'estimate'
      ? `<div class="sw-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div>`
      : '';
  return `<ol class="sw-sums">${rest}</ol><div class="sw-final"><p class="sw-big" data-k="${main.k}"><span>${main.label}</span><b>${main.neg ? '−' : ''}${main.value}</b>${main.note ? `<small>${main.note}</small>` : ''}</p><div class="sw-pay">${bank}${m.note ? `<p class="sw-note">${m.note}</p>` : ''}${sign}</div></div>`;
};

export default {
  caps: { solo: 10, first: 13, mid: 17, last: 13 },
  capsLetter: { solo: 8, first: 12, mid: 15, last: 11 },
  sheet: (m, pg) => {
    const first = pg.i === 0;
    const logo = m.opt.showLogo
      ? `<span class="sw-logo">${m.opt.logo ?? m.mark(true)}</span>`
      : '<span class="sw-logo"></span>';
    let head;
    if (first) {
      const { label, amount, byLabel: rl, by: rv } = headline(m);
      head = `<header class="sw-top">${logo}<h1>${m.title}${m.number ? `${NB}<span>${m.number}</span>` : ''}</h1><p class="sw-ask"><span>${label}</span><b>${amount}</b><span>${rl} <b>${rv}</b></span></p></header>${facts(m)}${letter(m)}${aging(m)}`;
    } else {
      head = `<header class="sw-top sw-run">${logo}<h1>${m.title}${NB}<span>${m.number}</span></h1><p>${m.seller.company}</p></header>`;
    }
    return `<div class="sw-sheet">${head}${lines(m, pg)}${foot(m, pg)}<footer class="sw-foot"><span>${m.seller.company}</span><span>${pageOf(m, pg)}</span></footer></div>`;
  },
};
