// Pieces that the new templates share. They give plain markup; each template styles it with its own classes.
export const lineOf = v => (v ? `<p>${v}</p>` : '');
export const isDoc = m => /^(invoice|estimate|creditNote)$/.test(m.kind);

/** The table of the document. keys picks and orders the columns (by col key); the rest of the look is CSS. */
export const grid = (m, pg, { keys, cls = 'tbl' } = {}) => {
  const idx = (keys ?? m.cols.map(c => c.k))
    .map(k => m.cols.findIndex(c => c.k === k))
    .filter(i => i >= 0);
  const at = i => `${m.cols[i].num ? 'num ' : ''}k-${m.cols[i].k}`;
  const head = idx
    .map(i => `<th scope="col" class="${at(i)}">${m.cols[i].label}</th>`)
    .join('');
  const body = pg.rows.map(
    r =>
      `<tr>${idx.map(i => `<td class="${at(i)}">${r.cells[i]}</td>`).join('')}</tr>`
  );
  const carry = (label, v) =>
    `<tr class="carry"><td colspan="${idx.length - 1}">${label}</td><td class="num">${v}</td></tr>`;
  if (pg.carryIn) body.unshift(carry(m.M.brought, pg.carryIn));
  if (pg.carryOut) body.push(carry(m.M.carried, pg.carryOut));
  return {
    cols: idx.map(i => m.cols[i]),
    html: `<table class="${cls}"><thead><tr>${head}</tr></thead><tbody>${body.join('')}</tbody></table>`,
  };
};

/** The sums as a list: <div class="sum" data-k="total"><dt>…</dt><dd>…</dd></div>. A discount shows a minus sign. */
export const sums = m =>
  m.sums
    .map(
      s =>
        `<div class="sum" data-k="${s.k}"><dt>${s.label}${s.note ? `<small>${s.note}</small>` : ''}</dt><dd>${s.neg ? '−' : ''}${s.value}</dd></div>`
    )
    .join('');

export const pageOf = (m, pg) => m.fill(m.M.page, { n: pg.i + 1, of: pg.of });
export const metaList = m =>
  m.meta.map(x =>
    x.text
      ? `<p>${x.text}</p>`
      : `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`
  );

/** One of the sums by its key: subtotal, discount, tax, total, paid, balance. */
export const S = (m, k) => m.sums.find(s => s.k === k);
/** An invoice that is paid in full. */
export const settled = m =>
  m.kind === 'invoice' && Boolean(S(m, 'paid')) && m.doc.balance <= 0;
/** The bank details print only on the kinds that ask the client to pay, and only when the seller has a bank account. */
export const hasBank = m =>
  /^(invoice|reminder|statement)$/.test(m.kind) && Boolean(m.seller.iban);
/** The text of an escaped field without its entities, for measuring. */
export const plain = html =>
  String(html)
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&');

/** The reference a payer writes on the transfer. */
export const refOf = m => m.number || m.invoice?.number || '';
export const buyerRefs = m =>
  [m.opt.showBuyerReference && m.buyer.buyerRef, m.buyer.vatId].filter(Boolean);

/**
 * What the document is about, for the first look.
 * state: open | part | paid | estimate | credit | reminder | statement | receipt
 */
export const headline = m => {
  const d = m.doc,
    M = m.M;
  const total = S(m, 'total'),
    paid = S(m, 'paid'),
    balance = S(m, 'balance');
  // Without a due date, an end of the offer or a credited invoice, the issue date takes the place.
  const out = (state, label, amount, byLabel, by, sub = '') => ({
    state,
    label,
    amount,
    ...(by ? { byLabel, by } : { byLabel: M.issued, by: m.date(d.issued) }),
    sub,
  });
  if (m.kind === 'invoice') {
    if (settled(m))
      return out(
        'paid',
        total.label,
        total.value,
        M.paid,
        m.date(d.payments.at(-1).date)
      );
    return out(
      paid ? 'part' : 'open',
      M.amountDue,
      (balance ?? total).value,
      M.payBy,
      m.date(d.due),
      paid ? `${total.label} ${total.value} · ${paid.label} ${paid.value}` : ''
    );
  }
  if (m.kind === 'estimate')
    return out(
      'estimate',
      M.estimateTotal,
      total.value,
      M.validFor,
      m.date(d.due)
    );
  if (m.kind === 'creditNote')
    return out('credit', total.label, total.value, M.forInvoice, d.credits);
  if (m.kind === 'reminder')
    return out(
      'reminder',
      M.openAmount,
      total.value,
      M.payBy,
      m.payBy,
      `${M.daysOver}: ${m.over}`
    );
  if (m.kind === 'statement')
    return out('statement', total.label, total.value, M.asOf, m.date(d.issued));
  return out(
    'receipt',
    M.received,
    total.value,
    M.date,
    m.date(m.payment.date),
    m.payment.method
  );
};
