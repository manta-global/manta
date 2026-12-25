// Minimal: the template of today, drawn from preview/templates/minimal. Lora for the lines, Montserrat for the rest.
import { mark } from '../../shared/kit.mjs';

const money = (m, cls, label, value, note) =>
  `<tr class="${cls}"><td>${label}${note ? `<br><small>${note}</small>` : ''}</td><td>${value}</td></tr>`;

const header = (m, pg) => {
  const meta = m.meta
    .map(x =>
      x.text ? `<p>${x.text}</p>` : `<p>${m.labelled(x.label, x.value)}</p>`
    )
    .join('');
  const term = m.termNote ? `<p>( ${m.termNote} )</p>` : '';
  const logo = m.opt.showLogo
    ? `<div class="m-logo" style="width:${m.opt.logoSize}%">${m.opt.logo ?? mark()}</div>`
    : '';
  if (pg.i > 0)
    return `<div class="m-head m-run"><div><h4 class="label"># ${m.number}</h4><p>${m.fill(m.M.page, { n: pg.i + 1, of: pg.of })}</p></div></div>`;
  return `<div class="m-head"><div><h1 class="m-title">${m.title}</h1>${m.number ? `<h4 class="label"># ${m.number}</h4>` : ''}${meta}${term}</div>${logo}</div>`;
};

const letter = m =>
  m.letter
    ? `<div class="m-letter">${m.letter.hello ? `<p class="lt">${m.letter.hello}</p>` : ''}${m.letter.paragraphs.map(p => `<p class="lt">${p}</p>`).join('')}${m.letter.bye ? `<p class="lt">${m.letter.bye}<br>${m.letter.who}</p>` : ''}</div>`
    : '';
const aging = m =>
  m.buckets
    ? `<div class="m-aging">${m.buckets.map(b => `<div><h4 class="label">${b.label}</h4><p class="lt">${b.value}</p></div>`).join('')}</div>`
    : '';

const main = (m, pg) => {
  const invoiceLike = /^(invoice|estimate|creditNote)$/.test(m.kind);
  const head = invoiceLike
    ? `<th>${m.t('preview:common:itemDescription')}</th><th>${m.t('preview:common:price')}</th>`
    : m.cols.map(c => `<th>${c.label}</th>`).join('');
  const body = pg.rows.map(
    r =>
      `<tr class="m-item">${invoiceLike ? `<td>${r.lead}</td><td>${r.amt}</td>` : r.cells.map(c => `<td>${c}</td>`).join('')}</tr>`
  );
  if (pg.carryIn)
    body.unshift(
      `<tr class="m-item m-carry"><td>${m.M.brought}</td><td>${pg.carryIn}</td></tr>`
    );
  if (pg.carryOut)
    body.push(
      `<tr class="m-item m-carry"><td>${m.M.carried}</td><td>${pg.carryOut}</td></tr>`
    );
  const sums = new Map(m.sums.map(s => [s.k, s]));
  const order = ['subtotal', 'tax', 'discount', 'total', 'paid', 'balance'];
  const foot = pg.last
    ? order
        .filter(k => sums.has(k))
        .map(k => {
          const s = sums.get(k);
          const cls = {
            subtotal: 'm-subtotal',
            tax: 'm-tax',
            discount: 'm-discount',
            total: 'm-total',
            paid: '',
            balance: 'm-balance',
          }[k];
          return money(
            m,
            cls,
            k === 'tax' ? s.label : s.label,
            s.value,
            s.note && k === 'tax' ? s.note : ''
          );
        })
        .join('')
    : '';
  return `<table class="m-table${invoiceLike ? '' : ' m-other'}"><thead><tr class="m-ih">${head}</tr></thead><tbody class="m-items">${body.join('')}</tbody><tfoot class="m-sum">${foot}</tfoot></table>`;
};

const footer = m => {
  const s = m.seller,
    b = m.buyer;
  const p = v => (v ? `<p>${v}</p>` : '');
  const bank = m.sums && s.bank ? p(s.bank) : '';
  const left = `<div class="m-col"><h4 class="label">${s.company}</h4>${p(s.person)}${s.address.map(p).join('')}${p(s.email)}${p(s.phone)}${bank}${p(s.taxId)}${p(s.vatId)}</div>`;
  const right = m.opt.showRecipient
    ? `<div class="m-col m-right"><h4 class="label">${m.t('preview:common:billedTo')}</h4>${p(b.company)}${p(b.person)}${b.address.map(p).join('')}${p(b.email)}${m.opt.showBuyerReference ? p(b.buyerRef) : ''}${p(b.vatId)}${p(b.phone)}</div>`
    : '';
  return `<div class="m-foot">${left}${right}</div>`;
};

const note = m =>
  m.note
    ? `<div class="m-note"><h4 class="label">${m.t('preview:common:notice')}</h4><p>${m.note}</p></div>`
    : '';

export default {
  caps: { solo: 6, first: 9, mid: 17, last: 12 },
  capsLetter: { solo: 5, first: 8, mid: 15, last: 10 },
  sheet: (m, pg) =>
    `<div class="m-root" style="font-size:${m.opt.fontSize};--accent:${m.opt.accent};--align:${m.opt.align}">${header(m, pg)}<div class="m-main">${pg.i === 0 ? letter(m) + aging(m) : ''}${main(m, pg)}</div>${pg.i === 0 ? footer(m) : `<div class="m-foot"><div class="m-col"></div></div>`}${pg.last ? note(m) : ''}</div>`,
};
