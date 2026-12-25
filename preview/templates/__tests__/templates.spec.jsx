import React from 'react';
import { render } from '@testing-library/react';
import i18next from 'i18next';

import de from '../../../i18n/de';
import en from '../../../i18n/en';
import { InvoiceTemplate } from '..';

const i18n = i18next.createInstance();
i18n.init({
  initAsync: false,
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  resources: { de, en },
});

const INVOICE = {
  _id: 'abcdefgh-1234',
  invoiceID: 'INV-7',
  status: 'pending',
  issuedAt: Date.UTC(2026, 0, 15, 12),
  recipient: { fullname: 'Ada Lovelace', email: 'ada@example.com' },
  rows: [{ description: 'Work', quantity: 1, price: 100, subtotal: 100 }],
  currency: {
    code: 'USD',
    placement: 'before',
    separator: 'commaDot',
    fraction: 2,
  },
  subtotal: 100,
  grandTotal: 100,
};

const lineInvoice = row => ({
  ...INVOICE,
  taxMode: 'line',
  taxCalc: 1,
  rows: [{ ...INVOICE.rows[0], ...row }],
});

describe.each(['minimal', 'business'])('%s template', template => {
  // The text a reader sees, one entry for each block of the document.
  const lines = (invoice, language = 'en') => {
    const { container } = render(
      <InvoiceTemplate
        t={i18n.t.bind(i18n)}
        invoice={{ ...INVOICE, ...invoice }}
        profile={{ company: 'Manta Co' }}
        configs={{
          template,
          language,
          dateFormat: 'YYYY-MM-DD',
          fontSize: '200',
          showRecipient: true,
        }}
      />
    );
    return [...container.querySelectorAll('h1, h4, p, th, td')].map(el =>
      el.textContent.replace(/\s+/g, ' ').trim()
    );
  };

  it('prints the due date only when there is one', () => {
    const due = dueDate =>
      lines({ dueDate }).filter(line => /due|invalid/i.test(line));

    expect(
      due({
        useCustom: true,
        selectedDate: { years: 2026, months: 1, date: 3 },
      })
    ).toEqual(['Due: 2026-02-03']);
    expect(due({ useCustom: false, paymentTerm: 'net30' })).toEqual([
      'Due: 2026-02-14',
    ]);
    expect(due({ useCustom: true, selectedDate: null })).toEqual([]);
  });

  it('prints no number line for a draft without a number', () => {
    const numbers = invoice =>
      lines(invoice)
        .filter(line => line.startsWith('#'))
        .map(line => line.replace(/^# ?/, ''));

    expect(numbers({})).toEqual(['INV-7']);
    expect(numbers({ invoiceID: '' })).toEqual(['abcdefgh']);
    expect(
      numbers({ invoiceID: '', status: 'draft', recurringId: 'recurring-1' })
    ).toEqual([]);
  });

  it('prints the tax rate once', () => {
    const taxLines = (row, language) =>
      lines(lineInvoice(row), language).filter(line => /^(VAT|USt)/.test(line));

    expect(taxLines({ taxRate: 19, taxCategory: 'S' })).toEqual([
      'VAT 19%on 100.00',
    ]);
    expect(taxLines({ taxRate: 0, taxCategory: 'Z' })).toEqual([
      'VAT 0 %on 100.00',
    ]);
    expect(taxLines({ taxRate: 0, taxCategory: 'Z' }, 'de')).toEqual([
      'USt. 0 %auf 100.00',
    ]);
  });

  it('prints the bank details only on an invoice', () => {
    const bankLines = docType =>
      lines({
        docType,
        seller: { company: 'Manta Co', bank: { iban: 'DE02', bic: 'BYL' } },
      }).filter(line => line.includes('DE02'));

    expect(bankLines('invoice')).toEqual(['Bank: DE02 / BYL']);
    expect(bankLines('estimate')).toEqual([]);
    expect(bankLines('creditNote')).toEqual([]);
  });

  it('prints the note under its heading', () => {
    const withNote = lines({ note: 'Pay within 30 days.' });
    expect(withNote.slice(withNote.indexOf('Notice'))).toEqual([
      'Notice',
      'Pay within 30 days.',
    ]);
    expect(lines({})).not.toContain('Notice');
  });
});

describe('minimal template', () => {
  it.each([
    ['before', '01. Work (3 × $ 100.00)'],
    ['after', '01. Work (3 × 100.00 $)'],
  ])('prints the unit price of a line, currency %s', (placement, text) => {
    const { container } = render(
      <InvoiceTemplate
        t={i18n.t.bind(i18n)}
        invoice={{
          ...INVOICE,
          rows: [{ ...INVOICE.rows[0], quantity: 3, subtotal: 300 }],
          currency: { ...INVOICE.currency, placement },
        }}
        profile={{ company: 'Manta Co' }}
        configs={{
          template: 'minimal',
          language: 'en',
          fontSize: '200',
          useSymbol: true,
        }}
      />
    );
    const cell = container.querySelector('tbody td');
    expect(cell.textContent.replace(/\s+/g, ' ').trim()).toBe(text);
  });
});

describe('business template', () => {
  it.each([
    ['one tax rate', [19]],
    ['several tax rates', [19, 7, 0]],
  ])('totals fill the table with %s', (_, rates) => {
    const rows = rates.map(taxRate => ({
      ...INVOICE.rows[0],
      taxRate,
      taxCategory: taxRate ? 'S' : 'E',
      taxExemptionReason: taxRate ? undefined : 'Exempt',
    }));
    const { container } = render(
      <InvoiceTemplate
        t={i18n.t.bind(i18n)}
        invoice={{ ...lineInvoice(), rows }}
        profile={{ company: 'Manta Co' }}
        configs={{ template: 'business', language: 'en', fontSize: '200' }}
      />
    );
    const columns = container.querySelectorAll('thead th').length;
    const widths = [...container.querySelectorAll('tfoot tr')].map(tr =>
      [...tr.cells].reduce((sum, cell) => sum + cell.colSpan, 0)
    );
    expect(new Set(widths)).toEqual(new Set([columns]));
  });
});
