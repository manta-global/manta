/**
 * The HTML of one sheet: <article class="paper" data-template="...">.
 *   at  { i, of, from, count, last, grow }  sheet i of `of`, with `count` lines from line `from`.
 *       grow: the content is taller than the paper, so the sheet gets longer and prints on more than one page.
 * m.logoScale (from measure.mjs) makes a tall logo higher.
 */
export const sheet = (name, design, m, { i, of, from, count, last, grow }) => {
  const unit = 10 ** m.fraction;
  const sumOf = rows =>
    Math.round(rows.reduce((sum, r) => sum + (r.raw ?? 0), 0) * unit) / unit;
  const html = design.sheet(m, {
    i,
    of,
    rows: m.rows.slice(from, from + count),
    last,
    first: i === 0,
    carryIn: i > 0 ? m.money(sumOf(m.rows.slice(0, from))) : '',
    carryOut: last ? '' : m.money(sumOf(m.rows.slice(0, from + count))),
  });
  return `<article class="paper" dir="ltr" data-template="${name}" data-size="${m.opt.size}" data-kind="${m.kind}" data-page="${i + 1}"${grow ? ' data-grow' : ''}${m.logoScale > 1 ? ` style="--logo-scale:${m.logoScale}"` : ''} lang="${m.lang}">${html}</article>`;
};

/**
 * All sheets of a document. counts says how many lines stand on each one: the app measures them (paginate.mjs),
 * the lab calculates them (design/documents/paper.mjs).
 */
export const sheets = (name, design, m, counts, grow = []) => {
  let from = 0;
  return counts.map((count, i) => {
    const html = sheet(name, design, m, {
      i,
      of: counts.length,
      from,
      count,
      last: i === counts.length - 1,
      grow: grow[i],
    });
    from += count;
    return html;
  });
};
