import Contacts from '../Contacts';
import { createElement as h } from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { combineReducers, createStore } from 'redux';
import { Provider } from 'react-redux';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../../i18n/i18n';
import InvoicesReducer from '../../reducers/InvoicesReducer';
import ContactsReducer from '../../reducers/ContactsReducer';
import SettingsReducer from '../../reducers/SettingsReducer';
import UIReducer from '../../reducers/UIReducer';

vi.mock('../../components/email/EmailHost', () => ({
  useEmailInvoice: () => vi.fn(),
}));

afterEach(cleanup);

it('exports the Contacts container', () => {
  expect(typeof Contacts).toBe('function');
});

it('opens credit-aware invoice details from a client and requests the linked credit note', async () => {
  const contact = {
    _id: 'client',
    fullname: 'Synthetic Client',
    email: 'client@example.com',
  };
  const invoice = {
    _id: 'invoice',
    docType: 'invoice',
    invoiceID: 'INV-100',
    status: 'pending',
    grandTotal: 100,
    subtotal: 100,
    recipient: contact,
    currency: {
      code: 'USD',
      fraction: 2,
      separator: 'commaDot',
      placement: 'before',
    },
    rows: [],
  };
  const credit = {
    ...invoice,
    _id: 'credit',
    docType: 'creditNote',
    invoiceID: 'CN-30',
    status: 'issued',
    creditedInvoiceId: 'invoice',
    grandTotal: 30,
  };
  const store = createStore(
    combineReducers({
      invoices: InvoicesReducer,
      contacts: ContactsReducer,
      settings: SettingsReducer,
      ui: UIReducer,
    }),
    {
      invoices: [invoice, credit],
      contacts: [contact],
      settings: { current: {}, saved: {} },
      ui: { activeTab: 'contacts', listRequest: null },
    }
  );
  const user = userEvent.setup();
  render(h(Provider, { store }, h(I18nextProvider, { i18n }, h(Contacts))));
  await user.click(screen.getByText('Synthetic Client'));
  await user.click(screen.getByRole('button', { name: /INV-100/ }));
  const sheet = screen.getByRole('dialog', { name: 'Invoice INV-100' });
  expect(
    within(sheet).getByText('Balance Due', { selector: 'dt' })
      .nextElementSibling
  ).toHaveTextContent('70.00');
  expect(
    within(sheet).getByText('Credited', { selector: 'dt' }).nextElementSibling
  ).toHaveTextContent('30.00');
  await user.click(within(sheet).getByRole('button', { name: /CN-30/ }));
  expect(store.getState().ui.activeTab).toBe('invoices');
  expect(store.getState().ui.listRequest).toEqual({
    page: 'invoices',
    status: 'creditNotes',
    openId: 'credit',
  });
  expect(
    screen.queryByRole('dialog', { name: 'Invoice INV-100' })
  ).not.toBeInTheDocument();
});
