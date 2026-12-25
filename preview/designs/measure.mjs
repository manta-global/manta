// Finds the page breaks of a document in the browser: it draws a sheet out of sight and looks for faults.
// It also finds the size of the logo, because only the browser knows its proportions.
import { faults } from './faults.mjs';
import { paginate } from './paginate.mjs';
import { sheet, sheets } from './sheets.mjs';

const idOf = fault => `${fault.kind} ${fault.text}`;

/** -> { counts, grow }: the lines on each sheet, and the sheets whose content is taller than the paper (one very long text). */
const measure = (host, name, design, m) => {
  const total = m.rows.length;
  const look = (from, count, last) => {
    const i = from > 0 ? 1 : 0;
    const of = last ? i + 1 : i + 2;
    host.innerHTML = sheet(name, design, m, { i, of, from, count, last });
    return faults(host.firstElementChild);
  };
  // A name that is too wide for its column has the same fault with one line on the sheet. More sheets do not repair it.
  const alone = new Map();
  const faultsAlone = (at, last) => {
    const key = `${at} ${last}`;
    if (!alone.has(key)) alone.set(key, look(at, 1, last).map(idOf));
    return alone.get(key);
  };
  const fits = (from, count, last) => {
    const found = look(from, count, last);
    if (found.length === 0) return true;
    if (found.some(f => f.kind === 'edge')) return false;
    if (count <= 1) return true;
    const known = new Set();
    for (let at = from; at < from + count; at++)
      for (const id of faultsAlone(at, last)) known.add(id);
    return found.every(f => known.has(idOf(f)));
  };
  const counts = paginate(total, fits);
  let from = 0;
  const grow = counts.map((count, i) => {
    const tall = look(from, count, i === counts.length - 1).some(
      f => f.kind === 'edge'
    );
    from += count;
    return tall;
  });
  return { counts, grow };
};

/** A tall logo at the normal height is very narrow. More height gives it the area of a square one, up to 1.6 times the height. */
const logoScaleOf = img => {
  const { naturalWidth: width, naturalHeight: height } = img ?? {};
  if (!width || height <= width) return 1;
  return Math.round(Math.min(1.6, Math.sqrt(height / width)) * 100) / 100;
};

/** Measures when the fonts and the logo of the document are there. -> { counts, grow, html }: html has all sheets. */
export const measured = async (name, design, m) => {
  const host = document.createElement('div');
  // inert, not aria-hidden: faults() skips text that is hidden from readers.
  host.inert = true;
  host.style.cssText =
    'position:absolute;top:0;left:-9999px;visibility:hidden;pointer-events:none';
  document.body.append(host);
  try {
    // Each sheet can need one more font (bold sums, a script in a note): measure again after it came.
    for (let round = 0; ; round++) {
      if (round === 0)
        host.innerHTML = sheet(name, design, m, {
          i: 0,
          of: 1,
          from: 0,
          count: m.rows.length,
          last: true,
        });
      host.getBoundingClientRect();
      await document.fonts.ready;
      await Promise.all(
        [...host.querySelectorAll('img')].map(img =>
          img.decode().catch(() => {})
        )
      );
      const doc = {
        ...m,
        logoScale: logoScaleOf(host.querySelector('img.mark')),
      };
      const { counts, grow } = measure(host, name, design, doc);
      if (document.fonts.status !== 'loading' || round === 4)
        return {
          counts,
          grow,
          html: sheets(name, design, doc, counts, grow),
        };
    }
  } finally {
    host.remove();
  }
};
