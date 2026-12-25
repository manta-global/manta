// Till: a till receipt on a full sheet. A narrow slip of 80 mm runs down the left side with the lines and the sums;
// dotted leaders lead from each item to its price. The client, the terms, the bank and the tax facts stand to the right.
import {
  hasBank,
  headline as firstLook,
  isDoc,
  lineOf,
  pageOf,
} from '../common.mjs';

const lead = (left, right, cls = '') =>
  `<p class="t-q ${cls}"><span>${left}</span><i aria-hidden="true"></i><span>${right}</span></p>`;

/** One entry of the slip: a head line, optional detail lines, and a leader line with the price. */
const entry = (head, details, left, right) =>
  `<li class="t-it"><p class="t-nm">${head}</p>${details.map(d => `<p class="t-dt">${d}</p>`).join('')}${lead(left, right)}</li>`;

const item = (m, r) => {
  const c = r.cells,
    L = m.cols;
  if (isDoc(m)) {
    const head = `<span class="t-n">${r.n}</span> <b>${r.name}</b>`;
    return entry(head, r.desc ? [r.desc] : [], `${r.qty} × ${r.price}`, r.net);
  }
  if (m.kind === 'receipt')
    return entry(
      `<b>${r.name}</b>`,
      [`${L[0].label} ${c[0]}`],
      L[2].label,
      c[2]
    );
  return entry(
    `<b>${c[0]}</b>`,
    [`${L[1].label} ${c[1]}`, `${L[2].label} ${c[2]}`],
    `${L[3].label} ${c[3]}`,
    c[4]
  );
};

const carry = (label, v) => `<li class="t-it t-carry">${lead(label, v)}</li>`;

/** The amount that matters most, as the reader needs it: what to pay, or what is credited, or what was received. */
const headline = m => {
  const last = m.sums.at(-1);
  const total = m.sums.find(s => s.k === 'total');
  if (m.kind === 'receipt') return total;
  if (last.k === 'balance' && last.raw === 0) return total;
  return last;
};

const slip = (m, pg) => {
  const s = m.seller;
  const first = pg.i === 0;
  const head = first
    ? `<header class="t-head">${m.opt.showLogo ? `<span class="t-logo">${m.logo(true)}</span>` : ''}<b>${s.company}</b>${s.address.map(lineOf).join('')}</header>`
    : `<header class="t-head t-run"><b>${[m.title, m.number].filter(Boolean).join(' ')}</b><p>${pageOf(m, pg)}</p></header>`;
  const meta = first
    ? `<dl class="t-meta">${m.number ? `<div><dt>${m.title}</dt><dd>${m.number}</dd></div>` : ''}${m.meta
        .filter(x => !x.text)
        .map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`)
        .join('')}</dl>${m.meta
        .filter(x => x.text)
        .map(x => `<p class="t-credit">${x.text}</p>`)
        .join('')}`
    : '';
  const list = `<ul class="t-list">${pg.carryIn ? carry(m.M.brought, pg.carryIn) : ''}${pg.rows.map(r => item(m, r)).join('')}${pg.carryOut ? carry(m.M.carried, pg.carryOut) : ''}</ul>`;
  const aging =
    first && m.buckets
      ? `<ul class="t-list t-aging">${m.buckets.map(b => `<li class="t-it">${lead(b.label, b.value)}</li>`).join('')}</ul>`
      : '';
  const end = pg.last
    ? `<dl class="t-sums">${m.sums
        .map(x => {
          const inline = x.note && x.note.length <= 12;
          return `<div class="t-s" data-k="${x.k}"><dt>${x.label}${inline ? ` <small>${x.note}</small>` : ''}</dt><i aria-hidden="true"></i><dd>${x.neg ? '−' : ''}${x.value}</dd></div>${x.note && !inline ? `<p class="t-sn">${x.note}</p>` : ''}`;
        })
        .join(
          ''
        )}</dl><p class="t-thanks">${m.M.thanks}</p><p class="t-pg">${pageOf(m, pg)}</p>`
    : `<p class="t-pg">${pageOf(m, pg)}</p>`;
  return `<section class="t-slip${pg.last ? ' t-cut' : ''}" aria-label="${m.title}">${head}${meta}${list}${aging}${end}</section>`;
};

const block = (title, body) =>
  body ? `<section class="t-blk"><h2>${title}</h2>${body}</section>` : '';

const side = (m, pg) => {
  const b = m.buyer,
    s = m.seller,
    M = m.M;
  const h = headline(m);
  const d = m.doc;
  const look = firstLook(m);
  const by =
    m.kind === 'invoice' || m.kind === 'estimate'
      ? `${look.byLabel} ${look.by}`
      : m.kind === 'reminder'
        ? `${M.payBy} ${m.payBy}`
        : m.kind === 'statement'
          ? `${M.asOf} ${m.date(d.issued)}`
          : m.kind === 'receipt'
            ? m.date(m.payment.date)
            : '';
  const number = m.number || m.invoice?.number;
  const top = `<header class="t-top"><h1>${m.title}</h1>${number ? `<p class="t-no">${number}</p>` : ''}</header>`;
  // The note comes after the last row, so a long one never pushes the first page past its edge.
  const note = pg.last && m.note ? `<p class="t-note">${m.note}</p>` : '';
  const who = b.company || b.person;
  if (pg.i > 0)
    return `<div class="t-side">${top}<p class="t-run">${pageOf(m, pg)}</p>${m.opt.showRecipient && who ? `<p class="t-who">${who}</p>` : ''}${note}</div>`;
  const big = `<section class="t-big" aria-label="${h.label}"><p class="t-lab">${h.label}</p><p class="t-amt" style="font-size:${Math.min(27, Math.floor(405 / h.value.length))}px">${h.value}</p><p class="t-by">${by}${m.kind === 'invoice' && look.byLabel === M.payBy && m.termText ? ` · ${m.termText}` : ''}</p></section>`;
  const client = m.opt.showRecipient
    ? block(
        m.t('preview:common:billedTo'),
        `${who ? `<p class="t-strong">${who}</p>` : ''}${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${lineOf(b.email)}`
      )
    : '';
  const terms =
    m.kind === 'invoice'
      ? block(
          m.M.dates,
          `<dl class="t-kv">${m.meta
            .filter(x => !x.text)
            .map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`)
            .join(
              ''
            )}${m.termText ? `<div><dt>${M.terms}</dt><dd>${m.termText}</dd></div>` : ''}</dl>`
        )
      : '';
  const letter = m.letter
    ? `<div class="t-letter">${[m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(lineOf).join('')}</div>`
    : '';
  const bank = hasBank(m)
    ? block(
        M.bankDetails,
        `<p class="t-iban">${s.iban}</p>${lineOf(s.bic)}${m.number || m.invoice ? `<p>${M.reference}: ${m.number || m.invoice.number}</p>` : ''}`
      )
    : '';
  const tax = block(
    M.tax,
    [s.taxId, s.vatId, b.vatId, m.opt.showBuyerReference && b.buyerRef]
      .filter(Boolean)
      .map(lineOf)
      .join('')
  );
  const sign =
    m.kind === 'estimate'
      ? `<section class="t-blk t-sign"><h2>${M.accepted}</h2><p class="t-line"><span>${M.signature}</span></p><p class="t-line"><span>${M.date}</span></p></section>`
      : '';
  const contact = block(
    M.contact,
    `${lineOf(s.person)}${lineOf(s.phone)}${lineOf(s.email)}`
  );
  return `<div class="t-side">${top}${big}${client}${letter}${terms}${bank}${tax}${sign}${contact}${note}</div>`;
};

export default {
  caps: { solo: 9, first: 11, mid: 13, last: 10 },
  capsLetter: { solo: 8, first: 8, mid: 12, last: 6 },
  sheet: (m, pg) => `<div class="t-sheet">${slip(m, pg)}${side(m, pg)}</div>`,
};
