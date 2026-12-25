// What the tools look for in an open page. It runs in the browser, so it uses nothing from outside the function.
// wide: how far the page is wider than the window. low: text under the WCAG AA contrast. sheet: on paper, text that is cut off or that covers other text.
export const inspect = contrast => {
  document.head.append(
    Object.assign(document.createElement('style'), {
      textContent:
        '*, *::before, *::after { transition: none !important; animation: none !important; }',
    })
  );
  const out = {
    wide: document.documentElement.scrollWidth - innerWidth,
    low: [],
    sheet: [],
  };
  for (const sheet of document.querySelectorAll('body > .paper')) {
    const texts = [];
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
          text: text.slice(0, 24),
          left: r.left + 1,
          right: r.right - 1,
          top: r.top + r.height * 0.3,
          bottom: r.bottom - r.height * 0.3,
        }))
      );
      for (let el = node.parentElement; el; el = el.parentElement) {
        const edge = el.getBoundingClientRect();
        const cut =
          getComputedStyle(el).overflow !== 'visible' &&
          lines.some(
            r =>
              r.left < edge.left - 1 ||
              r.right > edge.right + 1 ||
              r.top < edge.top - 1 ||
              r.bottom > edge.bottom + 1
          );
        if (cut) out.sheet.push(`cut off "${text.slice(0, 24)}"`);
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
      if (b) out.sheet.push(`"${a.text}" covers "${b.text}"`);
    });
  }
  if (!contrast) return out;
  const canvas = document
    .createElement('canvas')
    .getContext('2d', { willReadFrequently: true });
  const rgba = c => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = c;
    canvas.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const over = (f, b) =>
    f.slice(0, 3).map((v, i) => v * f[3] + b[i] * (1 - f[3]));
  const lum = c => {
    const [r, g, b] = c.map(v => {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  // The ground comes from what is painted under the middle of the text, so shapes and bands behind it count. Images are skipped.
  const ground = (el, box) => {
    const stack = document.elementsFromPoint(
      box.x + box.width / 2,
      box.y + box.height / 2
    );
    const from = stack.indexOf(el);
    if (from < 0) return null;
    const layers = [];
    for (const node of stack.slice(from)) {
      const s = getComputedStyle(node);
      if (
        /^(IMG|SVG|svg|path)$/.test(node.tagName) ||
        s.backgroundImage.includes('url(') ||
        s.backgroundImage.includes('gradient')
      )
        return null;
      for (const side of ['::after', '::before']) {
        const q = getComputedStyle(node, side);
        if (
          q.content === 'none' ||
          q.display === 'none' ||
          q.position !== 'absolute' ||
          q.opacity === '0' ||
          q.transform.startsWith('matrix(0')
        )
          continue;
        const host = node.getBoundingClientRect();
        const left = host.x + node.clientLeft + parseFloat(q.left),
          top = host.y + node.clientTop + parseFloat(q.top);
        const x = box.x + box.width / 2,
          y = box.y + box.height / 2;
        if (
          x < left ||
          y < top ||
          x > left + parseFloat(q.width) ||
          y > top + parseFloat(q.height)
        )
          continue;
        if (q.backgroundImage !== 'none') return null;
        const c = rgba(q.backgroundColor);
        if (c[3] > 0) layers.push(c);
      }
      if (layers.some(c => c[3] === 1)) break;
      const c = rgba(s.backgroundColor);
      if (c[3] > 0) layers.push(c);
      if (c[3] === 1) break;
    }
    return layers.reverse().reduce((b, c) => over(c, b), [255, 255, 255]);
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const el = walker.currentNode.parentElement;
    if (
      !walker.currentNode.data.trim() ||
      seen.has(el) ||
      el.closest(
        'script, style, [aria-hidden="true"], .scrim:not(.none) ~ *, .no-contrast'
      )
    )
      continue;
    seen.add(el);
    const range = document.createRange();
    range.selectNodeContents(walker.currentNode);
    const box = range.getClientRects()[0];
    if (!box || box.width < 2) continue;
    if (box.top < 0 || box.bottom > innerHeight) {
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
    const r = document.createRange();
    r.selectNodeContents(walker.currentNode);
    const b = r.getClientRects()[0];
    const bg = ground(el, b);
    if (!bg) continue;
    const s = getComputedStyle(el);
    const fg = over(rgba(s.color), bg);
    const [a, z] = [lum(fg), lum(bg)].sort((x, y) => y - x);
    const ratio = (a + 0.05) / (z + 0.05);
    const size = parseFloat(s.fontSize),
      large = size >= 24 || (size >= 18.66 && s.fontWeight >= 700);
    if (parseFloat(s.webkitTextStrokeWidth) > 0) continue; // Outlined letters: the outline carries the contrast.
    if (ratio < (large ? 3 : 4.5) - 0.05)
      out.low.push(
        `${ratio.toFixed(1)} ${el.className?.toString().slice(0, 24) || el.tagName.toLowerCase()} "${walker.currentNode.data.trim().slice(0, 24)}"`
      );
  }
  return out;
};
