// Letter: a quiet business letter. The address sits in the window of a DIN 5008 (form B) envelope. Black on white, no colour.
// Positions are in mm from the top left of the sheet: address field 45 mm from the top and 20 mm from the left (85 x 45 mm),
// information block at 125 mm, subject at 98.5 mm, fold marks at 105 and 210 mm, hole mark at 148.5 mm.
import {
  grid,
  hasBank,
  isDoc,
  lineOf,
  pageOf,
  plain,
  settled,
} from '../common.mjs';

const KEYS = ['n', 'item', 'qty', 'price', 'net'];
const info = (m, pg) => {
  const b = m.buyer,
    s = m.seller;
  const pairs = [
    ...(isDoc(m) ? [[m.title, m.number]] : []),
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
  ];
  if (m.opt.showRecipient && b.vatIdValue)
    pairs.push([m.t('preview:tax:recipientTaxId'), b.vatIdValue]);
  if (m.opt.showRecipient && m.opt.showBuyerReference && b.buyerRefValue)
    pairs.push([m.t('preview:einvoice:buyerReference'), b.buyerRefValue]);
  const contact = [s.person, s.phone, s.email].filter(Boolean).join('<br>');
  const page = `<p class="l-page">${pageOf(m, pg)}</p>`;
  return `<dl class="l-info">${pairs
    .filter(p => p[1])
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
    .join(
      ''
    )}<div class="l-contact"><dt>${contact ? m.M.contact : ''}${page}</dt><dd>${contact}</dd></div></dl>`;
};

/** The window is 45 mm high: a long address gets a smaller type so that it stays inside. */
const sizeOf = lines => {
  for (let px = 13.4; px > 10; px -= 0.4) {
    const perLine = 300 / (px * 0.56);
    const rows = lines.reduce(
      (n, x) => n + Math.max(1, Math.ceil(plain(x).length / perLine)),
      0
    );
    if (rows * px * 1.4 <= 100) return px;
  }
  return 10;
};

const address = m => {
  const b = m.buyer,
    s = m.seller;
  const ret = [s.company, s.street, s.zipCity].filter(Boolean).join(' · ');
  const lines = m.opt.showRecipient
    ? [
        b.company && `<b>${b.company}</b>`,
        b.company ? b.person : b.person && `<b>${b.person}</b>`,
        ...b.address,
      ].filter(Boolean)
    : [];
  const px = sizeOf(lines.map(x => x.replace(/<\/?b>/g, '')));
  return `<div class="l-addr"><p class="l-ret">${ret}</p><address${px < 13.4 ? ` style="font-size:${px}px"` : ''}>${lines.join('<br>')}</address></div>`;
};

const intro = m => {
  if (m.letter)
    return [m.letter.hello, ...m.letter.paragraphs]
      .filter(Boolean)
      .map(lineOf)
      .join('');
  const T = m.M.letter;
  const d = m.doc;
  const say = (text, vars) => m.fill(text, vars);
  const day = key => m.date(key);
  const due = d.due && `${day(d.due)}${m.termText ? ` (${m.termText})` : ''}`;
  const body = {
    invoice: () =>
      settled(m)
        ? [
            T.invoice,
            m.termText && say(T.termWas, { terms: m.termText }),
            say(T.paid, { date: day(d.payments.at(-1).date) }),
          ]
        : [T.invoice, due ? say(T.pay, { date: due }) : T.payNoDate],
    estimate: () => [
      T.estimate,
      d.due && say(T.valid, { date: day(d.due) }),
      T.accept,
    ],
    creditNote: () => [
      T.credit,
      d.credits && say(T.creditFor, { number: d.credits, date: m.creditedOn }),
    ],
  }[m.kind]();
  const hello =
    m.opt.showRecipient && m.buyer.person
      ? say(T.hello, { name: m.buyer.person })
      : T.helloNoName;
  return `<p>${hello}</p><p>${body.filter(Boolean).join(' ')}</p>`;
};

const sums = (m, pg) => {
  if (!pg.last) return '';
  const rows = m.sums
    .map(
      x =>
        `<tr data-k="${x.k}"><th scope="row">${x.label}${x.note ? `<small>${x.note}</small>` : ''}</th><td>${x.neg ? '−' : ''}${x.value}</td></tr>`
    )
    .join('');
  return `<table class="l-sums"><tbody>${rows}</tbody></table>`;
};

const close = (m, pg) => {
  if (!pg.last) return '';
  const T = m.M;
  const bye = m.letter ? m.letter.bye : m.M.letter.bye;
  const who = m.seller.person;
  const note = m.note ? `<p class="l-note">${m.note}</p>` : '';
  const sign =
    m.kind === 'estimate'
      ? `<div class="l-sign"><span>${m.M.letter.accepted}</span></div>`
      : '';
  return `${note}<p class="l-bye">${bye}</p><p class="l-who">${who}</p>${sign}`;
};

const footer = m => {
  const s = m.seller;
  const col = (...lines) => `<div>${lines.filter(Boolean).join('<br>')}</div>`;
  return `<footer class="l-foot">${col(`<b>${s.company}</b>`, s.street, s.zipCity, s.website)}${col(hasBank(m) && m.M.bankDetails, hasBank(m) && `IBAN ${s.iban}`, hasBank(m) && s.bic && `BIC ${s.bic}`)}${col(s.taxId, s.vatId, s.email, s.phone)}</footer>`;
};

export default {
  caps: { solo: 6, first: 9, mid: 18, last: 13 },
  capsLetter: { solo: 4, first: 8, mid: 17, last: 12 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'l-tbl',
    });
    const first = pg.i === 0;
    const s = m.seller;
    const body = `<div class="l-body${first ? '' : ' l-cont'}">${first ? intro(m) : ''}${
      first && m.buckets
        ? `<table class="l-aging"><thead><tr>${m.buckets.map(b => `<th scope="col">${b.label}</th>`).join('')}</tr></thead><tbody><tr>${m.buckets.map(b => `<td>${b.value}</td>`).join('')}</tr></tbody></table>`
        : ''
    }${html}${sums(m, pg)}${close(m, pg)}</div>`;
    const top = first
      ? `<header class="l-head"><span class="l-logo">${m.logo(true)}</span><b>${s.company}</b></header><div class="l-flow"><div class="l-top">${address(m)}${info(m, pg)}</div><h1 class="l-subject">${m.letter?.subject || `${m.title} ${m.number}`}</h1>${body}</div>`
      : `<header class="l-run">${m.title} ${m.number} · ${pageOf(m, pg)}</header>${body}`;
    return `<div class="l-sheet"><i class="l-fold" style="top:105mm"></i><i class="l-fold l-hole" style="top:148.5mm"></i><i class="l-fold" style="top:210mm"></i>${top}${footer(m)}</div>`;
  },
};
