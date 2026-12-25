// Features that Manta plans (design spikes in plans/): aging, client statement, recurring review, received e-invoices, accountant exports, item prices.
// Every page follows the Result of its plan. Not built in the product.
import {
  badge,
  btn,
  card,
  check,
  field,
  icon,
  iconBtn,
  rows,
  segment,
  table,
} from '../../shared/kit.mjs';
import {
  CREDIT_NOTES,
  ESTIMATES,
  INVOICES,
  RECURRING,
  TODAY,
  ITEMS,
  VAT,
  addDays,
  amount,
  clientOf,
  date,
  daysTo,
  money,
  nameOf,
  plural,
} from '../../shared/data.mjs';
import { appPage, filters, sheet } from '../shell.mjs';

/** The line at the top of each page: what it is, which plan decided it, and the one rule that matters. */
const note = (plan, text) =>
  `<p class="planned-note">${icon('Info')}<span><b>Planned, not in the app yet.</b> ${text} <span class="plan">plans/${plan}</span></span></p>`;
const round = n => Math.round(n * 100) / 100;
const sr = text => `<span class="sr">${text}</span>`;

/* ---------- Aging (plan 049) ---------- */
const BUCKETS = [
  ['current', 'Current'],
  ['1-30', '1–30'],
  ['31-60', '31–60'],
  ['61-90', '61–90'],
  ['90+', '90+'],
];
const bucketOf = i => {
  const past = -daysTo(i.due);
  return past <= 0
    ? 'current'
    : past <= 30
      ? '1-30'
      : past <= 60
        ? '31-60'
        : past <= 90
          ? '61-90'
          : '90+';
};
/** Open invoices only: pending, partial, overdue, with a balance. A balance already has the issued credit notes taken off. */
const OPEN = INVOICES.filter(
  i => /^(pending|partial|overdue)$/.test(i.status) && i.balance > 0
);
const agingBlocks = () =>
  [...new Set(OPEN.map(i => i.currency))].map(code => {
    const list = OPEN.filter(i => i.currency === code);
    const clients = [...new Set(list.map(i => i.client))].map(id => {
      const mine = list.filter(i => i.client === id);
      const cells = Object.fromEntries(
        BUCKETS.map(([key]) => [
          key,
          round(
            mine
              .filter(i => bucketOf(i) === key)
              .reduce((s, i) => s + i.balance, 0)
          ),
        ])
      );
      return {
        id,
        cells,
        total: round(mine.reduce((s, i) => s + i.balance, 0)),
        count: mine.length,
      };
    });
    clients.sort((a, b) => b.total - a.total);
    const sums = Object.fromEntries(
      BUCKETS.map(([key]) => [
        key,
        round(clients.reduce((s, c) => s + c.cells[key], 0)),
      ])
    );
    return {
      code,
      clients,
      sums,
      total: round(clients.reduce((s, c) => s + c.total, 0)),
      count: list.length,
    };
  });
const cell = (n, key) =>
  `<td data-label="${BUCKETS.find(b => b[0] === key)[1]}" class="end${n ? '' : ' zero'}">${n ? amount(n) : `${sr('0.00')}<span aria-hidden="true">–</span>`}</td>`;
const agingTable =
  block => `<section class="aging-block" aria-labelledby="aging-${block.code}">
<header><div><h2 id="aging-${block.code}">${block.code}</h2><p>${plural(block.count, 'open invoice')} from ${plural(block.clients.length, 'client')}</p></div><strong class="num">${money(block.total, block.code)}</strong></header>
<div class="aging-wrap"><table class="aging" aria-label="Open balance in ${block.code}, by days past due"><thead><tr><th scope="col" class="name">Client</th>${BUCKETS.map(([, label]) => `<th scope="col" class="end">${label}</th>`).join('')}<th scope="col" class="end total">Total</th></tr></thead>
<tbody>${block.clients.map(c => `<tr><th scope="row" class="name"><a href="client-statement.html">${nameOf(c.id)}</a><small>${plural(c.count, 'invoice')}</small></th>${BUCKETS.map(([key]) => cell(c.cells[key], key)).join('')}<td class="end total num" data-label="Total"><b>${amount(c.total)}</b></td></tr>`).join('')}</tbody>
<tfoot><tr><th scope="row" class="name">All ${block.code}</th>${BUCKETS.map(([key]) => cell(block.sums[key], key)).join('')}<td class="end total num" data-label="Total"><b>${amount(block.total)}</b></td></tr></tfoot></table></div></section>`;

const agingPage = () => {
  const blocks = agingBlocks();
  return appPage({
    active: 'invoices',
    title: 'Aging',
    sub: `Open balance by days past due, ${date(TODAY)}`,
    actions: `${btn('Invoices', { icon: 'ArrowLeft', href: 'invoices' })}`,
    body: `${note('049', 'Each currency has its own block. Manta never adds one currency to another.')}
<div class="aging-stack">${blocks.map(agingTable).join('')}</div>
<p class="foot-note">${icon('CalendarOff')}<span>No due date: 0 invoices. An invoice without a due date gets its own column when there is one. It is never counted as 90+.</span></p>
<p class="foot-note">${icon('Layers')}<span>The balance is the amount still due after payments and issued credit notes. Estimates, drafts and cancelled invoices are not listed.</span></p>`,
  });
};

/* ---------- Client statement (plan 049) ---------- */
const statementPage = () => {
  const c = clientOf('brandt');
  const list = OPEN.filter(i => i.client === 'brandt');
  const draftCredit = CREDIT_NOTES.find(
    n => n.client === 'brandt' && n.status === 'draft'
  );
  const total = round(list.reduce((s, i) => s + i.balance, 0));
  return appPage({
    active: 'clients',
    title: 'Statement',
    sub: nameOf('brandt'),
    actions: `${btn('Client', { kind: 'ghost', icon: 'ArrowLeft', href: 'clients' })}${btn('Preview', { icon: 'Eye', href: 'preview' })}${btn('Export', { kind: 'primary', icon: 'Download' })}`,
    body: `${note('049', 'A statement is a new export, not the invoice PDF. It lists open invoices with their column of days past due.')}
<div class="statement-grid">
<div class="stack">${card('Period', `<div class="grid-2">${field('From', date('2026-10-01'), { type: 'date' })}${field('To', date(TODAY), { type: 'date' })}</div><p class="hint spaced">The statement shows the balance on the last day.</p>`)}
${card('Contents', `<div class="stack tight"><label class="inline">${check(true, 'Open invoices')}<span>Open invoices</span></label><label class="inline">${check(true, 'Total for each currency')}<span>Total for each currency</span></label><label class="inline">${check(false, 'Payment details')}<span>Payment details</span></label></div>`)}
${draftCredit ? `<p class="foot-note">${icon('CircleAlert')}<span>A draft credit note for ${money(draftCredit.total)} is not issued. It does not reduce the balance, so it is not on the statement.</span></p>` : ''}</div>
<article class="stmt" aria-label="Statement preview">
<header><div><h2>Statement of account</h2><p>${date('2026-10-01')} to ${date(TODAY)}</p></div><div class="from"><b>Kestrel Joinery</b><span>Ottenser Werkhof 14</span><span>22765 Hamburg</span></div></header>
<div class="to"><span class="dim">For</span><b>${c.company}</b><span>${c.name}</span><span>${c.street}</span><span>${c.zip} ${c.city}</span></div>
<table aria-label="Open invoices of ${c.company}"><thead><tr><th scope="col">Invoice</th><th scope="col">Due</th><th scope="col" class="end">Days late</th><th scope="col" class="end">Balance</th></tr></thead>
<tbody>${list.map(i => `<tr><td><b>${i.number}</b><small>Issued ${date(i.issued)}</small></td><td>${date(i.due)}</td><td class="end num">${-daysTo(i.due)}<small>${BUCKETS.find(b => b[0] === bucketOf(i))[1]}</small></td><td class="end num">${amount(i.balance)}</td></tr>`).join('')}</tbody>
<tfoot><tr><th scope="row" colspan="3">Total due in ${c.currency}</th><td class="end num"><b>${money(total, c.currency)}</b></td></tr></tfoot></table>
<p class="pay">Please pay to ${'DE02 1203 0000 0000 2020 51'} and use the invoice number as the reference.</p></article>
</div>`,
  });
};

/* ---------- Recurring review (plan 050) ---------- */
const reviewPage = () => {
  const drafts = INVOICES.filter(
    i => i.recurring && i.status === 'draft' && !i.number
  );
  return appPage({
    active: 'recurring',
    title: 'Review drafts',
    sub: 'Drafts that recurring schedules made and that have no number yet',
    actions: btn('Recurring', { icon: 'ArrowLeft', href: 'recurring' }),
    body: `${note('050', 'Manta makes the draft. You open it, check it and issue it yourself. Nothing is numbered or sent for you.')}
<div class="review-grid">
<section aria-labelledby="queue">
<div class="between"><h2 id="queue">${plural(drafts.length, 'draft')} to check</h2></div>
<ul class="queue">${drafts.map(d => `<li><div class="who"><b>${nameOf(d.client)}</b><small>${d.recurring}, made ${date(d.issued)}</small></div><div class="amt"><b class="num">${money(d.total, d.currency)}</b><small>${plural(d.lines.length, 'line')}</small></div><div class="acts">${btn('Open draft', { kind: 'primary', icon: 'ExternalLink', href: 'edit-invoice' })}${btn('Email', { icon: 'Mail', off: true })}</div><p class="hint">${icon('Lock')}<span>Email opens after the invoice has a number. A draft has none.</span></p></li>`).join('')}</ul>
</section>
<aside class="stack">${card('Next runs', `<ul class="list plain">${RECURRING.map(r => `<li><div><b>${r.name}</b><small>${nameOf(r.client)}, ${r.every.toLowerCase()}</small></div><span class="num">${r.active ? date(r.next) : badge('paused')}</span></li>`).join('')}</ul>`, { sub: 'Each run adds one draft to this list.' })}
${card('What Manta does not do', `<ul class="plain-list"><li>It does not give the draft an invoice number.</li><li>It does not send an email or open your mail app.</li><li>It does not issue anything while you are away.</li></ul>`)}</aside>
</div>`,
  });
};

/* ---------- Received e-invoices (plan 048) ---------- */
// Invented suppliers of Kestrel Joinery. Totals come from the lines.
const lineTotal = (lines, rate = VAT.rate) => {
  const net = round(lines.reduce((s, l) => s + l.qty * l.price, 0));
  const tax = round((net * rate) / 100);
  return { net, tax, total: round(net + tax) };
};
const SUPPLIERS = [
  {
    number: 'R-2026-1187',
    name: 'Holzhandel Brink GmbH',
    received: addDays(TODAY, -2),
    due: addDays(TODAY, 12),
    format: 'XRechnung',
    note: 1,
    lines: [
      {
        text: 'Oak boards, 28 mm, kiln dried',
        qty: 1.8,
        unit: 'm³',
        price: 1640,
      },
      {
        text: 'Ash boards, 40 mm, kiln dried',
        qty: 0.9,
        unit: 'm³',
        price: 1320,
      },
      { text: 'Delivery to workshop', qty: 1, unit: 'Lump sum', price: 65 },
    ],
  },
  {
    number: '2026-4471',
    name: 'Beschläge Lindner KG',
    received: addDays(TODAY, -9),
    due: addDays(TODAY, 5),
    format: 'Factur-X',
    note: 0,
    lines: [
      {
        text: 'Hidden shelf brackets, steel',
        qty: 120,
        unit: 'Unit',
        price: 3.4,
      },
    ],
  },
  {
    number: '88213',
    name: 'Ölwerk Nord GmbH',
    received: addDays(TODAY, -17),
    due: addDays(TODAY, -3),
    format: 'XRechnung',
    note: 0,
    lines: [{ text: 'Hard wax oil, 5 l', qty: 6, unit: 'Unit', price: 74.5 }],
  },
];
const sTotal = s => lineTotal(s.lines);
const receivedList = () => {
  const columns = [
    { cls: 'tiny' },
    { label: 'Supplier', cls: 'wide', on: 'a' },
    { label: 'Their number', on: 'b' },
    { label: 'Received', cls: 'low' },
    { label: 'Due' },
    { label: 'Amount', cls: 'end', on: 'c' },
    { label: 'Check', on: 'd' },
    { cls: 'tiny' },
  ];
  return table(
    [
      {
        ...columns[0],
        label: check(false, 'Select All Received Invoices'),
        sort: false,
      },
      ...columns.slice(1),
    ],
    SUPPLIERS.map(s => ({
      href: 'receive-einvoice',
      cells: [
        check(false, `Select ${s.number}`),
        s.name,
        `<b>${s.number}</b>`,
        date(s.received),
        date(s.due),
        `<b class="num">${money(sTotal(s).total)}</b>`,
        s.note
          ? badge('pending', `${plural(s.note, 'note')}`)
          : badge('paid', 'Passed'),
        iconBtn('Ellipsis', 'Received Invoice Actions'),
      ],
    })),
    { label: 'Received invoices' }
  );
};
const receivedPage = (more = {}) =>
  appPage({
    active: 'invoices',
    title: 'Invoices',
    sub: 'Invoices from your suppliers',
    actions: `${segment(
      [
        [`Invoices <small>${INVOICES.length}</small>`, null, 'invoices'],
        [
          `Credit Notes <small>${CREDIT_NOTES.length}</small>`,
          null,
          'credit-notes',
        ],
        [
          `Received <small>${SUPPLIERS.length}</small>`,
          null,
          'received-invoices',
        ],
      ],
      `Received <small>${SUPPLIERS.length}</small>`,
      'List'
    )}${btn('Receive E-Invoice…', { kind: 'primary', icon: 'FileDown', href: 'receive-einvoice' })}`,
    body: `${note('048', 'A received invoice is a different kind of document. It stays out of the dashboard, the CSV files and the tax export. It is not revenue.')}${filters('Filter received invoices…', ['Supplier'])}${receivedList()}`,
    ...more,
  });

const issue = (tone, text) =>
  `<li data-tone="${tone}">${icon(tone === 'ok' ? 'CircleCheck' : 'TriangleAlert')}<span>${text}</span></li>`;
const receivePage = () => {
  const s = SUPPLIERS[0];
  const sums = sTotal(s);
  return receivedPage({
    sheet: sheet({
      title: 'Receive E-Invoice',
      sub: 'Read-only. Nothing is changed until you save.',
      close: 'received-invoices',
      wide: true,
      body: `<div class="recv-grid"><div class="stack">
<div class="drop" aria-label="Chosen file"><span class="drop-icon">${icon('FileCode')}</span><div><b>brink-r-2026-1187.xml</b><small>${s.format}, UBL syntax</small></div>${btn('Choose Another File…', { kind: 'ghost', cls: 'small' })}</div>
<p class="hint">To receive another one, drop an XRechnung XML or a Factur-X PDF on this panel. The file is read on this computer.</p>
<section class="checks" aria-labelledby="chk"><h3 id="chk">Check result</h3><p class="hint">5 checks passed, 1 note. A note does not stop you from saving.</p>
<ul class="check-list">${issue('ok', 'The file is valid ' + s.format + ' (UBL).')}${issue('ok', 'The line totals add up to the invoice total.')}${issue('ok', 'The seller has a VAT ID.')}${issue('ok', 'Tax rate and tax amount match.')}${issue('ok', 'The currency is EUR.')}${issue('warn', 'The seller bank account is missing, so you cannot copy payment details.')}</ul></section>
${rows([['Original', 'The XML is kept as text with the record']])}</div>
<article class="stmt small" aria-label="Preview of the received invoice"><header><div><h2>Invoice ${s.number}</h2><p>Received ${date(s.received)}, due ${date(s.due)}</p></div><div class="from"><b>${s.name}</b><span>Kaltenkirchener Str. 112</span><span>24568 Kaltenkirchen</span></div></header>
<table aria-label="Lines"><thead><tr><th scope="col">Description</th><th scope="col" class="end">Qty</th><th scope="col" class="end">Price</th><th scope="col" class="end">Net</th></tr></thead><tbody>${s.lines.map(l => `<tr><td>${l.text}</td><td class="end num">${l.qty} <small>${l.unit}</small></td><td class="end num">${amount(l.price)}</td><td class="end num">${amount(round(l.qty * l.price))}</td></tr>`).join('')}</tbody></table>
<dl class="sums"><div><dt>Net</dt><dd>${amount(sums.net)}</dd></div><div><dt>VAT ${VAT.rate}%</dt><dd>${amount(sums.tax)}</dd></div><div class="total"><dt>Total</dt><dd>${money(sums.total)}</dd></div></dl></article></div>`,
      foot: `<span class="grow hint">Saved on this computer only. Manta does not pay it or book it.</span>${btn('Cancel', { kind: 'ghost', href: 'received-invoices' })}${btn('Save', { kind: 'primary', icon: 'Save', href: 'received-invoices' })}`,
    }),
  });
};

/* ---------- Exports for the accountant (plan 051) ---------- */
const PERIOD = ['2026-10-01', '2026-12-31'];
const CSV_HEAD = [
  'number',
  'client',
  'issued',
  'due',
  'status',
  'currency',
  'subtotal',
  'tax',
  'discount',
  'total',
  'amount_paid',
  'balance_due',
  'docType',
  'creditedInvoice',
];
const csvTable = (head, body, label) =>
  `<div class="csv" role="region" tabindex="0" aria-label="${label}"><table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map((c, i) => `<td${/^-?\d[\d.]*$/.test(c) && i > 0 ? ' class="end"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const fixed = n => n.toFixed(2);
const estimateRows = () =>
  ESTIMATES.map(e => [
    e.number || '(no number)',
    nameOf(e.client),
    e.issued,
    '',
    e.status,
    e.currency,
    fixed(e.subtotal),
    fixed(e.tax),
    fixed(e.off),
    fixed(e.total),
    '0.00',
    '',
    'estimate',
    '',
  ]);
const taxDocs = () => {
  const inRange = d => d.issued >= PERIOD[0] && d.issued <= PERIOD[1];
  const invoices = INVOICES.filter(
    i =>
      inRange(i) && /^(pending|partial|overdue|paid|refunded)$/.test(i.status)
  ).map(i => ({ ...i, sign: 1 }));
  const credits = CREDIT_NOTES.filter(
    n => inRange(n) && n.status === 'issued'
  ).map(n => ({ ...n, sign: -1 }));
  const docs = [...invoices, ...credits];
  return {
    taxed: docs.filter(d => d.tax > 0),
    untaxed: docs.filter(d => d.tax === 0),
  };
};
const exportsPage = () => {
  const { taxed, untaxed } = taxDocs();
  const base = round(
    taxed.reduce((s, d) => s + d.sign * (d.subtotal - d.off), 0)
  );
  const tax = round(taxed.reduce((s, d) => s + d.sign * d.tax, 0));
  const act = (label, glyph) => btn(label, { kind: 'primary', icon: glyph });
  return appPage({
    active: 'settings-profile',
    title: 'Exports',
    sub: 'Settings',
    body: `${note('051', 'Two new files for your accountant. The invoices CSV does not change, so the sheets you already import keep working.')}
<div class="stack wide-stack">
${card('Invoices', `<p class="muted-p">One row for each invoice and credit note. Estimates are not in this file. No change.</p>`, { sub: 'manta-invoices-YYYY-MM-DD.csv', action: btn('Export CSV', { icon: 'Download' }) })}
${card('Estimates', `<p class="muted-p">All estimates, drafts included, so the list of quotes is complete. The same columns as the invoices file. Estimates have no payments and no due date, so <code>amount_paid</code> is 0 and <code>due</code> is empty.</p>${csvTable(CSV_HEAD, estimateRows().slice(0, 4), 'First rows of the estimates file')}<p class="hint spaced">Showing 4 of ${ESTIMATES.length} rows.</p>`, { sub: `manta-estimates-${TODAY}.csv`, action: act('Export CSV', 'Download') })}
${card(
  'Tax by rate',
  `<div class="period"><div class="grid-2">${field('From', date(PERIOD[0]), { type: 'date' })}${field('To', date(PERIOD[1]), { type: 'date' })}</div><p class="hint">Uses the issue date. Both days are included. Drafts and void credit notes are left out.</p></div>
${csvTable(['currency', 'category', 'rate', 'base', 'tax'], [['EUR', 'S', String(VAT.rate), fixed(base), fixed(tax)]], 'The tax file')}
<h3 class="spaced">How the row adds up</h3><ul class="list boxed sumup">${taxed.map(d => `<li><div><b>${d.number}</b><small>${nameOf(d.client)}, ${d.kind === 'creditNote' ? 'credit note' : 'invoice'}, ${date(d.issued)}</small></div><span class="num${d.sign < 0 ? ' neg' : ''}">${d.sign < 0 ? '−' : ''}${amount(d.tax)}</span></li>`).join('')}</ul>
<p class="hint spaced">A credit note takes its tax off the rate it was charged at. ${plural(untaxed.length, 'document')} in this period ${untaxed.length === 1 ? 'has' : 'have'} no tax amount and add${untaxed.length === 1 ? 's' : ''} no row.</p>`,
  { sub: `manta-tax-${TODAY}.csv`, action: act('Export CSV', 'Download') }
)}
</div>`,
  });
};

/* ---------- Item prices (plan 063) ---------- */
const PRICED = [
  ...ITEMS.slice(0, 5),
  {
    id: 'drawing-usd',
    name: 'Design drawing, USD',
    description: 'Same work, priced in dollars',
    price: 85,
    unit: 'Hour',
    tax: VAT,
    currency: 'USD',
  },
  ...ITEMS.slice(5),
];
const itemPage = () => {
  const columns = [
    { label: 'Name', cls: 'wide', on: 'a' },
    { label: 'Description', cls: 'low' },
    { label: 'Unit', cls: 'low' },
    { label: 'Price', cls: 'end', on: 'c' },
    { label: 'Currency', on: 'd' },
    { cls: 'tiny' },
  ];
  const list = PRICED.map(i => ({
    on: i.id === 'drawing',
    cells: [
      i.name,
      i.description,
      i.unit,
      `<b class="num">${amount(i.price)}</b>`,
      `<span class="cur">${i.currency}</span>`,
      iconBtn('Ellipsis', 'Item Actions'),
    ],
  }));
  const drawing = PRICED.find(i => i.id === 'drawing');
  const usd = PRICED.find(i => i.id === 'drawing-usd');
  return appPage({
    active: 'items',
    title: 'Items',
    sub: plural(PRICED.length, 'item'),
    actions: btn('New Item', { kind: 'primary', icon: 'Plus' }),
    body: `${note('063', 'An item gets one currency. Manta never converts a price from one currency to another.')}${filters('Filter items…', ['Currency'])}${table(columns, list, { label: 'Items' })}`,
    sheet: sheet({
      title: drawing.name,
      sub: drawing.description,
      close: 'items',
      body: `<div class="figure"><span>Price</span><strong class="num">${money(drawing.price, drawing.currency)}</strong></div>${rows(
        [
          ['Currency', drawing.currency],
          ['Unit', drawing.unit],
          ['Tax', `${VAT.name} ${VAT.rate}%`],
        ]
      )}
<section aria-labelledby="other"><h3 id="other">Prices in other currencies</h3><p class="hint">A price in another currency is its own item with its own name.</p>
<ul class="list boxed prices"><li><span class="cur">EUR</span><div><b>${drawing.name}</b><small>This item</small></div><span class="num">${amount(drawing.price)}</span></li><li><span class="cur">USD</span><div><b>${usd.name}</b><small>Item</small></div><span class="num">${amount(usd.price)}</span></li><li class="none"><span class="cur">GBP</span><div><b>No price in GBP</b><small>Add an item with the currency GBP</small></div>${btn('Add Price', { cls: 'small', icon: 'Plus' })}</li></ul></section>
<section aria-labelledby="gbp" class="sample"><h3 id="gbp">On a GBP invoice</h3><p>Pick Design drawing and Manta asks first. The amount ${amount(drawing.price)} was set in EUR.</p><div class="sample-acts">${btn('Use 72.00 as GBP', { cls: 'small' })}${btn('Cancel', { kind: 'ghost', cls: 'small' })}</div></section>`,
      foot: `${iconBtn('Ellipsis', 'Item Actions')}<span class="grow"></span>${btn('Close', { kind: 'ghost', href: 'items' })}${btn('Edit', { kind: 'primary' })}`,
    }),
  });
};

export default {
  key: 'planned',
  order: 6,
  area: 'app',
  label: 'Planned features',
  dark: true,
  os: true,
  board: [
    ['1440', 470],
    ['800', 260],
    ['390', 190],
  ],
  pages: [
    { key: 'aging', label: 'Aging', draw: agingPage },
    { key: 'client-statement', label: 'Client statement', draw: statementPage },
    { key: 'recurring-review', label: 'Recurring review', draw: reviewPage },
    {
      key: 'received-invoices',
      label: 'Received invoices',
      draw: () => receivedPage(),
    },
    {
      key: 'receive-einvoice',
      label: 'Receive an e-invoice',
      draw: receivePage,
    },
    {
      key: 'export-accountant',
      label: 'Exports for the accountant',
      draw: exportsPage,
    },
    { key: 'item-prices', label: 'Item prices', draw: itemPage },
  ],
};
