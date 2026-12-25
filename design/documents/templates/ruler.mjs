// Ruler: a measuring rule across the top. One mark for each day from the issue date to the due date (one for each week when the term is long).
// The pointers are orange triangles with a date; the amount hangs from the pointer of the due date. The blocks below start at marks of the rule.
import { grid, isDoc, pageOf, settled } from './common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const NB = '\u00a0';
const ORANGE = '#e8590c';
const TEXT = {
  en: {
    today: 'Today',
    oldest: 'Oldest open invoice',
    markDay: 'One mark = 1 day',
    markWeek: 'One mark = 1 week',
    bill: {
      invoice: 'Billed to',
      estimate: 'Prepared for',
      creditNote: 'Credit to',
      receipt: 'Received from',
    },
    details: 'Details',
    issuedOn: 'Issued',
    credit: 'Credit note date',
  },
  de: {
    today: 'Heute',
    oldest: 'Älteste offene Rechnung',
    markDay: 'Eine Marke = 1 Tag',
    markWeek: 'Eine Marke = 1 Woche',
    bill: {
      invoice: 'Rechnung an',
      estimate: 'Angebot für',
      creditNote: 'Gutschrift an',
      receipt: 'Erhalten von',
    },
    details: 'Daten',
    issuedOn: 'Ausgestellt',
    credit: 'Datum der Gutschrift',
  },
};
const p = v => (v ? `<p>${v}</p>` : '');
const gap = (a, b) =>
  Math.round((new Date(`${b}T00:00:00Z`) - new Date(`${a}T00:00:00Z`)) / 864e5);

/** The rule of this document: where it starts and ends, and what the two pointers say. A plain rule has only a right pointer. */
const scaleOf = m => {
  const d = m.doc,
    M = m.M,
    T = TEXT[m.lang];
  const S = k => m.sums.find(s => s.k === k);
  const total = S('total'),
    paid = S('paid'),
    balance = S('balance');
  if (m.kind === 'invoice') {
    const isPaid = settled(m);
    const end = isPaid ? d.payments.at(-1).date : d.due;
    return {
      from: d.issued,
      to: end > d.issued ? end : d.due,
      left: [M.issued, m.date(d.issued)],
      right: isPaid ? [M.paid, m.date(end)] : [M.payBy, m.date(d.due)],
      amount: [
        isPaid ? total.label : M.amountDue,
        isPaid ? total.value : (balance ?? total).value,
      ],
      sub:
        paid && !isPaid
          ? `${total.label} ${total.value} · ${paid.label} ${paid.value}`
          : '',
    };
  }
  if (m.kind === 'estimate')
    return {
      from: d.issued,
      to: d.due,
      left: [M.issued, m.date(d.issued)],
      right: [M.validFor, m.date(d.due)],
      amount: [M.estimateTotal, total.value],
      sub: '',
    };
  if (m.kind === 'reminder')
    return {
      from: d.invoice.due,
      to: d.issued,
      left: [m.t('preview:common:due'), m.date(d.invoice.due)],
      right: [T.today, m.date(d.issued)],
      amount: [M.openAmount, total.value],
      sub: `${M.daysOver}: ${m.over} · ${M.payBy} ${m.payBy}`,
    };
  if (m.kind === 'statement') {
    const first = d.items.map(i => i.issued).sort()[0];
    return {
      from: first,
      to: d.issued,
      left: [T.oldest, m.date(first)],
      right: [M.asOf, m.date(d.issued)],
      amount: [total.label, total.value],
      sub: '',
    };
  }
  if (m.kind === 'creditNote')
    return {
      plain: true,
      right: [T.credit, m.date(d.issued)],
      amount: [total.label, total.value],
      sub: `${M.forInvoice} ${d.credits}`,
    };
  return {
    plain: true,
    right: [M.received, m.date(m.payment.date)],
    amount: [M.received, total.value],
    sub: m.payment.method,
  };
};

/** The drawing of the rule. W is its width in px. Returns the svg and the x of the marks that the blocks below align with. */
const rule = (sc, W) => {
  const TOP = 10;
  const out = [];
  let a1 = W / 2,
    a2 = W - 240,
    unit = '';
  const days = sc.plain ? 0 : Math.max(1, gap(sc.from, sc.to));
  if (!sc.plain) {
    const step = days <= 35 ? 1 : 7;
    unit = step === 1 ? 'markDay' : 'markWeek';
    const units = Math.floor(days / step);
    const px = (step / days) * W;
    const every = Math.ceil(22 / px);
    for (let i = 0; i <= units; i++) {
      const x = i * px;
      const h = i % 10 === 0 ? 20 : i % 5 === 0 ? 14 : 8;
      out.push(
        `<line x1="${x.toFixed(2)}" x2="${x.toFixed(2)}" y1="${TOP}" y2="${TOP + h}" class="rl-t${i % 5 === 0 ? ' rl-t5' : ''}"/>`
      );
      const nearEnd = Math.abs(x - W) < 14;
      if (i > 0 && !nearEnd && i % every === 0)
        out.push(
          `<text x="${x.toFixed(2)}" y="${TOP + 36}" text-anchor="middle" class="rl-n">${i}</text>`
        );
    }
    if (units >= 2) a1 = Math.round(units / 2) * px;
    a2 = Math.floor((W - 240) / px) * px;
    if (a2 < a1 + 150) a2 = Math.max(a1 + 150, W - 240);
  } else {
    out.push(
      `<line x1="0" x2="0" y1="${TOP}" y2="${TOP + 14}" class="rl-t rl-t5"/>`
    );
  }
  const flag = x => `<path d="M${x - 7} 0h14L${x} ${TOP}z" fill="${ORANGE}"/>`;
  const left = sc.left ? flag(0) : '';
  const lstem = sc.left
    ? `<line x1="1.25" x2="1.25" y1="${TOP}" y2="${TOP + 22}" stroke="${ORANGE}" stroke-width="2.5"/>`
    : '';
  const svg = `<svg class="rl-svg" width="${W}" height="88" viewBox="0 0 ${W} 88" aria-hidden="true"><line x1="0" x2="${W}" y1="${TOP}" y2="${TOP}" class="rl-edge"/>${out.join('')}${lstem}<line x1="${W - 1.25}" x2="${W - 1.25}" y1="${TOP}" y2="88" stroke="${ORANGE}" stroke-width="2.5"/>${left}${flag(W - 1.25)}</svg>`;
  return { svg, a1: Math.round(a1), a2: Math.round(a2), unit };
};

const flagsOf = sc => {
  const one = ([label, value], cls) =>
    `<p class="rl-flag ${cls}"><span>${label}</span><b>${value}</b></p>`;
  return `<div class="rl-flags">${sc.left ? one(sc.left, 'rl-fl') : '<span></span>'}${one(sc.right, 'rl-fr')}</div>`;
};

const parties = (m, T) => {
  const s = m.seller,
    b = m.buyer;
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  const to = m.opt.showRecipient
    ? `<div class="rl-c0"><h2>${T.bill[m.kind] ?? m.M.customer}</h2><p><b>${b.company || b.person}</b></p>${b.company ? p(b.person) : ''}${b.address.map(p).join('')}${refs.map(p).join('')}</div>`
    : '<div class="rl-c0"></div>';
  const from = `<div class="rl-c1"><h2>${m.M.from}</h2><p><b>${s.company}</b></p>${p(s.person)}${s.address.map(p).join('')}<p class="rl-mail">${s.email}</p>${p(s.phone)}</div>`;
  const skip = {
    invoice: settled(m) ? [] : ['due'],
    estimate: ['due'],
    receipt: ['date'],
    statement: ['date'],
  }[m.kind];
  const pairs = [
    ...m.meta
      .filter(x => !x.text && !skip?.includes(x.k))
      .map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => p(x.text))
    .join('');
  const dl = `<div class="rl-c2"><h2>${T.details}</h2><dl>${pairs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts}</div>`;
  return `<section class="rl-parties">${to}${from}${dl}</section>`;
};

const letter = m =>
  m.letter
    ? `<div class="rl-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';

const buckets = m =>
  m.buckets
    ? `<dl class="rl-buckets">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const end = (m, pg, T) => {
  if (!pg.last) return '';
  const s = m.seller;
  const showBank = !/^(estimate|receipt|creditNote)$/.test(m.kind);
  const ref = m.number || m.invoice?.number;
  const bank = showBank
    ? `<div class="rl-c0"><h2>${m.M.payTo}</h2><p class="rl-iban"><b>${s.ibanOnly.replace(/ /g, NB)}</b></p><p>${s.bicOnly}${ref ? ` · ${m.M.reference}${NB}${ref}` : ''}</p>${p(s.taxId)}${p(s.vatId)}</div>`
    : `<div class="rl-c0"><h2>${m.M.taxDetails}</h2>${p(s.taxId)}${p(s.vatId)}</div>`;
  const sign =
    m.kind === 'estimate'
      ? `<div class="rl-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div>`
      : '';
  const rows = m.sums
    .map(
      x =>
        `<div class="rl-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  return `<div class="rl-bottom">${sign}<section class="rl-end">${bank}<div class="rl-c1">${m.note ? `<p>${m.note}</p>` : ''}</div><dl class="rl-c2 rl-sums">${rows}</dl></section></div>`;
};

export default {
  caps: { solo: 9, first: 10, mid: 18, last: 17 },
  capsLetter: { solo: 7, first: 9, mid: 17, last: 15 },
  sheet: (m, pg) => {
    const T = TEXT[m.lang];
    const W = m.opt.size === 'letter' ? 756 : 734;
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'rl-tbl',
    });
    const s = m.seller;
    const sc = scaleOf(m);
    const { svg, a1, a2, unit } = rule(sc, W);
    if (pg.i > 0)
      return `<div class="rl-sheet" style="--w:${W}px;--a1:${a1}px;--a2:${a2}px"><header class="rl-run"><b>${m.title}${NB}${m.number}</b><span>${pageOf(m, pg)}</span></header><div class="rl-lines">${html}</div>${end(m, pg, T)}</div>`;
    const logo = m.opt.showLogo
      ? `<span class="rl-logo">${m.opt.logo ?? m.mark(true)}</span>`
      : '';
    const top = `<header class="rl-top"><p class="rl-seller">${logo}<b>${s.company}</b></p>${pg.of > 1 ? `<p>${pageOf(m, pg)}</p>` : ''}</header>`;
    const scale = `<div class="rl-scale">${flagsOf(sc)}${svg}${unit ? `<p class="rl-unit">${T[unit]}</p>` : ''}</div>`;
    const hero = `<section class="rl-hero"><h1>${m.title}${m.number ? `<small>${m.number}</small>` : ''}</h1><div class="rl-amt"><p class="rl-cap">${sc.amount[0]}</p><p class="rl-big">${sc.amount[1]}</p>${sc.sub ? `<p class="rl-sub">${sc.sub}</p>` : ''}</div></section>`;
    return `<div class="rl-sheet" style="--w:${W}px;--a1:${a1}px;--a2:${a2}px">${top}${scale}${hero}${parties(m, T)}${letter(m)}${buckets(m)}<div class="rl-lines">${html}</div>${end(m, pg, T)}</div>`;
  },
};
