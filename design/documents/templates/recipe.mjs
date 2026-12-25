// Recipe: a large title, a row of facts under it, then the lines as a list of ingredients (quantity first and bold, then the item, then the price)
// in the left two thirds. The amount, the sums and the payment stand in the right third. Black text with dark green rules and headings.
import { grid, headline, isDoc, pageOf, settled } from './common.mjs';

const NB = '\u00a0';
const TEXT = {
  en: {
    bill: {
      invoice: 'Billed to',
      estimate: 'Prepared for',
      creditNote: 'Credit to',
      receipt: 'Received from',
    },
    items: 'Items',
    sums: 'Sums',
    note: 'Note',
    aging: 'Open by age',
  },
  de: {
    bill: {
      invoice: 'Rechnung an',
      estimate: 'Angebot für',
      creditNote: 'Gutschrift an',
      receipt: 'Erhalten von',
    },
    items: 'Positionen',
    sums: 'Summen',
    note: 'Hinweis',
    aging: 'Offen nach Alter',
  },
};
const p = v => (v ? `<p>${v}</p>` : '');
/** Street on one line, city and country on the next. */
const addr = a => [a[0], a.slice(1).join(', ')].filter(Boolean).map(p).join('');

/** The list of ingredients: quantity and unit, then the item, then the unit price and the net amount. */
const list = (m, pg) => {
  const head = `<div class="rc-row rc-head"><span>${m.cols[3].label}</span><span>${m.cols[1].label}</span><span class="num">${m.cols[2].label}</span><span class="num">${m.cols[4].label}</span></div>`;
  const carry = (label, v) =>
    `<div class="rc-row rc-carry"><span></span><span>${label}</span><span></span><span class="num">${v}</span></div>`;
  const rows = pg.rows.map(
    r =>
      `<div class="rc-row"><span class="rc-qty"><b>${r.qty}</b><i>${r.unit}</i></span><span>${r.name}${r.desc ? `<small>${r.desc}</small>` : ''}</span><span class="num">${r.price}</span><span class="num rc-net">${r.net}</span></div>`
  );
  if (pg.carryIn) rows.unshift(carry(m.M.brought, pg.carryIn));
  if (pg.carryOut) rows.push(carry(m.M.carried, pg.carryOut));
  return `<div class="rc-list">${head}${rows.join('')}</div>`;
};

const letter = m =>
  m.letter
    ? `<div class="rc-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';

const factsRow = (m, T) => {
  const b = m.buyer;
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
  const { byLabel: dl, by: dv } = headline(m);
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  const to = m.opt.showRecipient
    ? `<div class="rc-to"><dt>${T.bill[m.kind] ?? m.M.customer}</dt><dd><b>${b.company || b.person}</b>${b.company ? p(b.person) : ''}${addr(b.address)}${refs.map(p).join('')}</dd></div>`
    : '';
  const text = m.meta.find(x => x.text)?.text;
  const cell = ([k, v]) =>
    `<div class="rc-fx"><dt>${k}</dt><dd>${v}</dd></div>`;
  return `<dl class="rc-facts">${to}<div class="rc-fx rc-key"><dt>${dl}</dt><dd>${dv}</dd></div>${pairs.map(cell).join('')}</dl>${text ? `<p class="rc-text">${text}</p>` : ''}`;
};

const side = (m, pg, T) => {
  const s = m.seller;
  const out = [];
  if (pg.first) {
    const { label, amount, sub } = headline(m);
    const size = Math.min(38, Math.floor(206 / (0.64 * [...amount].length)));
    out.push(
      `<section class="rc-amount"><p class="rc-cap">${label}</p><p class="rc-big" style="font-size:${size}px">${amount}</p>${sub ? `<p class="rc-sub">${sub}</p>` : ''}</section>`
    );
  }
  if (pg.first && m.buckets)
    out.push(
      `<section><h2>${T.aging}</h2><dl class="rc-sums">${m.buckets.map(x => `<div class="rc-sum"><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl></section>`
    );
  if (pg.last && m.sums.length > 1) {
    const rows = m.sums
      .map(
        x =>
          `<div class="rc-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
      )
      .join('');
    out.push(
      `<section><h2>${T.sums}</h2><dl class="rc-sums">${rows}</dl></section>`
    );
  }
  const showBank = !/^(estimate|receipt|creditNote)$/.test(m.kind);
  const ref = m.number || m.invoice?.number;
  if (showBank && (pg.first || pg.last))
    out.push(
      `<section><h2>${m.M.payTo}</h2><p class="rc-iban"><b>${s.ibanOnly.replace(/ /g, NB)}</b></p><p>${s.bicOnly}</p>${ref ? `<p>${m.M.reference}${NB}${ref}</p>` : ''}</section>`
    );
  if (pg.first)
    out.push(
      `<section><h2>${m.M.from}</h2><p><b>${s.company}</b></p>${p(s.person)}${addr(s.address)}${p(s.email)}${p(s.phone)}<p class="rc-ids">${[s.taxId, s.vatId].filter(Boolean).join('</p><p>')}</p></section>`
    );
  return out.join('');
};

export default {
  caps: { solo: 10, first: 11, mid: 15, last: 15 },
  capsLetter: { solo: 9, first: 10, mid: 14, last: 14 },
  sheet: (m, pg) => {
    const T = TEXT[m.lang];
    const s = m.seller;
    const logo = m.opt.showLogo
      ? `<span class="rc-logo">${m.opt.logo ?? m.mark(true)}</span>`
      : '';
    const body = isDoc(m)
      ? list(m, pg)
      : `<div class="rc-plain">${grid(m, pg, { cls: 'rc-tbl' }).html}</div>`;
    const sign =
      pg.last && m.kind === 'estimate'
        ? `<div class="rc-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div>`
        : '';
    const note =
      pg.last && m.note
        ? `<p class="rc-note"><b>${T.note}</b> ${m.note}</p>`
        : '';
    const rail = side(m, pg, T);
    const top = `<header class="rc-top"><p>${logo}<b>${s.company}</b></p>${pg.of > 1 ? `<span>${pageOf(m, pg)}</span>` : ''}</header>`;
    if (pg.i === 0)
      return `<div class="rc-sheet">${top}<h1>${m.title}${m.number ? `<small>${m.number}</small>` : ''}</h1>${factsRow(m, T)}<div class="rc-cols${rail ? '' : ' rc-one'}"><main><h2>${isDoc(m) ? T.items : m.title}</h2>${letter(m)}${body}${note}${sign}</main><aside>${rail}</aside></div></div>`;
    return `<div class="rc-sheet">${top}<h1 class="rc-run">${m.title}<small>${m.number}</small></h1><div class="rc-cols${rail ? '' : ' rc-one'}"><main>${body}${note}${sign}</main><aside>${rail}</aside></div></div>`;
  },
};
