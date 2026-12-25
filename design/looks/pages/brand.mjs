// The brand sheets: logo, app icon, colour, type, components, voice. Real widths, light and dark.
// Colours, fonts and shapes come from the tokens of the look (SKINS.md), so each look draws its own sheet.
import fs from 'node:fs';
import {
  badge,
  btn,
  check,
  field,
  icon,
  iconBtn,
  lockup,
  mark,
  menu,
  segment,
  slider,
  table,
  toggle,
} from '../../shared/kit.mjs';
import { INVOICES, amount, invoiceOf, money } from '../../shared/data.mjs';
import { dialog, toast } from '../shell.mjs';

const NAV = [
  ['brand-logo', 'Logo'],
  ['brand-icon', 'App icon'],
  ['brand-color', 'Colour'],
  ['brand-type', 'Type'],
  ['brand-components', 'Components'],
  ['brand-voice', 'Voice'],
];

/** A sheet: the h1 and a lead, a bar to the other sheets, then the sections. */
const sheet = (key, title, lead, sections) => ({
  title: `Brand, ${title.toLowerCase()}`,
  cls: 'brand',
  body: `<div class="bs"><nav class="bnav" aria-label="Brand sheets">${NAV.map(([k, label]) => `<a href="${k}.html"${k === key ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav><header class="bhead">${lockup({ cls: 'small' })}<h1>${title}</h1><p class="lead">${lead}</p></header>${sections.join('')}</div>`,
});
let ids = 0;
const section = (title, body, note = '') => {
  const id = `s${++ids}`;
  return `<section class="bsec" aria-labelledby="${id}"><h2 id="${id}">${title}</h2>${note ? `<p class="note">${note}</p>` : ''}${body}</section>`;
};
/** A figure: art on top, a caption under it. `bad` marks a wrong use with a cross. */
const tile = (art, caption, { cls = '', bad = false, style = '' } = {}) =>
  `<figure class="tile ${cls}"><div class="art" style="${style}">${art}</div><figcaption>${bad ? `<span class="no" aria-hidden="true">${icon('X')}</span>` : ''}${caption}</figcaption></figure>`;
const sized = (px, html = mark()) =>
  `<span class="px" style="--w:${px}px">${html}</span>`;

/* ================= Logo ================= */
const GROUNDS = [
  ['g-light', 'Light ground', 'Full colour', mark()],
  ['g-card', 'White ground', 'Full colour', mark()],
  ['g-ink', 'Dark ground', 'One colour, light', mark({ flat: true })],
  ['g-accent', 'Accent ground', 'One colour, on-accent', mark({ flat: true })],
  ['g-green', 'Green ground', 'One colour, dark', mark({ flat: true })],
  ['g-amber', 'Amber ground', 'One colour, dark', mark({ flat: true })],
  ['g-coral', 'Coral ground', 'One colour, dark', mark({ flat: true })],
  ['g-blue', 'Blue ground', 'One colour, dark', mark({ flat: true })],
];
const logo = () =>
  sheet(
    'brand-logo',
    'Logo',
    'The manta is the mark. Its colours are the two ends of one gradient, so each look can set them. Next to it, the word Manta in the title font of the look.',
    [
      section(
        'Mark and lockups',
        `<div class="row3"><div class="stage">${mark({ cls: 'hero' })}<p>Mark</p></div><div class="stage">${lockup({ cls: 'big' })}<p>Lockup, horizontal</p></div><div class="stage">${lockup({ cls: 'big stack' })}<p>Lockup, stacked</p></div></div>`,
        'Use the horizontal lockup where there is width, the stacked one in a square, and the mark alone for an icon, an avatar or a corner.'
      ),
      section(
        'Clear space',
        `<div class="spaces"><div class="clear" aria-label="Clear space around the mark">${mark({ cls: 'hero' })}<i class="x t no-contrast">x</i><i class="x b no-contrast">x</i><i class="x l no-contrast">x</i><i class="x r no-contrast">x</i></div><div class="clear wide" aria-label="Clear space around the lockup">${lockup({ cls: 'big' })}<i class="x t no-contrast">x</i><i class="x b no-contrast">x</i><i class="x l no-contrast">x</i><i class="x r no-contrast">x</i></div></div>`,
        'x is half the height of the mark. Keep that much free on every side. Nothing else enters it: no text, no edge of the image, no second logo.'
      ),
      section(
        'Smallest sizes',
        `<div class="sizes">${[16, 24, 32, 48, 64].map(px => tile(sized(px), `${px} px wide`, { cls: 'bare' })).join('')}${[13, 16, 20].map(px => tile(`<span class="lk-px" style="font-size:${px}px">${lockup()}</span>`, `Lockup, ${px} px high`, { cls: 'bare' })).join('')}</div>`,
        'The mark is legible from 16 px wide. Below 16 px the horns and the tail merge: use the favicon cut on the icon sheet. The lockup starts at 16 px high.'
      ),
      section(
        'One colour',
        `<div class="tiles">${tile(`<span class="c-ink">${mark({ flat: true })}</span>`, 'Ink, on light', { cls: 'g-light' })}${tile(`<span class="c-paper">${mark({ flat: true })}</span>`, 'Paper, on dark', { cls: 'g-ink' })}${tile(`<span class="c-onaccent">${mark({ flat: true })}</span>`, 'On accent', { cls: 'g-accent' })}${tile(`<span class="c-accent">${mark({ flat: true })}</span>`, 'Accent, on light', { cls: 'g-light' })}</div>`,
        'For a fax, a stamp, a one-colour print and any ground where the gradient would sink.'
      ),
      section(
        'Grounds',
        `<div class="tiles">${GROUNDS.map(([cls, name, how, art]) => tile(`<span class="gr ${cls.replace('g-', 'k-')}">${art}</span>`, `${name}<small>${how}</small>`, { cls })).join('')}</div>`,
        'The gradient mark goes on light grounds only. On a dark or strongly coloured ground use one colour. These grounds are flat colours: no photo behind the logo.'
      ),
      section(
        'Wrong uses',
        `<div class="tiles">${[
          ['w-stretch', 'Do not stretch or squash it.'],
          ['w-turn', 'Do not turn it.'],
          ['w-hue', 'Do not change its colours.'],
          ['w-shadow', 'Do not add a shadow, glow or outline.'],
          ['w-busy', 'Do not set it on a busy ground.'],
          ['w-font', 'Do not set the word in another font.'],
          ['w-tight', 'Do not crowd it: keep the clear space.'],
          ['w-small', 'Do not use it below 16 px.'],
        ]
          .map(([cls, text]) =>
            tile(
              cls === 'w-font'
                ? `<span class="lockup ${cls}">${mark()}<span class="word">Manta</span></span>`
                : cls === 'w-tight'
                  ? `<span class="${cls}">${mark()}<b>Invoices</b></span>`
                  : cls === 'w-small'
                    ? `<span class="px ${cls}" style="--w:11px">${mark()}</span>`
                    : `<span class="${cls}">${mark()}</span>`,
              text,
              { bad: true, cls: cls === 'w-busy' ? 'busy' : '' }
            )
          )
          .join('')}</div>`
      ),
    ]
  );

/* ================= App icon ================= */
/** One icon at one size. kind: today, mac, win, linux, fav, mono-light, mono-dark, tinted, tray. */
const TILED = ['mac', 'linux', 'mono-light', 'mono-dark', 'tinted'];
const ONE_COLOUR = ['linux', 'mono-light', 'mono-dark', 'tinted', 'tray'];
const ico = (kind, size) => {
  const m = mark({ flat: ONE_COLOUR.includes(kind) });
  return `<span class="ic ic-${kind}" style="--s:${size}px">${TILED.includes(kind) ? `<b>${m}</b>` : m}</span>`;
};
const row = (kind, sizes) =>
  `<div class="icrow">${sizes.map(s => `<figure><div class="slot">${ico(kind, s)}</div><figcaption>${s}</figcaption></figure>`).join('')}</div>`;
const barRow = (cls, items) => `<div class="bar ${cls}">${items}</div>`;
const icons = () =>
  sheet(
    'brand-icon',
    'App icon',
    'The macOS icon is a rounded square (build/icon.icns, made by scripts/make-mac-icon.mjs). Windows and Linux still use the circle (build/icon.ico and icon.png). The other rows are proposals, drawn in code at real sizes. Sizes are CSS pixels; the 512 px icon shrinks to fit a phone.',
    [
      section(
        'Windows and Linux today: the circle',
        row('today', [16, 32, 64, 128, 256, 512]),
        'A pale disc with a hairline and a soft shadow, and the violet manta at 58 percent of its width.'
      ),
      section(
        'macOS today: rounded square',
        row('mac', [16, 32, 64, 128, 256, 512]),
        'Big Sur grid: the canvas is 1024 and the tile is 824 by 824, so 100 units stay free on each side for the shadow. The corner radius is 22.4 percent of the tile. The manta fills 56 percent of the tile, and 76 percent at 32 px and below.'
      ),
      section(
        'Windows, proposal',
        `${row('win', [16, 24, 32, 48, 64, 256])}<div class="bars">${barRow('light', `<span class="bi">${ico('win', 24)}</span><span>Manta</span>`)}${barRow('dark', `<span class="bi">${ico('win', 24)}</span><span>Manta</span>`)}</div>`,
        'Windows 11 draws the artwork as it is: no tile, and the mark fills 88 percent of the canvas. At 16 and 24 px it sits on the taskbar as full colour.'
      ),
      section(
        'Linux, proposal',
        row('linux', [16, 32, 64, 128, 256, 512]),
        'A rounded square of 94 percent of the canvas, a corner of 22 percent, the mark in one colour on the accent. Desktops that cut the icon to a circle or a squircle keep it whole.'
      ),
      section(
        'Favicon',
        `${row('fav', [16, 32])}<div class="tabs"><div class="tab light"><span class="px" style="--w:16px">${mark()}</span><span>Invoices · Manta</span></div><div class="tab dark"><span class="px" style="--w:16px">${mark({ flat: true })}</span><span>Invoices · Manta</span></div></div>`,
        'No tile: the mark alone, tight to the edge, because a 16 px tile costs a third of the area. On a dark tab the favicon is one colour (the sheet sets the colour with prefers-color-scheme in the SVG).'
      ),
      section(
        'Monochrome and tinted',
        `<div class="icrow">${[
          ['mono-light', 'Monochrome, light'],
          ['mono-dark', 'Monochrome, dark'],
          ['tinted', 'Tinted'],
        ]
          .map(
            ([k, name]) =>
              `<figure><div class="slot">${ico(k, 128)}</div><figcaption>${name}</figcaption></figure>`
          )
          .join('')}${[
          ['mono-light', 32],
          ['mono-dark', 32],
          ['tinted', 32],
        ]
          .map(
            ([k, s]) =>
              `<figure><div class="slot">${ico(k, s)}</div><figcaption>${s}</figcaption></figure>`
          )
          .join('')}</div>`,
        'For macOS and Android themed icons. The system supplies the colours: the mark has to read as one shape, with no gradient inside it.'
      ),
      section(
        'Tray and menu bar',
        `<div class="bars">${barRow('light', `<span class="grow"></span><span class="tray">${ico('tray', 16)}</span><span class="clock">Mon 9:41</span>`)}${barRow('dark', `<span class="grow"></span><span class="tray">${ico('tray', 16)}</span><span class="clock">Mon 9:41</span>`)}</div><div class="icrow">${[16, 18, 22, 24, 32].map(s => `<figure><div class="slot tr">${ico('tray', s)}</div><figcaption>${s}</figcaption></figure>`).join('')}</div>`,
        'One colour that follows the bar. On macOS it is a template image: black with alpha, 18 pt high, and the system colours it. On Windows and Linux it takes the colour of the text.'
      ),
    ]
  );

/* ================= Colour ================= */
const swatch = (token, use = '', fallback = '') =>
  `<div class="sw"><i data-hex style="background:var(${token}${fallback ? `, ${fallback}` : ''})"></i><small></small><b>${token}</b>${use ? `<span>${use}</span>` : ''}</div>`;
const GROUPS = [
  [
    'Surfaces',
    [
      ['--background', 'Page'],
      ['--card', 'Cards, fields'],
      ['--popover', 'Menus, dialogs'],
      ['--muted', 'Quiet fills'],
      ['--accent', 'Hover, selected row'],
      ['--sidebar', 'Window, navigation'],
    ],
  ],
  [
    'Text',
    [
      ['--foreground', 'Text'],
      ['--card-foreground', 'On cards'],
      ['--popover-foreground', 'On menus'],
      ['--muted-foreground', 'Second line, labels'],
      ['--accent-foreground', 'On hover'],
      ['--sidebar-foreground', 'On the window'],
    ],
  ],
  [
    'Action and lines',
    [
      ['--primary', 'Main button'],
      ['--primary-foreground', 'On the main button'],
      ['--destructive', 'Delete, error'],
      ['--border', 'Dividers'],
      ['--input', 'Field outline'],
      ['--ring', 'Focus ring'],
    ],
  ],
  [
    'Brand and links',
    [
      ['--brand', 'Active icon'],
      ['--link', 'Links'],
      ['--mark-1', 'Logo, dark end', '#3023ae'],
      ['--mark-2', 'Logo, light end', '#c86dd7'],
    ],
  ],
  [
    'Charts',
    [['--chart-1'], ['--chart-2'], ['--chart-3'], ['--chart-4'], ['--chart-5']],
  ],
  [
    'Status',
    [
      'draft',
      'pending',
      'partial',
      'overdue',
      'paid',
      'refunded',
      'cancelled',
    ].flatMap(s => [
      [`--status-${s}`, `${s[0].toUpperCase()}${s.slice(1)}, text`],
      [`--status-${s}-bg`, `${s[0].toUpperCase()}${s.slice(1)}, badge`],
    ]),
  ],
  [
    'Images, website, email, installer',
    [
      ['--art-bg', 'Ground'],
      ['--art-ink', 'Headline'],
      ['--art-dim', 'Second text'],
      ['--art-accent', 'Accent'],
      ['--art-accent-ink', 'On the accent'],
    ],
  ],
];
/** [text token, ground token, smallest ratio, what it is]. A ratio under the smallest fails; 0 means it is only decoration. */
const PAIRS = [
  ['--foreground', '--background', 4.5, 'Text on the page'],
  ['--card-foreground', '--card', 4.5, 'Text on a card'],
  ['--popover-foreground', '--popover', 4.5, 'Text in a menu'],
  ['--muted-foreground', '--background', 4.5, 'Second line on the page'],
  ['--muted-foreground', '--muted', 4.5, 'Second line on a quiet fill'],
  ['--primary-foreground', '--primary', 4.5, 'Main button'],
  ['--accent-foreground', '--accent', 4.5, 'Hovered row'],
  ['--sidebar-foreground', '--sidebar', 4.5, 'Navigation'],
  ['--link', '--background', 4.5, 'Link on the page'],
  ['--destructive', '--background', 4.5, 'Error text'],
  ['--brand', '--background', 3, 'Active icon (not text)'],
  ['--ring', '--background', 3, 'Focus ring (not text)'],
  ['--input', '--background', 3, 'Field outline (not text)'],
  ['--border', '--background', 0, 'Divider (decoration)'],
  ...[
    'draft',
    'pending',
    'partial',
    'overdue',
    'paid',
    'refunded',
    'cancelled',
  ].map(s => [`--status-${s}`, `--status-${s}-bg`, 4.5, `Badge ${s}`]),
  ['--art-ink', '--art-bg', 4.5, 'Headline on a hero'],
  ['--art-dim', '--art-bg', 4.5, 'Second text on a hero'],
  ['--art-accent-ink', '--art-accent', 4.5, 'Text on the accent'],
  ['--art-accent', '--art-bg', 3, 'Accent on a hero (large text)'],
  ['--mark-1', '--art-bg', 3, 'Logo, dark end'],
  ['--mark-2', '--art-bg', 3, 'Logo, light end'],
];
const pair = ([fg, bg, min, use]) =>
  `<li data-fg="${fg}" data-bg="${bg}" data-min="${min}"><span class="chip no-contrast" style="background:var(${bg}${bg === '--mark-1' ? ', #3023ae' : ''});color:var(${fg}${fg.startsWith('--mark') ? `, ${fg === '--mark-1' ? '#3023ae' : '#c86dd7'}` : ''})">Aa</span><span class="what"><b>${use}</b><small>${fg} on ${bg}</small></span><span class="ratio"></span><span class="verdict"></span></li>`;
const colors = () =>
  sheet(
    'brand-color',
    'Colour',
    'Every token of the look with its value, and the contrast of each pair that sits on another. The values and ratios are read from the page, so they are the ones of this look in this mode.',
    [
      `<div class="modes"><span>Mode</span><div class="segment" role="group" aria-label="Mode"><a href="brand-color.html?mode=light" data-for="light">Light</a><a href="brand-color.html?mode=dark" data-for="dark">Dark</a></div></div>`,
      ...GROUPS.map(([name, list]) =>
        section(
          name,
          `<div class="swatches">${list.map(([t, u, f]) => swatch(t, u, f)).join('')}</div>`
        )
      ),
      section(
        'Contrast',
        `<ul class="pairs">${PAIRS.map(pair).join('')}</ul><p class="note" id="tally"></p>`,
        'Text needs 4.5 to 1, large text and parts of an interface 3 to 1 (WCAG 2.2, 1.4.3 and 1.4.11).'
      ),
      `<script>
addEventListener('DOMContentLoaded', () => {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = c => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const dark = document.documentElement.dataset.mode === 'dark'; for (const a of document.querySelectorAll('[data-for]')) if ((a.dataset.for === 'dark') === dark) a.setAttribute('aria-current', 'page');
  const probe = document.createElement('i'); document.body.append(probe);
  const colour = (t, fb) => { probe.style.color = ''; probe.style.color = 'var(' + t + (fb ? ', ' + fb + ')' : ')'); return rgb(getComputedStyle(probe).color); };
  const hex = c => '#' + rgb(c).map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
  for (const i of document.querySelectorAll('[data-hex]')) i.parentElement.querySelector('small').textContent = hex(getComputedStyle(i).backgroundColor);
  let bad = 0, all = 0;
  for (const li of document.querySelectorAll('[data-fg]')) {
    const f = li.dataset.fg, g = li.dataset.bg, min = Number(li.dataset.min);
    const fb = t => (t === '--mark-1' ? '#3023ae' : t === '--mark-2' ? '#c86dd7' : '');
    const [a, b] = [lum(colour(f, fb(f))), lum(colour(g, fb(g)))];
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    li.querySelector('.ratio').textContent = ratio.toFixed(2) + ' : 1';
    const v = li.querySelector('.verdict');
    if (!min) { v.textContent = 'Decoration'; continue; }
    all++;
    const pass = ratio >= min;
    if (!pass) bad++;
    li.dataset.pass = pass; v.textContent = pass ? 'Passes ' + min : 'Fails ' + min;
  }
  probe.remove();
  document.getElementById('tally').textContent = all - bad + ' of ' + all + ' pairs pass in this mode.' + (bad ? ' ' + bad + ' fail.' : '');
});
</script>`,
    ]
  );

/* ================= Type ================= */
const SAMPLE = 'Your records stay on your computer.';
const ROLES = [
  ['Page title', 'h1-role', 'Invoices'],
  ['Section heading', 'h2-role', 'Payments in the Last 6 Months'],
  ['Subheading', 'h3-role', 'Items'],
  ['Body', 'body-role', 'Choose a saved client or enter the client’s details.'],
  ['Label', 'label-role', 'Due Date'],
  ['Second line', 'dim-role', 'Oiled oak, 40 mm, cut to size'],
  ['Small', 'small-role', 'Due in 11 days'],
  ['Key', 'kbd-role', 'Cmd K'],
  ['Figure', 'num-role', 'EUR 4,761.19'],
  ['Headline on an image', 'art-role', 'Invoices that stay on your computer.'],
];
const FACES = [
  ['Libre Franklin', 'Carbon, titles and text'],
  ['Martian Mono', 'Carbon, numbers'],
  ['Rethink Sans', 'Pelagic'],
  ['Gabarito', 'Counter, figures'],
  ['Atkinson Hyperlegible Next', 'Counter, text'],
  ['Onest', 'Spare'],
];
const ordered = INVOICES.filter(i => i.currency === 'EUR' && i.total).slice(
  0,
  5
);
const types = () =>
  sheet(
    'brand-type',
    'Type',
    'Three roles: the text of the interface, the titles, and the figures. A look can use one font for all three or a different one for each. The names below are read from the page.',
    [
      section(
        'Roles',
        `<div class="faces">${[
          ['--font', 'Interface', 'font'],
          ['--font-title', 'Titles', 'title'],
          ['--font-num', 'Figures', 'num'],
          ['--art-font', 'Images and heroes', 'art'],
        ]
          .map(
            ([token, role, k]) =>
              `<div class="face f-${k}" data-font><b class="aa" aria-hidden="true">Aa</b><div><h3>${role}</h3><p class="fname"></p><code>${token}</code></div><p class="alpha" aria-hidden="true">ABCDEFGHIJKLM NOPQRSTUVWXYZ abcdefghijklm nopqrstuvwxyz 0123456789 € $ £ &amp; @ ? !</p></div>`
          )
          .join('')}</div>`
      ),
      section(
        'Scale',
        `<div class="scale">${ROLES.map(([name, cls, text]) => `<div class="role"><span class="rname">${name}</span><span class="sample ${cls}" data-spec>${text}</span><code class="spec"></code></div>`).join('')}</div>`,
        'On a phone (640 px and below) the body is 16 px, small text 14 px and the page title 26 px.'
      ),
      section(
        'Weights',
        `<div class="weights">${[400, 500, 600, 700].map(w => `<p style="font-weight:${w}"><span>${w}</span>${SAMPLE}</p>`).join('')}</div>`
      ),
      section(
        'Numbers',
        `<div class="nums"><div><h3>Tabular, for columns</h3><ul class="num-list">${ordered.map(i => `<li class="num">${amount(i.total)}</li>`).join('')}</ul></div><div><h3>Proportional, not used</h3><ul class="num-list prop">${ordered.map(i => `<li>${amount(i.total)}</li>`).join('')}</ul></div><div><h3>Formats</h3><dl class="rows"><div><dt>Money</dt><dd class="num">${money(invoiceOf('INV-0148').total)}</dd></div><div><dt>Date</dt><dd class="num">12/18/2026</dd></div><div><dt>Number</dt><dd class="num">INV-0148</dd></div></dl></div></div>`,
        'Digits are tabular and align on the decimal point in every list, so a total can be read down a column. Money is the code, then the amount with two decimals. Dates follow the format chosen in Settings.'
      ),
      section(
        'Faces in the lab',
        `<div class="faces-all">${FACES.map(([name, use]) => `<p style="font-family:'${name}'"><b>${name}</b><span>${SAMPLE}</span><small>${use}</small></p>`).join('')}</div>`,
        'The faces the four looks draw from. The product of today has none of its own: it uses the system font.'
      ),
      `<script>
addEventListener('DOMContentLoaded', () => {
  for (const f of document.querySelectorAll('[data-font]')) { const t = f.querySelector('code').textContent; const probe = f.querySelector('.aa'); const fam = getComputedStyle(probe).fontFamily.split(',')[0].replace(/["']/g, '').trim(); f.querySelector('.fname').textContent = fam; }
  for (const s of document.querySelectorAll('[data-spec]')) { const c = getComputedStyle(s); s.nextElementSibling.textContent = c.fontSize + ' / ' + c.lineHeight + ', ' + c.fontWeight + (c.letterSpacing !== 'normal' ? ', ' + c.letterSpacing : ''); }
});
</script>`,
    ]
  );

/* ================= Components ================= */
const states = list =>
  `<div class="states">${list.map(([name, html]) => `<figure><div class="slot">${html}</div><figcaption>${name}</figcaption></figure>`).join('')}</div>`;
const components = () =>
  sheet(
    'brand-components',
    'Components',
    'The parts of the interface on one sheet, from kit.mjs: the same HTML and classes the pages use, in each state. A look changes them with its skin and nothing else.',
    [
      section(
        'Buttons',
        states(
          ['primary', 'outline', 'ghost', 'danger', 'link'].map(k => [
            k,
            `<div class="col">${[
              ['Default', ''],
              ['Hover', 'is-hover'],
              ['Focus', 'is-focus'],
              ['Disabled', 'off'],
            ]
              .map(
                ([n, c]) =>
                  `<span class="sx"><small>${n}</small>${btn('Record Payment', { kind: k, cls: c === 'off' ? '' : c, off: c === 'off' })}</span>`
              )
              .join('')}</div>`,
          ])
        ) +
          `<div class="states"><figure><div class="slot row">${btn('Save', { kind: 'primary', cls: 'small' })}${btn('Save', { cls: 'small' })}${iconBtn('Ellipsis', 'Invoice Actions')}${btn('New Invoice', { kind: 'primary', icon: 'Plus' })}${btn('Export PDF', { icon: 'FileDown' })}</div><figcaption>Small, icon, with icon</figcaption></figure></div>`
      ),
      section(
        'Fields',
        `<div class="fields">${field('Client', 'Café Nordlicht', { type: 'select' })}${field('Business name', 'Kestrel Joinery', { hint: 'Appears on your invoices.' })}${field('Email', 'mara@kestreljoinery', { focus: true, hint: 'Focus' })}${field('Email', 'mara@kestreljoinery', { error: 'Enter a valid email address.' })}${field('Due Date', '01/01/2027', { type: 'date' })}${field('Note', 'Thank you.', { type: 'area' })}${field('Hourly rate', '64.00', { suffix: 'EUR' })}${field('Empty', '', { placeholder: 'Placeholder' })}</div><div class="fields small">${toggle('E-invoice export', true, 'Export XRechnung and Factur-X.')}${toggle('Sounds', false)}<div class="checks">${check(true, 'Selected')} Selected ${check(false, 'Not selected')} Not selected</div>${segment(['Minimal', 'Business'], 'Minimal', 'Template')}${slider('Logo size', '60%', 60)}</div>`
      ),
      section(
        'Badges',
        `<div class="badges">${['draft', 'pending', 'partial', 'overdue', 'paid', 'refunded', 'cancelled'].map(s => badge(s)).join('')}</div><div class="badges">${['sent', 'accepted', 'declined', 'expired', 'converted', 'issued', 'void', 'paused'].map(s => badge(s)).join('')}</div>`
      ),
      section(
        'Table',
        `<div class="stage-wide">${table(
          [
            { label: check(false, 'Select All'), sort: false, cls: 'tiny' },
            { label: 'Number', on: 'b' },
            { label: 'Client', cls: 'wide', on: 'a' },
            { label: 'Amount', cls: 'end', on: 'c' },
            { label: 'Status', on: 'd' },
          ],
          [
            [
              'Default',
              'INV-0148',
              'Jonas Petersen',
              '4,761.19',
              badge('pending'),
            ],
            {
              on: true,
              cells: [
                'Selected',
                'INV-0147',
                'Katrin Wolff',
                '7,460.11',
                badge('pending'),
              ],
            },
            ['Overdue', 'INV-0144', 'Ada Okafor', '1,385.16', badge('overdue')],
            ['Paid', 'INV-0143', 'Amira Haddad', '2,500.19', badge('paid')],
          ].map(r =>
            Array.isArray(r)
              ? [
                  check(false, r[0]),
                  `<b>${r[1]}</b>`,
                  r[2],
                  `<b class="num">${r[3]}</b>`,
                  r[4],
                ]
              : {
                  ...r,
                  cells: [
                    check(true, r.cells[0]),
                    `<b>${r.cells[1]}</b>`,
                    r.cells[2],
                    `<b class="num">${r.cells[3]}</b>`,
                    r.cells[4],
                  ],
                }
          ),
          { label: 'Invoices' }
        )}</div>`
      ),
      section(
        'Menu',
        `<div class="stage ui">${menu([['Preview', 'Eye', '', 'P'], ['Edit', 'Pencil', '', 'E'], ['Record Payment…', 'HandCoins'], ['Create Credit Note', 'FileMinus'], '-', ['Delete', 'Trash2', 'danger']], { label: 'Invoice Actions' })}</div>`
      ),
      section(
        'Dialog',
        `<div class="stage ui mid">${dialog({ title: 'Stop editing this invoice?', text: 'Unsaved changes to this invoice will be lost. The saved invoice does not change.', actions: `${btn('Keep Editing', { kind: 'ghost' })}${btn('Discard Changes', { kind: 'danger' })}` })}</div>`
      ),
      section(
        'Toast',
        `<div class="stage ui toasts">${toast('Invoice saved', 'Preview')}${toast('Recurring invoice saved')}</div>`
      ),
    ]
  );

/* ================= Voice ================= */
const EN = {};
const DIR = new URL('../../../i18n/en/', import.meta.url);
for (const f of fs.readdirSync(DIR).filter(n => n.endsWith('.json')))
  EN[f.slice(0, -5)] = JSON.parse(fs.readFileSync(new URL(f, DIR), 'utf8'));
/** A string of the product by its path: t('invoices.empty.description'). It throws when the path is gone, so no example can be invented. */
const t = (path, vars = {}) => {
  const v = path.split('.').reduce((o, k) => o?.[k], EN);
  if (typeof v !== 'string') throw new Error(`No string ${path} in i18n/en`);
  return v.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);
};
const RULES = [
  [
    'Say what happened, then what to do',
    'An error names the thing that failed and gives the next step. No apology and no drama.',
    ['invoices.payments.errors.loadFailed'],
    'Oops! Something went wrong.',
  ],
  [
    'Say what stays safe',
    'Before a loss, state what is lost and what is not.',
    ['app.newInvoice.confirmMessage'],
    'Are you sure you want to leave? All your work will be lost!',
  ],
  [
    'Name the thing',
    'An empty page says what belongs here and how it gets filled.',
    ['invoices.empty.description', 'items.empty.description'],
    'Welcome aboard! Let’s get your invoicing journey started.',
  ],
  [
    'Say what Manta will not do',
    'Manta sends nothing by itself and keeps nothing elsewhere. Say so where it matters.',
    ['recurring.empty.description'],
    'Sit back while Manta automates your billing.',
  ],
  [
    'Count exactly',
    'Numbers and nouns agree, and a result is a fact.',
    [
      ['invoices.toast.deleted_other', { count: 3 }],
      ['invoices.toast.deleteFailed_one', { count: 1 }],
    ],
    'Success! Your invoices have been deleted!',
  ],
  [
    'Use the exact name of a standard',
    'The user checks these against a requirement, so the names stay exact.',
    ['settings.sections.eInvoice.description'],
    'Create smart digital invoices in one click.',
  ],
];
const SAY = [
  ['Client', 'Customer, account'],
  ['Invoice, Estimate, Credit Note', 'Bill, quote'],
  ['Record Payment', 'Mark as paid'],
  ['Balance Due', 'Outstanding'],
  ['Your records, your computer', 'The cloud, your workspace'],
  ['Free and open source', 'Free forever, premium'],
];
const voice = () =>
  sheet(
    'brand-voice',
    'Voice',
    'Manta speaks like a careful clerk: short, plain, exact. It says what happened and what to do. Every good example below is a string of i18n/en; the bad ones are written here to show the contrast.',
    [
      section(
        'Rules',
        `<div class="rules">${RULES.map(
          ([title, why, good, bad]) =>
            `<article class="rule"><h3>${title}</h3><p>${why}</p><div class="pair"><div class="good"><span class="tag">${icon('Check')}In the product</span>${good
              .map(g => {
                const [path, vars] = [].concat(g);
                return `<blockquote>${t(path, vars)}<cite>${path}</cite></blockquote>`;
              })
              .join(
                ''
              )}</div><div class="bad"><span class="tag">${icon('X')}Not Manta</span><blockquote>${bad}</blockquote></div></div></article>`
        ).join('')}</div>`
      ),
      section(
        'Buttons and labels',
        `<div class="stage-row">${[
          ['Save Draft', ''],
          ['Save & Preview', 'primary'],
          ['Record Payment…', ''],
          ['Export PDF', ''],
          ['Create Credit Note', ''],
        ]
          .map(([n, k]) => btn(n, { kind: k || 'outline' }))
          .join(
            ''
          )}</div><p class="note">Buttons and labels are in Title Case and start with a verb. Descriptions and messages are sentences with a full stop. No exclamation marks, no emoji.</p>`
      ),
      section(
        'Words',
        `<table class="words" aria-label="Words"><thead><tr><th scope="col">Say</th><th scope="col">Do not say</th></tr></thead><tbody>${SAY.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`
      ),
      section(
        'Claims we can make',
        `<ul class="claims"><li>Free, and open source under GPL-3.0.</li><li>Works offline. Your records stay on your computer.</li><li>Exports XRechnung XML and Factur-X EN 16931 PDF offline.</li><li>Available in nine languages.</li><li>For macOS, Windows and Linux.</li></ul>`,
        'Each is in README.md. Nothing else about reach, speed or customers is claimed.'
      ),
    ]
  );

export default {
  key: 'brand',
  order: 10,
  area: 'brand',
  label: 'Brand',
  dark: true,
  board: [
    ['1440', 470],
    ['390', 190],
  ],
  pages: [
    { key: 'brand-logo', label: 'Logo', draw: logo },
    { key: 'brand-icon', label: 'App icon', draw: icons },
    { key: 'brand-color', label: 'Colour', draw: colors },
    { key: 'brand-type', label: 'Type', draw: types },
    { key: 'brand-components', label: 'Components', draw: components },
    { key: 'brand-voice', label: 'Voice', draw: voice },
  ],
};
