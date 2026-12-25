// The facts of one document, ready to print: texts, labels, numbers and dates in the language of the paper.
// Every design draws from this model, so the totals, labels and formats are the same on all of them.
// The app makes the facts from an invoice (fromInvoice.js), the design lab from its sample data (design/documents/model.mjs).
//
//   facts  { kind: 'invoice' | 'estimate' | 'creditNote', number, currency, symbol, fraction, status,
//            issued, due, credits, creditedOn          (dates are 'YYYY-MM-DD')
//            days                                       days between issue and due date
//            lines: [{ name, desc, qty, unit, price, total }],
//            subtotal, discount: { percent, amount }, taxes: [{ category, rate, base, amount, reverse, plain, reason }],
//            total, payments: [{ date, amount, method }], paid, balance, note,
//            seller: { company, person, address: [], street, zipCity, email, phone, website, iban, bic, account, taxId, vatId },
//            buyer: { company, person, address: [], street, zipCity, email, phone, buyerRef, vatId } }
//   tools  { lang, t(key, vars), M (i18n/<lang>/document.json), number(n), date(key), placement, rtl, opt, logo(flat), other() }

export const escapeHtml = text =>
  String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Escapes every text in the facts, at the only place where they come in. A design can then print all that it gets. */
const safe = value => {
  if (typeof value === 'string') return escapeHtml(value);
  if (Array.isArray(value)) return value.map(safe);
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, safe(v)])
    );
  return value;
};

export const fill = (text, vars = {}) =>
  String(text).replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? '');

export const model = (facts, tools) => {
  const { t, number, date, lang, placement } = tools;
  // Next to an Urdu label, the groups of "04011000-12345-39" or "+49 40 5550" change their order.
  // The two marks (first strong isolate, pop isolate) have no width and keep such a value together.
  const isolated = value =>
    tools.rtl && value ? `\u2068${value}\u2069` : value;
  const isolatedIn = (party, keys) => ({
    ...party,
    ...Object.fromEntries(keys.map(k => [k, isolated(party[k])])),
  });
  const plainDoc = safe(facts);
  const IDS = ['phone', 'taxId', 'vatId', 'bic', 'account', 'buyerRef'];
  const doc = {
    ...plainDoc,
    number: isolated(plainDoc.number),
    credits: isolated(plainDoc.credits),
    seller: isolatedIn(plainDoc.seller, IDS),
    buyer: isolatedIn(plainDoc.buyer ?? {}, IDS),
  };
  const { kind, seller } = doc;
  // A hidden recipient is not in the model at all, so no design can print a part of it.
  const buyer = tools.opt.showRecipient ? doc.buyer : {};
  const isPaid = kind === 'invoice' && doc.payments?.length && doc.balance <= 0;
  // A paid invoice does not ask for money again.
  const M = isPaid ? { ...tools.M, payTo: tools.M.bankDetails } : tools.M;
  const money = n =>
    isolated(
      placement === 'before'
        ? `${doc.symbol}\u00a0${number(n)}`
        : `${number(n)}\u00a0${doc.symbol}`
    );
  // An Urdu label next to a bare value changes the order of the value, so both are kept apart.
  const pair = (label, value, join = ' ') =>
    tools.rtl
      ? `<bdi>${label}${join}<bdi>${value}</bdi></bdi>`
      : `${label}${join}${value}`;
  const labelled = (label, value) =>
    pair(t('preview:common:labelled', { label, value: '' }), value, '');
  const field = (key, value) => (value ? labelled(t(key), value) : '');

  const lines = (doc.lines ?? []).map((l, i) => ({
    n: String(i + 1).padStart(2, '0'),
    name: l.name,
    desc: l.desc ?? '',
    qty: l.qty,
    unit: l.unit ?? '',
    price: money(l.price),
    net: money(l.total),
    raw: l.total,
  }));
  const nameOf = r =>
    `<span class="nm">${r.name}</span>${r.desc ? ` <span class="ds">${r.desc}</span>` : ''}`;
  const cols = [
    { k: 'n', label: t('preview:common:order'), w: 'w5' },
    { k: 'item', label: t('preview:common:itemDescription') },
    { k: 'price', label: t('preview:common:price'), w: 'w15', num: true },
    { k: 'qty', label: t('preview:common:qty'), w: 'w10', num: true },
    { k: 'net', label: t('preview:common:subtotal'), w: 'w15', num: true },
  ];
  const rows = lines.map(r => ({
    ...r,
    lead: `${r.n}. ${nameOf(r)} <bdi>(${r.qty} × ${r.price})</bdi>`,
    amt: r.net,
    cells: [`${r.n}.`, nameOf(r), r.price, r.qty, r.net],
  }));

  const sums = [];
  const add = (k, label, raw, more) =>
    sums.push({ k, label, value: money(raw), raw, ...more });
  add('subtotal', t('preview:common:subtotal'), doc.subtotal);
  if (doc.discount)
    add(
      'discount',
      doc.discount.percent
        ? pair(t('form:fields:discount:name'), `${doc.discount.percent}%`)
        : t('form:fields:discount:name'),
      doc.discount.amount,
      { neg: true }
    );
  for (const tax of doc.taxes ?? []) {
    const name = t(
      tax.plain
        ? 'form:fields:tax:name'
        : `preview:tax:category:${tax.category}`
    );
    // The label of category Z already has its rate ("VAT 0 %"), and the other categories without a tax have none.
    const label =
      tax.category === 'S' || tax.rate ? pair(name, `${tax.rate}%`) : name;
    add('tax', label, tax.amount, {
      ...(!tax.plain && {
        note: t('preview:tax:on', { amount: number(tax.base) }),
      }),
      ...(tax.reverse && { value: t('form:fields:tax:reverse') }),
    });
  }
  add(
    'total',
    t(
      kind === 'creditNote'
        ? 'preview:common:totalCredit'
        : 'preview:common:total'
    ),
    doc.total
  );
  if (kind === 'invoice' && doc.payments?.length) {
    const [one] = doc.payments;
    add('paid', t('preview:common:amountPaid'), doc.paid, {
      note:
        doc.payments.length === 1
          ? [date(one.date), one.method].filter(Boolean).join(' · ')
          : doc.payments.map(p => date(p.date)).join(', '),
    });
    add('balance', t('preview:common:balanceDue'), doc.balance);
  }

  const meta = [];
  const dated = (k, label, value) =>
    value && meta.push({ k, label, value: date(value) });
  dated('created', t('preview:common:created'), doc.issued);
  if (kind === 'creditNote' && doc.credits)
    meta.push({
      k: 'credits',
      text: t('preview:common:creditsInvoice', {
        number: doc.credits,
        date: date(doc.creditedOn),
      }),
    });
  if (kind === 'estimate')
    dated('due', t('preview:common:validUntil'), doc.due);
  if (kind === 'invoice') dated('due', t('preview:common:due'), doc.due);

  // As in the product, the reason for a tax exemption prints on the document.
  const reasons = (doc.taxes ?? [])
    .filter(x => x.reason)
    .map(x => labelled(t(`preview:tax:category:${x.category}`), x.reason));

  return {
    lang,
    kind,
    doc,
    number: doc.number ?? '',
    title: t(`preview:common:${kind}`),
    t,
    M,
    fill,
    labelled,
    money,
    figure: number,
    fraction: doc.fraction ?? 2,
    date,
    // Without a logo the box around it stays empty, and sheet.css hides an empty box.
    logo: tools.opt.showLogo ? tools.logo : () => '',
    other: tools.other ?? (() => null),
    currency: doc.currency,
    symbol: doc.symbol,
    seller: {
      ...seller,
      person: seller.person ?? '',
      address: seller.address ?? [],
      taxId: field('preview:tax:taxId', seller.taxId),
      vatId: field('preview:tax:vatId', seller.vatId),
      taxIdValue: seller.taxId ?? '',
      vatIdValue: seller.vatId ?? '',
    },
    buyer: {
      ...buyer,
      company: buyer.company ?? '',
      person: buyer.person ?? '',
      address: buyer.address ?? [],
      buyerRef: field(
        'preview:einvoice:buyerReference',
        buyer.buyerRef && `<span class="nb">${buyer.buyerRef}</span>`
      ),
      buyerRefValue: buyer.buyerRef ?? '',
      vatId: field('preview:tax:recipientTaxId', buyer.vatId),
      vatIdValue: buyer.vatId ?? '',
    },
    lines,
    rows,
    cols,
    sums,
    meta,
    note: [String(doc.note ?? '').replace(/\r?\n/g, '<br>'), ...reasons]
      .filter(Boolean)
      .join('<br>'),
    status: doc.status,
    termText: doc.days > 0 ? t('document:termText', { count: doc.days }) : '',
    creditedOn: date(doc.creditedOn),
    opt: tools.opt,
  };
};
