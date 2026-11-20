import React from 'react';
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { combineReducers, createStore } from 'redux';
import { Provider } from 'react-redux';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../../i18n/i18n';
import Invoices from '../Invoices';
import InvoicesReducer from '../../reducers/InvoicesReducer';
import SettingsReducer from '../../reducers/SettingsReducer';
import ContactsReducer from '../../reducers/ContactsReducer';
import UIReducer from '../../reducers/UIReducer';
import { getInvoices } from '../../actions/invoices';
import { openList } from '../../actions/ui';

vi.mock('../../components/email/EmailHost', () => ({
  useEmailInvoice: () => vi.fn(),
}));

const invoice = {
  _id: 'invoice',
  docType: 'invoice',
  invoiceID: 'INV-100',
  status: 'pending',
  grandTotal: 100,
  subtotal: 100,
  issuedAt: new Date(2026, 0, 1).getTime(),
  currency: {
    code: 'USD',
    fraction: 2,
    separator: 'commaDot',
    placement: 'before',
  },
  recipient: { fullname: 'Synthetic Client' },
  rows: [],
};
const credit = {
  ...invoice,
  _id: 'credit',
  docType: 'creditNote',
  invoiceID: 'CN-30',
  status: 'issued',
  grandTotal: 30,
  creditedInvoiceId: 'invoice',
  creditedInvoice: { invoiceID: 'INV-100', issuedAt: invoice.issuedAt },
};

afterEach(cleanup);

function setup(request = {}, docs = [invoice, credit]) {
  const store = createStore(
    combineReducers({
      invoices: InvoicesReducer,
      settings: SettingsReducer,
      contacts: ContactsReducer,
      ui: UIReducer,
    }),
    {
      invoices: docs,
      contacts: [],
      settings: { current: {}, saved: {} },
      ui: {
        activeTab: 'invoices',
        listRequest: { page: 'invoices', ...request },
      },
    }
  );
  render(
    <Provider store={store}>
      <I18nextProvider i18n={i18n}>
        <Invoices />
      </I18nextProvider>
    </Provider>
  );
  return { store, user: userEvent.setup() };
}

const invoiceDrawer = () =>
  screen.getByRole('dialog', { name: 'Invoice INV-100', exact: true });
const creditDrawer = () =>
  screen.getByRole('dialog', { name: 'Credit Note CN-30', exact: true });

it.each(['invoices', 'creditNotes'])(
  'keeps both linked targets open from the %s view',
  async view => {
    const { user } = setup({ status: view });
    if (view === 'invoices') {
      await user.click(
        screen.getByRole('button', { name: 'INV-100', exact: true })
      );
      await user.click(
        within(invoiceDrawer()).getByRole('button', { name: /CN-30/ })
      );
      await waitFor(() => expect(creditDrawer()).toHaveAttribute('data-open'));
      await user.click(
        within(creditDrawer()).getByRole('button', {
          name: /Credits Invoice INV-100/,
        })
      );
      await waitFor(() => expect(invoiceDrawer()).toHaveAttribute('data-open'));
    } else {
      await user.click(
        screen.getByRole('button', { name: 'CN-30', exact: true })
      );
      await user.click(
        within(creditDrawer()).getByRole('button', {
          name: /Credits Invoice INV-100/,
        })
      );
      await waitFor(() => expect(invoiceDrawer()).toHaveAttribute('data-open'));
      await user.click(
        within(invoiceDrawer()).getByRole('button', { name: /CN-30/ })
      );
      await waitFor(() => expect(creditDrawer()).toHaveAttribute('data-open'));
    }
    await user.keyboard('{Escape}');
    expect(
      document.querySelector('[data-slot="sheet-content"][data-open]')
    ).toBeNull();
    expect(
      screen.getByRole('tab', {
        name: view === 'invoices' ? /^Invoices\s*1$/ : /^Credit Notes\s*1$/,
      })
    ).toHaveAttribute('aria-selected', 'true');
  }
);

it('retains search and status filters while following a target outside the active table', async () => {
  const { user } = setup({ status: 'outstanding', query: 'INV-100' });
  await user.click(
    screen.getByRole('button', { name: 'INV-100', exact: true })
  );
  await user.click(
    within(invoiceDrawer()).getByRole('button', { name: /CN-30/ })
  );
  await waitFor(() => expect(creditDrawer()).toHaveAttribute('data-open'));
  await user.click(
    within(creditDrawer()).getByRole('button', {
      name: /Credits Invoice INV-100/,
    })
  );
  await waitFor(() => expect(invoiceDrawer()).toHaveAttribute('data-open'));
  await user.keyboard('{Escape}');
  expect(
    screen.getByRole('searchbox', { name: 'Filter Invoices' })
  ).toHaveValue('INV-100');
  expect(
    screen.getByRole('button', { name: /Status.*Outstanding/ })
  ).toBeVisible();
  expect(screen.getByRole('tab', { name: /^Invoices\s*1$/ })).toHaveAttribute(
    'aria-selected',
    'true'
  );
});

it.each(['delete', 'recurringTombstone', '_deleted'])(
  'closes an open target after %s',
  async change => {
    const { store, user } = setup();
    await user.click(
      screen.getByRole('button', { name: 'INV-100', exact: true })
    );
    expect(invoiceDrawer()).toHaveAttribute('data-open');
    const docs =
      change === 'delete' ? [credit] : [{ ...invoice, [change]: true }, credit];
    act(() => store.dispatch(getInvoices(docs)));
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Invoice INV-100' })
      ).not.toBeInTheDocument()
    );
    act(() => store.dispatch(openList('invoices', { openId: 'invoice' })));
    expect(
      document.querySelector('[data-slot="sheet-content"][data-open]')
    ).toBeNull();
  }
);

it('closes an actually deleted credit target', async () => {
  const { store, user } = setup({ status: 'creditNotes' });
  await user.click(screen.getByRole('button', { name: 'CN-30', exact: true }));
  expect(creditDrawer()).toHaveAttribute('data-open');
  act(() => store.dispatch(getInvoices([invoice])));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  );
});

it.each(['missing', 'estimate', 'unknown'])(
  'does not open the unsupported list-request target %s',
  target => {
    setup({ openId: target }, [
      invoice,
      credit,
      {
        ...invoice,
        _id: 'estimate',
        docType: 'estimate',
        invoiceID: 'EST-100',
      },
      {
        ...invoice,
        _id: 'unknown',
        docType: 'unknown',
        invoiceID: 'UNKNOWN-100',
      },
    ]);
    expect(
      document.querySelector('[data-slot="sheet-content"][data-open]')
    ).toBeNull();
  }
);
