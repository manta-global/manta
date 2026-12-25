// The invoice templates of Manta: the two of today, and new ones for the future. Each one prints the same 11 documents.
import fs from 'node:fs';
import { ITEMS } from './items.mjs';
import { paper } from './paper.mjs';
import { SAMPLES } from './samples.mjs';

/** The pages of every template. A planned page shows a document the product does not print yet. */
export const PAGES = [
  { key: 'doc-invoice', label: 'Invoice' },
  { key: 'doc-invoice-discount', label: 'Invoice with discount, paid' },
  { key: 'doc-invoice-partial', label: 'Invoice with a part payment' },
  {
    key: 'doc-invoice-long',
    label: 'Long invoice (22 lines)',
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

export default {
  key: 'documents',
  order: 2,
  title: 'Invoices',
  sections: [
    { key: 'doc-built', title: 'Built templates' },
    { key: 'doc-clear', title: 'Clear and modern' },
    { key: 'doc-figures', title: 'Shows time and money' },
    { key: 'doc-bold', title: 'Bold and graphic' },
    { key: 'doc-classic', title: 'Books and stationery' },
    { key: 'doc-form', title: 'Forms and papers' },
  ],
  groups: [
    {
      key: 'documents',
      label: 'Documents',
      board: [['1440', 340]],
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
    const styles = ['paper', template].filter(name =>
      fs.existsSync(new URL(`css/${name}.css`, import.meta.url))
    );
    const label = PAGES.find(p => p.key === page).label;
    return `<!doctype html>
<html lang="${options.lang ?? 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${label} · ${template}</title>
${styles.map(name => `<link rel="stylesheet" href="/documents/css/${name}.css">`).join('\n')}
<style>html,body{margin:0;background:#fff}body .paper{box-shadow:none;border-radius:0}</style>
<script src="/lab/ui/page.js" data-lab-page defer></script>
</head>
<body>
${paper(template, doc, options)}
</body>
</html>`;
  },
};
