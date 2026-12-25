// The documents that the pages of the collection print. Every number comes from shared/data.mjs: the lines are
// catalog items, the totals are calculated with the same rules (rounding to cents, VAT after the discount).
import {
  CREDIT_NOTES,
  INVOICES,
  ITEMS,
  TODAY,
  VAT,
  clientOf,
  estimateOf,
  invoiceOf,
  itemOf,
} from '../shared/data.mjs';

const round = n => Math.round(n * 100) / 100;
const line = (id, qty, price) => {
  const i = itemOf(id);
  return {
    ...i,
    qty,
    price: price ?? i.price,
    total: round(qty * (price ?? i.price)),
  };
};
const add = (key, n) =>
  new Date(new Date(`${key}T00:00:00Z`).getTime() + n * 86400000)
    .toISOString()
    .slice(0, 10);
/** An invoice that data.mjs does not list (older ones, and the long one), built with the same rules. */
const make = (number, client, issued, term, lines, extra = {}) => {
  const c = clientOf(client);
  const subtotal = round(lines.reduce((s, l) => s + l.total, 0));
  const vat = c.countryCode === 'DE' ? VAT.rate : 0;
  const tax = round((subtotal * vat) / 100);
  const total = round(subtotal + tax);
  return {
    kind: 'invoice',
    number,
    client,
    currency: c.currency,
    issued,
    due: add(issued, term),
    term,
    status: 'pending',
    lines,
    note: '',
    subtotal,
    discount: 0,
    off: 0,
    vat,
    tax,
    total,
    payments: [],
    paid: 0,
    credited: 0,
    balance: total,
    ...extra,
  };
};

/** Twenty lines from the catalog: a long job that needs two sheets. */
const LONG_LINES = [
  ['drawing', 12],
  ['shelving', 6],
  ['counter', 2.5],
  ['table', 2],
  ['finish', 14],
  ['fitting', 8],
  ['care', 6],
  ['repair', 4],
  ['delivery', 1],
  ['drawing', 6],
  ['shelving', 3.2],
  ['finish', 9],
  ['fitting', 5],
  ['counter', 1.8],
  ['care', 12],
  ['repair', 3],
  ['table', 1],
  ['finish', 7],
  ['fitting', 4],
  ['delivery', 1],
  ['freight', 1],
  ['drawing', 3],
];
const NOTE =
  'Thank you. Please use the invoice number as the payment reference.';

export const DOCS = {
  invoice: invoiceOf('INV-0148'),
  discount: invoiceOf('INV-0139'),
  partial: invoiceOf('INV-0145'),
  long: make(
    'INV-0149',
    'nordlicht',
    TODAY,
    14,
    LONG_LINES.map(([id, qty]) => line(id, qty)),
    { note: NOTE }
  ),
  estimate: estimateOf('EST-0042'),
  credit: CREDIT_NOTES[0],
  usd: invoiceOf('INV-0146'),
  german: {
    ...invoiceOf('INV-0147'),
    note: 'Vielen Dank. Bitte geben Sie die Rechnungsnummer als Verwendungszweck an.',
  },
  reminder: {
    kind: 'reminder',
    number: '',
    client: 'okafor',
    issued: TODAY,
    invoice: invoiceOf('INV-0144'),
  },
  statement: {
    kind: 'statement',
    number: '',
    client: 'brandt',
    issued: TODAY,
    // INV-0142 is in data.mjs. The three older open invoices of the same client make the other columns of the aging.
    items: [
      make('INV-0121', 'brandt', '2026-08-25', 14, [
        line('repair', 5),
        line('delivery', 1),
      ]),
      make('INV-0129', 'brandt', '2026-09-21', 14, [line('repair', 4)]),
      make('INV-0133', 'brandt', '2026-10-17', 14, [
        line('repair', 6),
        line('delivery', 1),
      ]),
      invoiceOf('INV-0142'),
    ],
  },
  receipt: {
    kind: 'receipt',
    number: 'RC-0001',
    client: 'lindqvist',
    issued: '2026-12-09',
    invoice: invoiceOf('INV-0145'),
    payment: invoiceOf('INV-0145').payments[0],
  },
};

/** Page of the collection -> [document, options]. */
export const SAMPLES = {
  'doc-invoice': [DOCS.invoice, {}],
  'doc-invoice-discount': [DOCS.discount, {}],
  'doc-invoice-partial': [DOCS.partial, {}],
  'doc-invoice-long': [DOCS.long, {}],
  'doc-estimate': [DOCS.estimate, {}],
  'doc-credit-note': [DOCS.credit, {}],
  'doc-letter-size': [DOCS.usd, { size: 'letter' }],
  'doc-german': [DOCS.german, { lang: 'de' }],
  'doc-reminder': [DOCS.reminder, {}],
  'doc-statement': [DOCS.statement, {}],
  'doc-receipt': [DOCS.receipt, {}],
};
export { ITEMS, INVOICES };
