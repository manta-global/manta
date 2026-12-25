// Sum: the invoice as a sum on paper. Signs stand in their own column, the figures in one column with all decimal marks on one line
// (a mono face, two decimals each). A rule stands under the lines, a double rule above the result. A part payment continues the sum below the total.
import { hasBank, headline, isDoc, pageOf, sums } from '../common.mjs';

const NB = '\u00a0';
const p = v => (v ? `<p>${v}</p>` : '');
/** The figure without its currency sign: the currency stands once in the head of the column. */
const figure = (m, text) =>
  String(text)
    .replace(/\u00a0/g, ' ')
    .replace(m.symbol, '')
    .trim();

const SIGN = {
  subtotal: '=',
  discount: '−',
  tax: '+',
  total: '=',
  paid: '−',
  balance: '=',
};
const RULE = { subtotal: 'one', total: 'two', balance: 'two' };

const row = (sign, name, calc, fig, cls = '') =>
  `<div class="s-r ${cls}"><span class="s-sg">${sign}</span><span class="s-nm">${name}</span><span class="s-cl">${calc}</span><span class="s-fg">${fig}</span></div>`;
const rule = kind => `<div class="s-rule s-${kind}"><i></i></div>`;

/** One line of the sum: the name at the left, what was multiplied in the middle, the figure at the right. */
const lineOf = (m, r) => {
  if (isDoc(m))
    return row(
      '+',
      `<b>${r.name}</b>${r.desc ? `<small>${r.desc}</small>` : ''}`,
      `${r.qty}${NB}×${NB}${figure(m, r.price)}`,
      figure(m, r.net)
    );
  const c = r.cells;
  if (m.kind === 'receipt')
    return row(
      '+',
      `<b>${r.name}</b><small>${m.M.forInvoice} ${r.n}</small>`,
      '',
      figure(m, r.amt)
    );
  return row(
    '+',
    `<b>${r.n}</b><small>${m.cols[1].label} ${c[1]} · ${m.cols[2].label} ${c[2]}</small>`,
    `${m.cols[3].label}: ${c[3]}`,
    figure(m, r.amt)
  );
};

/** The sums below the lines, in the order of the arithmetic. The result is the last row and is the one that is red. */
const tail = m => {
  const by = k => m.sums.find(s => s.k === k);
  const rows = [];
  const add = (s, sign, ruleKind, cls = '') => {
    if (ruleKind) rows.push(rule(ruleKind));
    rows.push(
      row(
        sign,
        `${s.label}${s.note ? `<small>${s.note}</small>` : ''}`,
        '',
        figure(m, s.value),
        cls
      )
    );
  };
  if (m.kind === 'receipt') {
    add(by('total'), '=', 'two', 'res');
    add(by('subtotal'), '', '', 'info');
    add(by('balance'), '', '', 'info');
    return rows.join('');
  }
  if (!isDoc(m)) {
    add(by('total'), '=', 'two', 'res');
    return rows.join('');
  }
  const last = m.sums.at(-1).k;
  for (const s of m.sums)
    add(s, SIGN[s.k], RULE[s.k], s.k === last ? 'res' : '');
  return rows.join('');
};

const head = (m, T) =>
  `<div class="s-r s-head"><span class="s-sg"></span><span class="s-nm">${isDoc(m) ? m.cols.find(c => c.k === 'item').label : m.cols[0].label}</span><span class="s-cl">${isDoc(m) ? T.calc : ''}</span><span class="s-fg">${T.amountIn} ${m.currency}</span></div>`;

const carry = (m, label, value, sign) =>
  row(sign, label, '', figure(m, value), 'carry');

const letter = m =>
  m.letter
    ? `<div class="s-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';
const aging = (m, T) =>
  m.buckets
    ? `<div class="s-aging"><p>${T.openByAge}</p><dl>${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${figure(m, x.value)}</dd></div>`).join('')}</dl></div>`
    : '';

const facts = (m, T) => {
  const s = m.seller,
    b = m.buyer;
  const dl = [
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' && m.termText ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => p(x.text))
    .join('');
  return `<div class="s-facts"><section><h2>${m.M.from}</h2><p><b>${s.company}</b></p>${p(s.person)}${s.address.map(p).join('')}${p(s.email)}${p(s.phone)}${p(s.taxId)}${p(s.vatId)}</section>${m.opt.showRecipient ? `<section><h2>${T.to}</h2><p><b>${b.company || b.person}</b></p>${b.company ? p(b.person) : ''}${b.address.map(p).join('')}${p(b.email)}${p(b.vatId)}${m.opt.showBuyerReference ? p(b.buyerRef) : ''}</section>` : ''}<section><h2>${T.dates}</h2><dl>${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts}</section></div>`;
};

const pay = (m, T) => {
  if (!hasBank(m)) return '';
  const s = m.seller;
  const ref = m.number || m.invoice?.number;
  return `<section class="s-pay"><h2>${m.M.payTo}</h2><p class="s-iban"><b>${s.iban.replace(/ /g, NB)}</b></p>${p([s.bic && `BIC ${s.bic}`, ref && `${m.M.reference}: ${ref}`].filter(Boolean).join(' · '))}</section>`;
};

const sign = m =>
  m.kind === 'estimate'
    ? `<div class="s-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.date}</span></div></div>`
    : '';

/** The two figure columns are as wide as the longest value needs, so the decimal marks stay on one line (mono: about 0.6 em a character). */
const columns = m => {
  const long = list => Math.max(0, ...list.map(x => String(x).length));
  const calc = long(m.rows.map(r => `${r.qty} × ${figure(m, r.price)}`));
  const fig = long([
    ...m.rows.map(r => figure(m, r.net)),
    ...m.sums.map(x => figure(m, x.value)),
  ]);
  const width = Math.max(172, Math.ceil(fig * 10.9) + 2);
  // The result row is set larger (30 px) and shrinks to the column.
  const res = Math.min(30, Math.floor((width - 2) / (fig * 0.57)));
  return `--g:26px minmax(0, 1fr) ${Math.max(150, Math.ceil(calc * 7.3))}px ${width}px;--res:${res}px`;
};

export default {
  caps: { solo: 9, first: 13, mid: 18, last: 14 },
  capsLetter: { solo: 7, first: 11, mid: 16, last: 11 },
  sheet: (m, pg) => {
    const T = m.M;
    const lines = [
      pg.carryIn ? carry(m, m.M.brought, pg.carryIn, '+') : '',
      ...pg.rows.map(r => lineOf(m, r)),
      pg.carryOut ? rule('one') + carry(m, m.M.carried, pg.carryOut, '=') : '',
    ].join('');
    const g = `style="${columns(m)}"`;
    const body = `<div class="s-sum">${head(m, T)}${lines}${pg.last ? tail(m) : ''}</div>`;
    const foot = `<footer class="s-foot"><span>${m.seller.company}</span><span>${pageOf(m, pg)}</span></footer>`;
    const title = `${m.title}${m.number ? `${NB}${m.number}` : ''}`;
    const end = pg.last
      ? `${sign(m)}<div class="s-end">${pay(m, T)}${m.note ? `<section><h2>${T.note}</h2><p>${m.note}</p></section>` : ''}</div>`
      : '';
    if (pg.i > 0)
      return `<div class="s-sheet" ${g}><header class="s-run"><h1>${title}</h1><span>${pageOf(m, pg)}</span></header>${body}${end}${foot}</div>`;
    const h = headline(m);
    const logo = m.opt.showLogo
      ? `<span class="s-logo">${m.logo(true)}</span>`
      : '';
    return `<div class="s-sheet" ${g}><header class="s-top"><h1>${title}</h1>${logo}</header><div class="s-due"><p><span>${h.label}</span><b class="s-amount">${h.amount}</b></p><p><span>${h.byLabel}</span><b class="s-date">${h.by}</b></p></div>${h.sub ? `<p class="s-subline">${h.sub}</p>` : ''}${facts(m, T)}${letter(m)}${body}${pg.last ? aging(m, T) : ''}${end}${foot}</div>`;
  },
};
