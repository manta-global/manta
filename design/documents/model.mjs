// The facts of one printed document, ready to print: texts, labels, numbers and dates in the language of the paper.
// Every template draws from this model, so the totals, labels and formats are the same on all of them.
import fs from 'node:fs';
import { mark } from '../shared/kit.mjs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { BUSINESS, TODAY, clientOf, invoiceOf } from '../shared/data.mjs';

const REPO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..'
);
const json = file => JSON.parse(fs.readFileSync(path.join(REPO, file), 'utf8'));
const CURRENCIES = json('libs/currencies.json');
const PREVIEW = {
  en: json('i18n/en/preview.json'),
  de: json('i18n/de/preview.json'),
};
const FORM = {
  en: json('i18n/en/form.json').fields,
  de: json('i18n/de/form.json').fields,
};

const ITEMS = {
  en: json('i18n/en/items.json').units,
  de: json('i18n/de/items.json').units,
};
/** The sample data has the English name of a unit; the paper shows it in its own language. */
const unitName = (name, lang) =>
  ITEMS[lang][Object.keys(ITEMS.en).find(k => ITEMS.en[k] === name)] ?? name;

/** Texts that the product does not have yet (reminder, statement, receipt, pages, signature). Plain and short. */
const MORE = {
  en: {
    reminder: 'Payment reminder',
    statement: 'Statement',
    receipt: 'Receipt',
    date: 'Date',
    invoiceNo: 'Invoice',
    issued: 'Issued',
    daysOver: 'Days overdue',
    daysPast: 'Days past due',
    openAmount: 'Open amount',
    page: 'Page {{n}} of {{of}}',
    carried: 'Carried forward',
    brought: 'Brought forward',
    continued: 'continued',
    accepted: 'Accepted by',
    signature: 'Signature',
    signDate: 'Date',
    message: 'Message',
    terms: 'Terms',
    termText: '{{n}} days',
    currencyLabel: 'Currency',
    customerCopy: 'Customer copy',
    thanks: 'Thank you.',
    received: 'Payment received',
    method: 'Method',
    invoiceTotal: 'Invoice total',
    paidToDate: 'Paid to date',
    forInvoice: 'For invoice',
    asOf: 'As of',
    customer: 'Customer',
    from: 'From',
    withThanks: 'Received with thanks.',
    open: 'Open items',
    bucketTotal: 'Total open',
    days: '{{n}} days',
    over90: '90+ days',
    payTo: 'Pay to',
    reference: 'Reference',
    amount: 'Amount',
    status: 'Status',
    paid: 'Paid',
    attention: 'Attention',
    phone: 'Phone',
    email: 'Email',
    web: 'Web',
    quantity: 'Qty',
    unitPrice: 'Unit price',
    description: 'Description',
    item: 'Item',
    number: 'Number',
    dueOn: 'Due on',
    contact: 'Contact',
    bankDetails: 'Bank details',
    taxDetails: 'Tax',
    amountDue: 'Amount due',
    dueDate: 'Due date',
    youOwe: 'to pay',
    estimateTotal: 'Estimate total',
    validFor: 'Valid until',
    creditTo: 'Credit',
    payBy: 'Pay by',
  },
  de: {
    reminder: 'Zahlungserinnerung',
    statement: 'Kontoauszug',
    receipt: 'Quittung',
    date: 'Datum',
    invoiceNo: 'Rechnung',
    issued: 'Ausgestellt',
    daysOver: 'Tage überfällig',
    daysPast: 'Tage überfällig',
    openAmount: 'Offener Betrag',
    page: 'Seite {{n}} von {{of}}',
    carried: 'Übertrag',
    brought: 'Übertrag',
    continued: 'Fortsetzung',
    accepted: 'Angenommen von',
    signature: 'Unterschrift',
    signDate: 'Datum',
    message: 'Nachricht',
    terms: 'Zahlungsziel',
    termText: '{{n}} Tage',
    currencyLabel: 'Währung',
    customerCopy: 'Kundenexemplar',
    thanks: 'Vielen Dank.',
    received: 'Zahlung erhalten',
    method: 'Zahlart',
    invoiceTotal: 'Rechnungsbetrag',
    paidToDate: 'Bisher bezahlt',
    forInvoice: 'Zur Rechnung',
    asOf: 'Stand',
    customer: 'Kunde',
    from: 'Von',
    withThanks: 'Mit Dank erhalten.',
    open: 'Offene Posten',
    bucketTotal: 'Summe offen',
    days: '{{n}} Tage',
    over90: 'Über 90 Tage',
    payTo: 'Zahlung an',
    reference: 'Verwendungszweck',
    amount: 'Betrag',
    status: 'Status',
    paid: 'Bezahlt',
    attention: 'Zu Händen',
    phone: 'Telefon',
    email: 'E-Mail',
    web: 'Web',
    quantity: 'Menge',
    unitPrice: 'Einzelpreis',
    description: 'Beschreibung',
    item: 'Position',
    number: 'Nummer',
    dueOn: 'Fällig am',
    contact: 'Kontakt',
    bankDetails: 'Bankverbindung',
    taxDetails: 'Steuer',
    amountDue: 'Zu zahlen',
    dueDate: 'Fälligkeitsdatum',
    youOwe: 'zu zahlen',
    estimateTotal: 'Angebotssumme',
    validFor: 'Gültig bis',
    creditTo: 'Gutschrift',
    payBy: 'Zahlbar bis',
  },
};

const fill = (text, vars = {}) =>
  text.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? '');
const esc = s =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
const round = n => Math.round(n * 100) / 100;
const at = key => new Date(`${key}T00:00:00Z`);
const DAY = 86400000;
export const addDays = (key, n) =>
  new Date(at(key).getTime() + n * DAY).toISOString().slice(0, 10);
const between = (a, b) => Math.round((at(b) - at(a)) / DAY);

const SIZES = { 500: '1.175em', 400: '1.1em', 300: '1.025em', 200: '.95em' };
const LANG = {
  en: { dateFormat: 'MM/DD/YYYY', separator: 'commaDot', placement: 'before' },
  de: { dateFormat: 'DD.MM.YYYY', separator: 'dotComma', placement: 'after' },
};

/** Splits the rows into sheets. caps: solo (rows when one sheet holds the totals), first, mid, last (rows on the sheet that ends with the totals). */
export const paginate = (rows, { solo, first, mid, last }) => {
  if (rows.length <= solo) return [rows];
  const pages = [rows.slice(0, first)];
  let rest = rows.slice(first);
  while (rest.length > last) {
    pages.push(rest.slice(0, mid));
    rest = rest.slice(mid);
  }
  pages.push(rest);
  return pages;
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
  const P = PREVIEW[lang];
  const F = FORM[lang];
  const kind = doc.kind ?? 'invoice';
  // A paid invoice does not ask for money again.
  const isPaid = kind === 'invoice' && doc.balance === 0;
  const M = isPaid
    ? { ...MORE[lang], payTo: MORE[lang].bankDetails }
    : MORE[lang];
  const seller = options.seller ?? BUSINESS;
  const client =
    typeof doc.client === 'string' ? clientOf(doc.client) : doc.client;
  const currency = doc.currency ?? client.currency ?? 'EUR';
  const symbol =
    options.useSymbol === false
      ? currency
      : (CURRENCIES[currency]?.symbol ?? currency);

  const number = n => {
    const text = n.toLocaleString('en', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return fmt.separator === 'dotComma'
      ? text.replace(/[,.]/g, c => (c === ',' ? '.' : ','))
      : text;
  };
  const money = n =>
    fmt.placement === 'before'
      ? `${esc(symbol)}\u00a0${number(n)}`
      : `${number(n)}\u00a0${esc(symbol)}`;
  const date = key => {
    if (!key) return '';
    const [y, mo, d] = key.split('-');
    return fmt.dateFormat.replace('YYYY', y).replace('MM', mo).replace('DD', d);
  };
  const t = (key, vars) => {
    const value = key
      .split(':')
      .slice(1)
      .reduce((o, k) => o?.[k], P);
    return fill(value ?? key, vars);
  };
  const country = code => {
    try {
      return new Intl.DisplayNames([lang], { type: 'region' }).of(code);
    } catch {
      return code;
    }
  };
  const addressOf = p =>
    [
      p.street,
      p.countryCode === 'US' ? `${p.city} ${p.zip}` : `${p.zip} ${p.city}`,
      p.countryCode === 'DE' || p.country ? country(p.countryCode) : '',
    ].filter(Boolean);
  const labelled = (label, value) => fill(P.common.labelled, { label, value });

  const titles = {
    invoice: t('preview:common:invoice'),
    estimate: t('preview:common:estimate'),
    creditNote: t('preview:common:creditNote'),
    reminder: M.reminder,
    statement: M.statement,
    receipt: M.receipt,
  };
  const isInvoiceLike = /^(invoice|estimate|creditNote)$/.test(kind);

  /* ----- the lines of an invoice, estimate or credit note ----- */
  const lines = (doc.lines ?? []).map((l, i) => ({
    n: String(i + 1).padStart(2, '0'),
    name: esc(l.name),
    desc: esc(l.description),
    qty: String(l.qty),
    unit: unitName(l.unit, lang),
    price: money(l.price),
    net: money(l.total),
    raw: l.total,
  }));
  let cols, rows;
  const nm = r =>
    `<span class="nm">${r.name}</span> <span class="ds">${r.desc}</span>`;
  if (isInvoiceLike) {
    cols = [
      { k: 'n', label: t('preview:common:order'), w: 'w5' },
      { k: 'item', label: t('preview:common:itemDescription') },
      { k: 'price', label: t('preview:common:price'), w: 'w15', num: true },
      { k: 'qty', label: t('preview:common:qty'), w: 'w10', num: true },
      { k: 'net', label: t('preview:common:subtotal'), w: 'w15', num: true },
    ];
    rows = lines.map(r => ({
      ...r,
      lead: `${r.n}. ${nm(r)} <bdi>(${r.qty} × ${r.price})</bdi>`,
      amt: r.net,
      cells: [`${r.n}.`, nm(r), r.price, r.qty, r.net],
    }));
  }

  /* ----- sums ----- */
  const sums = [];
  const rate = doc.vat ?? 0;
  const group = {
    cat: rate === 0 ? 'Z' : 'S',
    rate,
    base: round(doc.subtotal - (doc.off ?? 0)),
    tax: doc.tax ?? 0,
  };
  const catLabel = t(`preview:tax:category:${group.cat}`);
  if (isInvoiceLike) {
    sums.push({
      k: 'subtotal',
      label: t('preview:common:subtotal'),
      value: money(doc.subtotal),
      raw: doc.subtotal,
    });
    if (doc.discount)
      sums.push({
        k: 'discount',
        label: `${F.discount.name} ${doc.discount}%`,
        value: money(doc.off),
        raw: doc.off,
        neg: true,
      });
    sums.push({
      k: 'tax',
      label: group.cat === 'Z' ? catLabel : `${catLabel} ${group.rate}%`,
      note: t('preview:tax:on', { amount: number(group.base) }),
      value: money(group.tax),
      raw: group.tax,
    });
    sums.push({
      k: 'total',
      label: t(
        kind === 'creditNote'
          ? 'preview:common:totalCredit'
          : 'preview:common:total'
      ),
      value: money(doc.total),
      raw: doc.total,
    });
    if (kind === 'invoice' && doc.payments?.length) {
      const first = doc.payments[0];
      sums.push({
        k: 'paid',
        label: t('preview:common:amountPaid'),
        note: `${date(first.date)} · ${first.method}`,
        value: money(doc.paid),
        raw: doc.paid,
      });
      sums.push({
        k: 'balance',
        label: t('preview:common:balanceDue'),
        value: money(doc.balance),
        raw: doc.balance,
      });
    }
  }

  /* ----- meta (the dates, under the title) ----- */
  const meta = [];
  if (isInvoiceLike) {
    meta.push({
      k: 'created',
      label: t('preview:common:created'),
      value: date(doc.issued),
    });
    if (kind === 'creditNote' && doc.credits)
      meta.push({
        k: 'credits',
        text: t('preview:common:creditsInvoice', {
          number: doc.credits,
          date: date(invoiceOf(doc.credits)?.issued),
        }),
      });
    if (kind === 'estimate')
      meta.push({
        k: 'due',
        label: t('preview:common:validUntil'),
        value: date(doc.due),
      });
    if (kind === 'invoice' && doc.due)
      meta.push({
        k: 'due',
        label: t('preview:common:due'),
        value: date(doc.due),
      });
  }

  /* ----- the parties ----- */
  const paysHere = /^(invoice|reminder|statement)$/.test(kind);
  const bank = seller.iban
    ? { iban: seller.iban, bic: seller.bic, account: seller.name }
    : null;
  const S = {
    company: esc(seller.name),
    person: esc(seller.person),
    address: addressOf(seller).map(esc),
    email: esc(seller.email),
    phone: esc(seller.phone),
    website: esc(seller.website),
    // As in the product, only a document that asks for money shows the bank line.
    bank:
      paysHere &&
      bank &&
      labelled(
        t('preview:einvoice:bank'),
        `${bank.iban} / ${bank.bic} (${bank.account})`
      ),
    taxId:
      seller.taxNumber && labelled(t('preview:tax:taxId'), seller.taxNumber),
    vatId: seller.vatId && labelled(t('preview:tax:vatId'), seller.vatId),
    ibanOnly: bank?.iban,
    bicOnly: bank?.bic,
    zipCity: esc(`${seller.zip} ${seller.city}`),
    street: esc(seller.street),
  };
  const B = {
    company: esc(client.company),
    person: esc(client.name),
    address: addressOf(client).map(esc),
    email: esc(client.email),
    phone: esc(client.phone),
    zipCity: esc(`${client.zip} ${client.city}`),
    street: esc(client.street),
    buyerRef:
      client.buyerReference &&
      labelled(
        t('preview:einvoice:buyerReference'),
        `<span class="nb">${esc(client.buyerReference)}</span>`
      ),
    buyerRefValue: client.buyerReference && esc(client.buyerReference),
    vatId:
      client.vatId && labelled(t('preview:tax:recipientTaxId'), client.vatId),
    vatIdValue: client.vatId,
  };

  const m = {
    lang,
    kind,
    doc,
    number: doc.number,
    title: titles[kind],
    t,
    M,
    F,
    labelled,
    money,
    number_: number,
    date,
    esc,
    fill,
    mark: (flat = false) => mark({ flat }),
    currency,
    symbol,
    seller: S,
    buyer: B,
    client,
    lines,
    rows,
    cols,
    sums,
    meta,
    note: esc(doc.note ?? ''),
    status: doc.status,
    group,
    opt: {
      accent: options.accent ?? '#006EB0',
      fontSize: SIZES[options.fontSize ?? '200'] ?? '.875em',
      logoSize: options.logoSize ?? 20,
      align:
        { top: 'flex-start', bottom: 'flex-end' }[options.align] ?? 'center',
      showLogo: options.showLogo !== false,
      showRecipient: options.showRecipient !== false,
      showBuyerReference: options.showBuyerReference !== false,
      logo: options.logo,
      size: options.size === 'letter' ? 'letter' : 'a4',
    },
    // The product prints a note only for its own payment terms, not for a custom due date.
    termNote:
      kind === 'invoice'
        ? (F.dueDate.paymentTerms[`net${doc.term}`]?.description ?? '')
        : '',
    creditedOn: date(doc.credits && invoiceOf(doc.credits)?.issued),
    termText: doc.term ? fill(M.termText, { n: doc.term }) : '',
    total: doc.total == null ? '' : money(doc.total),
    totalRaw: doc.total,
    balanceRaw: doc.balance,
    subtotalRaw: doc.subtotal,
    carry: raw => money(raw),
    dueDays: doc.due ? between(TODAY, doc.due) : 0,
  };

  /* ----- reminder, statement, receipt ----- */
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
  m.cols = cols;
  m.rows = m.rows ?? rows;
  return m;
};
