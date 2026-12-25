import React from 'react';
import { render } from '@testing-library/react';

import { designOf } from '..';
import { DESIGN_IDS, TEMPLATES } from '../catalog.mjs';
import { fromInvoice } from '../fromInvoice';
import { sheets } from '../sheets.mjs';
import { InvoiceTemplate } from '../../templates';
import { validateSettingsSection } from '../../../app/helpers/settings';

const day = (y, m, d) => Date.UTC(y, m - 1, d, 12);
const INVOICE = {
  _id: 'abcdefgh-1234',
  invoiceID: 'INV-7',
  status: 'pending',
  issuedAt: day(2026, 1, 15),
  dueDate: { useCustom: false, paymentTerm: 'net30' },
  recipient: { company: 'Analytical', fullname: 'Ada Lovelace' },
  rows: [
    { description: 'Work', quantity: 2, price: 100, subtotal: 200 },
    { description: 'Travel', quantity: 1.5, price: 40, subtotal: 60 },
  ],
  currency: {
    code: 'USD',
    placement: 'before',
    separator: 'commaDot',
    fraction: 2,
  },
  subtotal: 260,
  grandTotal: 260,
};
const CONFIGS = {
  language: 'en',
  dateFormat: 'YYYY-MM-DD',
  useSymbol: true,
  showRecipient: true,
  showLogo: true,
};
const PROFILE = { company: 'Manta Co', fullname: 'Mo Reyes' };
const NB = '\u00a0';
const modelOf = (invoice = {}, configs = {}, profile = {}) =>
  fromInvoice(
    { ...INVOICE, ...invoice },
    { ...CONFIGS, ...configs },
    { ...PROFILE, ...profile }
  );
const sumsOf = m => m.sums.map(s => [s.k, s.value]);

describe('fromInvoice', () => {
  it('takes the totals of an invoice without line taxes from the invoice', () => {
    const m = modelOf({
      tax: { tin: '12-3', amount: 10, method: 'default' },
      discount: { type: 'percentage', amount: 50 },
      grandTotal: 143,
    });
    expect(sumsOf(m)).toEqual([
      ['subtotal', `$${NB}260.00`],
      ['discount', `$${NB}130.00`],
      ['tax', `$${NB}13.00`],
      ['total', `$${NB}143.00`],
    ]);
    expect(m.seller.taxId).toBe('Tax ID: 12-3');
  });

  it('shows the words for a reverse charge in the place of the tax amount', () => {
    const m = modelOf({ tax: { tin: '', amount: 10, method: 'reverse' } });
    expect(m.sums.find(s => s.k === 'tax').value).toBe('Reverse Charge');
  });

  it('gives each tax its own sum and names the tax on the line when there are several', () => {
    const m = modelOf({
      taxMode: 'line',
      rows: [
        { ...INVOICE.rows[0], taxRate: 20, taxCategory: 'S' },
        {
          ...INVOICE.rows[1],
          taxRate: 0,
          taxCategory: 'E',
          taxExemptionReason: 'Section 4',
        },
      ],
      grandTotal: 300,
    });
    expect(m.sums.filter(s => s.k === 'tax').map(s => s.value)).toEqual([
      `$${NB}40.00`,
      `$${NB}0.00`,
    ]);
    expect(m.lines[0].desc).toContain('20%');
    expect(m.lines[1].desc).not.toContain('%');
    expect(m.note).toContain('Section 4');
  });

  it('writes amounts and quantities in the number format of the currency', () => {
    const m = modelOf({
      currency: {
        code: 'EUR',
        placement: 'after',
        separator: 'dotComma',
        fraction: 2,
      },
      rows: [
        { description: 'Work', quantity: 1.5, price: 1000, subtotal: 1500 },
      ],
    });
    expect(m.lines[0].qty).toBe('1,5');
    expect(m.lines[0].net).toBe(`1.500,00${NB}€`);
  });

  it('shows the payments and the balance that is still open', () => {
    const m = modelOf({
      payments: [
        { id: 'a', amount: 60, date: day(2026, 1, 20), method: 'bank' },
      ],
    });
    expect(sumsOf(m).slice(-2)).toEqual([
      ['paid', `$${NB}60.00`],
      ['balance', `$${NB}200.00`],
    ]);
  });

  it('prints an invoice that was marked as paid without a payment as paid', () => {
    const m = modelOf({ status: 'paid', paidAt: day(2026, 1, 28) });
    expect(sumsOf(m).slice(-2)).toEqual([
      ['paid', `$${NB}260.00`],
      ['balance', `$${NB}0.00`],
    ]);
    expect(m.date(m.doc.payments[0].date)).toBe('2026-01-28');
  });

  it('counts the days to the due date and skips a missing one', () => {
    expect(modelOf().termText).toBe('30 days');
    const m = modelOf({ dueDate: undefined });
    expect(m.termText).toBe('');
    expect(m.meta.map(x => x.k)).toEqual(['created']);
  });

  it('uses the person as the seller when there is no company, and reads an old address', () => {
    const { seller } = modelOf(
      {},
      {},
      { company: '', address: '4 Mill Lane\nLeeds' }
    );
    expect(seller.company).toBe('Mo Reyes');
    expect(seller.person).toBe('');
    expect(seller.address).toEqual(['4 Mill Lane', 'Leeds']);
  });

  it('takes English as the second language, and the language of the client for an English document', () => {
    expect(modelOf({}, { language: 'fr' }).other().lang).toBe('en');
    const recipient = {
      ...INVOICE.recipient,
      postalAddress: { street: 'Weg 1', countryCode: 'AT' },
    };
    expect(modelOf({ recipient }).other().lang).toBe('de');
    expect(modelOf().other()).toBeNull();
  });
});

describe('designs', () => {
  const EVIL = '<img data-evil src=x onerror=alert(1)>"\'';
  const evil = value =>
    typeof value === 'string'
      ? EVIL
      : Array.isArray(value)
        ? value.map(evil)
        : value;
  const text = keys => Object.fromEntries(keys.map(k => [k, evil('')]));
  const party = {
    ...text(['company', 'fullname', 'email', 'phone', 'website', 'taxId']),
    buyerReference: EVIL,
    address: EVIL,
    postalAddress: text(['street', 'additional', 'postcode', 'city', 'region']),
    bank: text(['iban', 'bic', 'accountName']),
    logo: `data:image/png;base64,x"><img data-evil>`,
  };
  const DOCS = {
    invoice: { payments: [{ id: 'a', amount: 60, date: 0, method: 'bank' }] },
    estimate: { docType: 'estimate', validUntil: day(2026, 3, 1) },
    creditNote: {
      docType: 'creditNote',
      creditedInvoice: { invoiceID: EVIL, issuedAt: 0 },
    },
  };

  it.each([...DESIGN_IDS])('%s prints the text of a field as text', name => {
    for (const doc of Object.values(DOCS)) {
      const m = fromInvoice(
        {
          ...INVOICE,
          taxMode: 'line',
          rows: [
            {
              description: EVIL,
              quantity: 1,
              price: 5,
              taxRate: 0,
              taxCategory: 'E',
              taxExemptionReason: EVIL,
            },
            { ...INVOICE.rows[0], taxRate: 20 },
          ],
          ...doc,
          invoiceID: EVIL,
          note: EVIL,
          recipient: party,
          seller: text(['taxId', 'vatId']),
        },
        { ...CONFIGS, showBuyerReference: true },
        party
      );
      const page = document.createElement('div');
      page.innerHTML = sheets(name, designOf(name), m, [1, 1]).join('');
      expect(page.children).toHaveLength(2);
      expect(page.querySelector('[data-evil], [onerror]')).toBeNull();
      expect(page.textContent).toContain('<img data-evil');
      expect(page.textContent).not.toMatch(/undefined|NaN|Invalid date/);
    }
  });

  it('shows the design that the document chose', () => {
    const { container } = render(
      <InvoiceTemplate
        invoice={INVOICE}
        configs={{ ...CONFIGS, template: 'slip' }}
        profile={PROFILE}
        UILang="en"
      />
    );
    const sheet = container.querySelector('article.paper');
    expect(sheet.dataset.template).toBe('slip');
    expect(sheet.textContent).toContain('INV-7');
  });

  it('has a file for every name in the catalog', () => {
    expect([...DESIGN_IDS].filter(name => !designOf(name)?.sheet)).toEqual([]);
    expect(TEMPLATES).toHaveLength(50);
    expect(designOf('minimal')).toBeNull();
  });
});
