// The facts that every design uses: one business, its clients, items and documents. All names are invented.
// The totals are calculated from the lines, so a number is the same on each page.
export const TODAY = '2026-12-21';

export const BUSINESS = {
  name: 'Kestrel Joinery',
  person: 'Mara Voss',
  email: 'mara@kestreljoinery.example',
  phone: '+49 40 5550 0142',
  website: 'kestreljoinery.example',
  street: 'Ottenser Werkhof 14',
  zip: '22765',
  city: 'Hamburg',
  country: 'Germany',
  countryCode: 'DE',
  vatId: 'DE123456788',
  taxNumber: '41/123/45678',
  iban: 'DE02 1203 0000 0000 2020 51',
  bic: 'BYLADEM1001',
};

export const VAT = { name: 'VAT', rate: 19 };
export const VAT_REDUCED = { name: 'Reduced VAT', rate: 7 };

const client = (
  id,
  company,
  name,
  email,
  phone,
  street,
  zip,
  city,
  country,
  countryCode,
  extra = {}
) => ({
  id,
  company,
  name,
  email,
  phone,
  street,
  zip,
  city,
  country,
  countryCode,
  currency: 'EUR',
  ...extra,
});
export const CLIENTS = [
  client(
    'nordlicht',
    'Café Nordlicht',
    'Jonas Petersen',
    'jonas@cafe-nordlicht.example',
    '+49 40 5550 0177',
    'Bahrenfelder Str. 88',
    '22765',
    'Hamburg',
    'Germany',
    'DE',
    { vatId: 'DE136695976' }
  ),
  client(
    'haddad',
    'Elbe Dental Practice',
    'Amira Haddad',
    'office@elbe-dental.example',
    '+49 40 5550 0131',
    'Palmaille 21',
    '22767',
    'Hamburg',
    'Germany',
    'DE'
  ),
  client(
    'lindqvist',
    'Lindqvist & Daughters',
    'Elin Lindqvist',
    'elin@lindqvist.example',
    '+46 31 555 01 20',
    'Magasinsgatan 9',
    '411 18',
    'Gothenburg',
    'Sweden',
    'SE',
    { vatId: 'SE556677889901' }
  ),
  client(
    'marchetti',
    'Studio Marchetti',
    'Paolo Marchetti',
    'paolo@studiomarchetti.example',
    '+39 02 5550 0164',
    'Via Tortona 31',
    '20144',
    'Milan',
    'Italy',
    'IT',
    { vatId: 'IT00743110157' }
  ),
  client(
    'altona',
    'Altona Public Library',
    'Katrin Wolff',
    'rechnung@altona-library.example',
    '+49 40 5550 0105',
    'Ottenser Hauptstr. 10',
    '22765',
    'Hamburg',
    'Germany',
    'DE',
    { buyerReference: '04011000-12345-03' }
  ),
  client(
    'tern',
    'Tern Street Books',
    'Rosa Delgado',
    'rosa@ternstreetbooks.example',
    '+1 503 555 0118',
    '412 NW Tern Street',
    '97209',
    'Portland, OR',
    'United States',
    'US',
    { currency: 'USD' }
  ),
  client(
    'okafor',
    '',
    'Ada Okafor',
    'ada.okafor@mail.example',
    '+49 40 5550 0188',
    'Eppendorfer Weg 203',
    '20253',
    'Hamburg',
    'Germany',
    'DE'
  ),
  client(
    'brandt',
    'Brandt Shipping',
    'Lars Brandt',
    'accounts@brandt-shipping.example',
    '+49 40 5550 0150',
    'Große Elbstraße 47',
    '22767',
    'Hamburg',
    'Germany',
    'DE',
    { vatId: 'DE129273398' }
  ),
];

const item = (id, name, description, price, unit, tax = VAT) => ({
  id,
  name,
  description,
  price,
  unit,
  tax,
  currency: 'EUR',
});
export const ITEMS = [
  item(
    'shelving',
    'Oak shelving',
    'Solid oak, 28 mm, with hidden brackets',
    240,
    'Metre'
  ),
  item(
    'table',
    'Reading table',
    'Ash, 180 × 80 cm, with rounded edges',
    1450,
    'Unit'
  ),
  item('counter', 'Counter top', 'Oiled oak, 40 mm, cut to size', 680, 'Metre'),
  item('fitting', 'Fitting on site', 'Two people with tools', 64, 'Hour'),
  item(
    'drawing',
    'Design drawing',
    'Measured drawing with two rounds of changes',
    72,
    'Hour'
  ),
  item(
    'repair',
    'Chair repair',
    'New joints and glue, original finish kept',
    95,
    'Unit'
  ),
  item(
    'finish',
    'Hard wax oil finish',
    'Per square metre, two coats',
    28,
    'Unit'
  ),
  item('delivery', 'Delivery in Hamburg', 'Van and one person', 85, 'Lump Sum'),
  item(
    'freight',
    'Delivery in the EU',
    'Crated, with insurance',
    320,
    'Lump Sum'
  ),
  item('care', 'Wood care kit', 'Oil, cloth and instructions', 24, 'Unit'),
];

export const clientOf = id => CLIENTS.find(c => c.id === id);
export const itemOf = id => ITEMS.find(i => i.id === id);
/** The company, or the person when there is no company. The app's lists show the person. */
export const nameOf = id => clientOf(id).company || clientOf(id).name;

/* ---------- Money and dates ---------- */
export const money = (n, code = 'EUR') =>
  `${code}\u00a0${n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const amount = n =>
  n.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const DAY = 86400000;
const at = key => new Date(`${key}T00:00:00Z`);
export const addDays = (key, n) =>
  new Date(at(key).getTime() + n * DAY).toISOString().slice(0, 10);
export const daysTo = key => Math.round((at(key) - at(TODAY)) / DAY);
/** 21 Dec 2026 */
export const day = key =>
  at(key).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
/** 12/21/2026, the product's default date format */
export const date = key =>
  at(key).toLocaleDateString('en-US', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
export const plural = (n, one, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

/* ---------- Documents ---------- */
const round = n => Math.round(n * 100) / 100;
/** line('shelving', 4) uses the catalog price; a third value replaces it. */
const line = (id, qty, price) => {
  const i = itemOf(id);
  return {
    ...i,
    qty,
    price: price ?? i.price,
    total: round(qty * (price ?? i.price)),
  };
};
const totals = (lines, discount = 0, vat = VAT.rate) => {
  const subtotal = round(lines.reduce((sum, l) => sum + l.total, 0));
  const off = round((subtotal * discount) / 100);
  const tax = round(((subtotal - off) * vat) / 100);
  return {
    subtotal,
    discount,
    off,
    vat,
    tax,
    total: round(subtotal - off + tax),
  };
};
const makeDoc =
  kind =>
  (number, client, issued, term, status, lines, extra = {}) => {
    const c = clientOf(client);
    const sums = totals(
      lines,
      extra.discount,
      extra.vat ?? (c.countryCode === 'DE' ? VAT.rate : 0)
    );
    const payments =
      extra.payments ??
      (status === 'paid'
        ? [
            {
              date: addDays(issued, Math.min(term, 12)),
              amount: sums.total,
              method: 'Bank transfer',
            },
          ]
        : []);
    const paid = round(payments.reduce((sum, p) => sum + p.amount, 0));
    const credited = extra.credited ?? 0;
    return {
      kind,
      number,
      client,
      currency: c.currency,
      issued,
      due: addDays(issued, term),
      term,
      status,
      lines,
      note: '',
      ...sums,
      ...extra,
      payments,
      paid,
      credited,
      balance: /^(draft|refunded|cancelled)$/.test(status)
        ? 0
        : round(sums.total - paid - credited),
    };
  };
const invoice = makeDoc('invoice');
const NOTE =
  'Thank you. Please use the invoice number as the payment reference.';

/** Newest first. `status` is what the list shows. */
export const INVOICES = [
  invoice(
    '',
    'brandt',
    '2026-12-21',
    14,
    'draft',
    [line('repair', 6), line('delivery', 1)],
    { recurring: 'Brandt chair service' }
  ),
  invoice(
    'INV-0148',
    'nordlicht',
    '2026-12-18',
    14,
    'pending',
    [
      line('counter', 3.5),
      line('shelving', 4),
      line('fitting', 9),
      line('delivery', 1),
    ],
    { note: NOTE }
  ),
  invoice(
    'INV-0147',
    'altona',
    '2026-12-15',
    30,
    'pending',
    [line('table', 4), line('fitting', 6), line('delivery', 1)],
    { note: NOTE }
  ),
  invoice('INV-0146', 'tern', '2026-12-10', 30, 'pending', [
    line('drawing', 14, 85),
    line('care', 10, 26),
  ]),
  invoice(
    'INV-0145',
    'lindqvist',
    '2026-12-04',
    30,
    'partial',
    [line('table', 2), line('freight', 1)],
    {
      payments: [{ date: '2026-12-09', amount: 1500, method: 'Bank transfer' }],
      note: NOTE,
    }
  ),
  invoice('INV-0144', 'okafor', '2026-11-27', 14, 'overdue', [
    line('shelving', 3.2),
    line('finish', 5),
    line('fitting', 4),
  ]),
  invoice(
    'INV-0143',
    'haddad',
    '2026-11-20',
    14,
    'paid',
    [line('counter', 2.4), line('fitting', 6), line('delivery', 1)],
    {
      payments: [
        { date: '2026-12-02', amount: 2500.19, method: 'Bank transfer' },
      ],
    }
  ),
  invoice('INV-0142', 'brandt', '2026-11-12', 14, 'overdue', [
    line('repair', 8),
    line('delivery', 1),
  ]),
  invoice(
    'INV-0141',
    'marchetti',
    '2026-11-05',
    30,
    'paid',
    [line('drawing', 18), line('care', 4)],
    {
      payments: [{ date: '2026-12-03', amount: 1392, method: 'Bank transfer' }],
    }
  ),
  invoice('INV-0140', 'nordlicht', '2026-10-28', 14, 'paid', [
    line('shelving', 6),
    line('fitting', 8),
  ]),
  invoice(
    'INV-0139',
    'altona',
    '2026-10-19',
    30,
    'paid',
    [line('table', 2), line('delivery', 1)],
    { discount: 5 }
  ),
  invoice(
    'INV-0138',
    'haddad',
    '2026-10-06',
    14,
    'refunded',
    [line('repair', 3)],
    { payments: [] }
  ),
  invoice('INV-0137', 'tern', '2026-09-22', 30, 'paid', [
    line('drawing', 10, 85),
  ]),
  invoice('INV-0136', 'okafor', '2026-09-09', 14, 'cancelled', [
    line('finish', 12),
  ]),
];
export const CREDIT_NOTES = [
  makeDoc('creditNote')(
    'CN-0009',
    'haddad',
    '2026-10-14',
    0,
    'issued',
    [line('repair', 3)],
    { credits: 'INV-0138' }
  ),
  makeDoc('creditNote')(
    'CN-0008',
    'nordlicht',
    '2026-09-03',
    0,
    'issued',
    [line('care', 2)],
    { credits: 'INV-0131' }
  ),
  makeDoc('creditNote')(
    '',
    'brandt',
    '2026-12-17',
    0,
    'draft',
    [line('delivery', 1)],
    { credits: 'INV-0142' }
  ),
];
export const ESTIMATES = [
  makeDoc('estimate')(
    'EST-0042',
    'marchetti',
    '2026-12-17',
    30,
    'sent',
    [line('table', 6), line('freight', 1), line('drawing', 8)],
    {
      note: 'Prices include crating. Delivery takes about six weeks after you accept.',
    }
  ),
  makeDoc('estimate')('EST-0041', 'haddad', '2026-12-11', 30, 'accepted', [
    line('shelving', 8),
    line('fitting', 10),
    line('delivery', 1),
  ]),
  makeDoc('estimate')(
    'EST-0040',
    'nordlicht',
    '2026-12-01',
    14,
    'converted',
    [
      line('counter', 3.5),
      line('shelving', 4),
      line('fitting', 9),
      line('delivery', 1),
    ],
    { invoice: 'INV-0148' }
  ),
  makeDoc('estimate')('EST-0039', 'okafor', '2026-11-10', 30, 'expired', [
    line('table', 1),
    line('delivery', 1),
  ]),
  makeDoc('estimate')('EST-0038', 'lindqvist', '2026-11-02', 30, 'declined', [
    line('counter', 5),
    line('freight', 1),
  ]),
  makeDoc('estimate')('', 'tern', '2026-12-20', 30, 'draft', [
    line('drawing', 6, 85),
  ]),
];
const recurring = (id, name, client, every, next, active, lines) => ({
  id,
  name,
  client,
  every,
  next,
  active,
  lines,
  currency: clientOf(client).currency,
  ...totals(lines, 0, clientOf(client).countryCode === 'DE' ? VAT.rate : 0),
});
export const RECURRING = [
  recurring(
    'brandt-chairs',
    'Brandt chair service',
    'brandt',
    'Monthly',
    '2027-01-21',
    true,
    [line('repair', 6), line('delivery', 1)]
  ),
  recurring(
    'nordlicht-care',
    'Counter care',
    'nordlicht',
    'Quarterly',
    '2027-01-04',
    true,
    [line('finish', 9), line('care', 2)]
  ),
  recurring(
    'altona-check',
    'Library furniture check',
    'altona',
    'Yearly',
    '2027-03-01',
    true,
    [line('fitting', 12)]
  ),
  recurring(
    'tern-drawings',
    'Drawing retainer',
    'tern',
    'Monthly',
    '2027-01-10',
    false,
    [line('drawing', 5, 85)]
  ),
];

export const invoiceOf = number => INVOICES.find(i => i.number === number);
export const estimateOf = number => ESTIMATES.find(e => e.number === number);
export const invoicesOf = id => INVOICES.filter(i => i.client === id);
/** Open balance for each currency, for example { EUR: 1200, USD: 90 }. Currencies are never added together. */
export const openBy = list =>
  list
    .filter(i => i.balance > 0)
    .reduce(
      (all, i) => ({
        ...all,
        [i.currency]: round((all[i.currency] ?? 0) + i.balance),
      }),
      {}
    );
const sum = (list, pick) => round(list.reduce((all, i) => all + pick(i), 0));
const eur = INVOICES.filter(i => i.currency === 'EUR');
const paidIn = month =>
  round(
    eur
      .flatMap(i => i.payments)
      .filter(p => p.date.startsWith(month))
      .reduce((all, p) => all + p.amount, 0)
  );
export const KPI = {
  outstanding: sum(eur, i => i.balance),
  outstandingCount: eur.filter(i => i.balance > 0).length,
  overdue: sum(
    eur.filter(i => i.status === 'overdue'),
    i => i.balance
  ),
  overdueCount: eur.filter(i => i.status === 'overdue').length,
  paidThisMonth: paidIn('2026-12'),
  paidThisMonthCount: eur.filter(i =>
    i.payments.some(p => p.date.startsWith('2026-12'))
  ).length,
  drafts: INVOICES.filter(i => i.status === 'draft').length,
};
/** Payments of the last six months. July to October are older invoices that no page lists. */
export const PAID_BY_MONTH = [
  ['Jul', 3120.5],
  ['Aug', 5264],
  ['Sep', 2410.75],
  ['Oct', 4388.2],
  ['Nov', paidIn('2026-11')],
  ['Dec', paidIn('2026-12')],
];
