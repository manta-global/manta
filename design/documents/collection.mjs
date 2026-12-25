// The printed documents of Manta: the two templates of today, and new templates for the future. The lab shows them as "Documents".
import { paper } from './paper.mjs';
import { SAMPLES } from './samples.mjs';

/** The pages of every template. A planned page shows a document the product does not print yet. */
export const PAGES = [
  { key: 'doc-invoice', label: 'Invoice' },
  { key: 'doc-invoice-discount', label: 'Invoice with discount, paid' },
  { key: 'doc-invoice-partial', label: 'Invoice with a part payment' },
  {
    key: 'doc-invoice-long',
    label: 'Invoice on two sheets',
    frame: [794, 2270],
  },
  { key: 'doc-estimate', label: 'Estimate' },
  { key: 'doc-credit-note', label: 'Credit note' },
  {
    key: 'doc-letter-size',
    label: 'Invoice on US Letter, USD',
    frame: [816, 1056],
  },
  { key: 'doc-german', label: 'Invoice in German' },
  { key: 'doc-reminder', label: 'Reminder letter (planned)', planned: true },
  {
    key: 'doc-statement',
    label: 'Statement of open items (planned)',
    planned: true,
  },
  { key: 'doc-receipt', label: 'Receipt (planned)', planned: true },
];

const ITEMS = [
  {
    id: 'doc-minimal',
    name: 'Minimal',
    section: 'today',
    status: 'built',
    summary:
      'The template of today. Lora lines on a pale grey block, small Montserrat labels, the title in the accent colour.',
    facts: [
      [
        'Built',
        'preview/templates/minimal. Invoice, estimate and credit note; the pages of today are drawn exactly.',
      ],
      [
        'Planned pages',
        'Reminder, statement, receipt and the second sheet show how the template goes on. They are not built.',
      ],
      ['Fonts', 'Lora and Montserrat, the files of static/fonts.'],
      [
        'Accent',
        '#006EB0, the default of a new profile. Older profiles keep #2CCCE4.',
      ],
    ],
  },
  {
    id: 'doc-business',
    name: 'Business',
    section: 'today',
    status: 'built',
    summary:
      'The template of today with the logo on top, the sender and the client in two columns and a ruled table.',
    facts: [
      [
        'Built',
        'preview/templates/business. Invoice, estimate and credit note; the pages of today are drawn exactly.',
      ],
      [
        'Planned pages',
        'Reminder, statement, receipt and the second sheet show how the template goes on. They are not built.',
      ],
      ['Fonts', 'Montserrat only.'],
      [
        'Accent',
        '#006EB0, the default of a new profile. Older profiles keep #2CCCE4.',
      ],
    ],
  },
  {
    id: 'doc-carbon',
    name: '1. Carbon',
    section: 'next',
    status: 'not-chosen',
    summary:
      'A printed form pad. Ruled boxes, a tinted copy line, and the number in red, in the style of a form.',
    facts: [
      [
        'Layout',
        'Boxes for the parties and the dates, a ruled table that runs to the foot, a box for the receiver to sign.',
      ],
      ['Type', 'Libre Franklin, Martian Mono for numbers.'],
      [
        'Ink',
        'One dark blue ink, one printer red for the number, a pale yellow tint for the totals.',
      ],
      ['Good for', 'Workshops that hand a printed sheet over at the door.'],
      ['Risk', 'Many lines. It needs more height than the other templates.'],
    ],
  },
  {
    id: 'doc-pelagic',
    name: '2. Pelagic',
    section: 'next',
    status: 'not-chosen',
    summary:
      'Deep indigo from the logo. A wide margin column holds the facts, the lines have the room to the right.',
    facts: [
      [
        'Layout',
        'Margin column for the sender, the client, the dates and the bank. The main column has the table and the total.',
      ],
      ['Type', 'Rethink Sans.'],
      [
        'Ink',
        'Indigo for the title and rules. The total is the only block of ink.',
      ],
      [
        'Good for',
        'Studios that send documents by email as PDF and want a clear line of reading.',
      ],
      ['Risk', 'The table is 20 percent narrower than in Business.'],
    ],
  },
  {
    id: 'doc-counter',
    name: '3. Counter',
    section: 'next',
    status: 'not-chosen',
    summary:
      'The total and the due date first, very large, on a pale green block. The lines follow, plainly.',
    facts: [
      [
        'Layout',
        'Pale green panel with the amount and the due date, then the client, the lines and the bank.',
      ],
      ['Type', 'Gabarito for figures, Atkinson Hyperlegible Next for text.'],
      [
        'Ink',
        'Pine green on pale green, 7 to 1 contrast. The block prints light.',
      ],
      ['Good for', 'Clients who only look for the amount and the date.'],
      ['Risk', 'A pale panel uses more toner than a line of text.'],
    ],
  },
  {
    id: 'doc-letter',
    name: '4. Letter',
    section: 'next',
    status: 'open',
    summary:
      'A quiet business letter. The address sits in the window of a DIN 5008 envelope. Black on white, no colour.',
    facts: [
      [
        'Layout',
        'Address field 45 mm from the top, information block at 125 mm, fold marks at 105 and 210 mm, footer in three columns.',
      ],
      ['Type', 'Onest.'],
      ['Ink', 'Black and two greys. No colour.'],
      [
        'Good for',
        'Public clients, clients that read e-invoices, and letters that go in a window envelope.',
      ],
      ['Risk', 'Little character. The words carry it.'],
    ],
  },
];

export default {
  key: 'documents',
  order: 2,
  title: 'Documents',
  sections: [
    { key: 'today', title: 'Built' },
    { key: 'next', title: 'New templates' },
  ],
  groups: [
    {
      key: 'documents',
      label: 'Documents',
      pages: PAGES.map(({ key, label, frame = [794, 1123] }) => ({
        key,
        label,
        frame,
      })),
    },
  ],
  thumbs: { home: ['doc-invoice', 794, 1123, 480] },
  items: () => ITEMS,
  urlOf: (id, page) => `/lab/d/${id}/${page}.html`,
  render: (id, page) => {
    const [doc, options] = SAMPLES[page];
    const template = id.replace(/^doc-/, '');
    const label = PAGES.find(p => p.key === page).label;
    return `<!doctype html>
<html lang="${options.lang ?? 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${label} · ${template}</title>
<link rel="stylesheet" href="/documents/css/paper.css">
<style>html,body{margin:0;background:#fff}body .paper{box-shadow:none;border-radius:0}</style>
<script src="/lab/ui/page.js" data-lab-page defer></script>
</head>
<body>
${paper(template, doc, options)}
</body>
</html>`;
  },
};
