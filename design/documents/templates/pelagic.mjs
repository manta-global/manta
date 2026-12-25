// Pelagic: deep indigo from the logo. A wide margin column holds the facts, the main column holds the lines and the total.
import { grid, hasBank, isDoc, lineOf, pageOf } from './common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const section = (label, html) =>
  html ? `<section class="p-fact"><h2>${label}</h2>${html}</section>` : '';
const pair = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;

const margin = (m, pg) => {
  const s = m.seller,
    b = m.buyer;
  const logo = `<div class="p-logo">${m.opt.logo ?? m.mark()}</div>`;
  if (pg.i > 0)
    return `<aside class="p-margin">${logo}${section(m.title, `<p class="p-big">${m.number || ''}</p><p>${pageOf(m, pg)}</p>`)}</aside>`;
  const dates = m.meta
    .map(x => (x.text ? `<p>${x.text}</p>` : pair(x.label, x.value)))
    .join('');
  const terms = m.kind === 'invoice' ? pair(m.M.terms, m.termText) : '';
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId]
    .filter(Boolean)
    .map(lineOf)
    .join('');
  const bankHtml =
    s.ibanOnly && hasBank(m)
      ? `<p class="p-mono">${s.ibanOnly}</p><p class="p-mono">${s.bicOnly}</p>`
      : '';
  return `<aside class="p-margin">${logo}
${section(m.M.from, `<p class="p-strong">${s.company}</p>${lineOf(s.person)}${s.address.map(lineOf).join('')}${lineOf(s.email)}${lineOf(s.phone)}`)}
${section(m.M.dates ?? (m.lang === 'de' ? 'Daten' : 'Dates'), `<dl>${dates}${terms}${pair(m.M.currencyLabel, m.currency)}</dl>`)}
${m.opt.showRecipient ? section(m.t('preview:common:billedTo'), `<p class="p-strong">${b.company || b.person}</p>${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${lineOf(b.email)}${lineOf(b.phone)}`) : ''}
${section(m.M.customer, refs)}
${section(bankHtml ? m.M.bankDetails : m.M.taxDetails, bankHtml + lineOf(s.taxId) + lineOf(s.vatId))}
</aside>`;
};

const head = (m, pg) => {
  if (pg.i > 0)
    return `<header class="p-head p-run"><h1>${m.title}</h1><p class="p-no">${m.number}</p></header>`;
  const chip =
    m.status === 'paid' ? `<span class="p-chip">${m.M.paid}</span>` : '';
  return `<header class="p-head"><div><h1>${m.title}</h1><p class="p-no">${m.number || (m.invoice ? m.invoice.number : m.date(m.doc.issued))}</p></div>${chip}</header>`;
};

const letter = m =>
  m.letter
    ? `<div class="p-letter">${[m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(lineOf).join('')}</div>`
    : '';
const aging = m =>
  m.buckets
    ? `<dl class="p-aging">${m.buckets.map(b => `<div><dt>${b.label}</dt><dd>${b.value}</dd></div>`).join('')}</dl>`
    : '';

const totals = (m, pg) => {
  if (!pg.last) return '';
  const rest = m.sums.filter(s => s.k !== 'total' && s.k !== 'balance');
  const total = m.sums.find(s => s.k === 'total');
  const balance = m.sums.find(s => s.k === 'balance');
  const row = s =>
    `<div class="p-sum" data-k="${s.k}"><dt>${s.label}${s.note ? `<small>${s.note}</small>` : ''}</dt><dd>${s.neg ? '−' : ''}${s.value}</dd></div>`;
  const before = rest.filter(s => !/^(paid)$/.test(s.k));
  const after = rest.filter(s => /^(paid)$/.test(s.k));
  return `<dl class="p-sums">${before.map(row).join('')}<div class="p-total"><dt>${total.label}${total.note ? `<small>${total.note}</small>` : ''}</dt><dd>${total.value}</dd></div>${after.map(row).join('')}${balance ? `<div class="p-balance"><dt>${balance.label}</dt><dd>${balance.value}</dd></div>` : ''}</dl>`;
};

export default {
  caps: { solo: 9, first: 13, mid: 14, last: 10 },
  capsLetter: { solo: 8, first: 13, mid: 13, last: 9 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'p-tbl',
    });
    const sign =
      m.kind === 'estimate' && pg.last
        ? `<div class="p-sign"><div><span>${m.M.accepted} · ${m.M.signature}</span></div><div><span>${m.M.signDate}</span></div></div>`
        : '';
    const note = m.note && pg.last ? `<p class="p-note">${m.note}</p>` : '';
    return `<div class="p-sheet">${margin(m, pg)}<main class="p-main">${head(m, pg)}${pg.i === 0 ? letter(m) + aging(m) : ''}${html}${totals(m, pg)}${sign}${note}<footer class="p-foot">${pageOf(m, pg)}</footer></main></div>`;
  },
};
