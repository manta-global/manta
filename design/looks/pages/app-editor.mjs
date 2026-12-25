// The invoice and estimate editor, the preview drawer, the e-invoice part of the drawer, and the two small questions around them.
// The structure follows app/components/form/editor, preview, einvoice and email. The sheet of paper comes from documents/paper.mjs.
import {
  badge,
  btn,
  icon,
  iconBtn,
  table,
  templateButton,
  templateList,
} from '../../shared/kit.mjs';
import {
  CLIENTS,
  ESTIMATES,
  INVOICES,
  TODAY,
  addDays,
  amount,
  clientOf,
  date,
  estimateOf,
  invoiceOf,
} from '../../shared/data.mjs';
import { paper, stylesOf } from '../../documents/paper.mjs';
import { appPage } from '../shell.mjs';

const esc = s =>
  String(s ?? '').replace(
    /[&<>"]/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]
  );

/* ---------- Text of the product (i18n/en) ---------- */
const T = {
  summary: 'Please correct the highlighted fields.',
  required: 'Please fill in all required fields',
  priceZero: 'Price must be greater than zero',
  discard: {
    title: 'Discard changes?',
    text: 'Unsaved changes will be lost. The saved version does not change.',
  },
};

/* ---------- Documents the editor starts from ---------- */
/** A new document: no client, no lines. An invoice has no due date until the user picks one, so the paper prints no due line. */
const NO_CLIENT = {
  id: '',
  company: '',
  name: '',
  email: '',
  phone: '',
  street: '',
  zip: '',
  city: '',
  country: '',
  countryCode: '',
  currency: 'EUR',
};
const blank = kind => {
  const issued = TODAY,
    number = kind === 'estimate' ? 'EST-0043' : 'INV-0149';
  const due = kind === 'estimate' ? addDays(issued, 30) : null;
  return {
    kind,
    number,
    client: NO_CLIENT,
    currency: 'EUR',
    issued,
    due,
    term: 14,
    status: 'draft',
    lines: [],
    note: '',
    subtotal: 0,
    discount: 0,
    off: 0,
    vat: 19,
    tax: 0,
    total: 0,
    payments: [],
    paid: 0,
    credited: 0,
    balance: 0,
  };
};
const cut = (n, d = 2) =>
  n.toLocaleString('en-US', {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
const row = (l, o = {}) => ({
  text: `${l.name} ${l.description}`,
  price: l.price,
  qty: l.qty,
  unit: l.unit,
  total: l.total,
  ...o,
});
const rowsOf = d => d.lines.map(l => row(l));

/* ---------- Controls that only the editor has ---------- */
const input = (
  label,
  value = '',
  {
    id,
    ph = '',
    error = '',
    cls = '',
    type = 'text',
    end = false,
    focus = false,
  } = {}
) =>
  `<div class="field ${cls}"><label for="${id}">${label}</label><input id="${id}" type="${type}" value="${esc(value)}" placeholder="${esc(ph)}" autocomplete="off"${end ? ' class="end"' : ''}${error ? ` aria-invalid="true" aria-describedby="${id}-e"` : ''}${focus ? ' data-focus' : ''}>${error ? `<p class="error" id="${id}-e">${error}</p>` : ''}</div>`;
const pick = (label, value, id) =>
  `<div class="field"><label for="${id}">${label}</label><button type="button" id="${id}" class="control">${value}${icon('ChevronDown')}</button></div>`;
const dateBtn = (label, value, id) =>
  `<div class="field"><label for="${id}">${label}</label><button type="button" id="${id}" class="btn outline date">${icon('Calendar')}<span>${value}</span></button></div>`;
const group = (list, on, label) =>
  `<div class="tg" role="group" aria-label="${label}">${list.map(t => `<button type="button" aria-pressed="${t === on}">${t}</button>`).join('')}</div>`;
const ed = (title, body, cls = '') =>
  `<section class="card ed-card ${cls}"><header><h2>${title}</h2></header>${body}</section>`;

/* ---------- Cards ---------- */
const CUSTOM = ['Due Date', 'Currency', 'Discount', 'Tax', 'Note'];
const customize = (on, open) =>
  `<div class="ed-custom"><button type="button" class="btn outline" aria-haspopup="menu" aria-expanded="${open}">${icon('SlidersHorizontal')}<span>Customize Fields</span></button>${open ? `<div class="menu ed-menu" role="menu" aria-label="Customize Fields">${CUSTOM.map(n => `<button type="button" role="menuitemcheckbox" aria-checked="${on.includes(n)}"><span>${n}</span>${on.includes(n) ? icon('Check') : ''}</button>`).join('')}<hr><button type="button" role="menuitem" disabled><span>Save as Default</span></button></div>` : ''}</div>`;

const head = ({
  title,
  sub = '',
  on = ['Due Date', 'Tax', 'Note'],
  open = false,
  estimate = false,
}) =>
  `<header class="ed-head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="actions">${customize(estimate ? on.filter(n => n !== 'Due Date') : on, open)}${btn('Clear', { kind: 'ghost' })}${btn('Preview', { icon: 'Eye', cls: 'ed-toggle' })}</div></header>`;

const suggestions = list =>
  `<div class="ed-pop" role="listbox" aria-label="Clients">${list.map(c => `<div role="option" aria-selected="false"><b>${esc(c.name || c.company)}</b>${c.name && c.company ? `<small>${esc(c.company)}</small>` : ''}<small>${esc(c.email)}</small></div>`).join('')}</div>`;

/** The Client card. state: 'empty', 'linked' (a saved client), or an object { text, fields, errors, popup }. */
const clientCard = s => {
  if (s.linked) {
    const c = clientOf(s.linked);
    return ed(
      'Client',
      `<div class="stack tight">${input('Full Name *', c.name, { id: 'client-fullname' })}<div class="ed-linked">${[
        c.company,
        c.vatId,
        c.email,
        c.phone,
      ]
        .filter(Boolean)
        .map(t => `<p>${esc(t)}</p>`)
        .join(
          ''
        )}<small>Saved client. Type a different name to add a new client.</small></div></div>`
    );
  }
  const f = s.fields ?? {},
    e = s.errors ?? {};
  return ed(
    'Client',
    `<div class="stack tight"><div class="ac">${input('Full Name *', f.name ?? '', { id: 'client-fullname', ph: 'Pick a client or type a new name…', error: e.name, focus: s.popup })}${s.popup ? suggestions(s.popup) : ''}</div><div class="grid-2">${input('Company', f.company ?? '', { id: 'client-company' })}${input('Tax / VAT ID', f.taxId ?? '', { id: 'client-taxId' })}${input('Email *', f.email ?? '', { id: 'client-email', error: e.email })}${input('Phone', f.phone ?? '', { id: 'client-phone' })}</div></div>`
  );
};

const detailsCard = s => {
  const estimate = s.kind === 'estimate',
    d = s.doc;
  const number = estimate ? 'Estimate Number' : 'Invoice Number';
  const top = `<div class="field"><label for="doc-number">${number}</label><input id="doc-number" value="${d.number}" autocomplete="off"><p class="hint">Next number from Settings</p></div>${dateBtn('Issue Date', date(d.issued), 'doc-issued')}`;
  const end = estimate
    ? dateBtn('Valid Until', date(d.due), 'doc-valid')
    : `<div class="due"><span class="lab">Due Date</span>${group(['Date', 'Payment Terms'], 'Date', 'Due date mode')}${dateBtn('Due Date', d.due ? date(d.due) : 'Select a custom date', 'doc-due')}</div>`;
  return ed('Details', `<div class="stack">${top}${end}</div>`);
};

const lineRow = (r, i, many, e = {}) => {
  const n = i + 1;
  const err = k => (e[k] ? `<p class="error">${e[k]}</p>` : '');
  const cell = (label, inner, end) =>
    `<div class="lf${end ? ' end' : ''}"><span aria-hidden="true">${label}</span>${inner}</div>`;
  return `<div class="ln${many ? ' many' : ''}">${many ? `<button type="button" class="ln-grip" aria-label="Reorder Item ${n}">${icon('GripVertical')}</button>` : ''}<div class="ln-desc"><input value="${esc(r.text)}" placeholder="Pick or type…" aria-label="Description for item ${n}" autocomplete="off"${e.text ? ' aria-invalid="true"' : ''}>${err('text')}</div><div class="ln-act"><button type="button" class="btn ghost square" aria-label="Save Line ${n} as Item"${r.text ? '' : ' disabled'}>${icon('BookmarkPlus')}</button>${many ? `<button type="button" class="btn ghost square" aria-label="Remove Item ${n}">${icon('Trash2')}</button>` : ''}</div><div class="ln-fields">${cell('Price', `<input class="end" type="number" step="0.01" value="${r.price ?? ''}" aria-label="Price for Item ${n}"${e.price ? ' aria-invalid="true"' : ''}>${err('price')}`)}${cell('Quantity', `<input class="end" type="number" step="0.01" value="${r.qty ?? ''}" aria-label="Quantity for Item ${n}">`)}${cell('Unit', `<button type="button" class="control" aria-label="Unit">${r.unit}${icon('ChevronDown')}</button>`)}${cell('Tax', `<button type="button" class="control" aria-label="Tax Rate for Item ${n}">VAT${icon('ChevronDown')}</button>`)}${cell('Amount', `<div class="ln-amount num">${r.total == null ? '—' : amount(r.total)}</div>`, true)}</div></div>`;
};
const linesCard = (rows, errors = {}, summary = '') =>
  ed(
    'Line Items',
    `<div class="ln-wrap"><div class="ln-head" aria-hidden="true">${rows.length > 1 ? '<span></span>' : ''}<span>Description</span><span class="end">Price</span><span class="end">Quantity</span><span>Unit</span><span>Tax</span><span class="end">Amount</span><span></span></div><div class="ln-list">${rows.map((r, i) => lineRow(r, i, rows.length > 1, errors[i])).join('')}</div>${summary}${btn('Add a New Item', { icon: 'Plus' })}</div>`
  );

const adjustCard = () =>
  ed(
    'Adjustments',
    `<div class="field"><label for="discount">Discount</label><input id="discount" type="number" value="" autocomplete="off">${group(['Percentage', 'Flat Rate'], 'Percentage', 'Discount type')}</div>`
  );
const notesCard = text =>
  ed(
    'Notes',
    `<div class="field"><textarea rows="3" aria-label="Note">${esc(text)}</textarea></div>`
  );

/* ---------- Footer with totals and the save buttons ---------- */
const footer = ({
  doc,
  estimate = false,
  update = false,
  discount = false,
}) => {
  const money = n => `EUR ${amount(n)}`;
  const lines = [
    ['Subtotal', money(doc.subtotal)],
    ...(discount ? [['Discount', money(doc.off)]] : []),
    ...(doc.tax
      ? [
          [
            `VAT ${doc.vat}% · on ${amount(doc.subtotal - doc.off)}`,
            money(doc.tax),
          ],
        ]
      : []),
    ['Total', money(doc.total)],
  ];
  return `<div class="ed-totals">${lines.map(([k, v], i) => `<span${i === lines.length - 1 ? ' class="sum"' : ''}>${k}</span><span class="num${i === lines.length - 1 ? ' sum' : ''}">${v}</span>`).join('')}</div><div class="ed-acts">${btn('Cancel', { kind: 'ghost' })}${update ? '' : btn('Save Draft')}${btn(update ? 'Update' : 'Save & Preview', { kind: 'primary', cls: 'ed-main' })}</div>`;
};

/* ---------- The paper in a box that scales it with CSS zoom ---------- */
const PAPER_CSS = stylesOf('minimal')
  .map(url => `<link rel="stylesheet" href="${url}">`)
  .join('');
const sheetOf = (template, doc, options) =>
  `<div class="paper-fit no-contrast">${paper(template, doc, options)}</div>`;
const SCROLL =
  '<script>{const go=()=>{for(const e of document.querySelectorAll("[data-scroll]"))e.scrollTop=e.scrollHeight};go();addEventListener("load",go);document.fonts?.ready.then(go)}</script>';

/* ---------- One editor page ---------- */
/**
 * s: { kind, doc, title, sub, update, linked, client, rows, errors, adjust, note, scrollEnd, on, open, popup, summary }
 */
const editor = (s, extra = {}) => {
  const doc = s.doc,
    estimate = s.kind === 'estimate';
  const rows = s.rows ?? rowsOf(doc);
  const on = s.on ?? ['Due Date', 'Tax', 'Note'];
  const cards = `${s.summary ? `<p role="alert" class="ed-alert">${T.summary}</p>` : ''}${clientCard(s.client ?? { linked: doc.client })}${detailsCard(s)}${linesCard(rows, s.lineErrors)}${on.includes('Discount') ? adjustCard() : ''}${on.includes('Note') ? notesCard(doc.note) : ''}`;
  const live = s.preview ?? doc;
  return appPage({
    active: s.active ?? '',
    title: s.title,
    cls: 'editor',
    head: head({ title: s.title, sub: s.sub, on, open: s.open, estimate }),
    body: `<div class="ed"><div class="ed-form"${s.scrollEnd ? ' data-scroll="end"' : ''}>${cards}</div><div class="ed-live" aria-label="Live preview">${sheetOf('minimal', live)}</div></div>${PAPER_CSS}${SCROLL}`,
    foot: footer({
      doc: s.totals ?? doc,
      estimate,
      update: s.update,
      discount: on.includes('Discount'),
    }),
    ...extra,
  });
};

const edit = invoiceOf('INV-0148');
const NEW = blank('invoice');
const newState = {
  kind: 'invoice',
  title: 'New Invoice',
  doc: NEW,
  rows: [{ text: '', price: '', qty: 1, unit: 'Unit', total: null }],
  client: { fields: {} },
};
const editState = {
  kind: 'invoice',
  title: 'Edit Invoice',
  sub: 'Created from Estimate EST-0040',
  doc: edit,
  active: 'invoices',
  update: true,
};

const newInvoice = () => editor(newState);
const editInvoice = () => editor(editState);
const editEnd = () =>
  editor({
    ...editState,
    scrollEnd: true,
    on: ['Due Date', 'Discount', 'Tax', 'Note'],
  });
const customizeFields = () => editor({ ...newState, open: true });
const clientSuggestions = () => {
  const typed = 'el',
    q = typed.toLowerCase();
  const list = CLIENTS.filter(c =>
    [c.name, c.company, c.email].some(t => t.toLowerCase().includes(q))
  );
  return editor({
    ...newState,
    client: { fields: { name: typed }, popup: list },
  });
};
const invoiceErrors = () => {
  const priced = {
    text: 'Chair repair',
    price: '',
    qty: 1,
    unit: 'Unit',
    total: null,
  };
  return editor({
    ...newState,
    summary: true,
    client: {
      fields: { company: clientOf('marchetti').company },
      errors: { name: T.required, email: T.required },
    },
    rows: [priced],
    lineErrors: [{ price: T.priceZero }],
  });
};
const newEstimate = () => {
  const est = blank('estimate');
  return editor({
    kind: 'estimate',
    title: 'New Estimate',
    doc: est,
    active: 'estimates',
    rows: [{ text: '', price: '', qty: 1, unit: 'Unit', total: null }],
    client: { fields: {} },
    on: ['Tax', 'Note'],
  });
};
const unsaved = () => {
  const state = { ...editState, scrollEnd: true };
  return editor(state, {
    dialog: `<section class="dialog alert" role="alertdialog" aria-modal="true" aria-labelledby="discard-t" aria-describedby="discard-d"><div class="alert-main"><span class="alert-icon">${icon('Info')}</span><div><h2 id="discard-t">${T.discard.title}</h2><p id="discard-d">${T.discard.text}</p></div></div><footer>${btn('Keep Editing')}${btn('Discard', { kind: 'danger' })}</footer></section>`,
  });
};

/* ---------- The preview drawer ---------- */
const SWATCH = [
  '#006eb0',
  '#dbe4f0',
  '#e57373',
  '#64748b',
  '#66d17f',
  '#5bc8e6',
  '#555555',
  '#dfe57e',
  '#f08a5d',
];
const switchRow = (label, on = true) =>
  `<div class="toggle-row"><b>${label}</b><button type="button" class="switch" role="switch" aria-checked="${on}" aria-label="${label}"></button></div>`;
const sl = (label, value, at) =>
  `<div class="field slider"><div class="slider-top"><span>${label}</span><span class="num">${value}</span></div><div class="track" style="--at:${at}%"><i></i></div></div>`;
const sec = (label, inner) =>
  `<div class="pv-sec"><span class="lab">${label}</span>${inner}</div>`;
const tgc = (list, on, label) =>
  `<div class="tgc" role="group" aria-label="${label}">${list.map(([t, g]) => `<button type="button" aria-pressed="${t === on}">${g ? icon(g) : ''}${t}</button>`).join('')}</div>`;

const einvoiceBlock = ok =>
  `<section class="pv-einv" data-einvoice-export><h3>E-invoice</h3><p>${ok ? 'Ready to Export' : '1 problem to fix'}</p>${ok ? '<p class="dim">No profile or bank issues on the sample check.</p>' : `<div class="issue"><b>Client</b><div>${icon('CircleAlert')}<span>Add a buyer reference (Leitweg-ID) on the client.<small>BR-DE-15</small></span></div></div>`}${btn('Export XRechnung (XML)', { kind: 'primary', off: !ok })}${btn('Export Factur-X (PDF)', { off: !ok })}<small>Validate exports before sending.</small></section>`;

const styleControls = ({ template, doc, einvoice }) =>
  `${sec('Template', templateButton(template))}${sec('Language', `<button type="button" class="control" aria-label="Language">English${icon('ChevronDown')}</button>`)}${sec('Date Format', `<button type="button" class="control" aria-label="Date Format">${date(TODAY)} (MM/DD/YYYY)${icon('ChevronDown')}</button>`)}${sec(
    'Alignment',
    tgc(
      [
        ['Top', 'AlignVerticalJustifyStart'],
        ['Middle', 'AlignVerticalJustifyCenter'],
        ['Bottom', 'AlignVerticalJustifyEnd'],
      ],
      'Middle',
      'Alignment'
    )
  )}${sl('Font Size', 2, 26)}${sl('Logo Size', '20%', 34)}${sec('Toggle', `<div class="pv-toggles">${['Logo', 'Symbol', 'Recipient', 'Accent Color'].map(n => switchRow(n)).join('')}</div>`)}${sec('Accent Color', `<div class="swatches">${SWATCH.map((c, i) => `<button type="button" class="swatch" style="--c:${c}" aria-label="Accent color ${i + 1}" aria-pressed="${i === 0}"></button>`).join('')}</div>${btn('Custom Color', { icon: 'Pipette', cls: 'wide-btn' })}`)}${einvoice === undefined ? '' : einvoiceBlock(einvoice)}`;

const drawer = ({
  template = 'minimal',
  doc,
  mail = true,
  saveStyle = false,
  einvoice,
  scrollSide = false,
  list = false,
}) => {
  const label = doc.number;
  const side = list
    ? `<div class="pv-list-head">${iconBtn('ChevronLeft', 'Back', { href: 'preview' })}<h3>Choose a template</h3></div><div class="pv-list">${templateList(template)}</div>`
    : styleControls({
        template: {
          id: template,
          name: template === 'business' ? 'Business' : 'Minimal',
        },
        doc,
        einvoice,
      });
  return `<section class="sheet wide pv" role="dialog" aria-modal="true" aria-label="Preview ${label}"><header><div><h2>Preview ${label}</h2><p>This document uses the default style from Settings.</p></div>${iconBtn('X', 'Close')}</header><div class="sheet-body pv-body"${scrollSide ? ' data-scroll="end"' : ''}><div class="pv-paper" aria-label="Document">${sheetOf(template, doc)}</div><aside class="pv-side${list ? ' pv-picks' : ''}" aria-label="Style"${scrollSide ? ' data-scroll="end"' : ''}>${side}</aside></div><footer>${btn('Save Style', { off: !saveStyle, cls: 'me-auto' })}${btn('Close', { kind: 'ghost' })}${mail ? `${btn('Share PDF…', { icon: 'Share' })}${btn('Email Invoice', { icon: 'Mail' })}` : ''}${btn('Export PDF', { kind: 'primary', icon: 'FileDown' })}</footer></section>`;
};

/** The list that lies blurred behind the drawer. */
const backdrop = (kind, extra) => {
  const estimate = kind === 'estimate';
  const list = estimate ? ESTIMATES : INVOICES;
  const body = `<div class="filters"><label class="filter-search">${icon('Search')}<input type="search" placeholder="Filter ${estimate ? 'estimates' : 'invoices'}…" aria-label="Filter"></label></div>${table(
    [
      { label: 'Number' },
      { label: 'Client', cls: 'wide', on: 'a' },
      { label: 'Amount', cls: 'end', on: 'c' },
      { label: 'Status', on: 'd' },
    ],
    list.map(d => [
      d.number || '—',
      clientOf(d.client).name,
      `${d.currency} ${amount(d.total)}`,
      badge(d.status),
    ]),
    { label: estimate ? 'Estimates' : 'Invoices' }
  )}`;
  return appPage({
    active: estimate ? 'estimates' : 'invoices',
    title: estimate ? 'Estimates' : 'Invoices',
    sub: `${list.length} ${estimate ? 'estimates' : 'invoices'}`,
    body,
    ...extra,
  });
};
const preview = (o, kind = 'invoice') =>
  backdrop(kind, {
    sheet: `${drawer(o)}${PAPER_CSS}${SCROLL}`,
    cls: 'pv-page',
  });

const previewDoc = invoiceOf('INV-0148');
const emailAddress = () => {
  const c = clientOf('altona');
  const sheet = `<section class="sheet" role="dialog" aria-modal="true" aria-label="Email Address for ${esc(c.name)}"><header><div><h2>Email Address for ${esc(c.name)}</h2><p>Enter an email address to open your mail app with a draft message.</p></div></header><div class="sheet-body">${input('Email', '', { id: 'email-address-input', type: 'email', focus: true })}<label class="ed-check"><span class="check" role="checkbox" aria-checked="true" tabindex="0">${icon('Check')}</span>Save this address to the client</label></div><footer>${btn('Cancel')}${btn('Continue', { kind: 'primary' })}</footer></section>`;
  return backdrop('invoice', {
    sheet: `${drawer({ doc: invoiceOf('INV-0147') })}${PAPER_CSS}`,
    over: `<div class="scrim">${sheet}</div>`,
    cls: 'pv-page',
  });
};

const phone = [
  ['1440', 470],
  ['800', 260],
  ['390', 190],
];
const wide = [
  ['1920', 560],
  ['1440', 470],
  ['820', 250],
  ['390', 190],
];

export default {
  key: 'editor',
  order: 2,
  area: 'app',
  label: 'Editor and preview',
  dark: true,
  os: true,
  board: phone,
  pages: [
    { key: 'new-invoice', label: 'New invoice', draw: newInvoice },
    {
      key: 'edit-invoice',
      label: 'Edit invoice',
      board: wide,
      draw: editInvoice,
    },
    {
      key: 'edit-invoice-end',
      label: 'Edit invoice, scrolled to the end',
      draw: editEnd,
    },
    {
      key: 'customize-fields',
      label: 'Customize fields',
      draw: customizeFields,
    },
    {
      key: 'client-suggestions',
      label: 'Client suggestions',
      draw: clientSuggestions,
    },
    {
      key: 'invoice-errors',
      label: 'Invoice with errors',
      draw: invoiceErrors,
    },
    { key: 'new-estimate', label: 'New estimate', draw: newEstimate },
    { key: 'unsaved-changes', label: 'Unsaved changes', draw: unsaved },
    {
      key: 'preview',
      label: 'Preview, Minimal',
      board: wide,
      draw: () => preview({ doc: previewDoc }),
    },
    {
      key: 'preview-business',
      label: 'Preview, Business',
      draw: () =>
        preview({ doc: previewDoc, template: 'business', saveStyle: true }),
    },
    {
      key: 'preview-templates',
      label: 'Preview, choose a template',
      draw: () => preview({ doc: previewDoc, list: true }),
    },
    {
      key: 'preview-estimate',
      label: 'Preview, estimate',
      draw: () =>
        preview({ doc: estimateOf('EST-0042'), mail: false }, 'estimate'),
    },
    {
      key: 'einvoice',
      label: 'E-invoice, problems found',
      draw: () =>
        preview({ doc: previewDoc, einvoice: false, scrollSide: true }),
    },
    {
      key: 'einvoice-ok',
      label: 'E-invoice, ready',
      draw: () =>
        preview({
          doc: invoiceOf('INV-0147'),
          einvoice: true,
          scrollSide: true,
        }),
    },
    { key: 'email-address', label: 'Email address needed', draw: emailAddress },
  ],
};
