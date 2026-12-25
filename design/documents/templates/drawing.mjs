// Drawing: an engineering drawing sheet. Trim line, frame with zone letters and numbers, a parts list for the lines,
// and a title block at the bottom right that carries the facts of the document and is repeated on every sheet.
import { grid, hasBank, isDoc, lineOf, pageOf } from './common.mjs';

const KEYS = ['n', 'item', 'qty', 'price', 'net'];
const TEXT = {
  en: {
    notes: 'Notes',
    sheet: 'Sheet',
    client: 'Client',
    supplier: 'Supplier',
  },
  de: {
    notes: 'Hinweise',
    sheet: 'Blatt',
    client: 'Kunde',
    supplier: 'Lieferant',
  },
};
const ZONES = {
  top: ['1', '2', '3', '4'],
  side: ['A', 'B', 'C', 'D', 'E', 'F'],
};
const zone = (cls, list) =>
  `<div class="d-zone ${cls}" aria-hidden="true">${list.map(z => `<span>${z}</span>`).join('')}</div>`;
const frameMarks = `<div class="d-trim" aria-hidden="true"></div>${zone('d-zt', ZONES.top)}${zone('d-zb', ZONES.top)}${zone('d-zl', ZONES.side)}${zone('d-zr', ZONES.side)}<i class="d-cm d-cm-t"></i><i class="d-cm d-cm-b"></i><i class="d-cm d-cm-l"></i><i class="d-cm d-cm-r"></i>`;

const cell = (label, value, cls = '') =>
  `<div class="d-c ${cls}"><span class="d-l">${label}</span><span class="d-v">${value}</span></div>`;

/** The title block: ruled cells, bottom right. */
const titleBlock = (m, pg) => {
  const s = m.seller,
    b = m.buyer;
  const T = TEXT[m.lang];
  const logo =
    m.opt.showLogo !== false
      ? `<span class="d-logo">${m.opt.logo ?? m.mark(true)}</span>`
      : '';
  const company = `<div class="d-c d-party"><span class="d-l">${T.supplier}</span><span class="d-name">${logo}<b>${s.company}</b></span>${s.address.map(lineOf).join('')}${lineOf(s.taxId)}${lineOf(s.vatId)}</div>`;
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId]
    .filter(Boolean)
    .map(lineOf)
    .join('');
  const client = m.opt.showRecipient
    ? `<div class="d-c d-party"><span class="d-l">${m.kind === 'receipt' || m.kind === 'creditNote' ? T.client : m.t('preview:common:billedTo')}</span><b class="d-name">${b.company || b.person}</b>${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${refs}</div>`
    : '<div class="d-c d-party"></div>';
  const no = m.number || '';
  const facts = m.meta
    .filter(x => !x.text)
    .map(x => cell(x.label, x.value))
    .join('');
  const text = m.meta
    .filter(x => x.text)
    .map(
      x => `<div class="d-c d-wide"><span class="d-v">${x.text}</span></div>`
    )
    .join('');
  const terms =
    m.kind === 'invoice' && m.termText ? cell(m.M.terms, m.termText) : '';
  const status =
    m.status === 'paid' && m.kind === 'invoice'
      ? cell(m.M.status, m.M.paid)
      : '';
  const sheet = cell(T.sheet, `${pg.i + 1} / ${pg.of}`);
  const S = k => m.sums.find(x => x.k === k);
  const total = S('total');
  const balance = S('balance');
  const end = !pg.last
    ? [m.M.carried, pg.carryOut]
    : balance && m.kind === 'invoice' && m.balanceRaw !== 0
      ? [balance.label, balance.value]
      : [total.label, total.value];
  return `<div class="d-tb"><div class="d-row2">${company}${client}</div><div class="d-row-no${no ? '' : ' d-solo'}">${cell(m.title, '', 'd-title')}${no ? `<div class="d-c d-num"><span class="d-l">${m.M.number}</span><span class="d-v">${no}</span></div>` : ''}</div><div class="d-facts">${facts}${terms}${status}${sheet}${text}</div><div class="d-c d-total"><span class="d-l">${end[0]}</span><span class="d-v">${end[1]}</span></div></div>`;
};

/** The box to the left of the title block: how to pay, the note, the signature of an estimate. */
const side = (m, pg) => {
  const s = m.seller;
  const parts = [];
  if (pg.last) {
    if (s.ibanOnly && hasBank(m))
      parts.push(
        `<div class="d-pay"><span class="d-l">${m.M.bankDetails}</span><span class="d-iban">${s.ibanOnly}</span><span class="d-bic">${s.bicOnly}</span></div>`
      );
    if (m.kind === 'estimate')
      parts.push(
        `<div class="d-sign"><div><span>${m.M.accepted} · ${m.M.signature}</span></div><div><span>${m.M.signDate}</span></div></div>`
      );
    if (m.note) parts.push(`<p class="d-note">${m.note}</p>`);
  }
  return `<div class="d-side">${parts.join('')}</div>`;
};

const noteList = m => {
  const l = m.letter;
  if (!l) return '';
  const lead = l.hello ? `<p>${l.hello}</p>` : '';
  const tail = l.bye ? `<p>${l.bye} ${l.who}</p>` : '';
  return `<section class="d-notes"><span class="d-l">${l.subject || TEXT[m.lang].notes}</span>${lead}<ol>${l.paragraphs.map(t => `<li>${t}</li>`).join('')}</ol>${tail}</section>`;
};
const aging = m =>
  m.buckets
    ? `<dl class="d-aging">${m.buckets.map(b => `<div class="d-c"><dt class="d-l">${b.label}</dt><dd class="d-v">${b.value}</dd></div>`).join('')}</dl>`
    : '';

/** The parts list: the table of the lines, with the sums as its last rows. */
const parts = (m, pg) => {
  const { cols, html } = grid(
    m,
    { ...pg, carryOut: '' },
    {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'd-tbl',
    }
  );
  const n = cols.length;
  const fill = `<tr class="d-fill">${cols.map(() => '<td></td>').join('')}</tr>`;
  const foot = [];
  if (pg.carryOut)
    foot.push(
      `<tr class="d-carry"><td colspan="${n - 1}">${m.M.carried}</td><td class="num">${pg.carryOut}</td></tr>`
    );
  if (pg.last)
    for (const x of m.sums)
      foot.push(
        `<tr class="d-sum" data-k="${x.k}"><td colspan="${n - 1}"><b>${x.label}</b>${x.note ? ` <small>${x.note}</small>` : ''}</td><td class="num">${x.neg ? '−' : ''}${x.value}</td></tr>`
      );
  return html
    .replace('</tbody>', `${fill}</tbody>`)
    .replace('</table>', `<tfoot>${foot.join('')}</tfoot></table>`);
};

export default {
  caps: { solo: 12, first: 15, mid: 15, last: 10 },
  capsLetter: { solo: 11, first: 13, mid: 14, last: 8 },
  sheet: (m, pg) =>
    `<div class="d-sheet">${frameMarks}<div class="d-in">${pg.i === 0 ? noteList(m) + aging(m) : ''}<div class="d-list">${parts(m, pg)}</div><div class="d-bottom">${side(m, pg)}${titleBlock(m, pg)}</div></div></div>`,
};
