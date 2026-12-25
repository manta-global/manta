/**
 * Splits the lines of a document into sheets: the number of lines on each one.
 * fits(from, count, last) says if `count` lines from line `from` fit on one sheet. The last sheet also holds the totals and the note.
 */
export const paginate = (total, fits) => {
  const counts = [];
  let from = 0;
  for (;;) {
    const rest = total - from;
    if (rest === 0 || fits(from, rest, true)) return [...counts, rest];
    let most = 1,
      tooMany = rest + 1;
    while (tooMany - most > 1) {
      const count = (most + tooMany) >> 1;
      if (fits(from, count, false)) most = count;
      else tooMany = count;
    }
    // The last sheet keeps at least one line. Only a single line with a very long note leaves a last sheet without lines.
    if (most === rest && rest > 1) most -= 1;
    counts.push(most);
    from += most;
  }
};
