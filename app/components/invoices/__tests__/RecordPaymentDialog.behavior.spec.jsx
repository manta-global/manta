import 'fake-indexeddb/auto';
import React, { Component } from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { applyMiddleware, combineReducers, createStore } from 'redux';
import { Provider } from 'react-redux';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../../../i18n/i18n';
import RecordPaymentDialog from '../RecordPaymentDialog';
import InvoicesReducer from '../../../reducers/InvoicesReducer';
import SettingsReducer from '../../../reducers/SettingsReducer';
import InvoicesMW from '../../../middlewares/InvoicesMW';
import { INVOICE_PAYMENT_ADD } from '../../../constants/actions';
import {
  getAllDocs,
  getSingleDoc,
  removeDocs,
  saveDoc,
  updateDocs,
} from '../../../helpers/pouchDB';

vi.mock('../../../helpers/pouchDB', async importOriginal => {
  const actual = await importOriginal();
  return { ...actual, updateDocs: vi.fn(actual.updateDocs) };
});

class SessionBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    return this.state.error ? (
      <p role="alert">{this.state.error.message}</p>
    ) : (
      this.props.children
    );
  }
}

let fixtureId = 0;
let paymentId = 0;
beforeEach(() => {
  paymentId = 0;
  vi.mocked(crypto.randomUUID).mockImplementation(() => {
    if (++paymentId > 12) throw new Error('Payment session reset repeatedly');
    return `payment-${paymentId}`;
  });
});
afterEach(async () => {
  cleanup();
  vi.mocked(updateDocs).mockClear();
  const docs = await getAllDocs('invoices');
  await removeDocs(
    'invoices',
    docs.map(doc => doc._id)
  );
});

async function setup({ omitCreditNotes = false } = {}) {
  const invoice = {
    _id: `payment-invoice-${++fixtureId}`,
    docType: 'invoice',
    invoiceID: 'INV-100',
    status: 'pending',
    grandTotal: 100,
    subtotal: 100,
    currency: {
      code: 'USD',
      fraction: 2,
      separator: 'commaDot',
      placement: 'before',
    },
    rows: [],
    recipient: { fullname: 'Synthetic Client' },
  };
  await saveDoc('invoices', invoice);
  const attempts = [];
  const submissions = [];
  const observe = () => next => action => {
    if (action.type === INVOICE_PAYMENT_ADD) attempts.push(action.payload);
    const result = next(action);
    if (action.type === INVOICE_PAYMENT_ADD) submissions.push(result);
    return result;
  };
  const store = createStore(
    combineReducers({
      invoices: InvoicesReducer,
      settings: SettingsReducer,
      form: (state = { settings: { editMode: { active: false } } }) => state,
    }),
    { invoices: [invoice], settings: { current: {}, saved: {} } },
    applyMiddleware(observe, InvoicesMW)
  );
  const onOpenChange = vi.fn();
  let props = {
    invoice,
    open: true,
    onOpenChange,
    ...(omitCreditNotes ? {} : { creditNotes: [] }),
  };
  function tree() {
    return (
      <Provider store={store}>
        <I18nextProvider i18n={i18n}>
          <SessionBoundary>
            <RecordPaymentDialog {...props} />
          </SessionBoundary>
        </I18nextProvider>
      </Provider>
    );
  }
  const utils = render(tree());
  return {
    invoice,
    attempts,
    submissions,
    onOpenChange,
    user: userEvent.setup(),
    rerender(next) {
      props = { ...props, ...next };
      utils.rerender(tree());
    },
  };
}

async function typePayment(user, amount = '25', note = 'Synthetic transfer') {
  await user.clear(screen.getByLabelText('Amount'));
  await user.type(screen.getByLabelText('Amount'), amount);
  await user.type(screen.getByLabelText('Note'), note);
}

it('opens with omitted notes without repeated resets and preserves typing across fresh objects', async () => {
  const { invoice, user, rerender } = await setup({ omitCreditNotes: true });
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  await typePayment(user);
  rerender({ invoice: { ...invoice }, creditNotes: [] });
  expect(screen.getByLabelText('Amount')).toHaveValue('25');
  expect(screen.getByLabelText('Note')).toHaveValue('Synthetic transfer');
});

it('validates retained input against a refreshed balance and offers the current full balance', async () => {
  const { invoice, user, rerender, attempts } = await setup();
  await typePayment(user, '80');
  const credit = {
    ...invoice,
    _id: `credit-${fixtureId}`,
    docType: 'creditNote',
    status: 'issued',
    creditedInvoiceId: invoice._id,
    grandTotal: 30,
  };
  await saveDoc('invoices', credit);
  rerender({ invoice: { ...invoice }, creditNotes: [credit] });
  expect(screen.getByLabelText('Amount')).toHaveValue('80');
  await user.click(
    screen.getByRole('button', { name: 'Record Payment', exact: true })
  );
  expect(
    screen.getByText('The amount is more than the balance due (USD 70.00).')
  ).toBeVisible();
  expect(attempts).toEqual([]);
  await user.click(screen.getByRole('button', { name: 'Pay Full Balance' }));
  expect(screen.getByLabelText('Amount')).toHaveValue('70.00');
  rerender({ invoice: { ...invoice, grandTotal: 50 }, creditNotes: [credit] });
  expect(screen.getByLabelText('Amount')).toHaveValue('70.00');
  expect(
    screen.getByText('The amount is more than the balance due (USD 20.00).')
  ).toBeVisible();
});

it('retains fields and payment identity after a failed write, then persists one payment on retry', async () => {
  const { invoice, user, rerender, attempts, onOpenChange } = await setup();
  await typePayment(user);
  vi.mocked(updateDocs).mockRejectedValueOnce(
    new Error('Synthetic write failure')
  );
  const submit = screen.getByRole('button', {
    name: 'Record Payment',
    exact: true,
  });
  await user.click(submit);
  await waitFor(() => expect(submit).not.toBeDisabled());
  expect(
    (await getSingleDoc('invoices', invoice._id)).payments
  ).toBeUndefined();
  expect(onOpenChange).not.toHaveBeenCalled();
  rerender({ invoice: { ...invoice }, creditNotes: [] });
  expect(screen.getByLabelText('Amount')).toHaveValue('25');
  expect(screen.getByLabelText('Note')).toHaveValue('Synthetic transfer');
  await user.click(submit);
  await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  expect(attempts.map(attempt => attempt.payment.id)).toEqual([
    'payment-1',
    'payment-1',
  ]);
  const saved = await getSingleDoc('invoices', invoice._id);
  expect(saved.payments).toEqual([
    expect.objectContaining({
      id: 'payment-1',
      amount: 25,
      method: 'bank',
      note: 'Synthetic transfer',
    }),
  ]);
  expect(saved.status).toBe('pending');
});

it('starts fresh fields and identities on reopening or switching invoice targets', async () => {
  const { invoice, user, rerender, attempts } = await setup();
  await typePayment(user);
  vi.mocked(updateDocs).mockRejectedValueOnce(
    new Error('Synthetic write failure')
  );
  const submit = () =>
    screen.getByRole('button', { name: 'Record Payment', exact: true });
  await user.click(submit());
  await waitFor(() => expect(submit()).not.toBeDisabled());
  rerender({ open: false });
  rerender({ open: true });
  expect(screen.getByLabelText('Amount')).toHaveValue('100.00');
  expect(screen.getByLabelText('Note')).toHaveValue('');
  await user.click(submit());
  await waitFor(() => expect(submit()).not.toBeDisabled());
  const other = {
    ...invoice,
    _id: `other-${fixtureId}`,
    invoiceID: 'INV-OTHER',
    grandTotal: 60,
  };
  await saveDoc('invoices', other);
  rerender({ invoice: other });
  expect(screen.getByLabelText('Amount')).toHaveValue('60.00');
  expect(screen.getByLabelText('Note')).toHaveValue('');
  await user.click(submit());
  await waitFor(() => expect(attempts).toHaveLength(3));
  expect(attempts.map(attempt => attempt.payment.id)).toEqual([
    'payment-1',
    'payment-2',
    'payment-3',
  ]);
  await waitFor(async () =>
    expect((await getSingleDoc('invoices', other._id)).payments).toHaveLength(1)
  );
});

it('prevents duplicate submissions while a real write is pending', async () => {
  const { invoice, user, attempts, onOpenChange } = await setup();
  await typePayment(user);
  const persist = vi.mocked(updateDocs).getMockImplementation();
  let release;
  const pending = new Promise(resolve => {
    release = resolve;
  });
  vi.mocked(updateDocs).mockImplementationOnce(async (...args) => {
    await pending;
    return persist(...args);
  });
  const form = screen.getByLabelText('Amount').closest('form');
  try {
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(
      screen.getByRole('button', { name: 'Record Payment', exact: true })
    ).toBeDisabled();
    await act(async () => {
      release();
      await pending;
    });
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(attempts).toHaveLength(1);
    expect((await getSingleDoc('invoices', invoice._id)).payments).toHaveLength(
      1
    );
  } finally {
    release();
  }
});

it('does not close a new target when the previous session finishes saving', async () => {
  const { invoice, user, rerender, submissions, onOpenChange } = await setup();
  await typePayment(user);
  const persist = vi.mocked(updateDocs).getMockImplementation();
  let release;
  const pending = new Promise(resolve => {
    release = resolve;
  });
  vi.mocked(updateDocs).mockImplementationOnce(async (...args) => {
    await pending;
    return persist(...args);
  });
  const other = {
    ...invoice,
    _id: `pending-other-${fixtureId}`,
    invoiceID: 'INV-OTHER',
    grandTotal: 60,
  };
  await saveDoc('invoices', other);
  try {
    fireEvent.submit(screen.getByLabelText('Amount').closest('form'));
    rerender({ invoice: other });
    await user.clear(screen.getByLabelText('Amount'));
    await user.type(screen.getByLabelText('Amount'), '10');
    await act(async () => {
      release();
      await Promise.all(submissions);
    });
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Amount')).toHaveValue('10');
    expect(
      screen.getByRole('button', { name: 'Record Payment', exact: true })
    ).not.toBeDisabled();
    expect((await getSingleDoc('invoices', invoice._id)).payments).toHaveLength(
      1
    );
    expect(
      (await getSingleDoc('invoices', other._id)).payments
    ).toBeUndefined();
  } finally {
    release();
  }
});
