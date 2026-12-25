// Grid: a Swiss poster. Four columns; labels hang in the first one, facts and lines start on the second.
// Two sizes only (small and very large), black ink, and one red rule above the amount to pay.
import { grid, hasBank, isDoc, pageOf, plain } from '../common.mjs';

const KEYS = ['n', 'item', 'qty', 'price', 'net'];
const NB = '\u00a0';
// A short line keeps together (a phone number, an e-mail address); a long one wraps.
const p = v =>
  v ? `<p${plain(v).length < 28 ? ' class="nb"' : ''}>${v}</p>` : '';
const row = (label, body, cls = '') =>
  `<section class="g-row ${cls}"><h2>${label}</h2><div class="g-c">${body}</div></section>`;
const cell = (...lines) =>
  `<div>${lines.filter(Boolean).map(p).join('')}</div>`;

const parties = m => {
  const s = m.seller,
    b = m.buyer;
  const from = row(
    m.M.from,
    `${cell(`<b>${s.company}</b>`, s.person, ...s.address)}${cell(s.email, s.phone, s.website)}${cell(s.taxId, s.vatId)}`
  );
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId];
  const to = m.opt.showRecipient
    ? row(
        m.t('preview:common:billedTo'),
        `${cell(`<b>${b.company || b.person}</b>`, b.company && b.person, ...b.address)}${cell(b.email, b.phone)}${cell(...refs)}`
      )
    : '';
  return from + to;
};

const dates = m => {
  const one = (k, v, sub = '') =>
    `<div><p class="g-k">${k}</p><p><b>${v}</b></p>${sub ? p(sub) : ''}</div>`;
  const items = m.meta
    .filter(x => !x.text)
    .map((x, i, all) =>
      one(
        x.label,
        x.value,
        m.kind === 'invoice' && x.k === 'due' && i === all.length - 1
          ? m.termText
          : ''
      )
    );
  const num = m.number || '';
  const text = m.meta.filter(x => x.text).map(x => `<p>${x.text}</p>`);
  return row(
    m.title,
    `${num ? one(m.M.number, num) : ''}${items.join('')}${text.length ? `<div>${text.join('')}</div>` : ''}`
  );
};

const letter = m =>
  m.letter
    ? row(
        m.M.message,
        `<div class="g-wide g-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
      )
    : '';

const aging = m =>
  m.buckets
    ? row(
        m.M.open,
        `<dl class="g-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
      )
    : '';

const line = x =>
  `<div class="g-sum" data-k="${x.k}"><dt>${x.label}</dt><dd class="g-n">${x.note ?? ''}</dd><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`;

/** The sums. The amount to pay stands large under the red rule; the other sums stay small around it. */
const sums = (m, pg) => {
  if (!pg.last) return '';
  const owes = m.kind === 'invoice' && m.doc.balance > 0;
  const big =
    m.sums.find(x => x.k === (owes ? 'balance' : 'total')) ?? m.sums.at(-1);
  const at = m.sums.indexOf(big);
  const before = m.sums.slice(0, at).map(line).join('');
  const after = m.sums
    .slice(at + 1)
    .map(line)
    .join('');
  return `<dl class="g-sums">${before}<div class="g-due" data-k="${big.k}"><dt>${big.label}</dt><dd>${big.note ?? ''}</dd><dd class="g-amount"${big.value.length > 18 ? ` style="font-size:${Math.floor((54 * 18) / big.value.length)}px"` : ''}>${big.value}</dd></div>${after}</dl>`;
};

const pay = (m, pg) => {
  if (!pg.last || !hasBank(m)) return '';
  const s = m.seller;
  const ref = m.number || m.invoice?.number;
  return row(
    m.M.bankDetails,
    `<div class="g-wide"><p class="g-iban">${s.iban.replace(/ /g, NB)}</p>${p([s.bic, ref && `${m.M.reference} ${ref}`].filter(Boolean).join(' · '))}</div>`,
    'g-bank'
  );
};

const close = (m, pg) => {
  if (!pg.last) return '';
  const T = m.M;
  const sign =
    m.kind === 'estimate'
      ? row(
          m.M.accepted,
          `<div class="g-sign g-wide"><i></i><span>${m.M.signature}</span></div><div class="g-sign"><i></i><span>${m.M.date}</span></div>`,
          'g-signrow'
        )
      : '';
  return `${sign}${m.note ? row(T.note, `<div class="g-wide">${p(m.note)}</div>`) : ''}`;
};

export default {
  caps: { solo: 7, first: 12, mid: 18, last: 11 },
  capsLetter: { solo: 6, first: 10, mid: 17, last: 9 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'g-tbl',
    });
    const first = pg.i === 0;
    const s = m.seller;
    const logo = `<span class="g-logo">${m.logo(true)}</span>`;
    const head = first
      ? `<header class="g-head">${m.opt.showLogo ? logo : '<span></span>'}<h1>${m.title}</h1></header>`
      : `<header class="g-run"><b>${s.company}</b><p>${m.title} ${m.number} · ${pageOf(m, pg)}</p></header>`;
    const body = first ? parties(m) + dates(m) + letter(m) + aging(m) : '';
    return `<div class="g-sheet">${head}${body}<div class="g-lines">${html}</div>${sums(m, pg)}${pay(m, pg)}${close(m, pg)}<footer class="g-foot"><span>${s.company}</span><span>${pageOf(m, pg)}</span></footer></div>`;
  },
};
