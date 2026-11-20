import React, { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../../../../i18n/i18n';
import ClientAutocomplete, { contactLabel } from '../ClientAutocomplete';

const savedClient = {
  _id: 'client-1',
  fullname: 'Saved Client',
  email: 'saved@example.com',
};

function renderHarness(initialContacts = []) {
  function Harness() {
    const [value, setValue] = useState('');
    const [contacts, setContacts] = useState(initialContacts);
    return (
      <>
        <label htmlFor="client">Client</label>
        <ClientAutocomplete
          id="client"
          value={value}
          contacts={contacts}
          onTextChange={setValue}
          onPick={contact => setValue(contactLabel(contact))}
        />
        <button
          onClick={() => {
            setContacts([
              ...contacts,
              { _id: 'new-client', fullname: value, email: 'new@example.com' },
            ]);
            setValue('');
          }}
        >
          Save
        </button>
      </>
    );
  }
  return render(
    <I18nextProvider i18n={i18n}>
      <Harness />
    </I18nextProvider>
  );
}

describe('ClientAutocomplete mounted behavior', () => {
  it('does not reopen a no-match query when saving adds that client and clears the field', async () => {
    const user = userEvent.setup();
    renderHarness();
    const input = screen.getByRole('combobox', { name: 'Client' });
    await user.type(input, 'New Client');
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('aria-expanded', 'false');

    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(input).toHaveValue(''));
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    await user.click(input);
    expect(await screen.findByRole('option')).toHaveTextContent('New Client');
  });

  it('selects a saved client with the keyboard and closes the popup', async () => {
    const user = userEvent.setup();
    renderHarness([savedClient]);
    const input = screen.getByRole('combobox', { name: 'Client' });
    await user.type(input, 'Saved');
    await screen.findByRole('option');
    await user.keyboard('{ArrowDown}{Enter}');
    expect(input).toHaveValue('Saved Client');
    expect(input).toHaveAttribute('aria-expanded', 'false');
    await waitFor(() =>
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    );
  });

  it('selects a saved client with the pointer', async () => {
    const user = userEvent.setup();
    renderHarness([savedClient]);
    const input = screen.getByRole('combobox', { name: 'Client' });
    await user.click(input);
    await user.click(await screen.findByRole('option'));
    expect(input).toHaveValue('Saved Client');
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });
});
