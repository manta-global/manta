// Calendar: the month of the due date, drawn as a calendar. The day of issue is ringed, the day to pay is filled.
import {
  grid,
  hasBank,
  headline,
  isDoc,
  lineOf,
  pageOf,
  plain,
} from '../common.mjs';
import { addDays } from '../days.mjs';

const sundayFirst = m => m.lang === 'en' || m.lang === 'ur-PK';
const KEYS = ['item', 'qty', 'price', 'net'];
const S = (m, k) => m.sums.find(s => s.k === k);

/** The days that exist on this document: ring = the day it was made, fill = the day that matters for the reader. */
const marks = m => {
  const d = m.doc,
    M = m.M;
  if (m.kind === 'invoice')
    return [
      { day: d.issued, shape: 'ring', label: M.issued },
      { day: d.due, shape: 'fill', label: m.t('preview:common:due') },
    ];
  if (m.kind === 'estimate')
    return [
      { day: d.issued, shape: 'ring', label: M.issued },
      { day: d.due, shape: 'fill', label: M.validFor },
    ];
  if (m.kind === 'creditNote')
    return [{ day: d.issued, shape: 'ring', label: M.issued }];
  if (m.kind === 'reminder')
    return [
      { day: d.issued, shape: 'ring', label: m.title },
      { day: addDays(d.issued, 7), shape: 'fill', label: M.payBy },
    ];
  if (m.kind === 'statement')
    return [{ day: d.issued, shape: 'ring', label: M.asOf }];
  return [{ day: m.payment.date, shape: 'fill', label: M.received }];
};

const weekdays = m => {
  const fmt = new Intl.DateTimeFormat(m.lang, {
    weekday: 'short',
    timeZone: 'UTC',
  });
  // 2026-12-06 is a Sunday.
  const names = Array.from({ length: 7 }, (_, i) =>
    fmt
      .format(new Date(Date.UTC(2026, 11, 6 + i)))
      .replace(/\.$/, '')
      .slice(0, 2)
  );
  return sundayFirst(m) ? names : [...names.slice(1), names[0]];
};

/** One month as a table. Weeks start on Monday in German and on Sunday in English. */
const month = (m, ym, found) => {
  const [y, mo] = ym.split('-').map(Number);
  const first = new Date(Date.UTC(y, mo - 1, 1));
  const count = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const lead = sundayFirst(m) ? first.getUTCDay() : (first.getUTCDay() + 6) % 7;
  const cells = [
    ...Array(lead).fill(null),
    ...Array.from({ length: count }, (_, i) => i + 1),
  ];
  while (cells.length % 7) cells.push(null);
  const title = new Intl.DateTimeFormat(m.lang, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(first);
  const cell = day => {
    if (!day) return '<td></td>';
    const key = `${ym}-${String(day).padStart(2, '0')}`;
    const hit = found.find(x => x.day === key);
    const shape = hit ? ` class="ca-${hit.shape}"` : '';
    return `<td><span${shape}${hit ? ` title="${hit.label}"` : ''}>${day}</span></td>`;
  };
  const rows = Array.from(
    { length: cells.length / 7 },
    (_, r) =>
      `<tr>${cells
        .slice(r * 7, r * 7 + 7)
        .map(cell)
        .join('')}</tr>`
  );
  return `<table class="ca-month"><caption>${title}</caption><thead><tr>${weekdays(
    m
  )
    .map(w => `<th scope="col">${w}</th>`)
    .join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
};

const calendar = m => {
  const found = marks(m).filter(x => x.day);
  const months = [...new Set(found.map(x => x.day.slice(0, 7)))].sort();
  const key = found
    .map(
      x =>
        `<li><i class="ca-${x.shape}" aria-hidden="true"></i><span>${x.label}</span><b>${m.date(x.day)}</b></li>`
    )
    .join('');
  return `<figure class="ca-cal ca-n${months.length}"><div class="ca-months">${months.map(ym => month(m, ym, found)).join('')}</div><ul class="ca-key">${key}</ul></figure>`;
};

/** The label, the amount and the day that goes with it. */
const lead = m => {
  const d = m.doc,
    M = m.M;
  const total = S(m, 'total'),
    paid = S(m, 'paid'),
    balance = S(m, 'balance');
  const { byLabel, by } = headline(m);
  if (m.kind === 'invoice') {
    const settled = paid && d.balance === 0;
    return settled
      ? [total.label, total.value, [M.paid, m.date(d.payments.at(-1).date)]]
      : [M.amountDue, (balance ?? total).value, [byLabel, by]];
  }
  if (m.kind === 'estimate')
    return [M.estimateTotal, total.value, [byLabel, by]];
  if (m.kind === 'creditNote') return [total.label, total.value, [byLabel, by]];
  if (m.kind === 'reminder')
    return [M.openAmount, total.value, [M.payBy, m.payBy]];
  if (m.kind === 'statement')
    return [total.label, total.value, [M.asOf, m.date(d.issued)]];
  return [M.received, total.value, [M.date, m.date(m.payment.date)]];
};

const top = (m, pg) => {
  const s = m.seller;
  const brand = `<div class="ca-brand">${m.opt.showLogo ? `<span class="ca-logo">${m.logo(true)}</span>` : ''}<b>${s.company}</b></div>`;
  if (pg.i > 0)
    return `<header class="ca-run">${brand}<p>${m.title} ${m.number} · ${pageOf(m, pg)}</p></header>`;
  const [label, amount, [by, day]] = lead(m);
  const terms = m.kind === 'invoice' && m.termText ? ` · ${m.termText}` : '';
  return `<header class="ca-top"><div class="ca-lead">${brand}<h1>${m.title}${m.number ? ` ${m.number}` : ''}</h1><p class="ca-label">${label}</p><p class="ca-amount"${plain(amount).length > 10 ? ` style="font-size:${Math.floor(260 / (0.6 * plain(amount).length))}px"` : ''}>${amount}</p><p class="ca-by">${by} <b>${day}</b>${terms}</p></div>${calendar(m)}</header>`;
};

const parties = m => {
  const b = m.buyer,
    s = m.seller;
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId]
    .filter(Boolean)
    .map(lineOf)
    .join('');
  const from = `${s.person ? `<p class="ca-strong">${s.person}</p>` : ''}${s.address.map(lineOf).join('')}${lineOf(s.taxId)}${lineOf(s.vatId)}`;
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
  const client = m.opt.showRecipient
    ? `<div><h2>${m.t('preview:common:billedTo')}</h2><p class="ca-strong">${b.company || b.person}</p>${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${lineOf(b.email)}${refs}</div>`
    : '';
  return `<section class="ca-parties">${client}${from ? `<div><h2>${m.M.from}</h2>${from}</div>` : ''}<div><h2>${m.M.details}</h2><dl>${m.number ? `<div><dt>${m.title}</dt><dd>${m.number}</dd></div>` : ''}${dates}${terms}</dl></div></section>`;
};

const prose = m =>
  m.letter
    ? `<div class="ca-letter">${[m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(lineOf).join('')}</div>`
    : '';
const aging = m =>
  m.buckets
    ? `<dl class="ca-aging">${m.buckets.map(b => `<div><dt>${b.label}</dt><dd>${b.value}</dd></div>`).join('')}</dl>`
    : '';

const end = (m, pg) => {
  if (!pg.last) return '';
  const s = m.seller;
  const ref = m.number || m.invoice?.number;
  const sum = x =>
    `<div class="ca-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`;
  const pay =
    m.kind === 'estimate'
      ? `<h2>${m.M.accepted}</h2><div class="ca-sign"><span>${m.M.signature}</span></div><div class="ca-sign ca-short"><span>${m.M.date}</span></div>`
      : hasBank(m)
        ? `<h2>${m.M.bankDetails}</h2><p class="ca-iban">IBAN <b>${s.iban}</b></p>${s.bic || ref ? `<p>${[s.bic && `BIC ${s.bic}`, ref && `${m.M.reference} ${ref}`].filter(Boolean).join(' · ')}</p>` : ''}`
        : '';
  return `<section class="ca-end"><div class="ca-pay">${pay}${m.note ? `<p class="ca-note">${m.note}</p>` : ''}</div><dl class="ca-sums">${m.sums.map(sum).join('')}</dl></section>`;
};

export default {
  caps: { solo: 8, first: 10, mid: 18, last: 12 },
  capsLetter: { solo: 7, first: 8, mid: 17, last: 10 },
  sheet: (m, pg) => {
    const first = pg.i === 0;
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'ca-tbl',
    });
    return `<div class="ca-sheet${m.rows.length <= 5 ? ' ca-few' : ''}">${top(m, pg)}${first ? parties(m) + prose(m) + aging(m) : ''}${html}${end(m, pg)}</div>`;
  },
};
