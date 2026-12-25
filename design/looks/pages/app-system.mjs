// The window around the pages: command palette, shortcuts, collapsed sidebar, update dialogs, crash page, loading, and the phone "More" page.
import { btn, icon, kbd } from '../../shared/kit.mjs';
import { CLIENTS, ESTIMATES, INVOICES, nameOf } from '../../shared/data.mjs';
import { appPage, sheet } from '../shell.mjs';
import * as sales from './app-sales.mjs';

/** The invoices page, which lies behind most of these. */
const behind = (more = {}) =>
  sales.invoicesPage
    ? sales.invoicesPage(more)
    : appPage({ active: 'invoices', title: 'Invoices', body: '', ...more });

/* ---------- Command palette ---------- */
const row = (
  label,
  { on = false, shortcut = '', glyph = '', dim = false } = {}
) =>
  `<li role="option" aria-selected="${on}"${dim ? ' class="dim"' : ''}>${glyph ? icon(glyph) : ''}<span>${label}</span>${shortcut ? `<kbd>${shortcut}</kbd>` : ''}</li>`;
const heading = text => `<li class="pal-head" role="presentation">${text}</li>`;
const palette = (query, list) =>
  `<div class="scrim pal-scrim"><section class="palette" role="dialog" aria-modal="true" aria-label="Command Palette"><label class="pal-input">${icon('Search')}<input value="${query}" placeholder="Type a command or search…" aria-label="Type a command or search…"></label><ul class="pal-list" role="listbox">${list}</ul></section></div>`;

const GO = [
  'Dashboard',
  'Invoices',
  'Estimates',
  'Recurring',
  'Clients',
  'Items',
  'Settings',
];
const commands = (mac = true) => {
  const mod = mac ? '⌘' : 'Ctrl+';
  return `${heading('Go To')}${GO.map((g, i) => row(g, { on: i === 0 })).join('')}${heading('Actions')}${row('New Invoice', { shortcut: `${mod}N` })}${row('New Estimate')}${row('Toggle Theme (Light)')}${row('Keyboard Shortcuts', { shortcut: `${mod}/` })}${row('Check for Updates', { shortcut: `${mod}U` })}`;
};
const QUERY = 'nord';
const found = text => text.toLowerCase().includes(QUERY);
const results = () => {
  const estimates = ESTIMATES.filter(
    e => e.number && found(`${nameOf(e.client)} ${e.client}`)
  );
  const invoices = INVOICES.filter(
    i => i.number && found(`${nameOf(i.client)} ${i.client}`)
  );
  const clients = CLIENTS.filter(c =>
    found(`${c.name} ${c.company} ${c.email}`)
  );
  const all = page =>
    row(`See All “${QUERY}” in ${page}`, { glyph: 'ArrowRight', dim: true });
  return `${heading('Estimates')}${estimates.map((e, i) => row(e.number, { on: i === 0 })).join('')}${all('Estimates')}${heading('Invoices')}${invoices.map(i => row(i.number)).join('')}${all('Invoices')}${heading('Clients')}${clients.map(c => row(c.name)).join('')}${all('Clients')}`;
};

/* ---------- Shortcuts ---------- */
const GROUPS = [
  [
    'General',
    [
      ['Command Palette', 'K'],
      ['Toggle Sidebar', 'B'],
      ['Settings', ','],
      ['Keyboard Shortcuts', '/'],
      ['Check for Updates', 'U'],
      ['Quit', 'Q'],
    ],
  ],
  [
    'Invoice',
    [
      ['New Invoice', 'N'],
      ['Save Invoice', 'S'],
      ['Reset Form', 'R'],
      ['Add Line Item', 'I'],
      ['Toggle Form Settings', '⌥S', 'Alt+S'],
      ['Toggle Due Date', '⌥T', 'Alt+T'],
      ['Toggle Currency', '⌥C', 'Alt+C'],
      ['Toggle VAT', '⌥V', 'Alt+V'],
      ['Toggle Discount', '⌥D', 'Alt+D'],
      ['Toggle Note', '⌥N', 'Alt+N'],
    ],
  ],
  [
    'Go',
    [
      ['Dashboard', '1'],
      ['Invoices', '⇧A', 'Shift+A'],
      ['Clients', '⇧D', 'Shift+D'],
    ],
  ],
];
const keys = (os, [, a, b]) => {
  const mac = os !== 'win' && os !== 'linux';
  if (a.startsWith('⌥')) return mac ? a : b;
  return mac ? `⌘${a}` : `Ctrl+${b ?? a}`;
};
const shortcuts = os =>
  sheet({
    title: 'Keyboard Shortcuts',
    close: 'invoices',
    body: GROUPS.map(
      ([group, items]) =>
        `<section class="sc-group"><h3>${group}</h3><ul>${items.map(item => `<li><span>${item[0]}</span>${kbd(keys(os, item))}</li>`).join('')}</ul></section>`
    ).join(''),
  });

/* ---------- Alert box (DialogHost.jsx) ---------- */
const alertBox = ({ title, text, cancel, confirm, close = 'invoices' }) =>
  `<section class="alert-box" role="alertdialog" aria-modal="true" aria-labelledby="alert-title" aria-describedby="alert-text"><div class="alert-head"><span class="alert-icon">${icon('Info')}</span><h2 id="alert-title">${title}</h2><p id="alert-text">${text}</p></div><footer>${btn(cancel, { href: close })}${btn(confirm, { kind: 'primary', href: close })}</footer></section>`;

/* ---------- Crash page (ErrorBoundary.jsx) ---------- */
const crash = () => ({
  title: 'Something went wrong',
  cls: 'crash',
  body: `<main class="crash-page"><span class="crash-icon">${icon('Bug')}</span><h1>Something went wrong</h1><p>Please report this on GitHub: https://github.com/jamesso/manta/issues</p><details><summary>Details</summary><pre>at InvoiceTable (app/components/invoices/InvoiceTable.jsx:48)\nat Invoices (app/containers/Invoices.jsx:112)\nat AppMain (app/components/layout/AppMain.jsx:31)</pre></details>${btn('Reload', { kind: 'primary' })}</main>`,
});

/* ---------- Loading (planned) ---------- */
const bar = (w, h = 14) =>
  `<i class="sk" style="width:${w};height:${h}px"></i>`;
const loading = () =>
  appPage({
    active: 'invoices',
    title: 'Invoices',
    head: `<header class="page-head"><div><h1 class="sr">Invoices</h1>${bar('140px', 32)}<div class="sk-gap">${bar('84px')}</div></div><div class="actions">${bar('210px', 32)}${bar('124px', 32)}</div></header>`,
    body: `<div aria-busy="true" aria-label="Loading invoices"><div class="filters">${bar('256px', 32)}${bar('84px', 32)}${bar('84px', 32)}</div><div class="sk-table">${Array.from({ length: 11 }, (_, n) => `<div class="sk-row">${bar('17px', 17)}${bar(`${[84, 96, 80, 92, 88, 76, 100, 90, 84, 96, 80][n]}px`)}${bar(`${[118, 96, 132, 108, 124, 100, 116, 128, 104, 120, 112][n]}px`)}<span class="grow"></span>${bar('72px')}${bar('84px')}${bar('64px', 21)}</div>`).join('')}</div></div>`,
  });

/* ---------- More (phone tab) ---------- */
const MORE = [
  ['estimates', 'Estimates', 'ClipboardList'],
  ['recurring', 'Recurring', 'Repeat'],
  ['items', 'Items', 'Package'],
  ['settings-menu', 'Settings', 'Settings'],
  ['shortcuts', 'Help', 'CircleHelp'],
];
const more = () =>
  appPage({
    active: 'more',
    title: 'More',
    body: `<nav class="more-list" aria-label="More">${MORE.map(([key, label, glyph]) => `<a href="${key}.html">${icon(glyph)}<span>${label}</span>${icon('ChevronRight')}</a>`).join('')}</nav>`,
  });

export default {
  key: 'system',
  order: 5,
  area: 'app',
  label: 'System',
  dark: true,
  os: true,
  board: [
    ['1440', 470],
    ['800', 260],
    ['390', 190],
  ],
  pages: [
    {
      key: 'search',
      label: 'Search',
      draw: () => behind({ over: palette(QUERY, results()) }),
    },
    {
      key: 'search-commands',
      label: 'Search, commands',
      draw: (_, { os }) =>
        behind({ over: palette('', commands(os !== 'win' && os !== 'linux')) }),
    },
    {
      key: 'shortcuts',
      label: 'Keyboard shortcuts',
      draw: (_, { os }) => behind({ sheet: shortcuts(os) }),
    },
    {
      key: 'sidebar-collapsed',
      label: 'Sidebar, collapsed',
      board: [
        ['1440', 470],
        ['800', 260],
      ],
      draw: () => behind({ cls: 'collapsed' }),
    },
    {
      key: 'update-available',
      label: 'Update available',
      draw: () =>
        behind({
          dialog: alertBox({
            title: 'New Update Available',
            text: 'Do you want to start download the update in the background?',
            cancel: 'No, Thanks',
            confirm: 'Yes',
          }),
        }),
    },
    {
      key: 'update-ready',
      label: 'Update ready',
      draw: () =>
        behind({
          dialog: alertBox({
            title: 'Update Downloaded',
            text: 'Do you want to quit and upgrade the app now?',
            cancel: 'Later',
            confirm: 'Quit Now',
          }),
        }),
    },
    {
      key: 'app-error',
      label: 'App error',
      board: [
        ['1440', 470],
        ['390', 190],
      ],
      draw: crash,
    },
    {
      key: 'loading',
      label: 'Loading',
      board: [
        ['1440', 470],
        ['390', 190],
      ],
      draw: loading,
    },
    {
      key: 'more',
      label: 'More',
      board: [
        ['390', 190],
        ['1440', 300],
      ],
      draw: more,
    },
  ],
};
