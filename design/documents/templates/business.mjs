// Business: the template of today, drawn from preview/templates/business. Montserrat only, the logo on top, a ruled table.
import { mark } from '../../shared/kit.mjs';

const p = v => (v ? `<p>${v}</p>` : '');

const header = (m, pg) => {
  if (pg.i > 0)
    return `<div class="b-header b-run"><div><h4>#${m.number}</h4><p>${m.fill(m.M.page, { n: pg.i + 1, of: pg.of })}</p></div></div>`;
  const s = m.seller,
    b = m.buyer;
  const company = `<div class="b-company"><h4>${s.company}</h4>${p(s.person)}${s.address.map(p).join('')}${p(s.email)}${p(s.phone)}${p(s.bank)}${p(s.taxId)}${p(s.vatId)}</div>`;
  const to = m.opt.showRecipient
    ? `<div><h4>${m.t('preview:common:billedTo')}</h4>${p(b.company)}${p(b.person)}${b.address.map(p).join('')}${p(b.email)}${m.opt.showBuyerReference ? p(b.buyerRef) : ''}${p(b.vatId)}${p(b.phone)}</div>`
    : '';
  const meta = m.meta
    .map(x =>
      x.text ? `<p>${x.text}</p>` : `<p>${m.labelled(x.label, x.value)}</p>`
    )
    .join('');
  const term = m.termNote ? `<p>( ${m.termNote} )</p>` : '';
  const logo = m.opt.showLogo
    ? `<div class="b-logo" style="max-width:${m.opt.logoSize}%">${m.opt.logo ?? mark()}</div>`
    : '';
  return `${logo}<div class="b-header"><div class="b-left">${company}${to}</div><div class="b-right"><h1 class="b-title">${m.title}</h1>${m.number ? `<h4>#${m.number}</h4>` : ''}${meta}${term}</div></div>`;
};

const letter = m =>
  m.letter
    ? `<div class="b-letter">${m.letter.hello ? `<p class="lt">${m.letter.hello}</p>` : ''}${m.letter.paragraphs.map(x => `<p class="lt">${x}</p>`).join('')}${m.letter.bye ? `<p class="lt">${m.letter.bye}<br>${m.letter.who}</p>` : ''}</div>`
    : '';
const aging = m =>
  m.buckets
    ? `<div class="b-aging">${m.buckets.map(x => `<div><h4>${x.label}</h4><p class="lt">${x.value}</p></div>`).join('')}</div>`
    : '';

const table = (m, pg) => {
  const cols = m.cols;
  const span = cols.length;
  const head = cols
    .map((c, i) => `<th class="${c.w ?? ''}">${c.label}</th>`)
    .join('');
  const body = pg.rows.map(
    r =>
      `<tr>${r.cells.map((c, i) => `<td class="${cols[i].w ?? ''}">${c}</td>`).join('')}</tr>`
  );
  const carry = (label, v) =>
    `<tr class="b-carry"><td colspan="${span - 1}">${label}</td><td>${v}</td></tr>`;
  if (pg.carryIn) body.unshift(carry(m.M.brought, pg.carryIn));
  if (pg.carryOut) body.push(carry(m.M.carried, pg.carryOut));
  const S = new Map(m.sums.map(s => [s.k, s]));
  const lead = Math.max(span - 3, 0);
  const row = (cls, s, note) =>
    `<tr class="${cls}">${lead ? `<td colspan="${lead}"></td>` : ''}<td class="label" colspan="${span - 1 - lead}">${s.label}${note ? `<br><small>${note}</small>` : ''}</td><td>${s.value}</td></tr>`;
  const invoiceLike = /^(invoice|estimate|creditNote)$/.test(m.kind);
  let foot = '';
  if (pg.last) {
    if (invoiceLike) {
      foot += row('', S.get('subtotal'));
      if (S.has('discount')) foot += row('b-discount', S.get('discount'));
      foot += row('b-tax', S.get('tax'), S.get('tax').note);
      foot += `<tr class="b-total"><td colspan="${span - 3}"></td><td class="label"${m.kind === 'creditNote' ? ' colspan="2"' : ''}>${S.get('total').label}</td><td${m.kind === 'creditNote' ? '' : ' colspan="2"'}>${S.get('total').value}</td></tr>`;
      if (S.has('paid'))
        foot += row('', S.get('paid')) + row('b-balance', S.get('balance'));
    } else
      foot += m.sums
        .map(s => row(s.k === 'total' ? 'b-total2' : '', s, s.note))
        .join('');
  }
  return `<table class="b-table${invoiceLike ? '' : ' b-other'}"><thead><tr>${head}</tr></thead><tbody>${body.join('')}</tbody><tfoot>${foot}</tfoot></table>`;
};

const footer = m =>
  m.note
    ? `<div class="b-foot"><h4>${m.t('preview:common:notice')}</h4><p>${m.note}</p></div>`
    : '';

export default {
  caps: { solo: 8, first: 9, mid: 20, last: 16 },
  capsLetter: { solo: 7, first: 9, mid: 20, last: 16 },
  sheet: (m, pg) =>
    `<div class="b-root" style="font-size:${m.opt.fontSize};--accent:${m.opt.accent};--align:${m.opt.align}">${header(m, pg)}<div class="b-content">${pg.i === 0 ? letter(m) + aging(m) : ''}${table(m, pg)}</div>${pg.last ? footer(m) : ''}</div>`,
};
