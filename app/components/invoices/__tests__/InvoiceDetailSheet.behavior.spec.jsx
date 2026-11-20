import React from 'react';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { combineReducers, createStore } from 'redux';
import { Provider } from 'react-redux';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../../../i18n/i18n';
import InvoiceDetailSheet from '../InvoiceDetailSheet';
import InvoicesReducer from '../../../reducers/InvoicesReducer';
import SettingsReducer from '../../../reducers/SettingsReducer';
import ContactsReducer from '../../../reducers/ContactsReducer';
import { getInvoices } from '../../../actions/invoices';

vi.mock('../../email/EmailHost', () => ({ useEmailInvoice: () => vi.fn() }));

const invoice = {
  _id: 'invoice-100',
  docType: 'invoice',
  invoiceID: 'INV-100',
  status: 'pending',
  issuedAt: new Date(2026, 0, 1).getTime(),
  grandTotal: 100,
  subtotal: 100,
  currency: {
    code: 'USD',
    fraction: 2,
    separator: 'commaDot',
    placement: 'before',
  },
  recipient: { fullname: 'Synthetic Client' },
  rows: [
    { id: 'line', description: 'Work', quantity: 1, price: 100, subtotal: 100 },
  ],
};
const credit = {
  ...invoice,
  _id: 'credit-30',
  docType: 'creditNote',
  invoiceID: 'CN-30',
  status: 'issued',
  creditedInvoiceId: invoice._id,
  grandTotal: 30,
  subtotal: 30,
};

afterEach(cleanup);

function setup(notes = [credit]) {
  const store = createStore(
    combineReducers({
      invoices: InvoicesReducer,
      settings: SettingsReducer,
      contacts: ContactsReducer,
    }),
    { invoices: [invoice, ...notes], settings: { current: {} }, contacts: [] }
  );
  const onOpenCreditNote = vi.fn();
  function Harness() {
    return (
      <InvoiceDetailSheet
        invoice={invoice}
        open
        onOpenChange={vi.fn()}
        dateFormat="MM/DD/YYYY"
        t={i18n.t.bind(i18n)}
        now={new Date(2026, 0, 2).getTime()}
        onOpenCreditNote={onOpenCreditNote}
      />
    );
  }
  render(
    <Provider store={store}>
      <I18nextProvider i18n={i18n}>
        <Harness />
      </I18nextProvider>
    </Provider>
  );
  return { store, onOpenCreditNote, user: userEvent.setup() };
}

function detailValue(label) {
  return screen.getByText(label, { selector: 'dt' }).nextElementSibling;
}

it('derives issued credit context without a caller prop and opens its linked note', async () => {
  const { user, onOpenCreditNote } = setup();
  expect(detailValue('Balance Due')).toHaveTextContent('70.00');
  expect(detailValue('Credited')).toHaveTextContent('30.00');
  expect(screen.getByRole('button', { name: 'Record Payment…' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: /CN-30/ }));
  expect(onOpenCreditNote).toHaveBeenCalledWith('credit-30');
  await user.click(screen.getByRole('button', { name: 'Invoice Actions' }));
  expect(
    screen.getByRole('menuitem', { name: 'Create Credit Note' })
  ).toBeVisible();
});

it('excludes draft, void, mismatched-currency and other-invoice notes from settlement', () => {
  setup([
    credit,
    { ...credit, _id: 'draft', status: 'draft', grandTotal: 100 },
    { ...credit, _id: 'void', status: 'void', grandTotal: 100 },
    {
      ...credit,
      _id: 'eur',
      currency: { ...credit.currency, code: 'EUR' },
      grandTotal: 100,
    },
    { ...credit, _id: 'other', creditedInvoiceId: 'another', grandTotal: 100 },
  ]);
  expect(detailValue('Balance Due')).toHaveTextContent('70.00');
  expect(detailValue('Credited')).toHaveTextContent('30.00');
});

it('opens the nested payment form with the credit-adjusted balance', async () => {
  const { user } = setup();
  await user.click(screen.getByRole('button', { name: 'Record Payment…' }));
  const payment = screen.getByRole('dialog', { name: 'Record Payment' });
  expect(within(payment).getByLabelText('Amount')).toHaveValue('70.00');
  expect(payment).toHaveTextContent('Balance due USD 70.00');
});

it('refreshes the open sheet from current credit documents and blocks fully credited actions', async () => {
  const { store, user } = setup();
  act(() =>
    store.dispatch(getInvoices([invoice, { ...credit, grandTotal: 100 }]))
  );
  expect(
    screen.getByRole('heading', { name: 'Invoice INV-100' })
  ).toBeVisible();
  expect(detailValue('Balance Due')).toHaveTextContent('0.00');
  expect(detailValue('Credited')).toHaveTextContent('100.00');
  expect(
    screen.queryByRole('button', { name: 'Record Payment…' })
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Invoice Actions' }));
  const menu = screen.getByRole('menu');
  expect(
    within(menu).queryByRole('menuitem', { name: 'Create Credit Note' })
  ).not.toBeInTheDocument();
  expect(
    within(menu).queryByRole('menuitem', { name: 'Mark as Paid in Full' })
  ).not.toBeInTheDocument();
});
