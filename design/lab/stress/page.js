// Runs the code of the product in a page: window.draw prints one document in one design and says what is wrong with it.
import '../../../ui/styles/paper.css';
import { getInvoiceTotals } from '../../../app/helpers/invoice';
import i18n from '../../../i18n/i18n';
import { designOf } from '../../../preview/designs';
import { faults } from '../../../preview/designs/faults.mjs';
import { fromInvoice } from '../../../preview/designs/fromInvoice';
import { measured } from '../../../preview/designs/measure.mjs';

// Word breaks, line breaks, direction marks and capital letters are free, so they do not count in the comparison.
const flat = text =>
  text
    .normalize('NFKC')
    .replace(/[\s\u00ad\u200b\u200e\u2066-\u2069]+/g, '')
    .toLocaleLowerCase('en');

/** The text of the value next to a label: <dd>, in the same row or in the next one. */
const valueOf = dt => {
  let text = '';
  for (let el = dt.nextElementSibling; el; el = el.nextElementSibling)
    if (el.tagName === 'DD') text += el.textContent.trim();
  return text || dt.parentElement.nextElementSibling?.textContent.trim();
};

/** The first text that the logo covers. */
const underLogo = () => {
  const logo = document.querySelector('img.mark')?.getBoundingClientRect();
  if (!logo) return '';
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node; (node = walk.nextNode());) {
    if (!node.data.trim()) continue;
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      // The middle of the line is where the letters are.
      const y = (r.top + r.bottom) / 2;
      const quarter = r.height / 4;
      if (
        r.left < logo.right - 1 &&
        r.right > logo.left + 1 &&
        y - quarter < logo.bottom &&
        y + quarter > logo.top
      )
        return node.data.trim();
    }
  }
  return '';
};

window.draw = async (
  name,
  { invoice, configs, profile, has = [], not = [], tall }
) => {
  const design = designOf(name);
  // The app stores the total with the invoice, so the cases do too.
  const { grandTotal } = getInvoiceTotals(invoice);
  const m = fromInvoice({ ...invoice, grandTotal }, configs, profile, {
    uiLanguage: i18n.language,
  });
  const { counts, grow, html } = await measured(name, design, m);
  document.body.innerHTML = html.join('');
  const found = [];
  document.querySelectorAll('.paper').forEach((sheet, i) => {
    for (const f of faults(sheet))
      if (!(grow[i] && f.kind === 'edge'))
        found.push(`p${i + 1} ${f.kind} ${f.text}`);
    // A note of several pages is the only text that may be taller than a sheet.
    if (grow[i] && !tall) found.push(`p${i + 1} taller than the paper`);
    for (const dt of sheet.querySelectorAll('dt'))
      if (!valueOf(dt))
        found.push(`p${i + 1} label without a value "${dt.textContent}"`);
  });
  for (const h of document.querySelectorAll('section > :is(h2, h3)'))
    if (
      !h.children.length &&
      !h.nextElementSibling?.textContent.trim() &&
      h.parentElement.textContent.trim() === h.textContent.trim()
    )
      found.push(`heading without a text "${h.textContent}"`);
  const text = document.body.textContent;
  const strange = text.match(
    /.{0,12}(undefined|NaN|\bnull\b|\[object|Invalid date|\{\{|document:|preview:).{0,12}/
  );
  if (strange) found.push(`strange text "${strange[0]}"`);
  if (document.querySelector('[data-evil]')) found.push('HTML from a field');
  const all = flat(text);
  for (const fact of has)
    if (!all.includes(flat(fact))) found.push(`missing "${fact.slice(0, 40)}"`);
  for (const fact of not)
    if (all.includes(flat(fact))) found.push(`must not show "${fact}"`);
  const covered = underLogo();
  if (covered) found.push(`the logo covers "${covered}"`);
  if (!configs.showLogo && document.querySelector('.mark'))
    found.push('logo is off, but it shows');
  if (configs.showLogo && profile.logo && !document.querySelector('.mark'))
    found.push('logo is missing');
  return { counts, found };
};
window.ready = true;
