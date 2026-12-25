// Carbon: a printed form pad. Ruled boxes, a tinted copy line, the number in red like the serial of a form.
import { grid, hasBank, isDoc, lineOf, pageOf } from './common.mjs';

const WIDTH = {
  n: '44px',
  item: '1fr',
  qty: '84px',
  price: '98px',
  net: '138px',
  issued: '1fr',
  due: '110px',
  days: '124px',
  amt: '132px',
};
const KEYS = {
  invoice: ['n', 'item', 'qty', 'price', 'net'],
  receipt: ['n', 'item', 'amt'],
};

const box = (label, value, cls = '') =>
  `<div class="c-box ${cls}"><span class="c-lab">${label}</span><span class="c-val">${value}</span></div>`;

const refOf = m =>
  m.number
    ? [m.t('preview:common:order'), m.number]
    : m.kind === 'reminder'
      ? [m.M.invoiceNo, m.invoice.number]
      : [m.M.asOf, m.date(m.doc.issued)];

const top = (m, pg) => {
  const [refLabel, ref] = refOf(m);
  const s = m.seller;
  if (pg.i > 0)
    return `<div class="c-row c-run"><div class="c-box"><span class="c-lab">${m.title}</span><span class="c-val c-mono">${m.number}</span></div><div class="c-box c-right"><span class="c-val">${pageOf(m, pg)}</span></div></div>`;
  return `<div class="c-row c-top"><div class="c-box c-from"><div class="c-logo">${m.opt.logo ?? m.mark(true)}</div><div><b class="c-company">${s.company}</b>${s.address.map(lineOf).join('')}${lineOf(s.email)}${lineOf(s.phone)}</div></div>
<div class="c-side"><div class="c-copy"><span>${m.M.customerCopy}</span><span>${pageOf(m, pg)}</span></div><div class="c-box c-title-box"><h1 class="c-title">${m.title}</h1><span class="c-lab">${refLabel}</span><span class="c-no">${ref}</span></div></div></div>`;
};

const boxes = m => {
  const b = m.buyer;
  const metas = m.meta.map(x =>
    x.text
      ? box(m.M.creditTo, x.text, 'c-wide')
      : box(x.label, x.value, 'c-mono-v')
  );
  if (m.kind === 'invoice') metas.push(box(m.M.terms, m.termText));
  metas.push(box(m.M.currencyLabel, m.currency));
  const span = metas.length + m.meta.filter(x => x.text).length;
  const to = `<div class="c-box c-to"><span class="c-lab">${m.t('preview:common:billedTo')}</span><span class="c-val"><b>${b.company || b.person}</b>${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${lineOf(b.email)}</span></div>`;
  const ids = [
    b.buyerRef && m.opt.showBuyerReference ? b.buyerRef : '',
    b.vatId,
    b.phone ? `${m.M.phone}: ${b.phone}` : '',
  ].filter(Boolean);
  const more = `<div class="c-box c-ids"><span class="c-lab">${m.M.customer}</span><span class="c-val">${ids.map(lineOf).join('')}</span></div>`;
  return `<div class="c-row c-dates" style="--n:${span}">${metas.join('')}</div><div class="c-row c-parties">${m.opt.showRecipient ? to : ''}${more}</div>`;
};

const message = m => {
  if (m.letter)
    return `<div class="c-row"><div class="c-box c-message"><span class="c-lab">${m.letter.subject || m.title}</span>${[m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye} ${m.letter.who}`].filter(Boolean).map(lineOf).join('')}</div></div>`;
  return '';
};
const aging = m =>
  m.buckets
    ? `<div class="c-row c-aging">${m.buckets.map(b => box(b.label, `<span class="c-mono">${b.value}</span>`)).join('')}</div>`
    : '';

const bottom = (m, pg) => {
  if (!pg.last) return '';
  const s = m.seller;
  const total = m.sums
    .map(
      x =>
        `<div class="c-sum" data-k="${x.k}"><span>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</span><b class="c-mono">${x.neg ? '−' : ''}${x.value}</b></div>`
    )
    .join('');
  const pay = !hasBank(m)
    ? ''
    : `<span class="c-lab">${m.M.payTo}</span><p class="c-mono">${s.ibanOnly}<br>${s.bicOnly}</p>${m.number || m.invoice ? `<p>${m.M.reference}: ${m.number || m.invoice.number}</p>` : ''}`;
  const notes = `<div class="c-box c-notes">${m.note ? `<span class="c-lab">${m.t('preview:common:notice')}</span><p>${m.note}</p>` : ''}${pay}</div>`;
  const sign =
    m.kind === 'estimate'
      ? `<div class="c-row c-sign"><div class="c-box"><span class="c-lab">${m.M.accepted} · ${m.M.signature}</span></div><div class="c-box"><span class="c-lab">${m.M.signDate}</span></div></div>`
      : '';
  const stamp =
    m.status === 'paid' || m.kind === 'receipt'
      ? `<div class="c-stamp">${m.kind === 'receipt' ? m.M.paid : m.M.paid}</div>`
      : '';
  return `<div class="c-row c-bottom">${notes}<div class="c-box c-sums">${total}${stamp}</div></div>${sign}`;
};

const foot = m =>
  `<div class="c-foot"><span>${[m.seller.company, m.seller.taxId, m.seller.vatId].filter(Boolean).join(' · ')}</span></div>`;

export default {
  caps: { solo: 10, first: 12, mid: 19, last: 14 },
  capsLetter: { solo: 9, first: 12, mid: 17, last: 14 },
  sheet: (m, pg) => {
    const keys = isDoc(m) ? KEYS.invoice : KEYS[m.kind];
    const { cols, html } = grid(m, pg, { keys, cls: 'c-tbl' });
    const width = c =>
      c.k === 'n' && !isDoc(m) ? '108px' : (WIDTH[c.k] ?? '1fr');
    const template = cols.map(width).join(' ');
    const blanks = pg.last
      ? pg.i > 0
        ? 4
        : Math.min(9, Math.max(1, 11 - pg.rows.length))
      : 1;
    const colgroup = cols
      .map(c => `<col style="width:${width(c) === '1fr' ? 'auto' : width(c)}">`)
      .join('');
    return `<div class="c-sheet">${top(m, pg)}${pg.i === 0 ? boxes(m) + message(m) + aging(m) : ''}<div class="c-table">${html.replace('<thead>', `<colgroup>${colgroup}</colgroup><thead>`)}<div class="c-fill">${Array.from({ length: blanks }, () => `<div style="grid-template-columns:${template}">${cols.map(() => '<i></i>').join('')}</div>`).join('')}</div></div>${bottom(m, pg)}${foot(m)}</div>`;
  },
};
