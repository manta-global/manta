// Checklist: an empty square in front of each line and a large quantity, so the client can tick what arrived.
// The squares are never ticked. Parties, dates and the bank stand in a narrow column, the list and the amount in the wide one.
import { grid, headline, isDoc, pageOf } from './common.mjs';

const KEYS = ['qty', 'item', 'price', 'net'];
const NB = '\u00a0';
const TEXT = {
  en: {
    client: 'Billed to',
    seller: 'From',
    hint: 'Tick each line when it has arrived.',
    hintEstimate: 'Tick the lines you accept.',
    hintCredit: 'Tick each line you have checked.',
    checked: 'Checked by',
    date: 'Date',
  },
  de: {
    client: 'Rechnung an',
    seller: 'Von',
    hint: 'Haken Sie jede Zeile ab, sobald sie angekommen ist.',
    hintEstimate: 'Haken Sie die Zeilen ab, die Sie annehmen.',
    hintCredit: 'Haken Sie jede geprüfte Zeile ab.',
    checked: 'Geprüft von',
    date: 'Datum',
  },
};
const p = v => (v ? `<p>${v}</p>` : '');

const side = m => {
  const T = TEXT[m.lang],
    s = m.seller,
    b = m.buyer;
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  const logo = m.opt.showLogo
    ? `<span class="k-logo">${m.opt.logo ?? m.mark(true)}</span>`
    : '';
  const dl = [
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => p(x.text))
    .join('');
  const pays =
    !/^(estimate|receipt|creditNote)$/.test(m.kind) &&
    !(m.kind === 'invoice' && m.doc.payments?.length && m.doc.balance === 0);
  const ref = m.number || m.invoice?.number;
  const bank = pays
    ? `<section><h2>${m.M.payTo}</h2><p class="k-iban">${s.ibanOnly.replace(/ /g, NB)}</p><p>BIC${NB}${s.bicOnly}</p>${ref ? `<p>${m.M.reference}${NB}${ref}</p>` : ''}</section>`
    : '';
  return `<aside class="k-side"><section><h2>${T.seller}</h2><p class="k-name">${logo}${s.company}</p>${p(s.person)}${s.address.map(p).join('')}${p(s.email)}${p(s.taxId)}${p(s.vatId)}</section>${
    m.opt.showRecipient
      ? `<section><h2>${/^(statement|receipt)$/.test(m.kind) ? m.M.customer : T.client}</h2><p class="k-name">${b.company || b.person}</p>${b.company ? p(b.person) : ''}${b.address.map(p).join('')}${p(b.email)}${refs.map(p).join('')}</section>`
      : ''
  }<section><dl>${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts}</section>${bank}</aside>`;
};

const letter = m =>
  m.letter
    ? `<div class="k-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';

const aging = m =>
  m.buckets
    ? `<dl class="k-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const end = (m, pg) => {
  if (!pg.last) return '';
  const T = TEXT[m.lang];
  const rows = m.sums
    .map(
      x =>
        `<div class="k-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  const line = (a, b) =>
    `<div class="k-check"><div><i></i><span>${a}</span></div><div><i></i><span>${b}</span></div></div>`;
  const check =
    m.kind === 'estimate'
      ? line(`${m.M.accepted} · ${m.M.signature}`, m.M.signDate)
      : m.kind === 'invoice' || m.kind === 'creditNote'
        ? line(T.checked, T.date)
        : '';
  return `<dl class="k-sums">${rows}</dl>${m.note ? `<p class="k-note">${m.note}</p>` : ''}${check}`;
};

export default {
  caps: { solo: 9, first: 12, mid: 15, last: 12 },
  capsLetter: { solo: 7, first: 10, mid: 13, last: 10 },
  sheet: (m, pg) => {
    const T = TEXT[m.lang];
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'k-tbl',
    });
    const first = pg.i === 0;
    const hint =
      m.kind === 'invoice'
        ? T.hint
        : m.kind === 'estimate'
          ? T.hintEstimate
          : m.kind === 'creditNote'
            ? T.hintCredit
            : '';
    if (!first)
      return `<div class="k-sheet"><header class="k-run"><h1>${m.title}${NB}${m.number}</h1><p>${pageOf(m, pg)}</p></header><div class="k-lines">${html}</div>${end(m, pg)}</div>`;
    const { label, amount, byLabel: rl, by: rv, sub } = headline(m);
    return `<div class="k-sheet"><header class="k-top"><h1>${m.title}${m.number ? `<span>${NB}${m.number}</span>` : ''}</h1>${hint ? `<p>${hint}</p>` : ''}</header>
<div class="k-body">${side(m)}<main class="k-main"><section class="k-band"><div><p class="k-lab">${label}</p><p class="k-amount" style="font-size:${amount.length > 11 ? 27 : 32}px">${amount}</p>${sub ? `<p class="k-sub">${sub}</p>` : ''}</div><div class="k-by"><p class="k-lab">${rl}</p><p class="k-date">${rv}</p></div></section>${letter(m)}${aging(m)}<div class="k-lines">${html}</div>${end(m, pg)}</main></div></div>`;
  },
};
