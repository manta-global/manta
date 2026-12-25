// Horizon: the parties stand above one navy band, the lines below it. The band has three columns that answer
// "how much, by when, where": the amount, the date and the IBAN. For other kinds it holds the facts of that kind.
import { grid, hasBank, headline, isDoc, pageOf, plain } from '../common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const NB = '\u00a0';
const p = v => (v ? `<p>${v}</p>` : '');
const S = (m, k) => m.sums.find(s => s.k === k);

/** The cells of the band: [label, value, small line, class]. A fact the document lacks leaves out its cell. */
const band = m => {
  const d = m.doc,
    M = m.M,
    s = m.seller;
  const total = S(m, 'total'),
    paid = S(m, 'paid'),
    balance = S(m, 'balance');
  const h = headline(m);
  const iban = ref =>
    hasBank(m) && [
      M.payTo,
      s.iban.replace(/ /g, NB),
      `${s.bic}${s.bic && ref ? '<br>' : ''}${ref ? `${M.reference} ${ref}` : ''}`,
      'hz-iban',
    ];
  const number = m.number && [M.number, m.number, '', 'hz-text'];
  if (m.kind === 'invoice') {
    if (paid && d.balance === 0) {
      const last = d.payments.at(-1);
      return [
        [total.label, total.value, ''],
        [M.paid, m.date(last.date), ''],
        last.method
          ? [
              M.method,
              last.method,
              m.number ? `${M.number} ${m.number}` : '',
              'hz-text',
            ]
          : number,
      ];
    }
    return [
      [
        M.amountDue,
        (balance ?? total).value,
        paid ? `${total.label} ${total.value}` : '',
      ],
      [h.byLabel, h.by, m.termText],
      iban(m.number),
    ];
  }
  if (m.kind === 'estimate')
    return [[M.estimateTotal, total.value, ''], [h.byLabel, h.by, ''], number];
  if (m.kind === 'creditNote')
    return [
      [total.label, total.value, ''],
      d.credits && [M.forInvoice, d.credits, '', 'hz-text'],
      [M.date, m.date(d.issued), ''],
    ];
  if (m.kind === 'reminder')
    return [
      [M.openAmount, total.value, `${M.daysOver}: ${m.over}`],
      [M.payBy, m.payBy, ''],
      iban(m.invoice.number),
    ];
  if (m.kind === 'statement')
    return [
      [total.label, total.value, ''],
      [M.asOf, m.date(d.issued), ''],
      iban(''),
    ];
  return [
    [M.received, total.value, ''],
    [M.date, m.date(m.payment.date), ''],
    [
      M.method,
      m.payment.method,
      `${M.forInvoice} ${m.invoice.number}`,
      'hz-text',
    ],
  ];
};

/** A long value takes a smaller size: its longest word fits the cell and the whole value fits two lines. */
const sizeOf = value => {
  const text = plain(value);
  const word = Math.max(...text.split(' ').map(w => w.length));
  const px = Math.min(
    25,
    Math.max(14, Math.floor(150 / (0.62 * word))),
    Math.max(14, Math.floor(300 / (0.62 * text.length)))
  );
  return px < 25 ? ` style="font-size:${px}px"` : '';
};

const bandHtml = m => {
  const cells = band(m).filter(Boolean);
  return `<section class="hz-band hz-n${cells.length}">${cells
    .map(
      ([label, value, sub, cls = '']) =>
        `<div class="hz-cell ${cls}"><p class="hz-lab">${label}</p><p class="hz-val"${cls === 'hz-iban' ? '' : sizeOf(value)}>${value}</p>${sub ? `<p class="hz-sub">${sub}</p>` : ''}</div>`
    )
    .join('')}</section>`;
};

const parties = (m, pg) => {
  const T = m.M;
  const s = m.seller,
    b = m.buyer;
  const logo = m.opt.showLogo
    ? `<span class="hz-logo">${m.logo(true)}</span>`
    : '';
  const from = `<section class="hz-col"><h2>${m.M.from}</h2><p class="hz-name">${logo}${s.company}</p>${p(s.person)}${s.address.map(p).join('')}${p(s.email)}${p(s.phone)}${p(s.taxId)}${p(s.vatId)}</section>`;
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  const to = m.opt.showRecipient
    ? `<section class="hz-col"><h2>${T.billedTo}</h2><p class="hz-name">${b.company || b.person}</p>${b.company ? p(b.person) : ''}${b.address.map(p).join('')}${p(b.email)}${refs.map(p).join('')}</section>`
    : '';
  const dl = [
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' && m.termText ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => p(x.text))
    .join('');
  const info = `<section class="hz-col"><h2>${T.details}</h2><dl>${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts}</section>`;
  return `<div class="hz-parties">${from}${to}${info}</div>`;
};

const letter = m =>
  m.letter
    ? `<div class="hz-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';

const aging = m =>
  m.buckets
    ? `<dl class="hz-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const sums = (m, pg) => {
  if (!pg.last) return '';
  const rows = m.sums
    .map(
      x =>
        `<div class="hz-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  return `<div class="hz-end">${m.note ? `<p class="hz-note">${m.note}</p>` : ''}<dl class="hz-sums">${rows}</dl></div>`;
};

const sign = (m, pg) =>
  pg.last && m.kind === 'estimate'
    ? `<div class="hz-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.date}</span></div></div>`
    : '';

export default {
  caps: { solo: 8, first: 10, mid: 15, last: 13 },
  capsLetter: { solo: 6, first: 9, mid: 14, last: 12 },
  sheet: (m, pg) => {
    const s = m.seller;
    const title = `<p class="hz-title">${m.title}${m.number ? `${NB}<span>${m.number}</span>` : ''}</p>`;
    const first = pg.i === 0;
    const head = first
      ? `<header class="hz-top">${title}</header>${parties(m, pg)}${bandHtml(m)}`
      : `<header class="hz-top hz-run">${title}<p>${pageOf(m, pg)}</p></header>`;
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'hz-tbl',
    });
    const body = first ? letter(m) + aging(m) : '';
    return `<div class="hz-sheet">${head}<div class="hz-main">${body}${html}${sums(m, pg)}${sign(m, pg)}</div><footer class="hz-foot"><span>${s.company}</span><span>${pageOf(m, pg)}</span></footer></div>`;
  },
};
