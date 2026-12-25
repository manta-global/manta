// Dashboard, invoices, credit notes, estimates and recurring invoices, drawn from the app as it is today.
import {
  badge,
  btn,
  check,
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
  KPI,
  PAID_BY_MONTH,
  RECURRING,
  TODAY,
  addDays,
  amount,
  clientOf,
  date,
  daysTo,
  estimateOf,
  invoiceOf,
  money,
  plural,
} from '../../shared/data.mjs';
import { appPage, sheet, toast } from '../shell.mjs';

const person = d => clientOf(d.client).name;
const CLEAN = 'sales';
const numberCell = d =>
  d.number ? `<b>${d.number}</b>` : '<span class="dim">No number yet</span>';

/* ---------- Parts that more than one page uses ---------- */
const moreBtn = label =>
  `<button type="button" class="btn outline square" aria-label="${label}">${icon('Ellipsis')}</button>`;
/** The "…" of a row. With `popup` the menu is open under it. */
const dots = (label, popup = '') =>
  `<span class="pop">${iconBtn('Ellipsis', label).replace('<button', `<button aria-haspopup="menu"${popup ? ' aria-expanded="true" data-open' : ''}`)}${popup}</span>`;
/** An open row menu. Entries: [label, icon, 'danger'?, 'more'?]; '-' draws a line. On a phone it is a sheet from the bottom. */
const rowMenu = (entries, label, title) =>
  `<div class="menu row-menu" role="menu" aria-label="${label}"><p class="menu-title">${title}</p>${entries.map(e => (e === '-' ? '<hr>' : `<button type="button" role="menuitem" class="${e[2] ?? ''}">${icon(e[1])}<span>${e[0]}</span>${e[3] ? icon('ChevronRight') : ''}</button>`)).join('')}</div>`;
const menuScrim = '<div class="menu-scrim" aria-hidden="true"></div>';
const filterBar = (placeholder, names, { value = '', reset = false } = {}) =>
  `<div class="filters"><label class="filter-search">${icon('Search')}<input type="search" placeholder="${placeholder}" aria-label="${placeholder.replace('…', '')}"${value ? ` value="${value}"` : ''}></label>${names.map(n => `<button type="button" class="btn filter">${icon('ListFilter')}<span>${n}</span></button>`).join('')}${reset ? `<button type="button" class="btn ghost">Reset${icon('X')}</button>` : ''}</div>`;
const selectionBar = (count, { paid = true } = {}) =>
  `<div class="selbar" role="region" aria-label="Bulk Actions"><span>${count} selected</span>${paid ? '<button type="button" class="btn small secondary">Mark as Paid in Full</button>' : ''}<button type="button" class="btn small danger">Delete</button><button type="button" class="btn small ghost">Clear Selection</button></div>`;
const blank = ({ glyph, title, text, action = '', cls = '' }) =>
  `<div class="empty ${cls}">${glyph ? `<span class="empty-icon">${icon(glyph)}</span>` : ''}<h2>${title}</h2><p>${text}</p>${action}</div>`;
const methodName = m => m.replace(/\b\w/g, c => c.toUpperCase());

/** The due date, with the days left or late when the invoice is open. */
const due = i => {
  const n = daysTo(i.due);
  const open = /^(pending|partial|overdue)$/.test(i.status);
  return `${date(i.due)}${open && i.status !== 'partial' ? `<small${n < 0 ? ' class="late"' : ''}>${n < 0 ? `${plural(-n, 'day')} overdue` : `Due in ${plural(n, 'day')}`}</small>` : ''}`;
};
const COLUMNS = [
  { cls: 'tiny pick', on: 'f' },
  { label: 'Number', cls: 'c-number', on: 'b' },
  { label: 'Client', cls: 'wide', on: 'a' },
  { label: 'Issued', cls: 'low' },
  { label: 'Due', cls: 'c-due' },
  { label: 'Amount', cls: 'end', on: 'c' },
  { label: 'Status', cls: 'c-status', on: 'd' },
  { cls: 'tiny more', on: 'e' },
];
/** The invoice list. `on` = selected numbers; `open` = { number, menu } puts a row menu under its "…". */
export const invoiceTable = ({
  list = INVOICES,
  on = [],
  open = null,
} = {}) => {
  const columns = [
    {
      ...COLUMNS[0],
      label: on.length
        ? `<span class="check" role="checkbox" aria-checked="mixed" aria-label="Select All Invoices" tabindex="0">${icon('Check')}</span>`
        : check(false, 'Select All Invoices'),
      sort: false,
    },
    ...COLUMNS.slice(1, -1),
    { ...COLUMNS.at(-1), sort: false },
  ];
  const html = table(
    columns,
    list.map(i => ({
      on: on.includes(i.number),
      href: 'invoice-detail',
      shown: i.number === 'INV-0145', // The invoice that the detail and payment pages show.
      cells: [
        check(on.includes(i.number), `Select Invoice ${i.number}`),
        numberCell(i),
        person(i),
        date(i.issued),
        due(i),
        `<b class="num">${money(i.total, i.currency)}</b>${i.status === 'partial' ? `<small>${amount(i.balance)} due</small>` : ''}`,
        badge(i.status),
        dots('Invoice Actions', open?.number === i.number ? open.menu : ''),
      ],
    })),
    { label: 'Invoices', cls: on.length ? 'selecting' : '' }
  );
  return html;
};

const tabs = (tab, invoices, notes) =>
  segment(
    [
      [`Invoices <small>${invoices}</small>`, null, 'invoices'],
      [`Credit Notes <small>${notes}</small>`, null, 'credit-notes'],
    ],
    tab === 'credit'
      ? `Credit Notes <small>${notes}</small>`
      : `Invoices <small>${invoices}</small>`,
    'List'
  );
/** The invoice list page. opt: list, on, open, tab ('credit'), query, notes (credit note list), bar (selection bar), nothing (no documents at all). */
export const invoicesPage = (more = {}, opt = {}) => {
  const { cls = '', ...rest } = more;
  const {
    list = INVOICES,
    tab = 'invoices',
    query = '',
    notes = CREDIT_NOTES,
    bar = '',
    nothing = false,
    ...tableOpt
  } = opt;
  const count = nothing ? 0 : list.length;
  const none = nothing || (tab === 'credit' && notes.length === 0);
  const names = tab === 'credit' ? ['Client'] : ['Status', 'Client'];
  const content = nothing
    ? blank({
        glyph: 'FileText',
        title: 'No invoices yet',
        text: 'Create your first invoice. It will show here.',
        action: btn('New Invoice', { kind: 'primary', href: 'new-invoice' }),
      })
    : query
      ? blank({
          title: 'No matching invoices',
          text: 'Try another search or filter.',
          action: btn('Clear Filters', { href: 'invoices' }),
          cls: 'plain',
        })
      : tab === 'credit'
        ? creditTable(notes)
        : invoiceTable({ list, ...tableOpt });
  return appPage({
    active: 'invoices',
    title: 'Invoices',
    sub: plural(count, 'invoice'),
    actions: `${tabs(tab, count, nothing ? 0 : notes.length)}${btn('New Invoice', { kind: 'primary', icon: 'Plus', href: 'new-invoice' })}`,
    body: `${none ? '' : filterBar('Filter invoices…', names, { value: query, reset: Boolean(query) })}${content}${bar}`,
    ...rest,
    cls: `${CLEAN} ${cls}`.trim(),
  });
};

/* ---------- Credit notes ---------- */
const noteBadge = n =>
  n.status === 'issued'
    ? `<span class="badge" data-tone="pending">${icon('CircleCheck')}Issued</span>`
    : n.status === 'void'
      ? badge('void')
      : badge('draft');
const creditTable = list =>
  table(
    [
      {
        cls: 'tiny pick',
        label: check(false, 'Select All Credit Notes'),
        sort: false,
        on: 'f',
      },
      { label: 'Number', on: 'b' },
      { label: 'Client', cls: 'wide', on: 'a' },
      { label: 'Issued', cls: 'low' },
      { label: 'Credits' },
      { label: 'Amount', cls: 'end', on: 'c' },
      { label: 'Status', cls: 'c-status', on: 'd' },
      { cls: 'tiny more', on: 'e', sort: false },
    ],
    list.map(n => ({
      href: 'credit-note-detail',
      shown: n === CREDIT_NOTES[0],
      cells: [
        check(false, `Select ${n.number || person(n)}`),
        numberCell(n),
        person(n),
        date(n.issued),
        n.credits,
        `<b class="num">${money(n.total, n.currency)}</b>`,
        noteBadge(n),
        dots('Credit Note Actions'),
      ],
    })),
    { label: 'Credit notes', cls: 'credits' }
  );

const creditDetail = () => {
  const n = CREDIT_NOTES[0],
    c = clientOf(n.client),
    inv = invoiceOf(n.credits);
  return invoicesPage(
    {
      cls: 'over-sheet',
      sheet: sheet({
        title: `Credit Note ${n.number}`,
        badge: noteBadge(n),
        sub: c.name,
        close: 'credit-notes',
        body: `<div class="figure"><span>Total Credit</span><strong class="num">${money(n.total, n.currency)}</strong><a class="figure-link" href="invoice-detail.html">${icon('ArrowUpRight')}Credits Invoice ${inv.number} of ${date(inv.issued)}</a></div>${rows(
          [
            ['Client', c.name],
            ['Issued', date(n.issued)],
          ]
        )}`,
        foot: `<button type="button" class="btn danger">Void</button><span class="grow"></span>${btn('Close', { kind: 'ghost', href: 'credit-notes' })}${btn('Preview', { kind: 'primary', href: 'preview' })}`,
      }),
    },
    { tab: 'credit' }
  );
};

/* ---------- Invoice sheets ---------- */
const lines = d =>
  table(
    [
      { label: 'Description', cls: 'wide', sort: false, on: 'a' },
      { label: 'Qty', cls: 'end', sort: false, on: 'b' },
      { label: 'Price', cls: 'end', sort: false },
      { label: 'Subtotal', cls: 'end', sort: false, on: 'c' },
    ],
    d.lines.map(l => [
      `${l.name} ${l.description}`,
      l.qty,
      amount(l.price),
      amount(l.total),
    ]),
    { label: 'Items', cls: 'boxed' }
  );
const sum = (label, value, cls = '') =>
  `<div class="${cls}"><dt>${label}</dt><dd>${value}</dd></div>`;
const invoiceDetail = () => {
  const i = invoiceOf('INV-0145'),
    c = clientOf(i.client);
  const sums = [
    sum('Subtotal', amount(i.subtotal)),
    i.off ? sum(`Discount (${i.discount}%)`, `−${amount(i.off)}`) : '',
    i.tax ? sum(`Tax (${i.vat}%)`, amount(i.tax)) : '',
    sum('Total', money(i.total, i.currency), 'total'),
    i.credited ? sum('Credited', amount(i.credited)) : '',
    sum('Amount Paid', amount(i.paid)),
    sum('Balance Due', amount(i.balance), 'strong'),
  ].join('');
  return invoicesPage({
    cls: 'over-sheet',
    sheet: sheet({
      title: `Invoice ${i.number}`,
      badge: badge(i.status),
      sub: c.name,
      close: 'invoices',
      body: `<div class="figure"><span>Balance Due</span><strong class="num">${money(i.balance, i.currency)}</strong></div>${rows(
        [
          [
            'Client',
            `${c.name}<small>${c.company}</small><small>${c.email}</small>`,
          ],
          ['Issued', date(i.issued)],
          ['Due', date(i.due)],
          ['Currency', i.currency],
        ]
      )}<section class="part"><h3>Items</h3>${lines(i)}</section><dl class="sums">${sums}</dl><section class="part"><div class="between"><h3>Payments</h3>${btn('Record Payment…', { icon: 'HandCoins', href: 'record-payment' })}</div><ul class="payments">${i.payments.map(p => `<li><div><span>${date(p.date)}</span><small>${methodName(p.method)}</small></div><span class="num">${amount(p.amount)}</span>${iconBtn('Trash2', `Remove Payment of ${amount(p.amount)} on ${date(p.date)}`)}</li>`).join('')}</ul></section>`,
      foot: `${moreBtn('Invoice Actions')}<span class="grow"></span>${btn('Close', { kind: 'ghost', href: 'invoices' })}${btn('Edit', { href: 'edit-invoice' })}${btn('Preview', { kind: 'primary', href: 'preview' })}`,
    }),
  });
};

const recordPayment = () => {
  const i = invoiceOf('INV-0145');
  return invoicesPage({
    cls: 'over-sheet',
    sheet: sheet({
      title: 'Record Payment',
      sub: `Invoice ${i.number} · Balance due ${money(i.balance, i.currency)}`,
      close: 'invoice-detail',
      body: `<div class="field"><label for="pay-amount">Amount</label><div class="with-suffix"><input id="pay-amount" inputmode="decimal" value="${i.balance.toFixed(2)}" data-focus><span>${i.currency}</span></div><button type="button" class="btn link centred">Pay Full Balance</button></div>
<div class="field"><label>Payment Date</label><button type="button" class="btn outline date">${icon('Calendar')}<span>${date(TODAY)}</span></button></div>
<div class="field"><label for="pay-method">Method</label><button type="button" id="pay-method" class="control">Bank Transfer${icon('ChevronDown')}</button></div>
<div class="field"><label for="pay-note">Note</label><textarea id="pay-note" rows="3" placeholder="Reference or remark (optional)"></textarea><p class="hint">0/500</p></div>`,
      foot: `${btn('Cancel', { href: 'invoice-detail' })}${btn('Record Payment', { kind: 'primary', href: 'invoice-detail' })}`,
    }),
  });
};

/* ---------- Invoice list states ---------- */
const withMenu = (number, items, label, title) => ({
  open: { number, menu: rowMenu(items, label, title) },
});
const INVOICE_MENU = [
  ['Preview', 'Eye'],
  ['Edit', 'Pencil'],
  ['Duplicate', 'Copy'],
  '-',
  ['Email Invoice', 'Mail'],
  ['Record Payment…', 'HandCoins'],
  ['Mark as Paid in Full', 'BadgeCheck'],
  ['Create Credit Note', 'FileMinus'],
  ['Make Recurring', 'Repeat'],
  ['Set Status', 'CircleDot', '', true],
  '-',
  ['Delete', 'Trash2', 'danger'],
];
const invoiceMenu = () => {
  const i = invoiceOf('INV-0145');
  return invoicesPage(
    {},
    {
      ...withMenu(
        i.number,
        INVOICE_MENU,
        'Invoice Actions',
        `Invoice ${i.number} · ${person(i)}`
      ),
      bar: menuScrim,
    }
  );
};
const selected = () =>
  invoicesPage({}, { on: ['INV-0147', 'INV-0146'], bar: selectionBar(2) });
const deleted = () =>
  invoicesPage(
    { over: toast('Invoice deleted', 'Undo') },
    { list: INVOICES.filter(i => i.number !== 'INV-0136') }
  );

/* ---------- Estimates ---------- */
const validity = e => {
  const n = daysTo(e.due);
  if (e.status === 'expired') return `Expired ${plural(-n, 'day')} ago`;
  if (e.status === 'draft' || e.status === 'sent')
    return n === 0
      ? 'Valid until today'
      : `Valid ${n} more ${n === 1 ? 'day' : 'days'}`;
  return '';
};
const estimateRows = () =>
  [...ESTIMATES].sort((a, b) => (a.issued < b.issued ? 1 : -1));
const estimateTable = (open = null) =>
  table(
    [
      {
        cls: 'tiny pick',
        label: check(false, 'Select All Estimates'),
        sort: false,
        on: 'f',
      },
      { label: 'Number', cls: 'c-number', on: 'b' },
      { label: 'Client', cls: 'wide', on: 'a' },
      { label: 'Issued', cls: 'low' },
      { label: 'Valid Until', cls: 'c-due' },
      { label: 'Amount', cls: 'end', on: 'c' },
      { label: 'Status', cls: 'c-status', on: 'd' },
      { cls: 'tiny more', on: 'e', sort: false },
    ],
    estimateRows().map(e => {
      const v = validity(e);
      return {
        href: 'estimate-detail',
        cells: [
          check(false, `Select ${e.number || person(e)}`),
          numberCell(e),
          person(e),
          date(e.issued),
          `${date(e.due)}${v ? `<small>${v}</small>` : ''}`,
          `<b class="num">${money(e.total, e.currency)}</b>`,
          badge(e.status),
          dots('Estimate Actions', open?.number === e.number ? open.menu : ''),
        ],
      };
    }),
    { label: 'Estimates', cls: 'estimates' }
  );
const estimatesPage = ({ open = null, none = false, bar = '' } = {}) =>
  appPage({
    active: 'estimates',
    title: 'Estimates',
    sub: plural(none ? 0 : ESTIMATES.length, 'estimate'),
    cls: CLEAN,
    actions: btn('New Estimate', {
      kind: 'primary',
      icon: 'Plus',
      href: 'new-estimate',
    }),
    body: none
      ? blank({
          glyph: 'FileText',
          title: 'No estimates yet',
          text: 'Create an estimate. Convert it into an invoice when the client accepts.',
          action: btn('New Estimate', {
            kind: 'primary',
            href: 'new-estimate',
          }),
        })
      : `${filterBar('Filter estimates…', ['Status', 'Client'])}${estimateTable(open)}${bar}`,
  });
const ESTIMATE_MENU = [
  ['Preview', 'Eye'],
  ['Edit', 'Pencil'],
  ['Duplicate', 'Copy'],
  '-',
  ['Mark as Accepted', 'CircleCheck'],
  ['Mark as Declined', 'CircleX'],
  ['Convert to Invoice', 'FilePlus'],
  '-',
  ['Delete', 'Trash2', 'danger'],
];
const estimateMenu = () => {
  const e = estimateOf('EST-0042');
  return estimatesPage({
    open: {
      number: e.number,
      menu: rowMenu(
        ESTIMATE_MENU,
        'Estimate Actions',
        `Estimate ${e.number} · ${person(e)}`
      ),
    },
    bar: menuScrim,
  });
};

/* ---------- Recurring ---------- */
const byNext = [...RECURRING].sort((a, b) => (a.next < b.next ? -1 : 1));
const switchFor = r =>
  `<button type="button" class="switch" role="switch" aria-checked="${r.active}" aria-label="Active: ${r.name}"></button>`;
const recurringTable = () =>
  table(
    [
      {
        cls: 'tiny pick',
        label: check(false, 'Select All Recurring Invoices'),
        sort: false,
        on: 'f',
      },
      { label: 'Name', cls: 'wide', on: 'a' },
      { label: 'Client', cls: 'c-client', on: 'b' },
      { label: 'Amount', cls: 'end', on: 'c' },
      { label: 'Repeat', cls: 'c-repeat low' },
      { label: 'Next Draft', cls: 'c-next', on: 'd' },
      { label: 'Active', cls: 'c-active', on: 'e' },
      { cls: 'tiny more', sort: false },
    ],
    byNext.map(r => ({
      href: 'recurring-detail',
      shown: r === brandt,
      cells: [
        check(false, `Select ${r.name}`),
        `<b>${r.name}</b>`,
        person(r),
        `<span class="num">${money(r.total, r.currency)}</span>`,
        r.every,
        r.active ? date(r.next) : 'Paused',
        switchFor(r),
        dots('Recurring Invoice Actions'),
      ],
    })),
    { label: 'Recurring invoices', cls: 'recurring' }
  );
const recurringPage = ({ cls = '', ...more } = {}, none = false) =>
  appPage({
    active: 'recurring',
    title: 'Recurring',
    sub: plural(none ? 0 : RECURRING.length, 'recurring invoice'),
    cls: `${CLEAN} ${cls}`.trim(),
    actions: btn('New Recurring Invoice', {
      kind: 'primary',
      icon: 'Plus',
      href: 'recurring-edit',
    }),
    body: none
      ? blank({
          glyph: 'Repeat',
          title: 'No recurring invoices yet',
          text: 'Manta creates drafts while the app is open. Nothing is sent automatically.',
          action: btn('New Recurring Invoice', {
            kind: 'primary',
            href: 'recurring-edit',
          }),
        })
      : `${filterBar('Filter recurring…', ['Status', 'Client'])}${recurringTable()}`,
    ...more,
  });
const brandt = RECURRING.find(r => r.id === 'brandt-chairs');
const monthsFrom = (key, n) => {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
};
const recurringDetail = () => {
  const r = brandt,
    c = clientOf(r.client),
    made = INVOICES.filter(i => i.recurring === r.name);
  return recurringPage({
    cls: 'over-sheet',
    sheet: sheet({
      title: r.name,
      sub: c.name,
      close: 'recurring',
      body: `<div class="figure"><span>Amount</span><strong class="num">${money(r.total, r.currency)}</strong><span class="figure-sub">${r.every}</span></div><section class="part"><h3>Schedule</h3>${rows(
        [
          ['Next Draft', date(r.next)],
          ['Start Date', date(monthsFrom(r.next, -12))],
          ['End Date', 'No End Date'],
        ]
      )}</section><section class="part"><h3>Items</h3><ul class="list boxed">${r.lines.map(l => `<li><span>${l.name} ${l.description}</span><span class="dim num">${l.qty} × ${money(l.price, r.currency)}</span></li>`).join('')}</ul></section><section class="part"><h3>Created Invoices</h3><ul class="list boxed">${made.map(i => `<li><span><b>${date(i.issued)}</b> <span class="dim">${i.number || 'No number yet'}</span></span>${badge(i.status)}<span class="num">${money(i.total, i.currency)}</span></li>`).join('')}</ul></section>`,
      foot: `${moreBtn('Recurring Invoice Actions')}<span class="grow"></span>${btn('Close', { kind: 'ghost', href: 'recurring' })}${btn('Edit Schedule', { kind: 'primary', href: 'recurring-edit' })}`,
    }),
  });
};
const recurringEdit = () => {
  const r = brandt,
    c = clientOf(r.client);
  const field = (label, control, id) =>
    `<div class="field"><label${id ? ` for="${id}"` : ''}>${label}</label>${control}</div>`;
  const dateBtn = text =>
    `<button type="button" class="btn outline date">${icon('Calendar')}<span>${text}</span></button>`;
  return recurringPage({
    cls: 'over-sheet',
    sheet: sheet({
      title: 'Edit Recurring Invoice',
      sub: c.name,
      close: 'recurring-detail',
      body: `<section class="part"><h3>Schedule</h3>${field('Name', `<input id="rec-name" value="${r.name}" data-focus>`, 'rec-name')}<div class="grid-2">${field('Repeat Every', '<input id="rec-every" inputmode="numeric" value="1">', 'rec-every')}${field('Interval', `<button type="button" id="rec-interval" class="control">${r.every}${icon('ChevronDown')}</button>`, 'rec-interval')}${field('Start Date', dateBtn(date(monthsFrom(r.next, -12))))}${field('End Date (Optional)', dateBtn('No End Date'))}</div><div class="active-card"><div class="between"><b>Active</b>${switchFor(r)}</div><p class="hint">Paused templates create no drafts.</p></div></section><section class="part"><h3>Summary</h3>${rows(
        [
          ['Client', c.name],
          ['Items', plural(r.lines.length, 'item')],
          ['Amount', money(r.total, r.currency)],
        ]
      )}</section><section class="part"><h3>Next Drafts</h3><ul class="list boxed drafts">${[0, 1, 2].map(n => `<li>${icon('CalendarClock')}<span>${date(monthsFrom(r.next, n))}</span></li>`).join('')}</ul></section>`,
      foot: `${btn('Cancel', { href: 'recurring-detail' })}${btn('Save', { kind: 'primary', href: 'recurring' })}`,
    }),
  });
};

/* ---------- Dashboard ---------- */
const dayLabel = new Date(`${TODAY}T00:00:00Z`).toLocaleDateString('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});
const SAID = {
  overdue: ['CircleAlert', 'overdue'],
  pending: ['Clock', 'pending'],
  draft: ['PencilLine', 'draft'],
};
const pill = (kind, text) =>
  `<span class="pill" data-tone="${SAID[kind][1]}">${icon(kind === 'overdue' ? 'TriangleAlert' : SAID[kind][0])}${text}</span>`;
const greeting = () => {
  const waiting = KPI.outstandingCount - KPI.overdueCount;
  const parts = [
    KPI.overdueCount
      ? pill('overdue', `${plural(KPI.overdueCount, 'overdue invoice')}`)
      : '',
    waiting ? pill('pending', `${waiting} awaiting payment`) : '',
    KPI.drafts ? pill('draft', plural(KPI.drafts, 'draft')) : '',
  ].filter(Boolean);
  const text = parts
    .map((p, n) =>
      n > 0 && n === parts.length - 1
        ? `<span class="dim"> and </span>${p}`
        : n > 0
          ? ` ${p}`
          : p
    )
    .join('');
  return `<div class="greeting">Good morning, you have ${text}</div>`;
};
const STEPS = [
  ['Add Your Business Name', 'Edit Business Profile', 'settings-profile'],
  ['Add Your Logo', 'Upload Logo', 'settings-profile'],
  ['Add Your First Client', 'Add Client', 'clients'],
  ['Create Your First Invoice', 'New Invoice', 'new-invoice'],
  ['Export Your First PDF', 'Preview and Export PDF', 'preview'],
];
const checklist = done => {
  const count = done.filter(Boolean).length;
  return `<section class="card checklist" aria-label="Get started with Manta"><header><div><h2>Get started with Manta</h2><p>${count} of 5 done</p></div>${iconBtn('X', 'Dismiss Checklist')}</header><ol aria-label="Setup steps">${STEPS.map(([text, link, href], n) => `<li${done[n] ? ' class="done"' : ''}>${icon(done[n] ? 'CircleCheck' : 'Circle')}<span>${text}</span>${done[n] ? '' : n === 4 && count === 0 ? '<small class="hint-inline">(Create an invoice first)</small>' : `<a class="btn link" href="${href}.html">${link}</a>`}</li>`).join('')}</ol></section>`;
};
const currencyField =
  '<div class="field currency"><label for="dash-currency">Currency</label><button type="button" id="dash-currency" class="control">EUR' +
  icon('ChevronDown') +
  '</button></div>';
const kpiCards = empty => {
  const dash = '<span aria-label="No data">—</span>';
  const cards = [
    [
      'Outstanding',
      empty ? dash : money(KPI.outstanding),
      empty ? '' : plural(KPI.outstandingCount, 'invoice'),
    ],
    [
      'Overdue',
      empty ? dash : money(KPI.overdue),
      empty ? '' : plural(KPI.overdueCount, 'invoice'),
      true,
    ],
    ['Paid This Month', empty ? dash : money(KPI.paidThisMonth), ''],
    ['Drafts', empty ? dash : String(KPI.drafts), ''],
  ];
  return `<div class="kpis">${cards.map(([t, v, s, late]) => `<section class="card kpi"><h2${late ? ' class="late"' : ''}>${late ? icon('CircleAlert') : ''}${t}</h2><p class="kpi-value num">${v}</p>${s ? `<p class="kpi-sub">${s}</p>` : ''}</section>`).join('')}</div>`;
};
const chart = () => {
  const top = Math.max(...PAID_BY_MONTH.map(([, v]) => v));
  const nice = Math.ceil(top / 1000) * 1000;
  return `<section class="chart" aria-labelledby="chart-title"><h2 id="chart-title">Payments in the Last 6 Months</h2><figure><div class="bars" aria-hidden="true">${PAID_BY_MONTH.map(([m, v]) => `<div class="bar-col"><span class="bar-value num">${Math.round(v).toLocaleString('en-US')}</span><i class="bar" style="--h:${(v / nice).toFixed(4)}"></i><span class="bar-month">${m}</span></div>`).join('')}</div><table class="sr-only"><caption>Paid per month, in EUR</caption><thead><tr><th scope="col">Month</th><th scope="col">Paid</th></tr></thead><tbody>${PAID_BY_MONTH.map(([m, v]) => `<tr><th scope="row">${m}</th><td>${money(v)}</td></tr>`).join('')}</tbody></table></figure></section>`;
};
const needs = INVOICES.filter(
  i =>
    i.status === 'overdue' ||
    (/^(pending|partial)$/.test(i.status) &&
      daysTo(i.due) >= 0 &&
      daysTo(i.due) <= 7)
).sort((a, b) => (a.due < b.due ? -1 : 1));
const docRow = (i, key, bell) =>
  `<li><a class="doc-row" href="invoice-detail.html"><span class="doc-main"><b>${person(i)}</b><span class="dim">${i.number} · ${date(key)}</span></span><span class="doc-end">${badge(i.status)}<span class="num">${money(i.total, i.currency)}</span></span></a>${bell ? iconBtn('BellRing', `Send Reminder for ${i.number}`) : ''}</li>`;
const needsList = () =>
  `<section class="doc-list"><h2>Needs Attention</h2><ul>${needs.map(i => docRow(i, i.due, true)).join('')}</ul></section>`;
const recent = INVOICES.slice(0, 5);
const recentList = () =>
  `<section class="doc-list"><h2>Recent Invoices</h2><ul>${recent.map(i => docRow(i, i.issued, false)).join('')}</ul><a class="btn link" href="invoices.html">View All Invoices</a></section>`;
const boxed = (title, text, action = '') =>
  `<section class="card hollow"><h2>${title}</h2><p>${text}</p>${action}</section>`;
const dashboard = ({ done = null, empty = false } = {}) =>
  appPage({
    active: 'dashboard',
    title: 'Dashboard',
    sub: dayLabel,
    cls: `${CLEAN} dash`,
    body: `<div class="dash-body">${empty ? '' : greeting()}${done ? checklist(done) : ''}${empty ? '' : currencyField}${kpiCards(empty)}${empty ? boxed('Payments in the Last 6 Months', 'No payments in the last 6 months') : chart()}<div class="dash-lists">${empty ? `${boxed('Needs Attention', 'Nothing needs attention')}${boxed('Recent Invoices', 'No invoices yet', btn('New Invoice', { kind: 'primary', href: 'new-invoice' }))}` : `${needsList()}${recentList()}`}</div></div>`,
  });

const ALL = [
  ['1920', 600],
  ['1440', 470],
  ['820', 260],
  ['390', 190],
];
export default {
  key: 'sales',
  order: 1,
  area: 'app',
  label: 'Sales',
  dark: true,
  os: true,
  board: [
    ['1440', 470],
    ['800', 260],
    ['390', 190],
  ],
  pages: [
    {
      key: 'dashboard',
      label: 'Dashboard',
      board: ALL,
      draw: () => dashboard(),
    },
    {
      key: 'dashboard-checklist',
      label: 'Dashboard, with checklist',
      draw: () => dashboard({ done: [true, false, true, true, false] }),
    },
    {
      key: 'dashboard-empty',
      label: 'Dashboard, first start',
      draw: () =>
        dashboard({ done: [false, false, false, false, false], empty: true }),
    },
    {
      key: 'invoices',
      label: 'Invoices',
      board: ALL,
      draw: () => invoicesPage(),
    },
    {
      key: 'invoices-selected',
      label: 'Invoices, two selected',
      draw: selected,
    },
    { key: 'invoice-menu', label: 'Invoice, row menu', draw: invoiceMenu },
    {
      key: 'invoices-no-results',
      label: 'Invoices, no results',
      draw: () => invoicesPage({}, { query: 'brass' }),
    },
    {
      key: 'invoices-empty',
      label: 'Invoices, none yet',
      draw: () => invoicesPage({}, { nothing: true }),
    },
    { key: 'invoice-detail', label: 'Invoice, open', draw: invoiceDetail },
    { key: 'record-payment', label: 'Record payment', draw: recordPayment },
    {
      key: 'credit-notes',
      label: 'Credit notes',
      draw: () => invoicesPage({}, { tab: 'credit' }),
    },
    {
      key: 'credit-note-detail',
      label: 'Credit note, open',
      draw: creditDetail,
    },
    { key: 'undo-toast', label: 'Invoice deleted, undo', draw: deleted },
    { key: 'estimates', label: 'Estimates', draw: () => estimatesPage() },
    { key: 'estimate-menu', label: 'Estimate, row menu', draw: estimateMenu },
    {
      key: 'estimates-empty',
      label: 'Estimates, none yet',
      draw: () => estimatesPage({ none: true }),
    },
    { key: 'recurring', label: 'Recurring', draw: () => recurringPage() },
    {
      key: 'recurring-detail',
      label: 'Recurring, open',
      draw: recurringDetail,
    },
    {
      key: 'recurring-edit',
      label: 'Recurring, edit schedule',
      draw: recurringEdit,
    },
    {
      key: 'recurring-empty',
      label: 'Recurring, none yet',
      draw: () => recurringPage({}, true),
    },
  ],
};
