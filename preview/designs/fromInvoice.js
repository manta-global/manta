// An invoice, estimate or credit note of the app as the model that the designs print (model.mjs).
import moment from 'moment';
import i18n from '../../i18n/i18n';
import { formatNumber } from '../../helpers/formatNumber';
import { resolveDateLocale } from '../../helpers/dateLocales';
import {
  formatPostalAddress,
  hasPostalAddress,
} from '../../helpers/einvoice/address.js';
import { resolveProfile } from '../../helpers/einvoice/toEn16931.js';
import {
  getAmountPaid,
  getDueDate,
  getInvoiceNumber,
  getInvoiceTotals,
  getIssuedAt,
  getPaidDate,
  getPayments,
  getPdfBalanceDue,
  getStoredStatus,
} from '../../app/helpers/invoice';
import { getDocType, isEstimate, isInvoice } from '../../app/helpers/docType';
import { getUnitCode, isKnownUnit } from '../../app/helpers/items';
import currencies from '../../libs/currencies.json';
import { daysBetween } from './days.mjs';
import { escapeHtml, model } from './model.mjs';

const text = value => String(value ?? '').trim();
const dayOf = time =>
  time == null ? '' : moment(time).locale('en').format('YYYY-MM-DD');

/** The bilingual design adds the language of the client's country to an English document. All others get English. */
const COUNTRY_LANGUAGE = {
  AT: 'de',
  CH: 'de',
  CN: 'zh-CN',
  DE: 'de',
  FR: 'fr',
  ID: 'id',
  IT: 'it',
  LI: 'de',
  PK: 'ur-PK',
  SK: 'sk',
  VN: 'vi',
};
const otherLanguage = (language, invoice, uiLanguage) => {
  if (language !== 'en') return 'en';
  const local =
    COUNTRY_LANGUAGE[invoice.recipient?.postalAddress?.countryCode] ??
    uiLanguage;
  return !local || local === 'en' ? null : local;
};

/** One party with its address as lines. Old profiles have the address as one text. */
const partyOf = (p, language) => {
  const address = hasPostalAddress(p.postalAddress)
    ? formatPostalAddress(p.postalAddress, language)
    : text(p.address).split(/\r?\n/).map(text).filter(Boolean);
  const company = text(p.company);
  const person = text(p.fullname);
  return {
    company: company || person,
    person: company ? person : '',
    address,
    street: address[0] ?? '',
    zipCity: hasPostalAddress(p.postalAddress)
      ? [p.postalAddress.postcode, p.postalAddress.city]
          .map(text)
          .filter(Boolean)
          .join(' ')
      : address.slice(1).join(', '),
    email: text(p.email),
    phone: text(p.phone),
  };
};

const ibanOf = value => {
  const iban = text(value).replace(/\s/g, '');
  return /^[A-Z]{2}\d{2}/i.test(iban)
    ? iban.match(/.{1,4}/g).join(' ')
    : text(value);
};

/** An invoice that the user marked as paid can have no payment entry. The day it was marked is the payment then. */
const paymentsOf = (invoice, t) => {
  if (!isInvoice(invoice)) return [];
  const payments = getPayments(invoice).map(p => ({
    date: dayOf(p.date),
    amount: p.amount,
    method: p.method ? t(`invoices:payments:methods:${p.method}`) : '',
  }));
  return payments.length || getStoredStatus(invoice) !== 'paid'
    ? payments
    : [{ date: dayOf(getPaidDate(invoice)), amount: null, method: '' }];
};

/**
 * language: the language of the paper, if it is not the one of the document (the second language of the bilingual design).
 * uiLanguage: the language of the app.
 */
export function fromInvoice(
  invoice,
  configs,
  profile,
  { language, uiLanguage } = {}
) {
  const lang = language ?? configs.language ?? 'en';
  const t = i18n.getFixedT(lang);
  const { fraction, separator, placement, code } = invoice.currency;
  const number = n => formatNumber(Number(n) || 0, fraction, separator);
  const totals = getInvoiceTotals(invoice);
  const byLine = totals.mode === 'line';
  const several = byLine && totals.taxBreakdown.length > 1;
  const total = byLine ? totals.grandTotal : invoice.grandTotal;
  const payments = paymentsOf(invoice, t);
  const marked = payments.length === 1 && payments[0].amount === null;
  const issued = dayOf(getIssuedAt(invoice));
  const due = dayOf(
    isEstimate(invoice)
      ? invoice.validUntil
      : isInvoice(invoice)
        ? getDueDate(invoice)
        : null
  );
  const seller = resolveProfile(invoice, { profile });
  const taxIds = invoice.seller ?? { taxId: invoice.tax?.tin };
  const recipient = invoice.recipient ?? {};
  const bank = seller.bank ?? {};
  const rateOf = row => {
    if (!several || row.taxRate == null) return '';
    const category = row.taxCategory ?? 'S';
    const label = t(`preview:tax:category:${category}`);
    return category === 'S' ? `${label} ${row.taxRate}%` : label;
  };

  const facts = {
    kind: getDocType(invoice),
    number: getInvoiceNumber(invoice),
    status: getStoredStatus(invoice),
    currency: code,
    symbol: (configs.useSymbol && currencies[code]?.symbol) || code,
    fraction,
    issued,
    due,
    days: issued && due ? daysBetween(issued, due) : 0,
    credits: invoice.creditedInvoice?.invoiceID,
    creditedOn: dayOf(invoice.creditedInvoice?.issuedAt),
    lines: (invoice.rows ?? []).map((row, i) => ({
      name: text(row.description),
      desc: rateOf(row),
      qty:
        separator === 'dotComma'
          ? String(row.quantity).replace('.', ',')
          : String(row.quantity),
      unit: isKnownUnit(getUnitCode(row.unitCode))
        ? t(`items:units:${getUnitCode(row.unitCode)}`)
        : '',
      price: row.price,
      total: totals.lines[i].net,
    })),
    subtotal: byLine ? totals.subtotal : invoice.subtotal,
    discount: invoice.discount && {
      percent:
        invoice.discount.type === 'percentage' ? invoice.discount.amount : 0,
      amount: totals.discount,
    },
    taxes: totals.taxBreakdown.map(group => ({
      category: group.category,
      rate: group.rate,
      base: group.base,
      amount: group.amount,
      reason: group.exemptionReason,
      plain: !byLine,
      reverse: !group.addedToTotal,
    })),
    total,
    payments,
    paid: marked ? total : getAmountPaid(invoice),
    balance: marked ? 0 : getPdfBalanceDue(invoice),
    note: text(invoice.note),
    seller: {
      ...partyOf(seller, lang),
      website: text(seller.website),
      iban: ibanOf(bank.iban),
      bic: text(bank.bic),
      account: text(bank.accountName || seller.company || seller.fullname),
      taxId: text(taxIds.taxId),
      vatId: text(taxIds.vatId),
    },
    buyer: {
      ...partyOf(recipient, lang),
      buyerRef: text(recipient.buyerReference),
      vatId: text(recipient.taxId),
    },
  };

  const other = otherLanguage(lang, invoice, uiLanguage);
  const image = profile?.logo
    ? `<img class="mark" src="${escapeHtml(profile.logo)}" alt="">`
    : '';
  return model(facts, {
    lang,
    t,
    M: i18n.getResourceBundle(lang, 'document'),
    number,
    date: day =>
      day
        ? moment(day).locale(resolveDateLocale(lang)).format(configs.dateFormat)
        : '',
    placement,
    rtl: i18n.dir(lang) === 'rtl',
    logo: () => image,
    other: () =>
      other && !language
        ? fromInvoice(invoice, configs, profile, { language: other })
        : null,
    opt: {
      size: 'a4',
      showLogo: Boolean(configs.showLogo && image),
      showRecipient: configs.showRecipient !== false,
      showBuyerReference: Boolean(configs.showBuyerReference),
    },
  });
}
