// Deco: a half sun with drawn rays over a ground line, the title under it, the amount in a frame with stepped corners.
// Black and bronze. Limelight only for the title and the amount; everything else is Josefin Sans.
import { grid, isDoc, pageOf } from './common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const TEXT = {
  en: { to: 'Billed to', details: 'Details' },
  de: { to: 'Rechnung an', details: 'Angaben' },
};
const NB = '\u00a0';
const p = v => (v ? `<p>${v}</p>` : '');
const S = (m, k) => m.sums.find(s => s.k === k);
const f2 = n => Math.round(n * 100) / 100;

/** The half sun: rays are tapered wedges from the centre of the ground line. Geometry in a 726 x 150 box. */
const sun = () => {
  const W = 726,
    cx = W / 2,
    cy = 128;
  const at = (r, deg) => {
    const a = (deg * Math.PI) / 180;
    return `${f2(cx + r * Math.cos(a))},${f2(cy - r * Math.sin(a))}`;
  };
  const rays = [];
  for (let i = 0; i < 17; i++) {
    const deg = 10 + i * 10;
    const long = i % 2 === 0;
    const r2 = long ? 100 : 78;
    rays.push(
      `<polygon points="${at(42, deg - 1.9)} ${at(r2, deg - 3.2)} ${at(r2, deg + 3.2)} ${at(42, deg + 1.9)}"/>`
    );
  }
  return `<svg class="dc-sun" viewBox="0 0 ${W} 136" width="${W}" height="136" aria-hidden="true"><g class="dc-rays">${rays.join('')}</g><path class="dc-disc" d="M${cx - 32},${cy} A32,32 0 0 1 ${cx + 32},${cy} Z"/><path class="dc-arc" d="M${cx - 38},${cy} A38,38 0 0 1 ${cx + 38},${cy}"/><path class="dc-ground" d="M0,${cy + 1}H${W}"/></svg>`;
};

/** A rectangle with stepped corners: n steps of s px. Returns the path of one closed outline. */
const stepped = (w, h, n, s, o = 0) => {
  const tr = [];
  for (let k = 0; k < n; k++) tr.push([k * s, k * s], [k * s, (k + 1) * s]);
  tr.push([n * s, n * s]);
  const x0 = w - n * s;
  const TR = tr.map(([a, b]) => [x0 + a, b]);
  const BR = tr.map(([a, b]) => [x0 + a, h - b]).reverse();
  const BL = tr.map(([a, b]) => [n * s - a, h - b]);
  const TL = tr.map(([a, b]) => [n * s - a, b]).reverse();
  const pts = [...TL, ...TR, ...BR, ...BL].map(
    ([x, y]) => `${f2(x + o)},${f2(y + o)}`
  );
  return `M${pts.join('L')}Z`;
};
const FW = 336,
  FH = 92;
const frame = (label, amount) =>
  `<div class="dc-frame"><svg viewBox="0 0 ${FW} ${FH}" width="${FW}" height="${FH}" aria-hidden="true"><path class="dc-f1" d="${stepped(FW - 2, FH - 2, 3, 6, 1)}"/><path class="dc-f2" d="${stepped(FW - 14, FH - 14, 3, 6, 7)}"/></svg><p class="dc-flab">${label}</p><p class="dc-fval">${amount}</p></div>`;

/** The frame and the facts beside it: { frame: [label, amount], facts: [[label, value, small]] }. */
const strip = m => {
  const d = m.doc,
    M = m.M,
    s = m.seller;
  const total = S(m, 'total'),
    paid = S(m, 'paid'),
    balance = S(m, 'balance');
  const bank = ref => [
    M.payTo,
    `<span class="dc-iban">${s.ibanOnly.replace(/ /g, NB)}</span>`,
    `${s.bicOnly}${ref ? ` · ${M.reference} ${ref}` : ''}`,
  ];
  if (m.kind === 'invoice') {
    if (paid && d.balance === 0) {
      const last = d.payments.at(-1);
      return {
        frame: [total.label, total.value],
        facts: [[M.paid, m.date(last.date), last.method]],
      };
    }
    return {
      frame: [M.amountDue, (balance ?? total).value],
      facts: [[M.payBy, m.date(d.due), m.termText], bank(m.number)],
    };
  }
  if (m.kind === 'estimate')
    return {
      frame: [M.estimateTotal, total.value],
      facts: [[M.validFor, m.date(d.due), '']],
    };
  if (m.kind === 'creditNote')
    return {
      frame: [total.label, total.value],
      facts: [[M.forInvoice, d.credits, '']],
    };
  if (m.kind === 'reminder')
    return {
      frame: [M.openAmount, total.value],
      facts: [
        [M.payBy, m.payBy, `${M.daysOver}: ${m.over}`],
        bank(m.invoice.number),
      ],
    };
  if (m.kind === 'statement')
    return {
      frame: [total.label, total.value],
      facts: [[M.asOf, m.date(d.issued), ''], bank('')],
    };
  return {
    frame: [M.received, total.value],
    facts: [
      [M.date, m.date(m.payment.date), m.payment.method],
      [M.forInvoice, m.invoice.number, ''],
    ],
  };
};

const stripHtml = m => {
  const { frame: f, facts } = strip(m);
  return `<section class="dc-strip"><div class="dc-facts">${facts.map(([k, v, small]) => `<div><p class="dc-k">${k}</p><p class="dc-v">${v}</p>${small ? `<p class="dc-s">${small}</p>` : ''}</div>`).join('')}</div>${frame(...f)}</section>`;
};

const parties = m => {
  const T = TEXT[m.lang];
  const s = m.seller,
    b = m.buyer;
  const from = `<section><h2>${m.M.from}</h2><p class="dc-name">${s.company}</p>${p(s.person)}${s.address.map(p).join('')}${p(s.email)}${p(s.phone)}</section>`;
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  const to = m.opt.showRecipient
    ? `<section><h2>${T.to}</h2><p class="dc-name">${b.company || b.person}</p>${b.company ? p(b.person) : ''}${b.address.map(p).join('')}${p(b.email)}${refs.map(p).join('')}</section>`
    : '';
  const dl = [
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => p(x.text))
    .join('');
  const info = `<section><h2>${T.details}</h2><dl>${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts}</section>`;
  return `<div class="dc-parties">${from}${to}${info}</div>`;
};

const letter = m =>
  m.letter
    ? `<div class="dc-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';
const aging = m =>
  m.buckets
    ? `<dl class="dc-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const sums = (m, pg) => {
  if (!pg.last) return '';
  const rows = m.sums
    .map(
      x =>
        `<div class="dc-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  return `<div class="dc-end">${m.note ? `<p class="dc-note">${m.note}</p>` : ''}<dl class="dc-sums">${rows}</dl></div>`;
};
const sign = (m, pg) =>
  pg.last && m.kind === 'estimate'
    ? `<div class="dc-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div>`
    : '';

export default {
  caps: { solo: 7, first: 8, mid: 16, last: 14 },
  capsLetter: { solo: 5, first: 6, mid: 15, last: 13 },
  sheet: (m, pg) => {
    const s = m.seller;
    const first = pg.i === 0;
    const logo = m.opt.showLogo
      ? `<span class="dc-logo">${m.opt.logo ?? m.mark(true)}</span>`
      : '';
    const head = first
      ? `<header class="dc-head">${sun()}<p class="dc-corner dc-l">${logo}${s.company}</p>${m.number ? `<p class="dc-corner dc-r">${m.number}</p>` : ''}<h1 class="dc-title">${m.title}</h1></header>${stripHtml(m)}${parties(m)}`
      : `<header class="dc-run"><p class="dc-title">${m.title}</p><p>${m.number}${NB}·${NB}${pageOf(m, pg)}</p></header>`;
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'dc-tbl',
    });
    const n = (html.match(/<th /g) ?? []).length;
    const table = html.replace(
      '</thead>',
      `<tr class="dc-rule"><th colspan="${n}"><i></i><i></i><i></i></th></tr></thead>`
    );
    const body = first ? letter(m) + aging(m) : '';
    return `<div class="dc-sheet">${head}<div class="dc-main">${body}${table}${sums(m, pg)}${sign(m, pg)}</div><footer class="dc-foot"><span>${[s.company, s.taxId, s.vatId].filter(Boolean).join(' · ')}</span><span>${pageOf(m, pg)}</span></footer></div>`;
  },
};
