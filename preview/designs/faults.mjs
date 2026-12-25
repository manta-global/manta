// The faults that a reader sees on one printed sheet: text that is cut off, that covers other text, or that stands on the
// lower edge of the paper. The app uses it to find how many lines fit on a sheet, the design lab to check its pages.
const EDGE = 14;
const short = text => `"${text.slice(0, 24)}"`;

/** -> [{ kind: 'edge' | 'cut' | 'cover', text }] */
export const faults = sheet => {
  const found = [];
  const texts = [];
  const paper = sheet.getBoundingClientRect();
  const nodes = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
  while (nodes.nextNode()) {
    const node = nodes.currentNode;
    const text = node.data.trim();
    if (!text || node.parentElement.closest('[aria-hidden="true"]')) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const lines = [...range.getClientRects()].filter(r => r.width > 1);
    // A line box is taller than its letters: compare only the middle of it.
    texts.push(
      ...lines.map(r => ({
        text,
        left: r.left + 1,
        right: r.right - 1,
        top: r.top + r.height * 0.3,
        bottom: r.bottom - r.height * 0.3,
      }))
    );
    if (lines.some(r => r.bottom > paper.bottom - EDGE))
      found.push({ kind: 'edge', text: short(text) });
    for (let el = node.parentElement; el; el = el.parentElement) {
      const box = el.getBoundingClientRect();
      const cut =
        getComputedStyle(el).overflow !== 'visible' &&
        lines.some(
          r =>
            r.left < box.left - 1 ||
            r.right > box.right + 1 ||
            r.top < box.top - 1 ||
            r.bottom > box.bottom + 1
        );
      if (cut) found.push({ kind: 'cut', text: short(text) });
      if (cut || el === sheet) break;
    }
  }
  texts.forEach((a, i) => {
    const b = texts
      .slice(i + 1)
      .find(
        b =>
          a.left < b.right &&
          b.left < a.right &&
          a.top < b.bottom &&
          b.top < a.bottom
      );
    if (b)
      found.push({
        kind: 'cover',
        text: `${short(a.text)} / ${short(b.text)}`,
      });
  });
  return found;
};
