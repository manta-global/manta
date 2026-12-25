// Ledger: a page from an account book. Pale blue ruling over the whole sheet, one line height, every text on a rule.
// A red double line at the margin. Amounts are split at the decimal mark into units and cents.
import { isDoc, lineOf, pageOf } from './common.mjs';

const TEXT = {
  en: { accepted: 'Accepted by', billed: 'Billed to' },
  de: { accepted: 'Angenommen von', billed: 'Rechnung an' },
};
const SHOW_BANK = /^(invoice|reminder|statement)$/;
const AMOUNT = new Set(['price', 'net', 'amt']);

/** "€ 1,234.50" -> units "€ 1,234" and cents ".50". Rows drop the symbol (it stands in the heading); sums keep it. */
const split = (m, text, keep) => {
  const sym = m.esc(m.symbol);
  const plain = keep
    ? text
    : text
        .replace(sym, '')
        .replace(/\u00a0/g, '')
        .trim();
  const hit = plain.match(/^(.*)([.,]\d\d)(\D*)$/);
  return hit
    ? [hit[1].trim(), `${hit[2]}${hit[3] ? `\u00a0${hit[3].trim()}` : ''}`]
    : [plain, ''];
};
const money2 = (m, text, keep, cls = '') => {
  const [u, c] = split(m, text, keep);
  return `<td class="lg-u ${cls}">${u}</td><td class="lg-c ${cls}">${c}</td>`;
};

const head = (m, pg) => {
  const s = m.seller;
  if (!pg.first)
    return `<header class="lg-run"><b>${s.company}</b><span>${m.title}${m.number ? ` ${m.number}` : ''}</span></header>`;
  const lines = [
    s.street,
    s.zipCity,
    s.email,
    s.phone,
    s.taxId,
    s.vatId,
  ].filter(Boolean);
  const b = m.buyer;
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  const to = m.opt.showRecipient
    ? `<div class="lg-to"><p class="lg-lab">${TEXT[m.lang].billed}</p><p><b>${b.company || b.person}</b></p>${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${refs.map(lineOf).join('')}</div>`
    : '<div></div>';
  const meta = [
    m.number ? `<b>${m.number}</b>` : '',
    ...m.meta.map(x => (x.text ? x.text : `<i>${x.label}</i> ${x.value}`)),
    m.kind === 'invoice' && m.termText
      ? `<i>${m.M.terms}</i> ${m.termText}`
      : '',
  ].filter(Boolean);
  return `<header class="lg-head"><h1 class="lg-co">${s.company}</h1><p class="lg-title">${m.title}</p><div class="lg-from">${lines.map(lineOf).join('')}</div>${to}</header><p class="lg-meta">${meta.map(x => `<span>${x}</span>`).join('')}</p>`;
};

const prose = m =>
  m.letter
    ? `<div class="lg-prose">${[m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(lineOf).join('')}</div>`
    : '';

const aging = m =>
  m.buckets
    ? `<table class="lg-tbl lg-age"><colgroup><col><col class="cu"><col class="cc"></colgroup><tbody>${m.buckets.map(b => `<tr><td>${b.label}</td>${money2(m, b.value, false)}</tr>`).join('')}</tbody></table>`
    : '';

const table = (m, pg) => {
  const doc = isDoc(m);
  const cols = m.cols
    .map((c, i) => ({ ...c, i }))
    .filter(c => !(doc && c.k === 'n') && !(doc && c.k === 'price' && false));
  const order = doc ? ['item', 'qty', 'price', 'net'] : cols.map(c => c.k);
  const use = order.map(k => cols.find(c => c.k === k)).filter(Boolean);
  const unit = /\S/.test(m.symbol) ? ` ${m.symbol}` : '';
  const th = use
    .map(c =>
      AMOUNT.has(c.k)
        ? `<th colspan="2" class="lg-n">${c.label}${unit}</th>`
        : `<th class="${c.num ? 'lg-n' : ''} k-${c.k}">${c.label}</th>`
    )
    .join('');
  const cols2 = use
    .map(c =>
      AMOUNT.has(c.k)
        ? '<col class="cu"><col class="cc">'
        : `<col class="k-${c.k}">`
    )
    .join('');
  const row = r =>
    `<tr>${use
      .map((c, j) => {
        const v = r.cells[c.i];
        if (AMOUNT.has(c.k)) return money2(m, v, false);
        const num = doc && j === 0 ? `<span class="lg-no">${r.n}</span>` : '';
        return `<td class="${c.num ? 'lg-n' : ''} k-${c.k}">${num}${v}</td>`;
      })
      .join('')}</tr>`;
  const span = use.reduce((n, c) => n + (AMOUNT.has(c.k) ? 2 : 1), 0);
  const carry = (label, v) =>
    `<tr class="lg-carry"><td colspan="${span - 2}">${label}</td>${money2(m, v, false)}</tr>`;
  const body = [
    pg.carryIn && carry(m.M.brought, pg.carryIn),
    ...pg.rows.map(row),
    pg.carryOut && carry(m.M.carried, pg.carryOut),
  ]
    .filter(Boolean)
    .join('');
  const sums = pg.last
    ? `<tr class="lg-gap"><td colspan="${span}"></td></tr>${m.sums
        .map((s, i) => {
          const final = i === m.sums.length - 1 ? ' lg-final' : '';
          const neg = s.neg ? '−' : '';
          const [u, c] = split(m, s.value, true);
          return `<tr class="lg-sum${final}" data-k="${s.k}"><td colspan="${span - 2}">${s.label}${s.note ? ` <small>${s.note}</small>` : ''}</td><td class="lg-u">${neg}${u}</td><td class="lg-c">${c}</td></tr>`;
        })
        .join('')}`
    : '';
  return `<table class="lg-tbl${doc ? ' lg-doc' : ''}"><colgroup>${cols2}</colgroup><thead><tr>${th}</tr></thead><tbody>${body}${sums}</tbody></table>`;
};

const close = (m, pg) => {
  if (!pg.last) return '';
  const s = m.seller;
  const sign =
    m.kind === 'estimate'
      ? `<div class="lg-sign"><p>${TEXT[m.lang].accepted}</p><div><span>${m.M.signature}</span><span>${m.M.signDate}</span></div></div>`
      : '';
  const bank =
    SHOW_BANK.test(m.kind) && s.ibanOnly
      ? `<p class="lg-bank"><i>${m.M.bankDetails}</i> <span class="lg-nb">IBAN ${s.ibanOnly}</span> <span class="lg-nb">BIC ${s.bicOnly}</span></p>`
      : '';
  return `${m.note ? `<p class="lg-note">${m.note}</p>` : ''}${sign}${bank}`;
};

export default {
  caps: { solo: 12, first: 13, mid: 18, last: 10 },
  capsLetter: { solo: 10, first: 10, mid: 17, last: 9 },
  sheet: (m, pg) =>
    `<div class="lg-sheet"><i class="lg-margin"></i><div class="lg-main">${head(m, pg)}${pg.first ? prose(m) + aging(m) : ''}${table(m, pg)}${close(m, pg)}</div><p class="lg-foot">${pageOf(m, pg)}</p></div>`,
};
