// Steps: three numbered steps under each other: 1 what you bought, 2 what it costs, 3 how to pay.
// The names of the steps follow the kind of document. The amount and the date sit in a strip under the title.
import {
  S,
  buyerRefs,
  grid,
  headline,
  isDoc,
  lineOf,
  logo,
  pageOf,
  refOf,
  settled,
  sums,
} from './common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const NB = '\u00a0';
const TEXT = {
  en: {
    steps: {
      invoice: ['What you bought', 'What it costs', 'How to pay'],
      estimate: ['What we offer', 'What it costs', 'How to accept'],
      creditNote: ['What is credited', 'What it is worth', 'Credited invoice'],
      receipt: ['What was paid for', 'What it cost', 'How it was paid'],
      reminder: ['What is open', 'What you owe', 'How to pay'],
      statement: ['What is open', 'What you owe', 'How to pay'],
    },
    paidStep: 'Paid',
    dates: 'Dates',
    holder: 'Account holder',
    sign: 'To accept, sign and date here.',
    method: 'Method',
    open: 'Still open',
  },
  de: {
    steps: {
      invoice: ['Was Sie bekommen haben', 'Was es kostet', 'So zahlen Sie'],
      estimate: ['Was wir anbieten', 'Was es kostet', 'So nehmen Sie an'],
      creditNote: ['Was gutgeschrieben wird', 'Was es wert ist', 'Rechnung'],
      receipt: ['Wofür gezahlt wurde', 'Was es kostete', 'So wurde gezahlt'],
      reminder: ['Was offen ist', 'Was Sie schulden', 'So zahlen Sie'],
      statement: ['Was offen ist', 'Was Sie schulden', 'So zahlen Sie'],
    },
    paidStep: 'Bezahlt',
    dates: 'Daten',
    holder: 'Kontoinhaber',
    sign: 'Zur Annahme hier unterschreiben und datieren.',
    method: 'Zahlart',
    open: 'Noch offen',
  },
};

const letterOf = m =>
  m.letter
    ? `<div class="st-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(lineOf).join('')}</div>`
    : '';

const parties = m => {
  const T = TEXT[m.lang],
    s = m.seller,
    b = m.buyer;
  const dl = [
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' && m.termText ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => lineOf(x.text))
    .join('');
  const from = `<section class="st-party"><h2>${m.M.from}</h2><p class="st-name">${s.company}</p>${lineOf(s.person)}${s.address.map(lineOf).join('')}${lineOf(s.email)}${lineOf(s.phone)}${lineOf(s.taxId)}${lineOf(s.vatId)}</section>`;
  const to = m.opt.showRecipient
    ? `<section class="st-party"><h2>${m.t('preview:common:billedTo')}</h2><p class="st-name">${b.company || b.person}</p>${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${lineOf(b.email)}${buyerRefs(m).map(lineOf).join('')}</section>`
    : '';
  const dates = `<section class="st-party"><h2>${T.dates}</h2><dl>${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts}</section>`;
  return `<div class="st-parties">${from}${to}${dates}</div>`;
};

const bankOf = m => {
  const s = m.seller,
    T = TEXT[m.lang];
  const ref = refOf(m);
  return `<div class="st-bank"><p class="st-iban">${s.ibanOnly.replace(/ /g, NB)}</p><p>BIC ${s.bicOnly}</p><p>${T.holder}: ${s.company}</p>${ref ? `<p>${m.M.reference}: <b>${ref}</b></p>` : ''}</div>`;
};

const dateBox = (label, value, more = '') =>
  `<div class="st-when"><p class="st-lab">${label}</p><p class="st-big">${value}</p>${more}</div>`;

const stepThree = m => {
  const T = TEXT[m.lang],
    d = m.doc;
  if (m.kind === 'estimate')
    return `<p>${T.sign}</p><div class="st-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div>${dateBox(m.M.validFor, m.date(d.due))}`;
  if (m.kind === 'creditNote') return dateBox(m.M.forInvoice, d.credits);
  if (m.kind === 'receipt') {
    const bal = S(m, 'balance');
    return `${letterOf(m)}<div class="st-two">${dateBox(m.M.date, m.date(m.payment.date), `<p>${m.M.method}: ${m.payment.method}</p>`)}<div><p class="st-lab">${bal.label}</p><p class="st-big">${bal.value}</p></div></div>`;
  }
  if (settled(m))
    return `<div class="st-two">${bankOf(m)}${dateBox(m.M.paid, m.date(d.payments.at(-1).date), `<p>${d.payments.at(-1).method}</p>`)}</div>`;
  if (m.kind === 'statement') return `${letterOf(m)}${bankOf(m)}`;
  const a = headline(m);
  const more =
    m.kind === 'invoice' && m.termText
      ? `<p>${m.M.terms}: ${m.termText}</p>`
      : '';
  return `${letterOf(m)}<div class="st-two">${bankOf(m)}${dateBox(a.byLabel, a.by, more)}</div>`;
};

const stepTwo = m => {
  const bal = m.kind === 'invoice' && S(m, 'balance') ? ' has-bal' : '';
  if (m.kind === 'statement')
    return `<div class="st-end"><dl class="st-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl><dl class="st-sums">${sums(m)}</dl></div>`;
  return `<div class="st-end"><div class="st-note">${m.note ? `<p>${m.note}</p>` : ''}</div><dl class="st-sums${bal}">${sums(m)}</dl></div>`;
};

const step = (n, title, body) =>
  `<li class="st-step"><p class="st-n" aria-hidden="true">${n}</p><div class="st-body"><h2>${title}</h2>${body}</div></li>`;

export default {
  caps: { solo: 11, first: 18, mid: 30, last: 14 },
  capsLetter: { solo: 9, first: 14, mid: 26, last: 12 },
  sheet: (m, pg) => {
    const T = TEXT[m.lang];
    const names = T.steps[m.kind];
    const keys = isDoc(m) ? KEYS : undefined;
    const { html } = grid(m, pg, { keys, cls: 'st-tbl' });
    const ref = m.number ? `${NB}${m.number}` : '';
    let head;
    if (pg.i === 0) {
      const a = headline(m);
      head = `<header class="st-head"><p class="st-title">${m.title}${ref}</p>${m.opt.showLogo ? `<span class="st-logo">${logo(m, true)}</span>` : ''}</header>
<section class="st-answer" aria-label="${a.label}"><div><p class="st-lab">${a.label}</p><p class="st-amount">${a.amount}</p>${a.sub ? `<p class="st-sub">${a.sub}</p>` : ''}</div><div><p class="st-lab">${a.byLabel}</p><p class="st-amount">${a.by}</p></div></section>${parties(m)}`;
    } else
      head = `<header class="st-head st-run"><p class="st-title">${m.title}${ref}</p><p>${m.seller.company} · ${pageOf(m, pg)}</p></header>`;
    const cont = pg.i > 0 ? ` (${m.M.continued})` : '';
    const steps = [step(1, `${names[0]}${cont}`, html)];
    if (pg.last) {
      steps.push(step(2, names[1], stepTwo(m)));
      steps.push(step(3, settled(m) ? T.paidStep : names[2], stepThree(m)));
    }
    return `<div class="st-sheet">${head}<ol class="st-steps">${steps.join('')}</ol>${pg.of > 1 ? `<footer class="st-foot"><span>${m.seller.company}</span><span>${pageOf(m, pg)}</span></footer>` : ''}</div>`;
  },
};
