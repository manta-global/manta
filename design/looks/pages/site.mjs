// The Manta website: home, features, e-invoices, your data, download, guide, changelog, not found.
// Facts come from README.md, docs/guide.md and `git tag`. The hero shows the real app: the body of an app page, drawn live, in a frame that is inert.
import { badge, icon, lockup } from '../../shared/kit.mjs';
import {
  CREDIT_NOTES,
  INVOICES,
  RECURRING,
  amount,
  date,
  estimateOf,
  invoiceOf,
  money,
  nameOf,
  openBy,
} from '../../shared/data.mjs';
import { invoicesPage } from './app-sales.mjs';

const RELEASES = 'https://github.com/jamesso/manta/releases/latest';
const REPO = 'https://github.com/jamesso/manta';
const NAV = [
  ['site-features', 'Features'],
  ['site-einvoices', 'E-invoices'],
  ['site-data', 'Your data'],
  ['site-guide', 'Guide'],
  ['site-changelog', 'Changelog'],
];
const ext = (href, label, cls = '') =>
  `<a class="s-link ${cls}" href="${href}">${label}${icon('ExternalLink')}</a>`;

/* ---------- Frame ---------- */
/** The app as live HTML: not interactive and hidden from assistive technology, so the page keeps its own h1, main and links. */
const ghost = html =>
  html
    .replace('<main class="panel" id="main">', '<div class="panel">')
    .replace('</main>', '</div>')
    .replace(/<h1>(.*?)<\/h1>/, '<div class="fake-h1">$1</div>');
const appFrame = (body, cls = '') =>
  `<div class="s-frame ${cls}" aria-hidden="true" inert><div class="s-frame-in">${ghost(body)}</div></div>`;

/* ---------- Page parts ---------- */
const header = active => `<header class="s-head"><div class="wrap">
<a class="s-brand" href="site-home.html" aria-label="Manta, home">${lockup()}</a>
<nav class="s-nav" aria-label="Main"><ul>${NAV.map(([key, label]) => `<li><a href="${key}.html"${key === active ? ' aria-current="page"' : ''}>${label}</a></li>`).join('')}</ul></nav>
<a class="s-btn main s-head-dl" href="site-download.html"${active === 'site-download' ? ' aria-current="page"' : ''}>${icon('Download')}<span>Download</span></a>
<details class="s-menu"><summary><span>Menu</span>${icon('Menu')}</summary><nav aria-label="Menu"><ul>${[...NAV, ['site-download', 'Download']].map(([key, label]) => `<li><a href="${key}.html"${key === active ? ' aria-current="page"' : ''}>${label}</a></li>`).join('')}</ul></nav></details>
</div></header>`;

const footer = () => `<footer class="s-foot"><div class="wrap">
<div class="s-foot-id"><a class="s-brand" href="site-home.html" aria-label="Manta, home">${lockup()}</a><p>Free desktop app for estimates and invoices. GPL-3.0. Created by Hung Q. Le at hql287/Manta. This repository continues it.</p></div>
<nav aria-label="Footer"><ul><li><a href="site-download.html">Download</a></li><li><a href="site-guide.html">Guide</a></li><li><a href="site-changelog.html">Changelog</a></li><li>${ext(REPO, 'Source code')}</li><li>${ext(`${REPO}/issues`, 'Report an issue')}</li></ul></nav>
</div></footer>`;

/** One page: the header, a strong top (a bespoke hero or a standard one), the rest, the footer. */
const page = (active, title, { top, main }) => ({
  title,
  cls: 'site',
  body: `<a class="s-skip" href="#main">Skip to content</a>${top(header(active))}<main id="main">${main}</main>${footer()}`,
});
/** The top of an inner page: a short ground with the one h1. */
const hero =
  (h1, lede, extra = '') =>
  head =>
    `<div class="s-ground">${head}<section class="s-hero inner"><div class="wrap"><h1>${h1}</h1><p class="lede">${lede}</p>${extra}</div></section></div>`;
const platformButtons = (cls = '') =>
  `<div class="s-dl ${cls}">${[
    ['Laptop', 'macOS', '.dmg or .zip, macOS 13 or later'],
    ['AppWindow', 'Windows', 'Installer or portable .exe'],
    ['Terminal', 'Linux', '.deb or AppImage'],
  ]
    .map(
      ([glyph, os, sub]) =>
        `<a class="s-btn main big" href="${RELEASES}">${icon(glyph)}<span><b>Download for ${os}</b><small>${sub}</small></span></a>`
    )
    .join('')}</div>`;
const section = (cls, inner, label = '') =>
  `<section class="s-sec ${cls}"${label ? ` aria-labelledby="${label}"` : ''}><div class="wrap">${inner}</div></section>`;

/* ---------- Home ---------- */
const FACTS = [
  'Free',
  'GPL-3.0',
  'No account',
  'Records stay on your computer',
  'Nine languages',
];
const LANGS = [
  ['English', 'en'],
  ['简体中文', 'zh-Hans'],
  ['Français', 'fr'],
  ['Deutsch', 'de'],
  ['Bahasa Indonesia', 'id'],
  ['Italiano', 'it'],
  ['Slovenčina', 'sk'],
  ['اردو', 'ur'],
  ['Tiếng Việt', 'vi'],
];
const ledger = () => {
  const est = estimateOf('EST-0040');
  const rows = [
    [est.number, nameOf(est.client), badge('converted'), money(est.total)],
    [
      'INV-0148',
      nameOf('nordlicht'),
      badge('pending'),
      money(invoiceOf('INV-0148').total),
    ],
    [
      'INV-0145',
      nameOf('lindqvist'),
      badge('partial'),
      `${money(invoiceOf('INV-0145').balance)} left`,
    ],
    [
      'INV-0138',
      nameOf('haddad'),
      badge('refunded'),
      money(invoiceOf('INV-0138').total),
    ],
    [
      CREDIT_NOTES[0].number,
      nameOf('haddad'),
      badge('issued'),
      money(CREDIT_NOTES[0].total),
    ],
  ];
  return `<ol class="s-ledger" aria-label="One estimate, three invoices and a credit note, with their status">${rows.map(([n, who, status, total]) => `<li><b>${n}</b><span class="who">${who}</span>${status}<span class="num">${total}</span></li>`).join('')}</ol>`;
};
const home = () =>
  page('site-home', 'Manta: invoices on your own computer', {
    top: head => `<div class="s-ground">${head}<section class="s-hero home"><div class="wrap">
<div class="s-hero-text"><h1>Your invoices live on your own computer</h1><p class="lede">Manta is a free desktop app for freelancers and small workshops. Write estimates and invoices, record payments, issue credit notes and export electronic invoices for Germany and France. There is no account to open.</p>${platformButtons()}<p class="s-small">macOS 13 or later, Windows 10 or 11, 64-bit Linux. <a href="site-download.html">All files and system requirements</a></p></div>
${appFrame(invoicesPage().body, 'hero-app')}
</div></section>
<div class="s-facts"><div class="wrap"><ul aria-label="Facts about Manta">${FACTS.map(f => `<li>${f}</li>`).join('')}</ul></div></div></div>`,
    main: `${section('s-flow', `<div class="s-col"><h2 id="flow">From the quote to the credit note, in one list</h2><p>An accepted estimate becomes an invoice. Payments, partial or full, change its status. A credit note links back to the invoice it corrects, and the invoice links forward to it.</p>${'<a class="s-link" href="site-features.html">What else Manta does' + icon('ArrowRight') + '</a>'}</div>${ledger()}`, 'flow')}
${section(
  's-bold',
  `<div class="s-bold-text"><h2 id="einv">Electronic invoices, written on your computer</h2><p>Finalize an invoice, open the preview and export XRechnung as UBL XML or Factur-X as an EN 16931 PDF with the XML inside. Manta does this offline. You check the file against what your client requires, then send it yourself.</p><a class="s-btn inverse" href="site-einvoices.html"><span>How e-invoices work in Manta</span>${icon('ArrowRight')}</a></div>
<ul class="s-files" aria-label="The two e-invoice files">${[
    ['FileCode', 'INV-0148.xml', 'XRechnung', 'UBL XML'],
    ['FileText', 'INV-0148.pdf', 'Factur-X', 'EN 16931 PDF with embedded XML'],
  ]
    .map(
      ([glyph, file, name, kind]) =>
        `<li>${icon(glyph)}<div><b>${file}</b><span>${name}, ${kind}</span></div></li>`
    )
    .join('')}</ul>`,
  'einv'
)}
${section(
  's-folder',
  `<div class="s-col"><h2 id="folder">Your records are a folder you can copy</h2><p>Invoices and contacts sit in one data folder, and settings in a file next to them. Manta never needs a server. Export a JSON backup in <b>Settings → Exports</b>, import it on another computer, and the records arrive with it.</p><a class="s-link" href="site-data.html">Back up or move your data${icon('ArrowRight')}</a></div>
<dl class="s-paths">${[
    ['macOS', '~/Library/Application Support/Manta'],
    ['Windows', '%APPDATA%\\Manta'],
    ['Linux', '~/.config/Manta'],
  ]
    .map(
      ([os, path]) => `<div><dt>${os}</dt><dd><code>${path}</code></dd></div>`
    )
    .join('')}</dl>`,
  'folder'
)}
${section(
  's-repeat',
  `<ul class="s-sched" aria-label="Recurring schedules">${RECURRING.filter(
    r => r.active
  )
    .map(
      r =>
        `<li><div><b>${r.name}</b><span>${nameOf(r.client)}, ${r.every.toLowerCase()}</span></div><span class="num">next ${date(r.next)}</span></li>`
    )
    .join(
      ''
    )}</ul><div class="s-col"><h2 id="repeat">Repeat work makes drafts, and you send them</h2><p>A recurring schedule creates a draft when Manta runs. You review it, finish it and decide when it goes out. Nothing leaves your computer without you.</p></div>`,
  'repeat'
)}
${section('s-langs', `<h2 id="langs">Nine languages</h2><p class="s-langs-note">Chosen in the app. Translation files are plain JSON, open to anyone who wants to fix or add one.</p><ul class="s-lang-wall">${LANGS.map(([name, code]) => `<li lang="${code}"${code === 'ur' ? ' dir="rtl"' : ''}>${name}</li>`).join('')}</ul>`, 'langs')}
<section class="s-sec s-get" aria-labelledby="get"><div class="wrap"><h2 id="get">Download Manta</h2><p>Free. Source code under GPL-3.0. Updates come from the releases of this repository.</p>${platformButtons('stack')}<p class="s-small">Some builds are unsigned, so your system warns you on first launch. <a href="site-download.html#unsigned">What to click</a></p></div></section>`,
  });

/* ---------- Features ---------- */
const owed = openBy(INVOICES);
const feature = (id, title, lead, items, visual = '') =>
  section(
    's-feat',
    `<div class="s-feat-head"><h2 id="${id}">${title}</h2><p>${lead}</p></div><div class="s-feat-body">${visual}<ul>${items.map(([t, d]) => `<li><b>${t}</b> ${d}</li>`).join('')}</ul></div>`,
    id
  );
const features = () =>
  page('site-features', 'Features', {
    top: hero(
      'What Manta does today',
      'Everything on this page is in the app now. Each part works offline, on one computer, with records you keep.'
    ),
    main: `${feature(
      'docs',
      'Estimates and invoices',
      'The editor is built around the things you reuse.',
      [
        [
          'Clients and items.',
          'Save a client or a catalog item once and pick it again on the next document.',
        ],
        [
          'Lines in your order.',
          'Drag lines to reorder them. Choose which fields a document shows with Customize Fields, and Manta remembers.',
        ],
        [
          'Estimates.',
          'Convert an estimate to an invoice when the client accepts it.',
        ],
        [
          'Search.',
          'Search or jump to a page from the bar at the top of the window.',
        ],
      ]
    )}
${feature(
  'pay',
  'Payments and credit notes',
  'Each invoice shows where it stands.',
  [
    [
      'Partial or full payments.',
      'Record each one with its date. The amount cannot exceed the balance.',
    ],
    ['Status.', 'A pending invoice can show as Partially paid or Overdue.'],
    [
      'Credit notes.',
      'Create one from an invoice, then follow the link from either side.',
    ],
  ],
  `<div class="s-status" aria-label="Statuses an invoice can show">${['draft', 'pending', 'partial', 'overdue', 'paid', 'refunded', 'cancelled'].map(s => badge(s)).join('')}</div>`
)}
${feature(
  'dash',
  'A dashboard for each currency',
  'Outstanding and overdue amounts, payments this month and the last six months of payments.',
  [
    [
      'One currency at a time.',
      'Manta never adds euros to dollars. Pick a currency to see its figures.',
    ],
  ],
  `<dl class="s-cur" aria-label="Open balance by currency">${Object.entries(
    owed
  )
    .map(
      ([code, n]) =>
        `<div><dt>${code}</dt><dd class="num">${amount(n)}</dd></div>`
    )
    .join('')}</dl>`
)}
${feature('look', 'Templates and PDF', 'Minimal or Business, with your logo.', [
  [
    'Default or per document.',
    'Set a default style, or save a different style for one invoice: language, date format, alignment, font size, logo size.',
  ],
  ['Your logo.', 'PNG, JPG or SVG, up to 2 MiB.'],
  [
    'Export PDF.',
    'Saves a file you can print, in the folder you choose in Settings → Exports.',
  ],
  [
    'Email.',
    'Opens your mail app with the text ready and selects the PDF in its folder. You attach it and press send.',
  ],
])}
${feature(
  'rep',
  'Recurring invoices',
  'For work that comes back every week, month or year.',
  [
    [
      'Drafts, not invoices.',
      'A schedule creates drafts when Manta runs. You decide when to send them.',
    ],
    [
      'Short months.',
      'A monthly schedule for the 31st uses the last day of shorter months and returns to the 31st when possible.',
    ],
  ]
)}
${feature(
  'own',
  'Your data and your screen',
  'Records stay in a folder on the computer.',
  [
    [
      'Backup.',
      'Export or import a JSON backup. Manta makes a safety backup before every import.',
    ],
    [
      'CSV.',
      'Export invoices for a spreadsheet. A CSV holds invoices only and cannot restore your data.',
    ],
    ['Light, dark or system.', 'Choose the theme in settings.'],
    [
      'Updates.',
      'The app updates itself from the releases of this repository.',
    ],
  ]
)}
<section class="s-sec s-limits" aria-labelledby="limits"><div class="wrap"><h2 id="limits">What Manta leaves to you</h2><ul><li>It does not send email. It opens your mail app, and you attach the PDF.</li><li>It does not send e-invoices to a portal. It writes the file, and you deliver it.</li><li>It does not sync between computers. You move a backup.</li><li>It does not read e-invoices you receive from suppliers.</li></ul></div></section>`,
  });

/* ---------- E-invoices ---------- */
const einvoices = () =>
  page('site-einvoices', 'E-invoices', {
    top: hero(
      'Electronic invoices for Germany and France, made offline',
      'Manta writes XRechnung and Factur-X files from an invoice you finalized. No upload, no service and no account in between.',
      `<p class="s-small">${ext('https://github.com/jamesso/manta/blob/main/docs/guide.md#send-an-invoice', 'The same steps in the guide')}</p>`
    ),
    main: `${section(
      's-steps',
      `<h2 id="set">Set it up once, export when you need it</h2><ol class="s-ol">${[
        [
          'Open the setting.',
          'Go to <b>Settings → Invoices → E-invoice</b> and enable export.',
        ],
        [
          'Read the notice and complete the checklist.',
          "It asks for the data an electronic invoice needs, such as your tax details and the buyer's contact data.",
        ],
        ['Finalize the invoice.', 'A draft cannot be exported.'],
        [
          'Open the preview and export.',
          'Choose XRechnung (UBL XML) or Factur-X (EN 16931 PDF with embedded XML).',
        ],
      ]
        .map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`)
        .join('')}</ol>`,
      'set'
    )}
${section(
  's-bold',
  `<div class="s-bold-text"><h2 id="formats">Two formats</h2><p>XRechnung is the XML format used in Germany. Factur-X is a PDF with the same data embedded as XML. Both follow the European standard EN 16931.</p></div><ul class="s-files">${[
    [
      'FileCode',
      'XRechnung',
      'UBL XML. One file you attach or upload where your client asks for it.',
    ],
    [
      'FileText',
      'Factur-X',
      'An EN 16931 PDF. People read the PDF and software reads the XML inside.',
    ],
  ]
    .map(
      ([glyph, name, d]) =>
        `<li>${icon(glyph)}<div><b>${name}</b><span>${d}</span></div></li>`
    )
    .join('')}</ul>`,
  'formats'
)}
${section('s-note', `<div class="s-col"><h2 id="before">Check the file before you send it</h2><p>Validate the exported file against the requirements of the person who receives it. Some clients, public bodies for example, need extra data such as a buyer reference. Manta stores a buyer reference on a client when you have one.</p></div><div class="s-col"><h2 id="not">What Manta does not do</h2><p>It does not deliver the file. It does not read e-invoices that you receive. Both stay with you and your accountant.</p></div>`, 'before')}`,
  });

/* ---------- Your data ---------- */
const data = () =>
  page('site-data', 'Your data', {
    top: hero(
      'Your records are files on your computer',
      'Manta has no server and no account. Invoices, contacts and settings stay in a folder that you can find, copy and back up.'
    ),
    main: `${section(
      's-folder',
      `<div class="s-col"><h2 id="where">Where the folder is</h2><p>Invoices and contacts are in IndexedDB inside this folder. Settings are in the <code>Settings</code> file. Back up the whole folder before you change versions.</p></div><dl class="s-paths">${[
        ['macOS', '~/Library/Application Support/Manta'],
        ['Windows', '%APPDATA%\\Manta'],
        ['Linux', '~/.config/Manta'],
      ]
        .map(
          ([os, path]) =>
            `<div><dt>${os}</dt><dd><code>${path}</code></dd></div>`
        )
        .join('')}</dl>`,
      'where'
    )}
${section(
  's-steps',
  `<h2 id="move">Back up or move to another computer</h2><ol class="s-ol">${[
    [
      'Export a backup.',
      'In <b>Settings → Exports</b>, choose <b>Export Backup</b>. Store the JSON file somewhere private. It holds your business records and settings.',
    ],
    [
      'Import it.',
      'On the other computer, open <b>Settings → Exports</b>, choose <b>Import</b> and pick the file. Review the record counts and warnings.',
    ],
    [
      'Settle matching records.',
      'For a record that exists in both places, choose <b>Keep My Version</b> or <b>Use the Backup Version</b>. Choose <b>Import Settings</b> only when you want the saved preferences too.',
    ],
    [
      'Check the result.',
      'Read the counts of added, replaced and skipped records. Manta makes a safety backup before an import. <b>Show Safety Backup</b> opens its folder.',
    ],
  ]
    .map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`)
    .join('')}</ol>`,
  'move'
)}
${section('s-note', `<div class="s-col"><h2 id="csv">A CSV is not a backup</h2><p>The invoices CSV is for spreadsheets. It holds invoices only and cannot restore your data. Keep the JSON backup for that.</p></div><div class="s-col"><h2 id="old">Coming from the original Manta 1.1.x</h2><p>This version uses the same data folder and reads your existing invoices, contacts and settings. Install it over the old version. The old app checks for updates from the original project, so download this version once from the <a href="${RELEASES}">releases page</a>. After that, Manta updates from this repository.</p></div>`, 'csv')}`,
  });

/* ---------- Download ---------- */
const download = () =>
  page('site-download', 'Download', {
    top: hero(
      'Download Manta',
      'Free for macOS, Windows and Linux. Take the file for your system from the latest release.',
      `<p class="s-small">Manta is released under GPL-3.0. ${ext(REPO, 'Source code')}</p>`
    ),
    main: `${section(
      's-os',
      `<h2 class="sr" id="files">Files and system requirements</h2><ul class="s-os-list">${[
        [
          'Laptop',
          'macOS',
          'Universal build for Apple Silicon and Intel, no Rosetta needed.',
          '.dmg or .zip',
          'macOS 13 (Ventura) or later.',
        ],
        [
          'AppWindow',
          'Windows',
          'For 64-bit Intel and AMD, and for Arm64.',
          'Installer (.exe) or portable .exe',
          'Windows 10 or 11, 64-bit. 32-bit Windows is not supported.',
        ],
        [
          'Terminal',
          'Linux',
          'For x64 and arm64.',
          '.deb or AppImage',
          '64-bit distributions that current Chromium supports.',
        ],
      ]
        .map(
          ([glyph, os, sub, files, req]) =>
            `<li><div class="os-name">${icon(glyph)}<h3>${os}</h3></div><div><b>${files}</b><p>${sub}</p></div><div><p>${req}</p></div><a class="s-btn main" href="${RELEASES}"><span>Download for ${os}</span></a></li>`
        )
        .join(
          ''
        )}</ul><p class="s-small">The limits come from Electron 45, which runs the app.</p>`,
      'files'
    )}
${section('s-note', `<div class="s-col" id="unsigned"><h2 id="uns">Unsigned builds</h2><p>A release can be unsigned when no code-signing certificate is set up for it. Your system then warns you the first time you open Manta.</p><ul class="s-list"><li><b>macOS:</b> open Manta once, then go to <b>System Settings → Privacy &amp; Security</b> and choose <b>Open Anyway</b>.</li><li><b>Windows:</b> on the SmartScreen dialog, choose <b>More info → Run anyway</b>.</li></ul></div><div class="s-col"><h2 id="linux">If the window draws wrongly on Linux</h2><p>Parts of the window can render incorrectly, for example black select menus. Start Manta with hardware acceleration off. The app can be slower.</p><pre><code>manta --disable-hardware-acceleration</code></pre></div>`, 'uns')}`,
  });

/* ---------- Guide ---------- */
const STEPS = [
  [
    'Open <b>Settings → Profile</b>.',
    'Enter your business name and contact details. Choose a PNG, JPG or SVG logo up to 2 MiB.',
  ],
  [
    'Check <b>Settings → Invoices</b>.',
    'Look at the next invoice number, the currency and the tax settings. Under <b>Invoice Style</b>, choose the default template.',
  ],
  [
    'Select <b>New Invoice</b>.',
    "Choose a saved client or enter the client's details. Use <b>Customize Fields</b> to add a due date, a discount or a note.",
  ],
  [
    'Add the lines.',
    'Enter a description, a unit price and a quantity. Reuse items from the catalog or add a new line. Check the total before you continue.',
  ],
  [
    'Save.',
    'Choose <b>Save Draft</b> to finish later, or <b>Save &amp; Preview</b> to review the document.',
  ],
];
const guide = () =>
  page('site-guide', 'Guide', {
    top: hero(
      'Create your first invoice',
      'Five steps from an empty app to a document you can export. The full guide is in the repository.'
    ),
    main: `<section class="s-sec s-guide"><div class="wrap"><nav class="s-toc" aria-label="On this page"><ul><li><a href="#first">Create your first invoice</a></li><li><a href="#style">Change one document</a></li><li><a href="#send">Send an invoice</a></li><li><a href="#pay">Track payments and credits</a></li><li><a href="#reuse">Reuse work</a></li><li><a href="#backup">Back up or move your data</a></li></ul></nav>
<div class="s-prose"><section aria-labelledby="first"><h2 id="first">Create your first invoice</h2><ol class="s-ol">${STEPS.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('')}</ol></section>
<section aria-labelledby="style"><h2 id="style">Change one document</h2><p>In the preview, select <b>Minimal</b> or <b>Business</b>. Adjust the language, date format, alignment, font size or logo size. Choose <b>Save Style</b> to keep these settings for this document. Choose <b>Use Default Style</b> to follow the settings again.</p></section>
<section aria-labelledby="send"><h2 id="send">Send an invoice</h2><ul class="s-list"><li><b>Export PDF</b> saves a file you can print. Choose the export folder in <b>Settings → Exports</b>.</li><li><b>Email Invoice</b> opens your mail app and selects the PDF in its folder. Attach the PDF yourself and check the recipient before you send. If the message is cut short, use <b>Copy full message</b> and paste it into the email.</li><li>Edit invoice and reminder text in <b>Settings → Invoices → Email Templates</b>.</li></ul><p>For an electronic invoice, see <a href="site-einvoices.html">E-invoices</a>.</p></section>
<section aria-labelledby="pay"><h2 id="pay">Track payments and credits</h2><p>Open an invoice and choose <b>Record Payment</b>. Enter the date and amount, or choose <b>Pay Full Balance</b>. The amount cannot exceed the balance due. A draft must be saved as an invoice first. Use <b>Create Credit Note</b> to credit an invoice, and follow the link between the two.</p></section>
<section aria-labelledby="reuse"><h2 id="reuse">Reuse work</h2><ul class="s-list"><li>Convert an estimate to an invoice when the client accepts it.</li><li>Use <b>Recurring → New Recurring Invoice</b> for repeat work. Manta creates drafts when it runs. Review and send each one yourself.</li></ul></section>
<section aria-labelledby="backup"><h2 id="backup">Back up or move your data</h2><p>Export a backup in <b>Settings → Exports</b> and import it on the other computer. <a href="site-data.html">The steps are on the Your data page.</a></p></section></div></div></section>`,
  });

/* ---------- Changelog ---------- */
const CHANGES = [
  [
    '2026-12-16',
    'Checks on macOS and Windows made steadier. Documentation and screenshots refreshed.',
  ],
  [
    '2026-11-20',
    'Recurring invoices keep their billing day. Currency precision matches across the app. Linked credit notes open from the dashboard.',
  ],
  [
    '2026-11-16',
    'Releases run lint and the end-to-end tests first. Credit notes save together with their invoice. Recurring deletions leave a marker so they stay deleted.',
  ],
  [
    '2026-11-02',
    'Export of electronic invoices, XRechnung and Factur-X. Credit notes show in the dashboard, the CSV export and backups. The dashboard, clients and CSV use the balance due.',
  ],
  [
    '2026-10-31',
    'Moved to Electron 45, electron-vite, npm and Vitest. Replaced old drag-and-drop, date picker and colour picker libraries. PouchDB 9.',
  ],
];
const TAGS = [
  ['v1.1.4', '2018-03-09'],
  ['v1.1.3', '2018-03-02'],
  ['v1.1.2', '2018-01-19'],
  ['v1.1.1', '2018-01-13'],
  ['v1.1.0', '2018-01-12'],
  ['v1.0.0', '2017-12-05'],
];
const changelog = () =>
  page('site-changelog', 'Changelog', {
    top: hero(
      'Changelog',
      'What changed in this repository, taken from its history. The last tag is v1.1.4. Work since then is not tagged yet.'
    ),
    main: `${section('s-log', `<div class="s-col"><h2 id="new">Since the original project</h2><p>The original Manta had no release after 2018. This repository continues it. The package version is still 1.1.4, so nothing below has a version number yet.</p></div><ol class="s-timeline">${CHANGES.map(([d, t]) => `<li><time datetime="${d}">${date(d)}</time><p>${t}</p></li>`).join('')}</ol>`, 'new')}
${section('s-log', `<div class="s-col"><h2 id="old">Original releases</h2><p>Tags by Hung Q. Le at hql287/Manta. Their messages only say that the version number went up.</p></div><table class="s-tags"><caption class="sr">Original release tags</caption><thead><tr><th scope="col">Tag</th><th scope="col">Date</th></tr></thead><tbody>${TAGS.map(([t, d]) => `<tr><th scope="row">${t}</th><td><time datetime="${d}">${date(d)}</time></td></tr>`).join('')}</tbody></table>`, 'old')}
<section class="s-sec s-more"><div class="wrap"><p>The full history is in the repository. ${ext(`${REPO}/commits/main`, 'Commits on GitHub')} ${ext(`${REPO}/releases`, 'Releases')}</p></div></section>`,
  });

/* ---------- Not found ---------- */
const notFound = () =>
  page('', 'Page not found', {
    top: head =>
      `<div class="s-ground">${head}<section class="s-hero inner lost"><div class="wrap"><p class="s-404" aria-hidden="true">404</p><h1>This page is not here</h1><p class="lede">The address may have a typo, or the page moved. These pages exist.</p><ul class="s-lost">${[
        ['site-home', 'Home'],
        ['site-download', 'Download'],
        ['site-guide', 'Guide'],
        ['site-features', 'Features'],
      ]
        .map(
          ([k, l]) =>
            `<li><a class="s-btn alt" href="${k}.html"><span>${l}</span>${icon('ArrowRight')}</a></li>`
        )
        .join('')}</ul></div></section></div>`,
    main: '',
  });

const SIZES = [
  ['1440', 470],
  ['820', 330],
  ['390', 190],
];
const site = (key, label, draw) => ({ key: `site-${key}`, label, draw });
export default {
  key: 'site',
  order: 7,
  area: 'site',
  label: 'Website',
  dark: true,
  board: SIZES,
  pages: [
    site('home', 'Home', home),
    site('features', 'Features', features),
    site('einvoices', 'E-invoices', einvoices),
    site('data', 'Your data', data),
    site('download', 'Download', download),
    site('guide', 'Guide', guide),
    site('changelog', 'Changelog', changelog),
    site('404', 'Not found', notFound),
  ],
};
