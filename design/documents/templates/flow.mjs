// Flow: the payment as a drawing. The client stands on the left, the seller with the bank details on the right.
// One block arrow between them carries the amount and the date. It points from the client to the seller (money to pay or paid),
// from the seller to the client on a credit note, and it is only an outline on an estimate, where no money moves yet.
import { grid, isDoc, pageOf } from './common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const NB = '\u00a0';
const TEXT = {
  en: {
    client: 'Billed to',
    seller: 'Pay to',
    creditTo: 'Credit to',
    sellerFrom: 'From',
    noMoney: 'No payment yet',
    arrived: 'The money arrived',
    toPay: 'Client pays seller',
    refund: 'Seller credits client',
    sentTo: 'Credit',
    bank: 'Bank',
  },
  de: {
    client: 'Rechnung an',
    seller: 'Zahlung an',
    creditTo: 'Gutschrift für',
    sellerFrom: 'Von',
    noMoney: 'Noch keine Zahlung',
    arrived: 'Das Geld ist angekommen',
    toPay: 'Kunde zahlt an Verkäufer',
    refund: 'Verkäufer schreibt gut',
    sentTo: 'Gutschrift',
    bank: 'Bank',
  },
};
const p = v => (v ? `<p>${v}</p>` : '');

/** What the arrow says: { label, amount, line, sub, dir, style }. dir 'right' = client to seller. */
const arrow = m => {
  const T = TEXT[m.lang],
    d = m.doc,
    M = m.M;
  const S = k => m.sums.find(s => s.k === k);
  const total = S('total'),
    paid = S('paid'),
    balance = S('balance');
  const base = { dir: 'right', style: 'solid', sub: '' };
  if (m.kind === 'invoice') {
    const settled = paid && d.balance === 0;
    return {
      ...base,
      label: settled ? M.received : M.amountDue,
      amount: settled ? total.value : (balance ?? total).value,
      line: settled
        ? m.date(d.payments.at(-1).date)
        : `${M.payBy}${NB}${m.date(d.due)}`,
      sub: settled
        ? T.arrived
        : paid
          ? `${total.label} ${total.value} · ${paid.label} ${paid.value}`
          : '',
    };
  }
  if (m.kind === 'estimate')
    return {
      ...base,
      style: 'outline',
      label: M.estimateTotal,
      amount: total.value,
      line: `${M.validFor}${NB}${m.date(d.due)}`,
      sub: T.noMoney,
    };
  if (m.kind === 'creditNote')
    return {
      ...base,
      dir: 'left',
      label: total.label,
      amount: total.value,
      line: `${M.forInvoice}${NB}${d.credits}`,
      sub: T.refund,
    };
  if (m.kind === 'reminder')
    return {
      ...base,
      label: M.openAmount,
      amount: total.value,
      line: `${M.payBy}${NB}${m.payBy}`,
      sub: `${M.daysOver}: ${m.over}`,
    };
  if (m.kind === 'statement')
    return {
      ...base,
      label: total.label,
      amount: total.value,
      line: `${M.asOf}${NB}${m.date(d.issued)}`,
      sub: '',
    };
  return {
    ...base,
    label: M.received,
    amount: total.value,
    line: `${M.date}${NB}${m.date(m.payment.date)}`,
    sub: `${M.method}: ${m.payment.method}`,
  };
};

// The arrow: body 0..222, head 222..290, 150 high. One path. Mirrored by CSS for a credit note.
const SHAPE = 'M1.5 31.5H222V1.5L288.5 75L222 148.5V118.5H1.5Z';

const drawArrow = (m, a) =>
  `<div class="f-arrow" data-dir="${a.dir}" data-style="${a.style}"><svg viewBox="0 0 290 150" width="290" height="150" aria-hidden="true"><path d="${SHAPE}"/></svg><div class="f-say"><p class="f-cap">${a.label}</p><p class="f-amt" style="font-size:${a.amount.length > 11 ? 25 : 29}px">${a.amount}</p><p class="f-date">${a.line}</p></div></div>${a.sub ? `<p class="f-sub">${a.sub}</p>` : ''}`;

const clientNode = (m, a) => {
  const T = TEXT[m.lang],
    b = m.buyer;
  if (!m.opt.showRecipient) return '<section class="f-node"></section>';
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  return `<section class="f-node f-client"><h2>${a.dir === 'left' ? T.creditTo : /^(statement|receipt)$/.test(m.kind) ? m.M.customer : T.client}</h2><p class="f-name">${b.company || b.person}</p>${b.company ? p(b.person) : ''}${b.address.map(p).join('')}${p(b.email)}${refs.map(p).join('')}</section>`;
};

const sellerNode = (m, a) => {
  const T = TEXT[m.lang],
    s = m.seller;
  const pays =
    !/^(estimate|receipt|creditNote)$/.test(m.kind) &&
    !(m.kind === 'invoice' && m.doc.payments?.length && m.doc.balance === 0);
  const ref = m.number || m.invoice?.number;
  const bank = pays
    ? `<div class="f-bank"><p class="f-iban">${s.ibanOnly.replace(/ /g, NB)}</p><p>BIC${NB}${s.bicOnly}</p>${ref ? `<p>${m.M.reference}${NB}${ref}</p>` : ''}</div>`
    : '';
  const logo = m.opt.showLogo
    ? `<span class="f-logo">${m.opt.logo ?? m.mark(true)}</span>`
    : '';
  return `<section class="f-node f-seller"><h2>${pays ? T.seller : T.sellerFrom}</h2><p class="f-name">${logo}${s.company}</p>${p(s.person)}${s.address.map(p).join('')}${p(s.email)}${p(s.taxId)}${p(s.vatId)}${bank}</section>`;
};

const facts = m => {
  const dl = [
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => `<p>${x.text}</p>`)
    .join('');
  return `<dl class="f-facts">${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}${texts}</dl>`;
};

const letter = m =>
  m.letter
    ? `<div class="f-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';

const aging = m =>
  m.buckets
    ? `<dl class="f-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const end = (m, pg) => {
  if (!pg.last) return '';
  const rows = m.sums
    .map(
      x =>
        `<div class="f-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  const sign =
    m.kind === 'estimate'
      ? `<div class="f-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div>`
      : '';
  return `<div class="f-end">${m.note ? `<p class="f-note">${m.note}</p>` : '<span></span>'}<dl class="f-sums">${rows}</dl></div>${sign}`;
};

export default {
  caps: { solo: 9, first: 14, mid: 22, last: 13 },
  capsLetter: { solo: 8, first: 11, mid: 19, last: 11 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'f-tbl',
    });
    const first = pg.i === 0;
    const a = arrow(m);
    const head = first
      ? `<header class="f-top"><h1>${m.title}${m.number ? `<span>${NB}${m.number}</span>` : ''}</h1></header>
<div class="f-band" aria-label="${a.label}">${clientNode(m, a)}<div class="f-mid">${drawArrow(m, a)}</div>${sellerNode(m, a)}</div>${facts(m)}${letter(m)}${aging(m)}`
      : `<header class="f-top f-run"><h1>${m.title}<span>${NB}${m.number}</span></h1></header>`;
    const foot =
      pg.of > 1
        ? `<footer class="f-foot"><span>${m.seller.company}</span><span>${pageOf(m, pg)}</span></footer>`
        : '';
    return `<div class="f-sheet">${head}<div class="f-lines">${html}</div>${end(m, pg)}${foot}</div>`;
  },
};
