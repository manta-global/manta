// Panels: a wall of square flat panels with narrow white gaps. The size of a panel follows the weight of its fact:
// the amount (the darkest tint) and the date on top, the parties and the bank below, then the lines, which grow with the number of lines.
import { grid, hasBank, headline, isDoc, pageOf, settled } from '../common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const NB = '\u00a0';
const p = v => (v ? `<p>${v}</p>` : '');

const amountPanel = (m, { label, amount, sub }) => {
  const logo = m.opt.showLogo
    ? `<span class="pn-logo">${m.logo(true)}</span>`
    : '';
  return `<section class="pn pn-amount"><header><h1>${m.title}${m.number ? `${NB}${m.number}` : ''}</h1>${logo}</header><p class="pn-cap">${label}</p><p class="pn-big"${amount.length > 16 ? ` style="font-size:${Math.floor((58 * 16) / amount.length)}px"` : ''}>${amount}</p>${sub ? `<p class="pn-sub">${sub}</p>` : ''}</section>`;
};

const datePanel = (m, pg, { byLabel: label, by: value }) => {
  const skip = {
    invoice: settled(m) ? [] : ['due'],
    estimate: ['due'],
    receipt: ['date'],
    statement: ['date'],
  }[m.kind];
  // Without a due date the headline shows the issue date, so the list does not repeat it.
  const pairs = m.meta
    .filter(
      x =>
        !x.text &&
        !skip?.includes(x.k) &&
        !(x.k === 'created' && label === m.M.issued)
    )
    .map(x => [x.label, x.value]);
  if (m.kind === 'invoice' && m.termText) pairs.push([m.M.terms, m.termText]);
  const texts = m.meta
    .filter(x => x.text)
    .map(x => p(x.text))
    .join('');
  const paging = pg.of > 1 ? `<p class="pn-page">${pageOf(m, pg)}</p>` : '';
  return `<section class="pn pn-date"><p class="pn-cap">${label}</p><p class="pn-due${value.length > 10 ? ' pn-long' : ''}">${value}</p><dl>${pairs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts}${paging}</section>`;
};

const partiesPanel = (m, T) => {
  const s = m.seller,
    b = m.buyer;
  const from = `<div><h2>${m.M.from}</h2><p><b>${s.company}</b></p>${p(s.person)}${s.address.map(p).join('')}${p(s.email)}${p(s.phone)}</div>`;
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  const to = m.opt.showRecipient
    ? `<div><h2>${T.bill[m.kind] ?? m.M.customer}</h2><p><b>${b.company || b.person}</b></p>${b.company ? p(b.person) : ''}${b.address.map(p).join('')}${refs.map(p).join('')}</div>`
    : '';
  return `<section class="pn pn-parties">${from}${to}</section>`;
};

const bankPanel = (m, T) => {
  const s = m.seller;
  const showBank = hasBank(m);
  const ref = m.number || m.invoice?.number;
  const tax = `${p(s.taxId)}${p(s.vatId)}`;
  if (!showBank && !tax) return '';
  if (!showBank)
    return `<section class="pn pn-bank"><h2>${m.M.tax}</h2>${tax}</section>`;
  return `<section class="pn pn-bank"><h2>${m.M.payTo}</h2><p class="pn-iban"><b>${s.iban.replace(/ /g, NB)}</b></p><p>${s.bic}</p>${ref ? `<p>${m.M.reference}${NB}${ref}</p>` : ''}<div class="pn-tax">${tax}</div></section>`;
};

const letter = m =>
  m.letter
    ? `<div class="pn-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';

const buckets = m =>
  m.buckets
    ? `<div class="pn-buckets">${m.buckets.map(x => `<section class="pn pn-date"><p class="pn-cap">${x.label}</p><p class="pn-bk">${x.value}</p></section>`).join('')}</div>`
    : '';

const sumsPanel = (m, pg) => {
  if (!pg.last) return '';
  const rows = m.sums
    .map(
      x =>
        `<div class="pn-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  return `<dl class="pn pn-sums">${rows}</dl>`;
};

const endRow = (m, pg, T) => {
  if (!pg.last) return '';
  const sign =
    m.kind === 'estimate'
      ? `<div class="pn-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.date}</span></div></div>`
      : '';
  const note =
    m.note || sign
      ? `<section class="pn pn-note">${m.note ? `<p>${m.note}</p>` : ''}${sign}</section>`
      : '';
  return `<div class="pn-end${note ? '' : ' pn-alone'}">${note}${sumsPanel(m, pg)}</div>`;
};

export default {
  caps: { solo: 10, first: 12, mid: 18, last: 15 },
  capsLetter: { solo: 9, first: 11, mid: 16, last: 14 },
  sheet: (m, pg) => {
    const T = m.M;
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'pn-tbl',
    });
    if (pg.i > 0) {
      return `<div class="pn-sheet"><section class="pn pn-amount pn-run"><h1>${m.title}${NB}${m.number}</h1><p>${pageOf(m, pg)}</p></section><section class="pn pn-lines">${html}</section>${endRow(m, pg, T)}</div>`;
    }
    const h = headline(m);
    return `<div class="pn-sheet"><div class="pn-top">${amountPanel(m, h)}${datePanel(m, pg, h)}</div><div class="pn-mid">${partiesPanel(m, T)}${bankPanel(m, T)}</div>${buckets(m)}<section class="pn pn-lines">${letter(m)}${html}</section>${endRow(m, pg, T)}</div>`;
  },
};
