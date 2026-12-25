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
export const logo = (m, flat = false) => m.opt.logo ?? m.mark(flat);
export const metaList = m =>
  m.meta.map(x =>
    x.text
      ? `<p>${x.text}</p>`
      : `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`
  );
