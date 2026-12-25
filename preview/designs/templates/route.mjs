// Route: a line on a transit map. The stops are the steps of the invoice, from issued to paid.
import { hasBank, headline, isDoc, lineOf, pageOf, plain } from '../common.mjs';

const S = (m, k) => m.sums.find(s => s.k === k);
/** One stop: type decides the mark on the line (origin, big, item, tick, inter, end, plain). */
const stop = (type, html) =>
  `<li class="rt-${type}"><i class="rt-dot"></i><div class="rt-c">${html}</div></li>`;
/** A long amount takes a smaller size, so that it keeps to one line. */
const fit = (value, px, max = 11) => {
  const n = plain(value).length;
  return n > max
    ? ` style="font-size:${Math.max(16, Math.floor((px * max) / n))}px"`
    : '';
};
const row = (left, right, cls = '') =>
  `<div class="rt-row ${cls}"><div>${left}</div><div class="rt-val">${right}</div></div>`;

const origin = (m, pg) => {
  const s = m.seller;
  const dot = m.opt.showLogo
    ? `<i class="rt-dot rt-logo">${m.logo(true)}</i>`
    : '<i class="rt-dot"></i>';
  if (pg.i > 0)
    return `<li class="rt-origin rt-run">${dot}<div class="rt-c"><p class="rt-runhead"><b>${s.company}</b><span>${m.title} ${m.number}</span><span>${pageOf(m, pg)}</span></p></div></li>`;
  const who = m.buyer.company || m.buyer.person;
  return `<li class="rt-origin">${dot}<div class="rt-c rt-head"><div><p class="rt-sign">${m.number ? `<span class="rt-no">${m.number}</span>` : ''}${m.title}</p><p class="rt-route">${m.opt.showRecipient ? `${s.company} → ${who}` : s.company}</p></div><div class="rt-answer">${answer(m)}</div></div></li>`;
};

/** How much and by when, at the top, for the reader who looks for 3 seconds. */
const answer = m => {
  const d = m.doc,
    M = m.M;
  const total = S(m, 'total'),
    paid = S(m, 'paid'),
    balance = S(m, 'balance');
  const two = (a, b, c) =>
    `<p class="rt-big"${fit(a, 34)}>${a}</p><p>${b} <b>${c}</b></p>`;
  const { byLabel, by } = headline(m);
  if (m.kind === 'invoice') {
    if (paid && d.balance === 0)
      return two(total.value, M.paid, m.date(d.payments.at(-1).date));
    return two((balance ?? total).value, byLabel, by);
  }
  if (m.kind === 'estimate') return two(total.value, byLabel, by);
  if (m.kind === 'creditNote') return two(total.value, byLabel, by);
  if (m.kind === 'reminder') return two(total.value, M.payBy, m.payBy);
  if (m.kind === 'statement') return two(total.value, M.asOf, m.date(d.issued));
  return two(total.value, M.date, m.date(m.payment.date));
};

const party = (title, html, date) =>
  `<div class="rt-two"><div><h2>${title}</h2>${html}</div>${date ? `<p class="rt-date">${date}</p>` : ''}</div>`;

const parties = (m, pg) => {
  const s = m.seller,
    b = m.buyer;
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId]
    .filter(Boolean)
    .map(lineOf)
    .join('');
  const out = [];
  const issued = m.date(m.kind === 'receipt' ? m.payment.date : m.doc.issued);
  const from = `<p class="rt-strong">${s.person}</p>${s.address.map(lineOf).join('')}${lineOf(s.taxId)}${lineOf(s.vatId)}`;
  out.push(
    stop(
      'major',
      `<div class="rt-two"><div><h2>${m.kind === 'receipt' ? m.M.date : m.M.issued}</h2><p class="rt-date rt-final">${issued}</p></div><div class="rt-seller">${from}</div></div>`
    )
  );
  if (m.opt.showRecipient)
    out.push(
      stop(
        'major',
        party(
          m.t('preview:common:billedTo'),
          `<p class="rt-strong">${b.company || b.person}</p>${b.company ? lineOf(b.person) : ''}${b.address.map(lineOf).join('')}${lineOf(b.email)}${refs}`
        )
      )
    );
  return out;
};

const itemRows = (m, pg) => {
  const T = m.M;
  const out = [];
  if (isDoc(m)) {
    const [, , price, qty, net] = m.cols;
    out.push(
      `<li class="rt-labels"><i class="rt-dot"></i><div class="rt-c"><div class="rt-cols"><span>${m.cols[1].label}</span><span class="rt-q">${qty.label} × ${price.label}</span><span class="rt-n">${net.label}</span></div></div></li>`
    );
    if (pg.carryIn)
      out.push(stop('tick', row(m.M.brought, pg.carryIn, 'rt-carry')));
    for (const r of pg.rows)
      out.push(
        stop(
          'item',
          `<div class="rt-cols"><span><b>${r.name}</b>${r.desc ? ` <span class="rt-ds">${r.desc}</span>` : ''}</span><span class="rt-q">${r.qty} × ${r.price}</span><span class="rt-n">${r.net}</span></div>`
        )
      );
    return out;
  }
  if (m.kind === 'statement') {
    out.push(
      ...m.rows
        .map((r, i) => [r, m.items[i]])
        .sort((a, b) => b[1].past - a[1].past)
        .map(([r, it]) =>
          stop(
            'item',
            `<div class="rt-cols"><span><b>${r.n}</b> <span class="rt-ds">${m.M.issued} ${m.date(it.issued)} – ${m.cols[2].label} ${m.date(it.due)}</span></span><span class="rt-q">${`${Math.max(it.past, 0)} ${m.M.days}`}</span><span class="rt-n">${r.amt}</span></div>`
          )
        )
    );
    out.push(
      stop('plain', `<p class="rt-sub">${T.openByAge}</p>`),
      ...m.buckets.map(bk => stop('tick', row(bk.label, bk.value)))
    );
    return out;
  }
  if (m.kind === 'receipt') {
    const r = m.rows[0];
    out.push(
      stop(
        'item',
        `<div class="rt-cols"><span><b>${m.invoice.number}</b> <span class="rt-ds">${r.name}</span></span><span class="rt-q"></span><span class="rt-n">${money(m, m.invoice.total)}</span></div>`
      )
    );
  }
  return out;
};
const money = (m, v) => m.money(v);

const prose = m =>
  m.letter
    ? stop(
        'plain',
        `<div class="rt-letter">${[m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(lineOf).join('')}</div>`
      )
    : '';

const sums = (m, pg) => {
  const out = [];
  const d = m.doc;
  if (isDoc(m)) {
    if (pg.carryOut)
      out.push(stop('tick', row(m.M.carried, pg.carryOut, 'rt-carry')));
    if (!pg.last) return out;
    for (const x of m.sums) {
      const val = `${x.neg ? '−' : ''}${x.value}`;
      const label = `${x.label}${x.note ? ` <small>${x.note}</small>` : ''}`;
      if (x.k === 'total')
        out.push(
          stop(
            'major',
            row(
              `<b class="rt-tot">${x.label}</b>`,
              `<b class="rt-tot">${val}</b>`
            )
          )
        );
      else if (x.k === 'paid')
        out.push(
          stop(
            'inter',
            row(
              `<b>${x.label}</b>${d.payments.map(p => `<small>${[m.date(p.date), p.method].filter(Boolean).join(' – ')}${d.payments.length > 1 ? ` · ${m.money(p.amount)}` : ''}</small>`).join('')}`,
              `<b>−${val}</b>`
            )
          )
        );
      else if (x.k === 'balance')
        out.push(stop('item', row(`<b>${label}</b>`, `<b>${val}</b>`)));
      else out.push(stop('tick', row(label, val)));
    }
    return out;
  }
  if (m.kind === 'receipt') {
    const [inv, got, bal] = m.sums;
    out.push(
      stop(
        'major',
        row(
          `<b class="rt-tot">${inv.label}</b>`,
          `<b class="rt-tot">${inv.value}</b>`
        )
      ),
      stop(
        'inter',
        row(
          `<b>${got.label}</b><small>${got.note.replace(' · ', ' – ')}</small>`,
          `<b class="rt-tot">−${got.value}</b>`
        )
      ),
      stop('item', row(`<b>${bal.label}</b>`, `<b>${bal.value}</b>`))
    );
    return out;
  }
  const total = S(m, 'total');
  out.push(
    stop(
      'major',
      row(
        `<b class="rt-tot">${total.label}</b>`,
        `<b class="rt-tot">${total.value}</b>`
      )
    )
  );
  return out;
};

const terminus = (m, pg) => {
  if (!pg.last) return '';
  const s = m.seller,
    d = m.doc,
    M = m.M;
  const ref = m.number || m.invoice?.number;
  const T = m.M;
  let head, day, sub;
  const by = headline(m);
  if (m.kind === 'invoice') {
    const settled = S(m, 'paid') && d.balance === 0;
    head = settled ? M.paid : by.byLabel;
    day = settled ? m.date(d.payments.at(-1).date) : by.by;
    sub = settled
      ? d.due &&
        [`${m.t('preview:common:due')} ${m.date(d.due)}`, m.termText]
          .filter(Boolean)
          .join(' · ')
      : m.termText;
  } else if (m.kind === 'estimate' || m.kind === 'creditNote') {
    head = by.byLabel;
    day = by.by;
  } else if (m.kind === 'reminder') {
    head = M.payBy;
    day = m.payBy;
  } else if (m.kind === 'statement') {
    head = M.asOf;
    day = m.date(d.issued);
  } else {
    head = M.thanks ?? M.withThanks;
    day = '';
  }
  const bank = hasBank(m)
    ? `<div class="rt-bank"><h2>${M.bankDetails}</h2><p class="rt-iban">IBAN <b>${s.iban}</b></p>${s.bic ? `<p>BIC ${s.bic}</p>` : ''}${ref ? `<p>${M.reference} ${ref}</p>` : ''}</div>`
    : '';
  const sign =
    m.kind === 'estimate'
      ? `<h2 class="rt-acc">${M.accepted}</h2><div class="rt-sign2"><div><span>${M.signature}</span></div><div><span>${M.date}</span></div></div>`
      : '';
  const note = m.note ? `<p class="rt-note">${m.note}</p>` : '';
  const sum = S(m, 'balance') ?? S(m, 'total');
  const due =
    m.kind === 'receipt'
      ? ''
      : `<p class="rt-pay"${fit(sum.value, 26)}>${sum.value}</p>`;
  const meta =
    m.kind === 'receipt'
      ? `<p class="rt-ds">${m.letter.paragraphs[0]}</p>`
      : '';
  return stop(
    'end',
    `<div class="rt-two"><div><h2>${head}</h2><p class="rt-date rt-final">${day}</p>${sub ? `<p>${sub}</p>` : ''}${meta}</div>${due}</div>${bank}${sign}${note}`
  );
};

const credits = m =>
  m.kind === 'creditNote' && m.doc.credits
    ? stop(
        'inter',
        `<div class="rt-two"><div><h2>${m.M.creditedInvoice}</h2><p class="rt-strong">${m.meta.find(x => x.text)?.text ?? ''}</p></div></div>`
      )
    : '';

const reminderStops = m => {
  if (m.kind !== 'reminder') return [];
  const inv = m.invoice,
    T = m.M;
  return [
    stop(
      'item',
      `<div class="rt-cols"><span><b>${m.M.invoiceNo} ${inv.number}</b> <span class="rt-ds">${m.M.issued}</span></span><span class="rt-q">${m.date(inv.issued)}</span><span class="rt-n">${m.money(inv.total)}</span></div>`
    ),
    stop(
      'item',
      `<div class="rt-cols"><span><b>${m.t('preview:common:due')}</b> <span class="rt-ds">${m.t('document:overdue', { count: m.over })}</span></span><span class="rt-q">${m.date(inv.due)}</span><span class="rt-n">${m.money(inv.balance)}</span></div>`
    ),
    stop(
      'major',
      `<div class="rt-two"><div><h2>${T.stage}</h2><p class="rt-strong">${m.letter.subject}</p></div><p class="rt-date">${m.date(m.doc.issued)}</p></div>`
    ),
  ];
};

export default {
  caps: { solo: 11, first: 16, mid: 26, last: 12 },
  capsLetter: { solo: 6, first: 14, mid: 24, last: 10 },
  sheet: (m, pg) => {
    const first = pg.i === 0;
    const stops = [
      origin(m, pg),
      ...(first ? parties(m, pg) : []),
      first ? credits(m) : '',
      ...(first && m.kind === 'reminder' ? reminderStops(m) : []),
      ...(first && m.letter && m.kind !== 'reminder' && m.kind !== 'receipt'
        ? [prose(m)]
        : []),
      ...(m.kind === 'reminder' ? [] : itemRows(m, pg)),
      ...(first && m.kind === 'reminder' ? [prose(m)] : []),
      ...sums(m, pg),
      terminus(m, pg),
      pg.last
        ? ''
        : `<li class="rt-more"><i class="rt-dot"></i><div class="rt-c"></div></li>`,
    ].filter(Boolean);
    // The two number columns of the lines are as wide as the longest value; the name takes the rest.
    const width = (get, min, per, max) =>
      Math.min(
        max,
        Math.max(
          min,
          Math.ceil(per * Math.max(...m.rows.map(r => plain(get(r)).length)))
        )
      );
    const cols = isDoc(m)
      ? ` style="--q:${width(r => `${r.qty} × ${r.price}`, 138, 7.4, 190)}px;--n:${width(r => r.net, 96, 8.2, 190)}px"`
      : '';
    return `<div class="rt-sheet${isDoc(m) && m.rows.length <= 5 ? ' rt-few' : ''}${pg.last ? ' rt-last' : ''}${pg.of === 1 ? ' rt-solo' : ''}${pg.i > 0 ? ' rt-cont' : ''}"${cols}><ol class="rt-line">${stops.join('')}</ol></div>`;
  },
};
