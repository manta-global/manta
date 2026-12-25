// Credits: set like the end titles of a film. One vertical axis, not drawn, runs down the sheet a little left of the middle.
// Every label ends at the axis (right-aligned) and every value starts there (left-aligned). Only the amount of a line has its own column at the right edge.
import { headline, isDoc, pageOf, settled } from './common.mjs';

const NB = '\u00a0';
const AXIS = { a4: 330, letter: 339 };
const TEXT = {
  en: {
    bill: {
      invoice: 'Billed to',
      estimate: 'Prepared for',
      creditNote: 'Credit to',
      receipt: 'Received from',
    },
    note: 'Note',
    bic: 'BIC',
    iban: 'IBAN',
    page: 'Page',
    qtyPrice: 'Quantity · Price',
  },
  de: {
    bill: {
      invoice: 'Rechnung an',
      estimate: 'Angebot für',
      creditNote: 'Gutschrift an',
      receipt: 'Erhalten von',
    },
    note: 'Hinweis',
    bic: 'BIC',
    iban: 'IBAN',
    page: 'Seite',
    qtyPrice: 'Menge · Preis',
  },
};
const row = (l, v, cls = '') =>
  `<div class="cr-r ${cls}"><span class="cr-l">${l}</span><span class="cr-v">${v}</span></div>`;
const split = text => {
  const i = text?.indexOf(': ') ?? -1;
  return i < 0 ? ['', text ?? ''] : [text.slice(0, i), text.slice(i + 2)];
};

const lines = (m, pg, T) => {
  let head, body;
  if (isDoc(m)) {
    head = `<div class="cr-r cr-line cr-head"><span class="cr-l">${T.qtyPrice}</span><span class="cr-v">${m.cols[1].label}</span><span class="cr-a">${m.cols[4].label}</span></div>`;
    body = pg.rows.map(
      r =>
        `<div class="cr-r cr-line"><span class="cr-l"><b>${r.qty}</b> ${r.unit}<br>${r.price}</span><span class="cr-v">${r.name}${r.desc ? `<small>${r.desc}</small>` : ''}</span><span class="cr-a">${r.net}</span></div>`
    );
  } else {
    const c = m.cols;
    head = `<div class="cr-r cr-line cr-head"><span class="cr-l">${c[0].label}</span><span class="cr-v">${m.kind === 'receipt' ? c[1].label : `${c[2].label} · ${c[3].label}`}</span><span class="cr-a">${c.at(-1).label}</span></div>`;
    body = pg.rows.map(r => {
      const k = r.cells;
      const mid =
        m.kind === 'receipt'
          ? k[1]
          : `${k[2]}<small>${c[3].label}: ${k[3]}</small>`;
      return `<div class="cr-r cr-line"><span class="cr-l"><b>${k[0]}</b></span><span class="cr-v">${mid}</span><span class="cr-a">${k.at(-1)}</span></div>`;
    });
  }
  const carry = (label, v) =>
    `<div class="cr-r cr-line cr-carry"><span class="cr-l">${label}</span><span class="cr-v"></span><span class="cr-a">${v}</span></div>`;
  if (pg.carryIn) body.unshift(carry(m.M.brought, pg.carryIn));
  if (pg.carryOut) body.push(carry(m.M.carried, pg.carryOut));
  return `<div class="cr-lines">${head}${body.join('')}</div>`;
};

const letter = m =>
  m.letter
    ? row(
        m.kind === 'receipt' ? '' : m.M.message,
        [
          m.letter.hello,
          ...m.letter.paragraphs,
          m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`,
        ]
          .filter(Boolean)
          .map(x => `<p>${x}</p>`)
          .join(''),
        'cr-text'
      )
    : '';

const first = (m, pg, T) => {
  const s = m.seller,
    b = m.buyer;
  const { label, amount, byLabel: dl, by: dv, sub } = headline(m);
  const out = [];
  const logo = m.opt.showLogo
    ? `<span class="cr-logo">${m.opt.logo ?? m.mark(true)}</span>`
    : '';
  out.push(
    row(m.title, m.number || '', 'cr-title'),
    row(label, amount, 'cr-amount'),
    row(dl, dv, 'cr-date')
  );
  if (sub && m.kind !== 'receipt') out.push(row('', sub, 'cr-sub'));
  if (m.opt.showRecipient)
    out.push(
      row(
        T.bill[m.kind] ?? m.M.customer,
        `<b>${b.company || b.person}</b>${[
          b.company && b.person,
          b.address.join(', '),
        ]
          .filter(Boolean)
          .map(x => `<small>${x}</small>`)
          .join('')}`,
        'cr-party cr-gap'
      )
    );
  out.push(
    row(
      m.M.from,
      `<b>${logo}${s.company}</b>${[
        s.person,
        [s.address[0], ...s.address.slice(1)].join(', '),
        [s.email, s.phone].filter(Boolean).join(' · '),
      ]
        .filter(Boolean)
        .map(x => `<small>${x}</small>`)
        .join('')}`,
      'cr-party'
    )
  );
  const skip = {
    invoice: settled(m) ? [] : ['due'],
    estimate: ['due'],
    receipt: ['date'],
    statement: ['date'],
  }[m.kind];
  const facts = [
    ...m.meta
      .filter(x => !x.text && !skip?.includes(x.k))
      .map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' ? [[m.M.terms, m.termText]] : []),
    ...(m.opt.showBuyerReference && b.buyerRefValue
      ? [[m.t('preview:einvoice:buyerReference'), b.buyerRefValue]]
      : []),
    ...(b.vatIdValue ? [split(b.vatId)] : []),
    ...[s.taxId, s.vatId].filter(Boolean).map(split),
  ];
  const text = m.meta.find(x => x.text)?.text;
  if (text) facts.splice(1, 0, ['', text]);
  facts.forEach(([k, v], i) =>
    out.push(row(k, v, `cr-fact${i === 0 ? ' cr-gap' : ''}`))
  );
  return out.join('');
};

const sumsBlock = m => {
  const rows = m.sums
    .map(
      x =>
        `<div class="cr-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  return `<dl class="cr-sums">${rows}</dl>`;
};

const end = (m, pg, T) => {
  if (!pg.last) return '';
  const s = m.seller;
  const showBank = !/^(estimate|receipt|creditNote)$/.test(m.kind);
  const ref = m.number || m.invoice?.number;
  const out = m.sums.length > 1 ? [sumsBlock(m)] : [];
  if (showBank) {
    out.push(
      row(
        m.M.payTo,
        `<span class="cr-iban">${s.ibanOnly.replace(/ /g, NB)}</span>`,
        `cr-pay${out.length ? ' cr-gap' : ''}`
      ),
      row(
        T.bic,
        `${s.bicOnly}${ref ? ` · ${m.M.reference}${NB}${ref}` : ''}`,
        'cr-fact'
      )
    );
  }
  if (m.note) out.push(row(T.note, m.note, 'cr-fact cr-note cr-gap'));
  if (m.kind === 'estimate')
    out.push(
      row(m.M.accepted, '<i class="cr-sign"></i>', 'cr-signrow cr-gap'),
      row(m.M.signDate, '<i class="cr-sign"></i>', 'cr-signrow')
    );
  return out.join('');
};

export default {
  caps: { solo: 6, first: 9, mid: 16, last: 13 },
  capsLetter: { solo: 5, first: 8, mid: 15, last: 11 },
  sheet: (m, pg) => {
    const T = TEXT[m.lang];
    const ax = AXIS[m.opt.size];
    const body =
      pg.i === 0
        ? first(m, pg, T) + letter(m) + bucketRows(m)
        : row(m.title, m.number, 'cr-title cr-runtitle');
    return `<div class="cr-sheet" style="--ax:${ax}px"><div class="cr-main">${body}${lines(m, pg, T)}${end(m, pg, T)}</div>${pg.of > 1 ? row(m.seller.company, pageOf(m, pg), 'cr-foot') : ''}</div>`;
  },
};

function bucketRows(m) {
  return m.buckets
    ? m.buckets
        .map((x, i) =>
          row(x.label, x.value, `cr-fact${i === 0 ? ' cr-gap' : ''}`)
        )
        .join('')
    : '';
}
