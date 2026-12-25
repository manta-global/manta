// Questions: the sheet is a short talk. Each question is large and plum, and its answer follows in the same line in black.
// The questions change with the kind of document and its state.
import {
  grid,
  hasBank,
  headline,
  isDoc,
  pageOf,
  refOf,
  sums,
} from '../common.mjs';

const NB = '\u00a0';
const p = v => (v ? `<p>${v}</p>` : '');
/** The first two questions of each state: [how much, by when]. */
const ASKS = {
  open: ['howMuch', 'when'],
  part: ['open', 'when'],
  paid: ['paidAmount', 'paidWhen'],
  estimate: ['estimate', 'valid'],
  credit: ['credit', 'credits'],
  reminder: ['open', 'when'],
  statement: ['open', 'asOf'],
  receipt: ['received', 'receivedWhen'],
};

/** Short facts in one running line. Each fact stays in one piece. */
const run = list =>
  list
    .filter(Boolean)
    .map(x => `<span>${x}</span>`)
    .join(' · ');

/** One question with its answer in the same large type, and the small print under it. */
const ask = (q, a, more = '', cls = '') =>
  `<section class="q-ask ${cls}"><h2>${q}${a ? ` <b>${a}</b>` : ''}</h2>${more}</section>`;

const datesOf = (m, h) => [
  ...m.meta
    .filter(x => x.value !== h.by)
    .map(x => x.text ?? `${x.label} ${x.value}`),
  m.kind === 'invoice' && m.termText && `${m.M.terms} ${m.termText}`,
];

const methodOf = (m, h) =>
  h.state === 'paid'
    ? m.doc.payments.at(-1).method
    : h.state === 'receipt'
      ? m.payment.method
      : '';

const money = (m, T, h) => {
  const [much, when] = ASKS[h.state];
  const sub = /^(receipt|statement)$/.test(h.state) ? '' : h.sub;
  // Without a date to answer it, the second question stays out and the issue date joins the small print.
  if (h.byLabel === m.M.issued)
    return ask(T[much], h.amount, p(sub) + p(run(datesOf(m, {}))), 'q-first');
  return (
    ask(T[much], h.amount, p(sub), 'q-first') +
    ask(T[when], h.by, p(run([methodOf(m, h), ...datesOf(m, h)])))
  );
};

const people = (m, T) => {
  const s = m.seller,
    b = m.buyer;
  const from = ask(
    T.from,
    s.company,
    p(run([s.person, ...s.address, s.email, s.phone, s.taxId, s.vatId]))
  );
  if (!m.opt.showRecipient) return from;
  const more = [
    b.company && b.person,
    ...b.address,
    b.email,
    b.vatId,
    m.opt.showBuyerReference && b.buyerRef,
  ];
  return from + ask(T.to, b.company || b.person, p(run(more)));
};

const letter = (m, T) => {
  const l = m.letter;
  if (!l) return '';
  const body = [l.hello, ...l.paragraphs, l.bye && `${l.bye}<br>${l.who}`];
  return ask(
    l.subject ? T.about : T.note,
    l.subject,
    `<div class="q-letter">${body.map(p).join('')}</div>`
  );
};

const aging = (m, T) =>
  m.buckets
    ? ask(
        T.age,
        '',
        `<dl class="q-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
      )
    : '';

/** The questions after the lines, on the last sheet. */
const closing = (m, T, h) => {
  const s = m.seller;
  const note = m.note ? ask(T.note, '', p(m.note)) : '';
  if (m.kind === 'estimate')
    return `${ask(T.accept, T.acceptText, `<div class="q-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.date}</span></div></div>`)}${note}`;
  if (!hasBank(m)) return letter(m, T) + note;
  const ref = refOf(m);
  const more = [
    s.company,
    s.bic && `BIC ${s.bic}`,
    ref && `${m.M.reference}: ${ref}`,
  ];
  return (
    ask(
      h.state === 'paid' ? T.paidTo : T.pay,
      s.iban.replace(/ /g, NB),
      p(run(more))
    ) + note
  );
};

export default {
  caps: { solo: 12, first: 18, mid: 30, last: 18 },
  capsLetter: { solo: 10, first: 16, mid: 26, last: 15 },
  sheet: (m, pg) => {
    const T = m.M.questions;
    const h = headline(m);
    const first = pg.i === 0;
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? ['item', 'qty', 'price', 'net'] : undefined,
      cls: 'q-tbl',
    });
    const title = `${m.title}${m.number ? `${NB}${m.number}` : ''}`;
    const top = `<header class="q-top"><h1>${title}</h1>${m.opt.showLogo && first ? `<span class="q-logo">${m.logo(true)}</span>` : ''}</header>`;
    const total = pg.last ? `<dl class="q-sums">${sums(m)}</dl>` : '';
    const what = `${T.what}${first ? '' : ` <small>${m.M.continued}</small>`}`;
    return `<div class="q-sheet">${top}${first ? money(m, T, h) + people(m, T) + (hasBank(m) ? letter(m, T) : '') : ''}${pg.last ? aging(m, T) : ''}${ask(what, '', html + total, 'q-lines')}${pg.last ? closing(m, T, h) : ''}<footer class="q-foot"><span>${m.seller.company}</span><span>${pageOf(m, pg)}</span></footer></div>`;
  },
};
