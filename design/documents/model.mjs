// The facts of the sample documents, in the form that preview/designs/model.mjs prints. The reminder, the statement and
// the receipt are planned: the product does not print them, so their texts (planned.json) and their tables are only here.
import fs from 'node:fs';
import i18next from 'i18next';
import { mark } from '../shared/kit.mjs';
import { BUSINESS, TODAY, clientOf, invoiceOf } from '../shared/data.mjs';
import {
  escapeHtml as esc,
  model as base,
} from '../../preview/designs/model.mjs';
import {
  addDays,
  daysBetween as between,
} from '../../preview/designs/days.mjs';

const REPO = new URL('../../', import.meta.url);
const json = file => JSON.parse(fs.readFileSync(new URL(file, REPO), 'utf8'));
const CURRENCIES = json('libs/currencies.json');
const PLANNED = json('design/documents/planned.json');
const i18n = i18next.createInstance();
i18n.init({
  initAsync: false,
  lng: 'en',
  interpolation: { escapeValue: false },
  resources: Object.fromEntries(
    ['en', 'de'].map(lang => [
      lang,
      Object.fromEntries(
        ['preview', 'form', 'items', 'invoices', 'document'].map(ns => [
          ns,
          json(`i18n/${lang}/${ns}.json`),
        ])
      ),
    ])
  ),
});
for (const lang of ['en', 'de'])
  i18n.addResourceBundle(lang, 'document', PLANNED[lang], true);

const UNITS = json('i18n/en/items.json').units;
/** The sample data has the English name of a unit; the paper shows it in its own language. */
const unitName = (name, t) => {
  const code = Object.keys(UNITS).find(k => UNITS[k] === name);
  return code ? t(`items:units:${code}`) : name;
};
const round = n => Math.round(n * 100) / 100;

const SIZES = { 500: '1.175em', 400: '1.1em', 300: '1.025em', 200: '.95em' };
const LANG = {
  en: { dateFormat: 'MM/DD/YYYY', separator: 'commaDot', placement: 'before' },
  de: { dateFormat: 'DD.MM.YYYY', separator: 'dotComma', placement: 'after' },
};

export const model = (doc, options = {}) => {
  const lang = options.lang === 'de' ? 'de' : 'en';
  const fmt = {
    ...LANG[lang],
    ...Object.fromEntries(
      ['dateFormat', 'separator', 'placement']
        .filter(k => options[k])
        .map(k => [k, options[k]])
    ),
  };
  const t = i18n.getFixedT(lang);
  const kind = doc.kind ?? 'invoice';
  const seller = options.seller ?? BUSINESS;
  const client =
    typeof doc.client === 'string' ? clientOf(doc.client) : doc.client;
  const currency = doc.currency ?? client.currency ?? 'EUR';
  const decimal = text =>
    fmt.separator === 'dotComma'
      ? text.replace(/[,.]/g, c => (c === ',' ? '.' : ','))
      : text;
  const number = n =>
    decimal(
      n.toLocaleString('en', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    );
  const date = key => {
    if (!key) return '';
    const [y, mo, d] = key.split('-');
    return fmt.dateFormat.replace('YYYY', y).replace('MM', mo).replace('DD', d);
  };
  const country = code =>
    new Intl.DisplayNames([lang], { type: 'region' }).of(code);
  const partyOf = p => {
    const zipCity =
      p.countryCode === 'US' ? `${p.city} ${p.zip}` : `${p.zip} ${p.city}`;
    return {
      company: p.company ?? p.name,
      person: p.company === undefined ? p.person : p.name,
      email: p.email,
      phone: p.phone,
      street: p.street,
      zipCity,
      address: [
        p.street,
        zipCity,
        p.countryCode === 'DE' || p.country ? country(p.countryCode) : '',
      ].filter(Boolean),
    };
  };
  const rate = doc.vat ?? 0;
  const subtotal = doc.subtotal ?? 0;
  const facts = {
    ...doc,
    kind,
    currency,
    symbol:
      options.useSymbol === false
        ? currency
        : (CURRENCIES[currency]?.symbol ?? currency),
    creditedOn: doc.credits && invoiceOf(doc.credits)?.issued,
    days: doc.term,
    lines: (doc.lines ?? []).map(l => ({
      name: l.name,
      desc: l.description,
      qty: decimal(String(l.qty)),
      unit: unitName(l.unit, t),
      price: l.price,
      total: l.total,
    })),
    subtotal,
    discount: doc.discount && { percent: doc.discount, amount: doc.off },
    taxes: [
      {
        category: rate === 0 ? 'Z' : 'S',
        rate,
        base: round(subtotal - (doc.off ?? 0)),
        amount: doc.tax ?? 0,
      },
    ],
    total: doc.total ?? 0,
    seller: {
      ...partyOf(seller),
      website: seller.website,
      iban: seller.iban,
      bic: seller.bic,
      account: seller.name,
      taxId: seller.taxNumber,
      vatId: seller.vatId,
    },
    buyer: {
      ...partyOf(client),
      buyerRef: client.buyerReference,
      vatId: client.vatId,
    },
  };
  const M = i18n.getResourceBundle(lang, 'document');
  const m = base(facts, {
    ...{ lang, t, M, number, date, placement: fmt.placement },
    logo: (flat = false) => options.logo ?? mark({ flat }),
    other: () => model(doc, { ...options, lang: lang === 'de' ? 'en' : 'de' }),
    opt: {
      accent: options.accent ?? '#006EB0',
      fontSize: SIZES[options.fontSize ?? '200'] ?? '.875em',
      logoSize: options.logoSize ?? 20,
      align:
        { top: 'flex-start', bottom: 'flex-end' }[options.align] ?? 'center',
      showLogo: options.showLogo !== false,
      showRecipient: options.showRecipient !== false,
      showBuyerReference: options.showBuyerReference !== false,
      size: options.size === 'letter' ? 'letter' : 'a4',
    },
  });
  // Minimal and Business print the bank account in one line, and only where the document asks for money.
  if (/^(invoice|reminder|statement)$/.test(kind))
    m.seller.bank = m.labelled(
      t('preview:einvoice:bank'),
      `${seller.iban} / ${seller.bic} (${seller.name})`
    );
  if (/^(invoice|estimate|creditNote)$/.test(kind))
    return {
      ...m,
      // The product prints a note only for its own payment terms, not for a custom due date.
      termNote:
        kind === 'invoice' &&
        i18n.exists(`form:fields:dueDate:paymentTerms:net${doc.term}`, {
          lng: lang,
        })
          ? t(`form:fields:dueDate:paymentTerms:net${doc.term}:description`)
          : '',
    };

  m.title = M[kind];
  m.letter = undefined;
  const { money } = m;
  let cols, rows;
  if (kind === 'reminder') {
    const inv = doc.invoice;
    const over = between(inv.due, doc.issued);
    const pay = addDays(doc.issued, 7);
    cols = [
      { k: 'n', label: M.invoiceNo, w: 'w15' },
      { k: 'issued', label: M.issued, w: 'w15' },
      { k: 'due', label: t('preview:common:due'), w: 'w15' },
      { k: 'days', label: M.daysOver, w: 'w15', num: true },
      { k: 'amt', label: M.openAmount, w: 'w20', num: true },
    ];
    const row = {
      n: inv.number,
      name: inv.number,
      desc: '',
      amt: money(inv.balance),
      lead: `${inv.number} · ${date(inv.issued)}`,
      cells: [
        inv.number,
        date(inv.issued),
        date(inv.due),
        String(over),
        money(inv.balance),
      ],
    };
    Object.assign(m, {
      cols,
      rows: [row],
      over,
      payBy: date(pay),
      invoice: inv,
    });
    m.sums = [
      {
        k: 'total',
        label: M.openAmount,
        value: money(inv.balance),
        raw: inv.balance,
      },
    ];
    m.meta = [
      { k: 'date', label: M.date, value: date(doc.issued) },
      { k: 'inv', label: M.invoiceNo, value: inv.number },
      { k: 'due', label: t('preview:common:due'), value: date(inv.due) },
    ];
    m.letter = {
      subject: `${M.reminder}: ${inv.number}`,
      hello: `Dear ${client.name},`,
      paragraphs: [
        `Our records show that invoice ${inv.number} of ${date(inv.issued)} for ${money(inv.total)} was due on ${date(inv.due)}. It is now ${over} days overdue.`,
        `Please transfer the open amount of ${money(inv.balance)} by ${date(pay)}. Use the invoice number as the payment reference. If you have paid in the meantime, please ignore this letter.`,
      ],
      bye: 'Kind regards,',
      who: seller.person,
    };
  }
  if (kind === 'statement') {
    const items = doc.items.map(i => ({
      ...i,
      past: between(i.due, doc.issued),
    }));
    // The columns of plan 049: not yet due is current.
    const bucketOf = p =>
      p <= 0 ? 0 : p <= 30 ? 1 : p <= 60 ? 2 : p <= 90 ? 3 : 4;
    const unit = lang === 'de' ? 'Tage' : 'days';
    const labels = [
      lang === 'de' ? 'Nicht fällig' : 'Current',
      ...['1–30', '31–60', '61–90', '90+'].map(r => `${r} ${unit}`),
    ];
    const buckets = labels.map((label, k) => ({
      label,
      raw: round(
        items
          .filter(i => bucketOf(i.past) === k)
          .reduce((s, i) => s + i.balance, 0)
      ),
    }));
    const total = round(items.reduce((s, i) => s + i.balance, 0));
    cols = [
      { k: 'n', label: M.invoiceNo, w: 'w15' },
      { k: 'issued', label: M.issued, w: 'w15' },
      { k: 'due', label: t('preview:common:due'), w: 'w15' },
      { k: 'days', label: M.daysPast, w: 'w15', num: true },
      { k: 'amt', label: M.openAmount, w: 'w20', num: true },
    ];
    rows = items.map(i => ({
      n: i.number,
      name: i.number,
      desc: '',
      amt: money(i.balance),
      raw: i.balance,
      bucket: bucketOf(i.past),
      lead: `${i.number} · ${date(i.due)} · ${i.past}`,
      cells: [
        i.number,
        date(i.issued),
        date(i.due),
        String(Math.max(i.past, 0)),
        money(i.balance),
      ],
    }));
    Object.assign(m, {
      cols,
      rows,
      buckets: buckets.map(b => ({ ...b, value: money(b.raw) })),
      items,
    });
    m.sums = [
      { k: 'total', label: M.bucketTotal, value: money(total), raw: total },
    ];
    m.meta = [
      { k: 'date', label: M.asOf, value: date(doc.issued) },
      { k: 'inv', label: M.open, value: String(items.length) },
    ];
    m.letter = {
      subject: `${M.statement} ${date(doc.issued)}`,
      hello: `Dear ${client.name},`,
      paragraphs: [
        `This is the list of open invoices for ${client.company || client.name} as of ${date(doc.issued)}. The amounts are in ${currency}.`,
        'Please transfer overdue items and use each invoice number as the payment reference. If an item is already paid, tell us and we will check it.',
      ],
      bye: 'Kind regards,',
      who: seller.person,
    };
  }
  if (kind === 'receipt') {
    const inv = doc.invoice;
    const pay = doc.payment;
    cols = [
      { k: 'n', label: M.forInvoice, w: 'w20' },
      { k: 'item', label: t('preview:common:itemDescription') },
      { k: 'amt', label: M.amount, w: 'w20', num: true },
    ];
    const names = inv.lines
      .map(l => `${l.name}${l.qty > 1 ? ` × ${l.qty}` : ''}`)
      .join(', ');
    const row = {
      n: inv.number,
      name: esc(names),
      desc: '',
      amt: money(pay.amount),
      lead: `${inv.number} ${esc(names)}`,
      cells: [inv.number, esc(names), money(pay.amount)],
    };
    Object.assign(m, { cols, rows: [row], payment: pay, invoice: inv });
    m.sums = [
      {
        k: 'subtotal',
        label: M.invoiceTotal,
        value: money(inv.total),
        raw: inv.total,
      },
      {
        k: 'total',
        label: M.received,
        note: `${date(pay.date)} · ${pay.method}`,
        value: money(pay.amount),
        raw: pay.amount,
      },
      {
        k: 'balance',
        label: t('preview:common:balanceDue'),
        value: money(round(inv.total - pay.amount)),
        raw: round(inv.total - pay.amount),
      },
    ];
    m.meta = [
      { k: 'date', label: M.date, value: date(pay.date) },
      { k: 'inv', label: M.invoiceNo, value: inv.number },
      { k: 'method', label: M.method, value: pay.method },
    ];
    m.letter = {
      subject: '',
      hello: '',
      paragraphs: [M.withThanks],
      bye: '',
      who: '',
    };
  }
  return m;
};
