// Bars: every line, every sum and every open invoice gets a bar on one shared scale and one start line, with its percentage as text next to it.
// The lines and the sums sit in one table, so the bars of the sums line up with the bars of the lines.
import {
  S,
  buyerRefs,
  hasBank,
  headline,
  isDoc,
  lineOf,
  logo,
  pageOf,
  refOf,
  settled,
} from './common.mjs';

const NB = '\u00a0';
const TEXT = {
  en: {
    item: 'Item',
    share: {
      doc: 'Share of subtotal',
      open: 'Share of total open',
      invoice: 'Share of invoice total',
    },
    billed: 'Billed to',
    holder: 'Account holder',
    sign: 'To accept, sign and date here.',
    dates: 'Dates',
    ageing: 'Open by age',
    amount: 'Amount',
  },
  de: {
    item: 'Position',
    share: {
      doc: 'Anteil an Zwischensumme',
      open: 'Anteil an Summe offen',
      invoice: 'Anteil am Rechnungsbetrag',
    },
    billed: 'Rechnung an',
    holder: 'Kontoinhaber',
    sign: 'Zur Annahme hier unterschreiben und datieren.',
    dates: 'Daten',
    ageing: 'Offen nach Alter',
    amount: 'Betrag',
  },
};

/** What 100 percent is, and how long the longest bar may be, for this kind of document. */
const scaleOf = m => {
  const raws = [
    ...m.rows.map(r => r.raw ?? 0),
    ...m.sums.map(s => s.raw ?? 0),
    ...(m.buckets ?? []).map(b => b.raw),
  ];
  const base = isDoc(m)
    ? m.subtotalRaw
    : m.kind === 'statement'
      ? S(m, 'total').raw
      : m.invoice.total;
  const kind = isDoc(m) ? 'doc' : m.kind === 'statement' ? 'open' : 'invoice';
  return { base, kind, max: Math.max(base, ...raws) };
};

const percent = (m, raw, base, sign = '') => {
  const x = (Math.abs(raw) / base) * 100;
  const n = x > 0 && x < 0.5 ? '<1' : String(Math.round(x));
  return `${sign}${n}${m.lang === 'de' ? NB : ''}%`;
};

/** The cell with the bar and the percentage next to it. kind: line, sum, neg (a subtraction), total. */
const bar = (m, sc, raw, kind = 'line', sign = '') => {
  const f = Math.min(1, Math.max(0, Math.abs(raw) / sc.max));
  return `<div class="br-cell"><i class="br-bar br-${kind}${f === 0 ? ' br-nil' : ''}" style="--w:${f.toFixed(4)}"></i><span class="br-pct">${percent(m, raw, sc.base, sign)}</span></div>`;
};

const rowsOf = (m, pg) => {
  if (isDoc(m))
    return pg.rows.map(r => ({
      name: r.name,
      sub: r.desc,
      mid: `${r.qty}${NB}×${NB}${r.price}`,
      raw: r.raw,
      amt: r.net,
    }));
  if (m.kind === 'receipt')
    return m.rows.map(r => ({
      name: m.invoice.number,
      sub: r.name,
      mid: '',
      raw: m.payment.amount,
      amt: r.amt,
    }));
  if (m.kind === 'reminder')
    return m.rows.map(r => ({
      name: r.n,
      sub: `${r.cells[1]} – ${r.cells[2]}`,
      mid: `${r.cells[3]}`,
      raw: m.invoice.balance,
      amt: r.amt,
    }));
  return m.rows.map(r => ({
    name: r.n,
    sub: `${r.cells[1]} – ${r.cells[2]}`,
    mid: r.cells[3],
    raw: r.raw,
    amt: r.amt,
  }));
};

const midLabel = m => {
  if (isDoc(m)) return `${m.cols[3].label}${NB}×${NB}${m.cols[2].label}`;
  if (m.kind === 'receipt') return '';
  return m.cols[3].label;
};

const lineRow = r =>
  `<tr class="br-row"><td class="br-name"><b>${r.name}</b>${r.sub ? `<span>${r.sub}</span>` : ''}</td><td class="num br-mid">${r.mid}</td><td class="br-bars">${r.bar}</td><td class="num br-amt">${r.amt}</td></tr>`;

const sumRow = (m, sc, s) => {
  const neg = s.neg ? '−' : '';
  const kind = s.neg
    ? 'neg'
    : /^(total|balance)$/.test(s.k)
      ? 'total'
      : s.k === 'tax'
        ? 'tax'
        : 'line';
  const note = s.note ? `<small>${s.note}</small>` : '';
  return `<tr class="br-sum" data-k="${s.k}"><td class="br-name" colspan="2"><b>${s.label}</b>${note}</td><td class="br-bars">${bar(m, sc, s.raw, kind, neg)}</td><td class="num br-amt">${neg}${s.value}</td></tr>`;
};

const table = (m, pg, sc) => {
  const T = TEXT[m.lang];
  const rows = rowsOf(m, pg).map(r =>
    lineRow({ ...r, bar: bar(m, sc, r.raw) })
  );
  const carry = (label, v) =>
    `<tr class="br-carry"><td colspan="3">${label}</td><td class="num">${v}</td></tr>`;
  if (pg.carryIn) rows.unshift(carry(m.M.brought, pg.carryIn));
  if (pg.carryOut) rows.push(carry(m.M.carried, pg.carryOut));
  let tail = '';
  if (pg.last) {
    const ageing = m.buckets
      ? `<tr class="br-gap"><th colspan="4">${T.ageing}</th></tr>${m.buckets.map(b => `<tr class="br-sum br-age"><td class="br-name" colspan="2">${b.label}</td><td class="br-bars">${bar(m, sc, b.raw, 'line')}</td><td class="num br-amt">${b.value}</td></tr>`).join('')}`
      : '';
    tail = `<tbody class="br-sums">${ageing || '<tr class="br-gap"><td colspan="4"></td></tr>'}${m.sums.map(s => sumRow(m, sc, s)).join('')}</tbody>`;
  }
  const amt = isDoc(m)
    ? m.cols[4].label
    : m.kind === 'receipt'
      ? m.cols[2].label
      : m.cols[4].label;
  const first = isDoc(m) ? T.item : m.cols[0].label;
  return `<table class="br-tbl"><colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"></colgroup><thead><tr><th scope="col">${first}</th><th scope="col" class="num">${midLabel(m)}</th><th scope="col">${T.share[sc.kind]}</th><th scope="col" class="num">${amt}</th></tr></thead><tbody>${rows.join('')}</tbody>${tail}</table>`;
};

const parties = m => {
  const T = TEXT[m.lang],
    s = m.seller,
    b = m.buyer;
  const from = `<section><h2>${m.M.from}</h2><p><b>${s.company}</b></p>${lineOf(s.person)}${s.address.map(lineOf).join('')}${lineOf(s.email)}${lineOf(s.phone)}${lineOf(s.taxId)}${lineOf(s.vatId)}</section>`;
  const to = m.opt.showRecipient
    ? `<section><h2>${T.billed}</h2><p><b>${b.company || b.person}</b></p>${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${lineOf(b.email)}${buyerRefs(m).map(lineOf).join('')}</section>`
    : '';
  return `<div class="br-who">${from}${to}</div>`;
};

const panel = m => {
  const T = TEXT[m.lang];
  const a = headline(m);
  const dl = [
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' && m.termText ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => lineOf(x.text))
    .join('');
  return `<aside class="br-answer"><p class="br-lab">${a.label}</p><p class="br-amount">${a.amount}</p>${a.sub ? `<p class="br-sub">${a.sub}</p>` : ''}<p class="br-lab br-when">${a.byLabel}</p><p class="br-date">${a.by}</p><dl>${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts}</aside>`;
};

const letter = m =>
  m.letter
    ? `<div class="br-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(lineOf).join('')}</div>`
    : '';

const foot = (m, pg) => {
  if (!pg.last) return '';
  const T = TEXT[m.lang];
  const s = m.seller;
  const pay = hasBank(m)
    ? `<section class="br-pay"><h2>${m.M.payTo}</h2><p class="br-iban">${s.ibanOnly.replace(/ /g, NB)}</p><p>BIC ${s.bicOnly} · ${T.holder}: ${s.company}${refOf(m) ? ` · ${m.M.reference}: <b>${refOf(m)}</b>` : ''}</p></section>`
    : '';
  const sign =
    m.kind === 'estimate'
      ? `<section class="br-sign"><p>${T.sign}</p><div><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div></section>`
      : '';
  return `<div class="br-end">${pay}${sign}${m.note ? `<p class="br-note">${m.note}</p>` : ''}</div>`;
};

export default {
  caps: { solo: 10, first: 13, mid: 19, last: 12 },
  capsLetter: { solo: 8, first: 12, mid: 17, last: 10 },
  sheet: (m, pg) => {
    const sc = scaleOf(m);
    const title = `${m.title}${m.number ? `${NB}${m.number}` : ''}`;
    const mark = m.opt.showLogo
      ? `<span class="br-logo">${logo(m, true)}</span>`
      : '';
    const head =
      pg.i === 0
        ? `<header class="br-head"><p class="br-title">${title}</p><p class="br-seller">${mark}<b>${m.seller.company}</b></p></header><div class="br-top">${parties(m)}${panel(m)}</div>${letter(m)}`
        : `<header class="br-head br-run"><p class="br-title">${title}</p><p class="br-seller"><b>${m.seller.company}</b> · ${pageOf(m, pg)}</p></header>`;
    return `<div class="br-sheet">${head}${table(m, pg, sc)}${foot(m, pg)}${pg.of > 1 ? `<footer class="br-foot"><span>${m.seller.company}</span><span>${pageOf(m, pg)}</span></footer>` : ''}</div>`;
  },
};
