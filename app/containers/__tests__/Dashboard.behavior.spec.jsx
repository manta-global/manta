import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { combineReducers, createStore } from 'redux';
import { Provider } from 'react-redux';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../../i18n/i18n';
import Dashboard from '../Dashboard';
import BootstrapReducer from '../../reducers/BootstrapReducer';
import InvoicesReducer from '../../reducers/InvoicesReducer';
import ContactsReducer from '../../reducers/ContactsReducer';
import SettingsReducer from '../../reducers/SettingsReducer';
import UIReducer from '../../reducers/UIReducer';

vi.mock('../../components/email/EmailHost', () => ({
  useEmailInvoice: () => vi.fn(),
}));

beforeAll(() => i18n.changeLanguage('en'));
afterEach(cleanup);

it('closes Dashboard invoice details and navigates to the linked credit note', async () => {
  const invoice = {
    _id: 'invoice',
    docType: 'invoice',
    invoiceID: 'INV-100',
    status: 'pending',
    grandTotal: 100,
    subtotal: 100,
    recipient: { fullname: 'Synthetic Client' },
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
    creditedInvoiceId: invoice._id,
    grandTotal: 30,
    subtotal: 30,
  };
  const store = createStore(
    combineReducers({
      startup: BootstrapReducer,
      invoices: InvoicesReducer,
      contacts: ContactsReducer,
      settings: SettingsReducer,
      ui: UIReducer,
    }),
    {
      startup: { invoices: true, contacts: true, settings: true },
      invoices: [invoice, credit],
      contacts: [],
      settings: { current: { onboarding: { dismissed: true } }, saved: {} },
      ui: { activeTab: 'dashboard', listRequest: null },
    }
  );
  const user = userEvent.setup();
  render(
    <Provider store={store}>
      <I18nextProvider i18n={i18n}>
        <Dashboard />
      </I18nextProvider>
    </Provider>
  );
  await user.click(screen.getByRole('button', { name: /INV-100/ }));
  const sheet = screen.getByRole('dialog', { name: 'Invoice INV-100' });
  expect(
    within(sheet).getByText('Balance Due', { selector: 'dt' })
      .nextElementSibling
  ).toHaveTextContent('70.00');
  await user.click(within(sheet).getByRole('button', { name: /CN-30/ }));
  expect(store.getState().ui.activeTab).toBe('invoices');
  expect(store.getState().ui.listRequest).toEqual({
    page: 'invoices',
    status: 'creditNotes',
    openId: credit._id,
  });
  expect(
    screen.queryByRole('dialog', { name: 'Invoice INV-100' })
  ).not.toBeInTheDocument();
});
