// Settings: one long page for invoice defaults, and a short page for each of the other sections.
import {
  btn,
  icon,
  iconBtn,
  mark,
  segment,
  slider,
  templateButton,
  templateList,
  toggle,
} from '../../shared/kit.mjs';
import {
  BUSINESS,
  CLIENTS,
  CREDIT_NOTES,
  ESTIMATES,
  INVOICES,
  ITEMS,
  RECURRING,
  VAT,
  VAT_REDUCED,
  clientOf,
  date,
  invoiceOf,
  money,
} from '../../shared/data.mjs';
import { appPage, sheet } from '../shell.mjs';

const CONSENT =
  'Manta creates e-invoices to the best of its ability but does not guarantee legal compliance. Validate the files and check them with your tax advisor before you send them.';

const SECTIONS = [
  ['settings-profile', 'Profile', 'CircleUserRound'],
  ['settings-invoice', 'Invoices', 'FileText'],
  ['settings-appearance', 'Appearance', 'Palette'],
  ['settings-language', 'Languages', 'Globe'],
  ['settings-export', 'Exports', 'FolderOutput'],
  ['settings-sounds', 'Sounds', 'Volume2'],
  ['settings-updates', 'Updates', 'RefreshCw'],
];

/* ---------- Parts of every settings page ---------- */
const sw = (label, on) =>
  `<button type="button" class="switch" role="switch" aria-checked="${on}" aria-label="${label}"></button>`;
const select = (value, { label = value, cls = '' } = {}) =>
  `<button type="button" class="control set-select ${cls}" aria-label="${label}"><span>${value}</span>${icon('ChevronDown')}</button>`;
const input = (
  label,
  value = '',
  { hint = '', area = false, cls = '', num = false, focus = false } = {}
) => {
  const id = `set-${label.replace(/\W+/g, '-').toLowerCase()}-${Math.abs([...(label + value)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) % 997}`;
  return `<div class="field ${cls}"><label for="${id}">${label}</label>${hint ? `<p class="hint">${hint}</p>` : ''}${area ? `<textarea id="${id}" rows="3">${value}</textarea>` : `<input id="${id}" value="${value}"${num ? ' inputmode="numeric"' : ''}${focus ? ' data-focus' : ''}>`}</div>`;
};
const pick = (label, value, cls = '') =>
  `<div class="field ${cls}"><label>${label}</label>${select(value, { label })}</div>`;
const group = (title, body, { sub = '', action = '', cls = '' } = {}) =>
  `<section class="set-group ${cls}">${title || sub || action ? `<div class="set-gh"><div>${title ? `<h3>${title}</h3>` : ''}${sub ? `<p>${sub}</p>` : ''}</div>${action}</div>` : ''}<div class="set-card">${body}</div></section>`;
const block = (body, cls = '') => `<div class="set-block ${cls}">${body}</div>`;
const row = (label, hint, control) =>
  `<div class="set-row"><div><b>${label}</b>${hint ? `<p class="hint">${hint}</p>` : ''}</div><div class="set-ctl">${control}</div></div>`;
const section = (title, sub, body) =>
  `<div class="set-section"><header><h2>${title}</h2><p>${sub}</p></header>${body}</div>`;

const nav =
  active => `<nav class="set-nav" aria-label="Settings">${SECTIONS.map(([key, label, glyph]) => `<a href="${key}.html"${key === active ? ' aria-current="page"' : ''}>${icon(glyph)}<span>${label}</span>${icon('ChevronRight')}</a>`).join('')}</nav>
<div class="set-pick">${select(SECTIONS.find(s => s[0] === active)[1], { label: 'Section' })}</div>`;

/** The page. `key` is the section on show; `hub` is the phone list of sections. `offset` moves the content up, as if scrolled. */
const settingsPage = (
  key,
  content,
  { more = {}, tall = false, hub = false, offset = 0 } = {}
) =>
  appPage({
    active: 'settings-profile',
    title: 'Settings',
    cls: `${tall ? 'set-tall' : ''}${hub ? ' set-hub' : ''}${offset ? ' set-scrolled' : ''}`,
    body: `<div class="set-layout">${nav(key)}<div class="set-content"${offset ? ` style="--set-up:${offset}px"` : ''}><a class="set-back" href="settings-menu.html">${icon('ChevronLeft')}Settings</a>${content}</div></div>`,
    ...more,
  });

/* ---------- Profile ---------- */
const profile = () =>
  section(
    'Profile',
    'Your name and contact details appear on invoices.',
    `${group('Logo', block(`<div class="set-logo"><span class="set-logo-box">${mark()}</span><div class="set-logo-actions">${btn('Replace…', { icon: 'ImagePlus', cls: 'small' })}${btn('Remove Logo', { kind: 'ghost', icon: 'Trash2', cls: 'small danger-text' })}</div></div>`), { sub: 'Accepts PNG, JPG & SVG (Recommended)' })}
${group('Business Details', `${block(`${input('Legal Name', '', { hint: 'Registered name; leave empty to use the company name.', cls: 'full' })}${input('Full Name', BUSINESS.person)}${input('Company', BUSINESS.name)}${input('Email', BUSINESS.email)}${input('Phone', BUSINESS.phone)}${input('Website', BUSINESS.website, { cls: 'full' })}`, 'set-grid')}${block(`${input('Tax ID', BUSINESS.taxNumber)}${input('VAT ID', BUSINESS.vatId)}`, 'set-grid')}`)}
${group('Address', `${block(`${input('Street', BUSINESS.street)}${input('Additional Line')}${input('Postcode', BUSINESS.zip)}${input('City', BUSINESS.city)}${input('Region')}${pick('Country', BUSINESS.country)}`, 'set-grid')}${block(input('Printed address (used when the structured address is empty)', '', { area: true }))}`)}
${group('Bank Account', block(`${input('Account Holder', BUSINESS.name, { cls: 'full' })}${input('IBAN', BUSINESS.iban)}${input('BIC', BUSINESS.bic)}`, 'set-grid'))}`
  );

/* ---------- Invoices ---------- */
const numbering = (title, example, cells) =>
  `<div class="set-sub"><div class="between"><h4>${title}</h4><span class="dim">Example: ${example}</span></div><div class="set-grid3">${cells}</div></div>`;
const SWATCHES = [
  '#d3dce8',
  '#e07878',
  '#65748a',
  '#69cf80',
  '#5bc4e4',
  '#4f4f4f',
  '#dde37a',
  '#f08c64',
];
const invoiceStyle = () =>
  group(
    'Invoice Style',
    `${block(
      `<div class="field"><label>Template</label>${templateButton({ id: 'minimal', name: 'Minimal' })}</div><div class="field"><label>Alignment</label><div class="set-wide">${segment(
        [
          ['Top', 'AlignVerticalJustifyStart'],
          ['Middle', 'AlignVerticalJustifyCenter'],
          ['Bottom', 'AlignVerticalJustifyEnd'],
        ],
        'Middle',
        'Alignment'
      )}</div></div>${slider('Font Size', '2', 26)}${slider('Logo Size', '20%', 33)}`,
      'set-grid'
    )}
${row('Show Logo', 'Print your logo at the top of the document.', sw('Show Logo', true))}${row('Use Currency Symbol', 'Show $ instead of USD.', sw('Use Currency Symbol', true))}${row('Show Client Details', 'Print the client name and address.', sw('Show Client Details', true))}${row('Accent Color', 'Color the title and the totals.', sw('Accent Color', true))}
${block(`<div class="set-swatches" role="radiogroup" aria-label="Accent color">${SWATCHES.map((c, i) => `<button type="button" role="radio" aria-checked="${i === 4}" aria-label="Accent ${i + 1}" style="--c:${c}"></button>`).join('')}</div>${btn('Custom Color', { icon: 'Pipette', cls: 'set-custom' })}`)}`,
    {
      sub: 'All documents use this style. To change one document, open its preview.',
    }
  );
const taxRates = () =>
  group(
    'Tax Rates',
    `<table class="set-tax" aria-label="Tax Rates"><thead><tr><th scope="col">Name</th><th scope="col">Rate %</th><th scope="col">Category</th><th scope="col"><span class="sr">Actions</span></th></tr></thead><tbody>${[
      [VAT, true],
      [VAT_REDUCED, false],
    ]
      .map(
        ([t, on]) =>
          `<tr><td>${t.name}${on ? ' <span class="set-pill">Default</span>' : ''}</td><td>${t.rate}%</td><td>S</td><td class="end">${iconBtn('Ellipsis', `Actions for ${t.name}`, { cls: 'small' })}</td></tr>`
      )
      .join(
        ''
      )}</tbody></table><p class="set-foot dim">Ask your tax advisor which category applies.</p>`,
    {
      sub: 'Changes apply to new lines. Saved invoices keep their rates.',
      action: btn('Add Tax Rate', { icon: 'Plus' }),
      cls: 'set-taxgroup',
    }
  );
const FIELDS = [
  ['Invoice ID', false],
  ['Due Date', true],
  ['Currency', false],
  ['Discount', false],
  ['Tax', true],
  ['Note', false],
];
const formFields = () =>
  group(
    'Form Fields',
    block(
      FIELDS.map(
        ([l, on]) => `<div class="set-cell"><span>${l}</span>${sw(l, on)}</div>`
      ).join(''),
      'set-grid'
    ),
    { sub: 'The fields that show when you start a new document.' }
  );
const eInvoice = () =>
  group(
    'E-invoice',
    row(
      'Enable E-Invoice Export',
      CONSENT,
      sw('Enable E-Invoice Export', false)
    ),
    { sub: 'Export XRechnung XML and Factur-X PDF from the preview.' }
  );
const sample = invoiceOf('INV-0148');
const fill = text =>
  text
    .replace('{number}', sample.number)
    .replace('{company}', BUSINESS.name)
    .replace('{client}', clientOf(sample.client).name)
    .replace('{total}', money(sample.total, sample.currency))
    .replace('{dueDate}', date(sample.due));
const MAIL = {
  subject: 'Invoice {number} from {company}',
  body: 'Hello {client},\n\nPlease find attached invoice {number} for {total}. Due date: {dueDate}.\n\nThank you for your business.\n\n{company}',
};
const PLACEHOLDERS = [
  ['number', 'Invoice number'],
  ['client', 'Client name'],
  ['total', 'Invoice total'],
  ['balance', 'Open balance'],
  ['dueDate', 'Due date'],
  ['company', 'Your company name'],
];
const emailTemplates = () =>
  group(
    'Email Templates',
    block(`<div class="set-tabs">${segment(['Invoice Email', 'Payment Reminder'], 'Invoice Email', 'Template')}</div>
<div class="field"><label for="mail-subject">Subject <span class="set-pill">Default</span></label><input id="mail-subject"></div>
<div class="field"><label for="mail-body">Body <span class="set-pill">Default</span></label><textarea id="mail-body" rows="8"></textarea></div>
<div class="set-ph"><b>Placeholders</b><ul>${PLACEHOLDERS.map(([k, v]) => `<li><code>{${k}}</code> ${v}</li>`).join('')}</ul></div>
<div class="set-preview"><b>Preview</b><pre>${fill(MAIL.subject)}\n\n${fill(MAIL.body)}</pre></div>
${btn('Reset to Default', { kind: 'ghost', icon: 'RotateCcw', cls: 'set-reset' })}`),
    { sub: 'The subject and text for invoice and reminder emails.' }
  );
const invoice = () =>
  section(
    'Invoices',
    'Numbering, style, currency, tax and emails for your documents.',
    `${group('Numbering', `${numbering('Invoices', 'INV-0149', `${pick('Format', 'Sequential Number')}${input('Prefix', 'INV-')}${input('Next Number', '149')}${input('Digits', '4')}`)}${numbering('Estimates', 'EST-0043', `${pick('Format', 'Sequential Number')}${input('Prefix', 'EST-')}${input('Next Number', '43')}${input('Digits', '4')}${input('Valid for (Days)', '30')}`)}${numbering('Credit Notes', 'CN-0010', `${pick('Format', 'Sequential Number')}${input('Prefix', 'CN-')}${input('Next Number', '10')}${input('Digits', '4')}`)}`)}
${invoiceStyle()}
${group('Currency', block(`${pick('Currency', 'Euro')}${pick('Separator', 'Comma & Dot')}${pick('Sign Placement', 'Before Amount')}${input('Decimal Places', '2', { num: true })}`, 'set-grid'))}
${taxRates()}${formFields()}${eInvoice()}${emailTemplates()}`
  );

/* ---------- The short sections ---------- */
const appearance = () =>
  section(
    'Appearance',
    'Choose light, dark, or match the system.',
    group(
      '',
      row(
        'Theme',
        '',
        segment(
          [
            ['System', 'Monitor'],
            ['Light', 'Sun'],
            ['Dark', 'Moon'],
          ],
          'Light',
          'Theme'
        )
      )
    )
  );
const language = () =>
  section(
    'Languages',
    'App language and how dates are shown.',
    group(
      '',
      `${row('Language', 'Used for menus and new invoices.', select('English', { label: 'Language' }))}${row('Date Format', 'How dates show in lists and on invoices.', select('12/21/2026 (MM/DD/YYYY)', { label: 'Date Format' }))}`
    )
  );
const exportsBody = () =>
  section(
    'Exports',
    'PDF export folder, backups, and CSV export.',
    `${group('PDF Export', `${block(`<div class="field"><label for="set-folder">Export Folder</label><div class="set-folder"><input id="set-folder" value="/Users/mara/Documents">${btn('Choose Folder')}</div></div>`)}${row('Open PDF After Export', '', sw('Open PDF After Export', true))}`)}
${group('Backup', `${row('Export Backup', 'Save all your data and settings to one file.', btn('Export Backup…', { icon: 'Download' }))}${row('Import Backup', 'Add data from a Manta backup file.', btn('Import', { icon: 'Upload', href: 'settings-import' }))}`, { sub: 'Manta saves an automatic backup before every import.' })}
${group('CSV', row('Invoices', 'Save all invoices as a spreadsheet file.', btn('Export Invoices as CSV…', { icon: 'Download' })))}`
  );
const sounds = () =>
  section(
    'Sounds',
    'Notification sounds when you save or delete.',
    group(
      '',
      `${row('Sound', '', select('Default', { label: 'Sound' }))}${row('Mute', '', sw('Mute', false))}`
    )
  );
const updates = () =>
  section(
    'Updates',
    'Manta checks for updates when it starts.',
    group(
      '',
      row(
        'Check Now',
        'Look for a new version of Manta.',
        btn('Check for Updates', { icon: 'RefreshCw' })
      )
    )
  );

/* ---------- On top ---------- */
const taxSheet = () =>
  sheet({
    title: 'Edit Tax Rate',
    close: 'settings-invoice',
    body: `${input('Name', VAT.name, { focus: true })}<div class="field"><label>Category</label>${select('S — Standard Rate', { label: 'Category' })}<p class="hint">The normal VAT rate, for example 19 % or 20 %.</p></div>${input('Rate %', String(VAT.rate))}${toggle('Default', true)}`,
    foot: `${btn('Cancel', { href: 'settings-invoice' })}${btn('Save', { kind: 'primary', href: 'settings-invoice' })}`,
  });
const importSheet = () => {
  const counts = [
    [
      'Invoices & Estimates',
      INVOICES.length + CREDIT_NOTES.length + ESTIMATES.length,
    ],
    ['Clients', CLIENTS.length],
    ['Items', ITEMS.length],
    ['Recurring', RECURRING.length],
  ];
  return sheet({
    title: 'Import Backup',
    sub: `backup.json<br>Exported Dec 21, 2026, 3:30 AM · Manta 1.1.4`,
    close: 'settings-export',
    body: `<table class="set-import" aria-label="Backup contents"><thead><tr><th scope="col"><span class="sr">Record</span></th><th scope="col" class="end">In File</th><th scope="col" class="end">New</th><th scope="col" class="end">Already in Manta</th></tr></thead><tbody>${counts.map(([l, n]) => `<tr><th scope="row">${l}</th><td class="end">${n}</td><td class="end">${n}</td><td class="end">0</td></tr>`).join('')}</tbody></table>
<p class="set-warn">${icon('TriangleAlert')}<span>1 issued credit note has data warnings (missing invoice, currency mismatch, or invalid amount). It will still import.</span></p>
<div class="set-row set-boxed"><div><b>Import Settings</b><p class="hint">Replace your business profile, invoice defaults and app preferences.</p></div>${sw('Import Settings', true)}</div>
<p class="set-safe">${icon('ShieldCheck')}<span>Manta saves an automatic backup before every import.</span></p>`,
    foot: `${btn('Cancel', { href: 'settings-export' })}${btn('Import', { kind: 'primary', href: 'settings-export' })}`,
  });
};
/** The alert box of the product (DialogHost.jsx). Its styles, `.alert-box`, are in app-system.css. */
const consent = () =>
  `<section class="alert-box" role="alertdialog" aria-modal="true" aria-labelledby="consent-title" aria-describedby="consent-text"><div class="alert-head"><span class="alert-icon">${icon('Info')}</span><h2 id="consent-title">Enable E-Invoice Export</h2><p id="consent-text">${CONSENT}</p></div><footer>${btn('Cancel', { href: 'settings-invoice' })}${btn('I Understand', { kind: 'primary', href: 'settings-invoice' })}</footer></section>`;

const hubPage = () =>
  settingsPage('settings-profile', profile(), { hub: true });

export default {
  key: 'settings',
  order: 4,
  area: 'app',
  label: 'Settings',
  dark: true,
  os: true,
  board: [
    ['1440', 470],
    ['800', 260],
    ['390', 190],
  ],
  pages: [
    {
      key: 'settings-profile',
      label: 'Profile',
      board: [
        ['1440', 470],
        ['820', 300],
        ['390', 190],
      ],
      draw: () => settingsPage('settings-profile', profile()),
    },
    {
      key: 'settings-invoice',
      label: 'Invoices',
      board: [
        ['1440', 700],
        ['800', 400],
        ['390', 280],
      ],
      draw: () => settingsPage('settings-invoice', invoice(), { tall: true }),
    },
    {
      key: 'settings-tax-dialog',
      label: 'Tax rate, edit',
      draw: () =>
        settingsPage('settings-invoice', invoice(), {
          offset: 1512,
          more: { sheet: taxSheet() },
        }),
    },
    {
      key: 'settings-einvoice-consent',
      label: 'E-invoice, consent',
      draw: () =>
        settingsPage('settings-invoice', invoice(), {
          offset: 2150,
          more: { dialog: consent() },
        }),
    },
    {
      key: 'settings-appearance',
      label: 'Appearance',
      draw: () => settingsPage('settings-appearance', appearance()),
    },
    {
      key: 'settings-language',
      label: 'Languages',
      draw: () => settingsPage('settings-language', language()),
    },
    {
      key: 'settings-export',
      label: 'Exports',
      draw: () => settingsPage('settings-export', exportsBody()),
    },
    {
      key: 'settings-import',
      label: 'Import backup',
      draw: () =>
        settingsPage('settings-export', exportsBody(), {
          more: { sheet: importSheet() },
        }),
    },
    {
      key: 'settings-templates',
      label: 'Choose a template',
      draw: () =>
        settingsPage('settings-invoice', invoice(), {
          offset: 1100,
          more: {
            sheet: sheet({
              title: 'Choose a template',
              close: 'settings-invoice',
              body: `<div style="--cols:3;display:grid;gap:24px">${templateList('minimal')}</div>`,
            }),
          },
        }),
    },
    {
      key: 'settings-sounds',
      label: 'Sounds',
      draw: () => settingsPage('settings-sounds', sounds()),
    },
    {
      key: 'settings-updates',
      label: 'Updates',
      draw: () => settingsPage('settings-updates', updates()),
    },
    { key: 'settings-menu', label: 'Settings, phone list', draw: hubPage },
  ],
};
