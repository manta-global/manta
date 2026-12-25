// Large print: one column from top to bottom, body text 17px, thick black rules between the parts, black ink only.
// The long sample must fit on two sheets, so each line of the table stays on one row where it can: name and description run on.
import { grid, hasBank, headline, isDoc, pageOf, plain } from '../common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const NB = '\u00a0';
const p = v => (v ? `<p>${v}</p>` : '');

const parties = m => {
  const T = m.M,
    s = m.seller,
    b = m.buyer;
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  const logo = m.opt.showLogo
    ? `<span class="l-logo">${m.logo(true)}</span>`
    : '';
  const from = `<section><h2>${T.from}</h2><p class="l-name">${logo}${s.company}</p>${p(s.person)}${s.address.map(p).join('')}${p(s.email)}${p(s.taxId)}${p(s.vatId)}</section>`;
  const to = m.opt.showRecipient
    ? `<section><h2>${/^(statement|receipt)$/.test(m.kind) ? m.M.customer : T.billedTo}</h2><p class="l-name">${b.company || b.person}</p>${b.company ? p(b.person) : ''}${b.address.map(p).join('')}${p(b.email)}${refs.map(p).join('')}</section>`
    : '<section></section>';
  return `<div class="l-parties">${from}${to}</div>`;
};

const letter = m =>
  m.letter
    ? `<div class="l-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';

const aging = m =>
  m.buckets
    ? `<dl class="l-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const end = (m, pg) => {
  if (!pg.last) return '';
  const T = m.M,
    s = m.seller;
  const rows = m.sums
    .map(
      x =>
        `<div class="l-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  const pays =
    hasBank(m) &&
    !(m.kind === 'invoice' && m.doc.payments?.length && m.doc.balance <= 0);
  const ref = m.number || m.invoice?.number;
  const bank = pays
    ? `<section class="l-bank"><h2>${m.M.payTo}</h2><p class="l-iban">${s.iban.replace(/ /g, NB)}</p>${s.bic || ref ? `<p>${[s.bic && `BIC${NB}${s.bic}`, ref && `${m.M.reference}${NB}${ref}`].filter(Boolean).join(' · ')}</p>` : ''}</section>`
    : '';
  const sign =
    m.kind === 'estimate'
      ? `<div class="l-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.date}</span></div></div>`
      : '';
  return `<dl class="l-sums">${rows}</dl>${bank}${m.note ? `<p class="l-note">${m.note}</p>` : ''}${sign}`;
};

export default {
  caps: { solo: 6, first: 11, mid: 17, last: 11 },
  capsLetter: { solo: 4, first: 9, mid: 15, last: 9 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'l-tbl',
    });
    const first = pg.i === 0;
    let head;
    if (first) {
      const { label, amount, byLabel: rl, by: rv, sub } = headline(m);
      const dl = [
        ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
        ...(m.kind === 'invoice' && m.termText
          ? [[m.M.terms, m.termText]]
          : []),
      ];
      const texts = m.meta
        .filter(x => x.text)
        .map(x => p(x.text))
        .join('');
      head = `<header class="l-top"><h1>${m.title}${m.number ? `<span>${NB}${m.number}</span>` : ''}</h1></header>
<section class="l-pay"><div><p class="l-lab">${label}</p><p class="l-amount" style="font-size:${amount.length > 11 ? 42 : 50}px">${amount}</p>${sub ? `<p class="l-sub">${sub}</p>` : ''}</div><div class="l-by"><p class="l-lab">${rl}</p><p class="l-date"${plain(rv).length > 14 ? ' style="font-size:22px;line-height:30px"' : ''}>${rv}</p></div></section>
${parties(m)}${m.kind === 'statement' ? '' : `<dl class="l-meta">${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`}${texts ? `<div class="l-texts">${texts}</div>` : ''}${letter(m)}${aging(m)}`;
    } else {
      head = `<header class="l-run"><h1>${m.title}${NB}${m.number}</h1><p>${pageOf(m, pg)}</p></header>`;
    }
    return `<div class="l-sheet">${head}<div class="l-lines">${html}</div>${end(m, pg)}</div>`;
  },
};
