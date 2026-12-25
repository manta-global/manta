// Plain text: an invoice as a text file. 80 characters wide, one monospace face, every letter on the same grid.
// The layout is computed here in characters (padding, wrapping, decimal alignment) and set in <pre> blocks.
// Marks inside a line: BOLD..END is bold, HID..END is aria-hidden (rules), HEAD..END is a heading.
import { isDoc, pageOf } from './common.mjs';

const W = 80;
const [BOLD, HID, HEAD, END] = ['\uE000', '\uE001', '\uE002', '\uE003'];
const TEXT = {
  en: { dates: 'Dates', account: 'Account', page: 'Page' },
  de: { dates: 'Daten', account: 'Konto', page: 'Seite' },
};

/** The model escapes its names; the layout needs the plain text and escapes it once at the end. */
const raw = s =>
  String(s ?? '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\u00a0/g, ' ');
const html = line =>
  line
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(new RegExp(BOLD, 'g'), '<b>')
    .replace(new RegExp(HID, 'g'), '<span aria-hidden="true">')
    .replace(new RegExp(HEAD, 'g'), '<b role="heading" aria-level="2">')
    .replace(new RegExp(END, 'g'), m => m)
    .replace(
      new RegExp(
        `(<b>|<b role="heading" aria-level="2">)([^${END}]*)${END}`,
        'g'
      ),
      '$1$2</b>'
    )
    .replace(
      new RegExp(`(<span aria-hidden="true">)([^${END}]*)${END}`, 'g'),
      '$1$2</span>'
    );
const len = s => [...s.replace(/[\uE000-\uE003]/g, '')].length;
const padR = (s, n) => s + ' '.repeat(Math.max(0, n - len(s)));
const padL = (s, n) => ' '.repeat(Math.max(0, n - len(s))) + s;
const bold = s => `${BOLD}${s}${END}`;
const rule = ch => `${HID}${ch.repeat(W)}${END}`;
const heading = s => [`${HEAD}${s}${END}`, `${HID}${'-'.repeat(len(s))}${END}`];

const wrap = (text, w) => {
  const out = [];
  let cur = '';
  for (let word of raw(text).split(/\s+/).filter(Boolean)) {
    while (len(word) > w) {
      if (cur) (out.push(cur), (cur = ''));
      out.push(word.slice(0, w));
      word = word.slice(w);
    }
    if (!cur) cur = word;
    else if (len(cur) + 1 + len(word) <= w) cur += ` ${word}`;
    else (out.push(cur), (cur = word));
  }
  if (cur) out.push(cur);
  return out;
};

/** label on the left, value flush right, in w characters. A value that does not fit goes on a line of its own. */
const pair = (label, value, w) =>
  len(label) + 1 + len(value) <= w
    ? [padR(label, w - len(value)) + value]
    : [label, padL(value, w)];

const side = (a, b, aw) => {
  const n = Math.max(a.length, b.length);
  return Array.from(
    { length: n },
    (_, i) => padR(a[i] ?? '', aw) + (b[i] ?? '')
  );
};

/**
 * A table on the grid. cols: { label, cells: [[line, ...]], align: 'l' | 'r' | 'd', flex? }.
 * 'd' aligns the decimal mark. The flex column takes the rest of the width and wraps; without one the gaps share it.
 */
const table = (cols, { carryIn, carryOut } = {}) => {
  const rows = cols[0].cells.length;
  const dec = c => {
    const parts = c.cells.map(l => String(l[0]).split(/(?=[.,])/));
    const ni = Math.max(...parts.map(p => len(p[0])), 0);
    const nf = Math.max(...parts.map(p => len(p[1] ?? '')), 0);
    c.cells = parts.map(p => [padL(p[0], ni) + padR(p[1] ?? '', nf)]);
  };
  for (const c of cols) if (c.align === 'd') dec(c);
  for (const c of cols)
    c.w = c.flex ? 0 : Math.max(len(c.label), ...c.cells.flat().map(len), 0);
  const fixed = cols.filter(c => !c.flex);
  const flex = cols.find(c => c.flex);
  const gaps = cols.length - 1;
  const free = W - fixed.reduce((s, c) => s + c.w, 0);
  const gap = flex ? 2 : Math.floor(free / gaps);
  if (flex) flex.w = free - gaps * 2;
  const extra = flex ? 0 : free - gap * gaps;
  const cut = i => (flex ? gap : gap + (i < extra ? 1 : 0));
  const cell = (c, s) => (c.align === 'l' ? padR(s, c.w) : padL(s, c.w));
  const join = parts =>
    parts
      .map((s, i) => (i < gaps ? s + ' '.repeat(cut(i)) : s))
      .join('')
      .trimEnd();
  const out = [
    rule('-'),
    bold(join(cols.map(c => cell(c, c.label)))),
    rule('-'),
  ];
  const carry = (label, v) => {
    if (!v) return;
    const parts = cols.map(c => ' '.repeat(c.w));
    parts[parts.length - 1] = padL(v, cols.at(-1).w);
    if (flex) parts[cols.indexOf(flex)] = padR(label, flex.w);
    out.push(join(parts));
  };
  carry(carryIn?.label, carryIn?.value);
  for (let r = 0; r < rows; r++) {
    const lines = cols.map(c =>
      c.flex ? c.cells[r][0](c.w) : [c.cells[r][0]]
    );
    const n = Math.max(...lines.map(l => l.length));
    for (let i = 0; i < n; i++)
      out.push(
        join(
          cols.map((c, k) => cell(c, i < lines[k].length ? lines[k][i] : ''))
        )
      );
  }
  carry(carryOut?.label, carryOut?.value);
  out.push(rule('-'));
  return out;
};

const dec = (m, s) => (m.lang === 'de' ? s.replace('.', ',') : s);

/** The table of the sheet: lines of an invoice, or the plain cells of the other documents. */
const lines = (m, pg) => {
  const carryIn = pg.carryIn && { label: m.M.brought, value: raw(pg.carryIn) };
  const carryOut = pg.carryOut && {
    label: m.M.carried,
    value: raw(pg.carryOut),
  };
  if (isDoc(m)) {
    return table(
      [
        {
          label: raw(m.cols[0].label),
          align: 'l',
          cells: pg.rows.map(r => [`${r.n}.`]),
        },
        {
          label: raw(m.cols[1].label),
          align: 'l',
          flex: true,
          cells: pg.rows.map(r => [
            w => [raw(r.name), ...wrap(r.desc, w - 2).map(l => `  ${l}`)],
          ]),
        },
        {
          label: raw(m.M.quantity),
          align: 'd',
          cells: pg.rows.map(r => [dec(m, r.qty)]),
        },
        {
          label: raw(m.M.unitPrice),
          align: 'r',
          cells: pg.rows.map(r => [raw(r.price)]),
        },
        {
          label: raw(m.cols[4].label),
          align: 'r',
          cells: pg.rows.map(r => [raw(r.net)]),
        },
      ],
      { carryIn, carryOut }
    );
  }
  const right = c => c.num;
  return table(
    m.cols.map((c, i) => ({
      label: raw(c.label),
      align: right(c) ? 'r' : 'l',
      flex: m.kind === 'receipt' && c.k === 'item',
      cells: pg.rows.map(r => [
        m.kind === 'receipt' && c.k === 'item'
          ? w => wrap(r.cells[i] ?? r.name, w)
          : raw(r.cells[i]),
      ]),
    }))
  );
};

const aging = m =>
  m.buckets
    ? table(
        m.buckets.map(b => ({
          label: b.label,
          align: 'r',
          cells: [[raw(b.value)]],
        }))
      )
    : [];

const headline = m => {
  const last = m.sums.at(-1);
  const total = m.sums.find(s => s.k === 'total');
  if (m.kind === 'receipt') return total;
  if (last.k === 'balance' && last.raw === 0) return total;
  return last;
};

const sums = m => {
  const key = headline(m);
  const out = [];
  const sw = 42;
  for (const s of m.sums) {
    const value = `${s.neg ? '−' : ''}${raw(s.value)}`;
    const label = raw(s.label);
    if (s === key) {
      const inner = W - 4;
      out.push(
        `${HID}+${'-'.repeat(W - 2)}+${END}`,
        `${HID}|${END} ${bold(padR(s.note ? `${label}  ${raw(s.note)}` : label, inner - len(value)) + value)} ${HID}|${END}`,
        `${HID}+${'-'.repeat(W - 2)}+${END}`
      );
      continue;
    }
    const note = s.note ? raw(s.note) : '';
    const inline = note && len(label) + 1 + len(note) + 2 + len(value) <= sw;
    out.push(
      ' '.repeat(W - sw) +
        pair(inline ? `${label} ${note}` : label, value, sw).join(
          '\n' + ' '.repeat(W - sw)
        )
    );
    if (note && !inline) out.push(' '.repeat(W - sw) + note);
  }
  return out.flatMap(l => l.split('\n'));
};

const bank = (m, w) => {
  const s = m.seller;
  const ref = m.number || m.invoice?.number;
  const kv = [
    [TEXT[m.lang].account, raw(s.company)],
    ['IBAN', raw(s.ibanOnly)],
    ['BIC', raw(s.bicOnly)],
    ...(ref ? [[raw(m.M.reference), raw(ref)]] : []),
  ];
  return [
    ...heading(raw(m.M.bankDetails)),
    ...kv.flatMap(([k, v]) => pair(k, v, w)),
  ];
};

const head = (m, pg) => {
  const s = m.seller;
  const title = `${m.title}${m.number ? ` ${m.number}` : ''}`;
  if (pg.i > 0)
    return [
      bold(
        padR(raw(s.company), W - len(`${title} · ${pageOf(m, pg)}`)) +
          `${title} · ${pageOf(m, pg)}`
      ),
      rule('='),
      '',
    ];
  const addr = raw(s.address.join(', '));
  return [
    bold(padR(raw(s.company), W - len(title)) + title),
    addr,
    [raw(s.email), raw(s.phone)].filter(Boolean).join(' · '),
    [raw(s.taxId), raw(s.vatId)].filter(Boolean).join(' · '),
    rule('='),
  ];
};

const parties = m => {
  const b = m.buyer;
  const T = TEXT[m.lang];
  const pairs = [
    ...m.meta.filter(x => !x.text).map(x => [raw(x.label), raw(x.value)]),
    ...(m.kind === 'invoice' ? [[raw(m.M.terms), raw(m.termText)]] : []),
  ];
  const aw = m.opt.showRecipient ? 40 : 0;
  const rw = W - aw;
  const right = [
    ...heading(T.dates),
    ...pairs.flatMap(([k, v]) => pair(k, v, rw)),
    ...(/^(invoice|reminder|statement)$/.test(m.kind)
      ? ['', ...bank(m, rw)]
      : []),
  ];
  const place =
    b.address.length > 2
      ? [b.address[0], b.address.slice(1).join(', ')]
      : b.address;
  const left = m.opt.showRecipient
    ? [
        ...heading(raw(m.t('preview:common:billedTo'))),
        ...[
          b.company,
          b.person,
          ...place,
          b.email,
          b.vatId,
          m.opt.showBuyerReference && b.buyerRef,
        ]
          .filter(Boolean)
          .map(raw),
      ]
    : [];
  const note = m.meta.filter(x => x.text).map(x => raw(x.text));
  return [...side(left, right, aw), ...note.flatMap(n => ['', ...wrap(n, W)])];
};

const letter = m => {
  const L = m.letter;
  if (!L) return [];
  const paras = [...L.paragraphs, L.bye && `${L.bye}\n${L.who}`].filter(
    Boolean
  );
  return [
    ...(L.hello ? [raw(L.hello), ''] : []),
    ...paras.flatMap(p => [...p.split('\n').flatMap(l => wrap(l, W)), '']),
  ].slice(0, -1);
};

const sign = m => {
  const u = n => `${HID}${'_'.repeat(n)}${END}`;
  return [
    ...heading(raw(m.M.accepted)),
    '',
    `${raw(m.M.signature)} ${u(36)}   ${raw(m.M.signDate)} ${u(W - 36 - 3 - 1 - len(raw(m.M.signature)) - 1 - len(raw(m.M.signDate)))}`,
  ];
};

const foot = (m, pg) => {
  const s = m.seller;
  const left = [raw(s.company), raw(s.website)].filter(Boolean).join(' · ');
  const page = pageOf(m, pg);
  return [rule('-'), padR(left, W - len(page)) + page];
};

const body = (m, pg) => {
  const first = pg.i === 0;
  const blank = [''];
  const parts = [
    head(m, pg),
    first ? blank : [],
    first ? parties(m) : [],
    first && m.letter ? ['', ...letter(m), ''] : [],
    first && !m.letter ? blank : [],
    m.rows.length ? lines(m, pg) : [],
  ];
  if (pg.last) {
    parts.push(aging(m).length ? ['', ...aging(m)] : [], blank, sums(m), blank);
    if (m.kind === 'estimate') parts.push(sign(m), blank);
    if (m.note) parts.push(wrap(m.note, W), blank);
  }
  return parts.flat();
};

const pre = (cls, ls) => `<pre class="${cls}">${ls.map(html).join('\n')}</pre>`;

export default {
  caps: { solo: 8, first: 12, mid: 19, last: 10 },
  capsLetter: { solo: 6, first: 9, mid: 12, last: 8 },
  sheet: (m, pg) =>
    `<div class="x-sheet">${m.opt.showLogo && pg.i === 0 ? `<span class="x-logo">${m.opt.logo ?? m.mark(true)}</span>` : ''}${pre('x-body', body(m, pg))}${pre('x-foot', foot(m, pg))}</div>`,
};
