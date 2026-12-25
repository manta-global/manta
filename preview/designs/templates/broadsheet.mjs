// Broadsheet: the front page of a newspaper. The company is the masthead, the amount to pay is the headline.
import { settled, grid, hasBank, isDoc, lineOf, pageOf } from '../common.mjs';

const S = (m, k) => m.sums.find(s => s.k === k);

/** The headline and the line under it, in plain words with the amount and the date. */
const story = m => {
  const T = m.M.broadsheet;
  const d = m.doc;
  const total = S(m, 'total');
  const client = m.opt.showRecipient ? m.buyer.company || m.buyer.person : '';
  /** The headline with the date, or the short one when the document has no such date. */
  const head = (key, amount, day) =>
    m.fill(T[day ? key : `${key}NoDate`], { amount, date: m.date(day) });
  // Without a recipient or a number, the sentence keeps only what is left.
  const deck = client
    ? m
        .fill(T.deck, { title: m.title, number: m.number, client })
        .replace(/ {2,}/g, ' ')
    : `${m.title} ${m.number}`.trim();
  if (m.kind === 'invoice') {
    const balance = S(m, 'balance');
    if (settled(m))
      return {
        head: m.fill(T.paidOn, {
          amount: total.value,
          date: m.date(d.payments.at(-1).date),
        }),
        deck,
      };
    return {
      head: balance
        ? head('stillToPay', balance.value, d.due)
        : head('toPay', total.value, d.due),
      deck,
    };
  }
  if (m.kind === 'estimate')
    return { head: head('estimate', total.value, d.due), deck };
  if (m.kind === 'creditNote')
    return {
      head: m.fill(T.credit, { amount: total.value }),
      deck: `${m.fill(T.deckCredit, { number: m.number, date: m.date(d.issued) }).replace(' ,', ',')} ${m.meta.find(x => x.text)?.text ?? ''}`,
    };
  if (m.kind === 'reminder')
    return {
      head: m.fill(T.reminder, { amount: total.value, date: m.payBy }),
      deck: m.fill(T.deckReminder, {
        number: m.invoice.number,
        date: m.date(m.invoice.due),
        days: m.over,
      }),
    };
  if (m.kind === 'statement')
    return {
      head: m.t('document:broadsheet:statement', {
        amount: total.value,
        count: m.rows.length,
      }),
      deck: m.fill(T.deckStatement, { client, date: m.date(d.issued) }),
    };
  return {
    head: m.fill(T.receipt, {
      amount: total.value,
      date: m.date(m.payment.date),
    }),
    deck: m.fill(T.deckReceipt, {
      number: m.invoice.number,
      method: m.payment.method,
    }),
  };
};

const mast = (m, pg) => {
  const s = m.seller;
  const ear =
    m.opt.showLogo && pg.i === 0
      ? `<div class="bs-ear bs-logo">${m.logo(true)}</div>`
      : '<div class="bs-ear"></div>';
  const right =
    pg.i === 0
      ? `<div class="bs-ear bs-right"><p>${s.website}</p><p>${s.phone}</p></div>`
      : '<div class="bs-ear"></div>';
  const len = [...m.seller.company.replace(/&amp;/g, '&')].length;
  return `<header class="bs-mast${pg.i > 0 ? ' bs-small' : ''}">${ear}<h2 class="bs-name" style="--n:${Math.max(len, 8)}">${s.company}</h2>${right}</header>`;
};

const dateline = (m, pg) => {
  const issued = m.doc.issued ? m.date(m.doc.issued) : '';
  return `<p class="bs-dateline"><span>${m.title}${m.number ? ` ${m.number}` : ''}</span><span>${issued}</span><span>${pg.of > 1 ? pageOf(m, pg) : `${m.seller.address.at(-2) ?? ''}`}</span></p>`;
};

const facts = m => {
  const T = m.M,
    b = m.buyer,
    s = m.seller;
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId]
    .filter(Boolean)
    .map(lineOf)
    .join('');
  const client = m.opt.showRecipient
    ? `<div class="bs-col"><h3>${m.t('preview:common:billedTo')}</h3><p class="bs-strong">${b.company || b.person}</p>${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${lineOf(b.email)}${refs}</div>`
    : '';
  const dates = m.meta
    .map(x =>
      x.text
        ? `<p>${x.text}</p>`
        : `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`
    )
    .join('');
  const terms =
    m.kind === 'invoice' && m.termText
      ? `<div><dt>${m.M.terms}</dt><dd>${m.termText}</dd></div>`
      : '';
  return `<section class="bs-facts">${client}<div class="bs-col"><h3>${T.dates}</h3><dl>${dates}${terms}<div><dt>${m.M.currency}</dt><dd>${m.currency}</dd></div></dl></div><div class="bs-col"><h3>${T.from}</h3>${s.person ? `<p class="bs-strong">${s.person}</p>` : ''}${s.address.map(lineOf).join('')}${lineOf(s.email)}${lineOf(s.taxId)}${lineOf(s.vatId)}</div></section>`;
};

const items = (m, pg) => {
  const carry = (label, v) =>
    `<p class="bs-carry"><span>${label}</span><b>${v}</b></p>`;
  const li = r =>
    `<li><span class="bs-n">${r.n}</span><span class="bs-nm">${r.name}</span><span class="bs-net">${r.net}</span><span class="bs-ds">${r.desc}</span><span class="bs-calc">${r.qty} × ${r.price}</span></li>`;
  return `<section class="bs-items" aria-label="${m.M.items}">${pg.carryIn ? carry(m.M.brought, pg.carryIn) : ''}<ol>${pg.rows.map(li).join('')}</ol>${pg.carryOut ? carry(m.M.carried, pg.carryOut) : ''}</section>`;
};

const keep = text =>
  text.replace(/\b[A-Z]{2,4}-\d+\b/g, id => `<span class="bs-nb">${id}</span>`);
const prose = m => {
  if (!m.letter) return '';
  const [first, ...rest] = m.letter.paragraphs;
  const bye = m.letter.bye ? `${m.letter.bye} ${m.letter.who}` : '';
  const paras = [
    `<i>${m.letter.hello}</i> ${first}`,
    ...rest.slice(0, -1),
    `${rest.at(-1) ?? ''} ${bye}`,
  ].filter(p => p.trim());
  return `<div class="bs-prose${paras.length < 2 ? ' bs-one' : ''}">${paras.map(p => lineOf(keep(p))).join('')}</div>`;
};
const aging = m =>
  m.buckets
    ? `<dl class="bs-aging">${m.buckets.map(b => `<div><dt>${b.label}</dt><dd>${b.value}</dd></div>`).join('')}</dl>`
    : '';

const end = (m, pg) => {
  if (!pg.last) return '';
  const T = m.M,
    s = m.seller;
  const sum = x =>
    `<div class="bs-sum${x.k === 'total' ? ' bs-total' : ''}" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`;
  const ref = m.number || m.invoice?.number;
  const pay =
    m.kind === 'estimate'
      ? `<h3>${m.M.accepted}</h3><div class="bs-sign"><span>${m.M.signature}</span></div><div class="bs-sign bs-short"><span>${m.M.date}</span></div>`
      : !hasBank(m)
        ? ''
        : `<h3>${m.M.payTo}</h3><p class="bs-strong">${s.company}</p><p>IBAN <span class="bs-iban">${s.iban}</span></p>${lineOf(s.bic && `BIC ${s.bic}`)}${ref ? `<p>${m.M.reference}: ${ref}</p>` : ''}`;
  return `<section class="bs-end"><div class="bs-col bs-pay">${pay}${m.note ? `<p class="bs-note">${m.note}</p>` : ''}</div><div class="bs-col"><h3>${T.sums}</h3><dl class="bs-sums">${m.sums.map(sum).join('')}</dl></div></section>`;
};

export default {
  caps: { solo: 12, first: 14, mid: 24, last: 10 },
  capsLetter: { solo: 11, first: 12, mid: 21, last: 8 },
  sheet: (m, pg) => {
    const first = pg.i === 0;
    const { head, deck } = story(m);
    const table = isDoc(m)
      ? items(m, pg)
      : `<section class="bs-items bs-flat">${grid(m, pg, { cls: 'bs-tbl' }).html}</section>`;
    const lead = first
      ? `<section class="bs-lead"><h1${head.length > 32 ? ' class="bs-long"' : ''}>${head}</h1><p class="bs-deck">${deck}</p></section>${facts(m)}${prose(m)}${aging(m)}`
      : isDoc(m) && pg.last && pg.i > 0
        ? `<section class="bs-lead bs-cont"><h1>${head}</h1><p class="bs-deck">${m.title} ${m.number} · ${m.M.continued}</p></section>`
        : '';
    return `<div class="bs-sheet${m.rows.length <= 6 ? ' bs-few' : ''}${pg.i > 0 ? ' bs-run' : ''}">${mast(m, pg)}${dateline(m, pg)}${lead}${table}${end(m, pg)}</div>`;
  },
};
