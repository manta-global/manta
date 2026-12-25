// Clients and items: the lists, their empty states, the detail sheets and the editors.
import {
  badge,
  btn,
  check,
  empty,
  iconBtn,
  rows,
  segment,
  table,
} from '../../shared/kit.mjs';
import {
  CLIENTS,
  ITEMS,
  VAT,
  amount,
  clientOf,
  date,
  invoicesOf,
  money,
  openBy,
  plural,
} from '../../shared/data.mjs';
import { appPage, filters, sheet } from '../shell.mjs';

const byName = (a, b) => a.name.localeCompare(b.name);
const initials = name =>
  name
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2);
const TONES = ['paid', 'partial', 'overdue'];
const owed = id => {
  const open = openBy(invoicesOf(id));
  const codes = Object.keys(open);
  return codes.length
    ? codes.map(c => money(open[c], c)).join('<br>')
    : '<span class="dim">—</span>';
};

/** A form field whose hint sits between the label and the control, as in the product's sheets. */
const labelled = (
  label,
  value = '',
  { hint = '', type = 'text', focus = false, required = false } = {}
) => {
  const id = `lib-${label.replace(/\W+/g, '-').toLowerCase()}`;
  const text = `${label}${required ? ' *' : ''}`;
  const control =
    type === 'area'
      ? `<textarea id="${id}" rows="3"${focus ? ' data-focus' : ''}>${value}</textarea>`
      : type === 'select'
        ? `<button type="button" id="${id}" class="control">${value}<svg class="lucide" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>`
        : type === 'num'
          ? `<input id="${id}" class="lib-num" value="${value}"${focus ? ' data-focus' : ''}>`
          : `<input id="${id}" value="${value}"${focus ? ' data-focus' : ''}>`;
  return `<div class="field"><label for="${id}">${text}</label>${hint && type === 'text' ? `<p class="hint">${hint}</p>` : ''}${control}${hint && type !== 'text' ? `<p class="hint">${hint}</p>` : ''}</div>`;
};

/* ---------- Clients ---------- */
const clientHead = (n, actions) => ({
  title: 'Clients',
  sub: plural(n, 'client'),
  actions,
});
const newClient = btn('New Client', {
  kind: 'primary',
  icon: 'Plus',
  href: 'client-new',
});

const clientTable = () => {
  const columns = [
    { cls: 'tiny' },
    { label: 'Name / Company', cls: 'wide', on: 'a' },
    { label: 'Email', on: 'b' },
    { label: 'Phone', cls: 'low' },
    { label: 'Invoices', cls: 'end low', on: 'd' },
    { label: 'Outstanding', cls: 'end', on: 'c' },
    { cls: 'tiny' },
  ];
  const list = [...CLIENTS].sort(byName);
  return table(
    columns.map((c, i) =>
      i === 0
        ? { ...c, label: check(false, 'Select All Clients'), sort: false }
        : c
    ),
    list.map(c => ({
      href: 'client-detail',
      shown: c === jonas,
      cells: [
        check(false, `Select ${c.name}`),
        `<span class="lib-person"><span class="lib-avatar" data-tone="${TONES[CLIENTS.indexOf(c) % 3]}" aria-hidden="true">${initials(c.name)}</span><span><b>${c.name}</b>${c.company ? `<small>${c.company}</small>` : ''}</span></span>`,
        c.email,
        c.phone,
        `<span>${invoicesOf(c.id).length}</span><span class="lib-nlab"> ${invoicesOf(c.id).length === 1 ? 'invoice' : 'invoices'}</span>`,
        `<span class="num">${owed(c.id)}</span>`,
        iconBtn('Ellipsis', `Actions for ${c.name}`),
      ],
    })),
    { label: 'Clients', cls: 'lib-clients' }
  );
};
const clientsPage = (more = {}) =>
  appPage({
    active: 'clients',
    ...clientHead(CLIENTS.length, newClient),
    body: `${filters('Filter clients…', ['Balance'])}${clientTable()}`,
    ...more,
  });

const jonas = clientOf('nordlicht');
const clientSheet = ({ title, sub = '', body, foot }) =>
  sheet({ title, sub, body, foot, close: 'clients' });
const clientDetail = () => {
  const list = invoicesOf(jonas.id).sort((a, b) =>
    a.issued < b.issued ? 1 : -1
  );
  return clientsPage({
    sheet: clientSheet({
      title: jonas.name,
      sub: `${jonas.company} · ${jonas.vatId}`,
      body: `${rows([
        ['Email', jonas.email],
        ['Phone', jonas.phone],
        ['Outstanding', money(openBy(list).EUR)],
      ])}<p class="dim lib-note">Changes apply to new invoices. Existing invoices keep the details they were created with.</p><h3>Invoices</h3><ul class="list boxed lib-invoices">${list.map(i => `<li><a href="invoice-detail.html"><b>${i.number}</b><span class="dim">${date(i.issued)}</span></a>${badge(i.status)}<b class="num">${money(i.total, i.currency)}</b></li>`).join('')}</ul>`,
      foot: `${btn('Close', { kind: 'ghost', href: 'clients' })}${btn('New Invoice', { href: 'new-invoice' })}${btn('Edit', { kind: 'primary', href: 'client-edit' })}`,
    }),
  });
};
const clientForm = c =>
  `${labelled('Full Name', c.name, { required: true, focus: true })}${labelled('Company', c.company)}${labelled('Tax / VAT ID', c.vatId ?? '')}${labelled('Email', c.email, { required: true })}${labelled('Phone', c.phone)}${labelled('Buyer Reference (Leitweg-ID)', c.buyerReference ?? '', { hint: 'Required by German public-sector buyers.' })}<fieldset class="lib-address"><legend>Address</legend><div class="grid-2">${labelled('Street', c.street)}${labelled('Additional Line')}${labelled('Postcode', c.zip)}${labelled('City', c.city)}${labelled('Region')}${labelled('Country', c.country, { type: 'select' })}</div></fieldset>`;
const clientEdit = (create = false) =>
  clientsPage({
    sheet: clientSheet({
      title: create ? 'New Client' : 'Edit Client',
      sub: 'Changes apply to new invoices. Existing invoices keep the details they were created with.',
      body: clientForm(
        create
          ? {
              name: '',
              company: '',
              email: '',
              phone: '',
              street: '',
              zip: '',
              city: '',
              country: 'Germany',
            }
          : jonas
      ),
      foot: `${btn('Cancel', { href: 'clients' })}${btn('Save', { kind: 'primary', href: 'clients' })}`,
    }),
  });
const clientsEmpty = () =>
  appPage({
    active: 'clients',
    ...clientHead(0, newClient),
    body: `<div class="lib-empty">${empty('Users', 'No clients yet', 'Clients are saved when you create an invoice, or you can add one now.', btn('New Client', { kind: 'primary', href: 'client-new' }))}</div>`,
  });

/* ---------- Items ---------- */
const views = on =>
  segment(
    [
      ['Active <small>10</small>', null, 'items'],
      ['Archived <small>0</small>', null, 'items-archived'],
    ],
    on,
    'View'
  );
const newItem = btn('New Item', {
  kind: 'primary',
  icon: 'Plus',
  href: 'item-edit',
});
const itemsHead = (n, on) => ({
  title: 'Items',
  sub: plural(n, 'item'),
  actions: `${views(on)}${newItem}`,
});
const itemTable = () => {
  const columns = [
    { cls: 'tiny' },
    { label: 'Name', cls: 'wide', on: 'a' },
    { label: 'Unit', on: 'd' },
    { label: 'Unit Price', cls: 'end', on: 'c' },
    { cls: 'tiny' },
  ];
  const list = [...ITEMS].sort(byName);
  return table(
    columns.map((c, i) =>
      i === 0
        ? { ...c, label: check(false, 'Select All Items'), sort: false }
        : c
    ),
    list.map(i => ({
      href: 'item-detail',
      shown: i === oak,
      cells: [
        check(false, `Select ${i.name}`),
        `<b>${i.name}</b><small>${i.description}</small>`,
        i.unit,
        amount(i.price),
        iconBtn('Ellipsis', `Actions for ${i.name}`),
      ],
    })),
    { label: 'Items', cls: 'lib-items' }
  );
};
const itemsPage = (more = {}) =>
  appPage({
    active: 'items',
    ...itemsHead(ITEMS.length, 'Active <small>10</small>'),
    body: `${filters('Filter items…', ['Unit'])}${itemTable()}`,
    ...more,
  });
const oak = ITEMS.find(i => i.id === 'shelving');
const itemSheet = ({ title, body, foot }) =>
  sheet({ title, body, foot, close: 'items' });
const itemDetail = () =>
  itemsPage({
    sheet: itemSheet({
      title: oak.name,
      body: `<div class="figure"><span>Unit Price</span><strong class="num">${amount(oak.price)}</strong><p class="dim">Uses the currency of the invoice.</p></div>${rows(
        [
          ['Unit', oak.unit],
          ['Tax Rate', VAT.name],
        ]
      )}<div class="lib-desc"><h3>Description</h3><p class="dim">${oak.description}</p></div>`,
      foot: `${iconBtn('Ellipsis', `Actions for ${oak.name}`, { cls: 'lib-more' })}<span class="grow"></span>${btn('Close', { kind: 'ghost', href: 'items' })}${btn('Edit', { kind: 'primary', href: 'item-edit' })}`,
    }),
  });
const itemEdit = (create = false) =>
  itemsPage({
    sheet: itemSheet({
      title: create ? 'New Item' : 'Edit Item',
      body: `${labelled('Name', create ? '' : oak.name, { required: true, focus: true })}${labelled('Description', create ? '' : oak.description, { type: 'area', hint: 'This text prints on the invoice. If empty, the name prints.' })}${labelled('Unit Price', create ? '' : oak.price, { type: 'num', required: true, hint: 'Uses the currency of the invoice.' })}${labelled('Unit', create ? 'Unit' : oak.unit, { type: 'select' })}${labelled('Tax Rate', VAT.name, { type: 'select' })}`,
      foot: `${btn('Cancel', { href: 'items' })}${btn('Save', { kind: 'primary', href: 'items' })}`,
    }),
  });
const itemsEmpty = () =>
  appPage({
    active: 'items',
    title: 'Items',
    sub: '0 items',
    actions: `${views('Active <small>0</small>')}${newItem}`,
    body: `<div class="lib-empty">${empty('Package', 'No items yet', 'Save products and services you sell often. Then pick them when you add invoice lines.', btn('New Item', { kind: 'primary', href: 'item-edit' }))}</div>`,
  });
const itemsArchived = () =>
  appPage({
    active: 'items',
    ...itemsHead(ITEMS.length, 'Archived <small>0</small>'),
    body: `${filters('Filter items…', ['Unit'])}<div class="lib-empty"><div class="empty"><h2>No archived items</h2></div></div>`,
  });

export default {
  key: 'library',
  order: 3,
  area: 'app',
  label: 'Library',
  dark: true,
  os: true,
  board: [
    ['1440', 470],
    ['800', 260],
    ['390', 190],
  ],
  pages: [
    {
      key: 'clients',
      label: 'Clients',
      board: [
        ['1440', 470],
        ['820', 300],
        ['390', 190],
      ],
      draw: () => clientsPage(),
    },
    { key: 'clients-empty', label: 'Clients, empty', draw: clientsEmpty },
    { key: 'client-detail', label: 'Client, open', draw: clientDetail },
    { key: 'client-edit', label: 'Client, edit', draw: () => clientEdit() },
    { key: 'client-new', label: 'Client, new', draw: () => clientEdit(true) },
    { key: 'items', label: 'Items', draw: () => itemsPage() },
    { key: 'items-empty', label: 'Items, empty', draw: itemsEmpty },
    { key: 'items-archived', label: 'Items, archived', draw: itemsArchived },
    { key: 'item-detail', label: 'Item, open', draw: itemDetail },
    { key: 'item-edit', label: 'Item, edit', draw: () => itemEdit() },
  ],
};
