// Images for social networks: fixed frames in exact pixels, one composition for each format.
// Sizes checked on 2026-12-24 (third-party guides unless a line says "official"):
//   Open Graph 1200x630 and X header 1500x500, Facebook cover (820x312 shown, drawn at 2x = 1640x624), YouTube banner 2560x1440 with the
//     central 1546x423 visible on every device: https://buffer.com/resources/social-media-image-sizes/ and https://elementor.com/blog/social-media-image-sizes/
//   GitHub social preview, 1280x640 best, 640x320 minimum (official): https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/customizing-your-repositorys-social-media-preview
//   LinkedIn post image 1200x627 (official): https://www.linkedin.com/help/linkedin/answer/a563309
//   LinkedIn company cover 1128x191 is the figure of the guides; the official page now lists 4200x700 (6:1). 1128x191 is 5.9:1, so the art scales up: https://www.linkedin.com/help/linkedin/answer/a563309
//   Product Hunt thumbnail 240x240 (official, https://help.producthunt.com/posting/how-to-post-a-product); gallery 1270x760 is from guides only: https://screenhance.com/blog/product-hunt-gallery-size
//   Instagram 1080x1350, 1080x1080, 1080x1920, X post 1600x900, YouTube thumbnail 1280x720: https://buffer.com/resources/social-media-image-sizes/
import fs from 'node:fs';
import {
  badge,
  btn,
  field,
  icon,
  mark,
  segment,
  table,
} from '../../shared/kit.mjs';
import {
  BUSINESS,
  ITEMS,
  VAT,
  amount,
  clientOf,
  date,
  invoiceOf,
  money,
} from '../../shared/data.mjs';
import { paper, stylesOf } from '../../documents/paper.mjs';
import { appPage } from '../shell.mjs';
import { invoicesPage } from './app-sales.mjs';

const PAPER_CSS = stylesOf('minimal')
  .map(url => `<link rel="stylesheet" href="${url}">`)
  .join('');
const VERSION = JSON.parse(
  fs.readFileSync(new URL('../../../package.json', import.meta.url), 'utf8')
).version;
const brand = (size, extra = '') =>
  `<span class="brand ${extra}" style="font-size:${size}px">${mark()}<span>Manta</span></span>`;

/* ---------- The product, from the real app HTML. A shot is scaled with CSS zoom and hidden from assistive tools. ---------- */
const shot = (html, { zoom, at, w = 1440, h = 900, cls = '' }) =>
  `<div class="shot ${cls}" aria-hidden="true" inert style="${at};width:${Math.round(w * zoom)}px;height:${Math.round(h * zoom)}px"><div class="shot-in" style="width:${w}px;height:${h}px;zoom:${zoom}">${html}</div></div>`;

const list = () => invoicesPage().body;
const lineTable = d =>
  table(
    [
      { label: 'Description', cls: 'wide', sort: false, on: 'a' },
      { label: 'Qty', cls: 'end', sort: false, on: 'b' },
      { label: 'Price', cls: 'end', sort: false },
      { label: 'Subtotal', cls: 'end', sort: false, on: 'c' },
    ],
    d.lines.map(l => [
      `${l.name}<small>${l.description}</small>`,
      l.qty,
      amount(l.price),
      amount(l.total),
    ]),
    { label: 'Items', cls: 'boxed' }
  );
const editor = () => {
  const i = invoiceOf('INV-0148'),
    c = clientOf(i.client);
  return appPage({
    active: 'invoices',
    title: 'New Invoice',
    sub: 'Draft',
    actions: `${btn('Save Draft')}${btn('Save & Preview', { kind: 'primary' })}`,
    body: `<div class="stack"><div class="grid-2">${field('Client', c.company, { type: 'select' })}${field('Due Date', date(i.due), { type: 'date' })}</div>${lineTable(i)}<dl class="sums"><div><dt>Subtotal</dt><dd>${amount(i.subtotal)}</dd></div><div class="total"><dt>Total</dt><dd>${money(i.total)}</dd></div></dl></div>`,
  }).body;
};
const preview = () =>
  appPage({
    active: 'invoices',
    title: 'Preview',
    sub: invoiceOf('INV-0148').number,
    actions: `${segment(['Minimal', 'Business'], 'Minimal', 'Template')}${btn('Export PDF', { kind: 'primary', icon: 'FileDown' })}`,
    body: `${PAPER_CSS}<div class="pv-ground">${paper('minimal', invoiceOf('INV-0148'))}</div>`,
  }).body;

/** One frame. `key` is the class that places its parts in social.css. */
const frame = (w, h, key, inner) => ({
  cls: 'social',
  body: `<div class="sf f-${key}" style="--w:${w}px;--h:${h}px">${inner}</div>`,
});
const page = (key, label, [w, h], title, draw) => ({
  key: `social-${key}`,
  label,
  frame: [w, h],
  draw: () => ({ title, ...frame(w, h, key, draw()) }),
});

const LANGUAGES = [
  ['English', 'en'],
  ['Deutsch', 'de'],
  ['Français', 'fr'],
  ['Italiano', 'it'],
  ['简体中文', 'zh'],
  ['Slovenčina', 'sk'],
  ['Bahasa Indonesia', 'id'],
  ['Tiếng Việt', 'vi'],
  ['اردو', 'ur'],
];
const PLATFORMS = `<ul class="chips"><li>macOS</li><li>Windows</li><li>Linux</li></ul>`;

/* ---------- Header image, shared by X, Mastodon and Bluesky. The profile picture covers the lower left of each, so the art starts at x 440. ---------- */
const header = () =>
  `<div class="tx">${brand(40)}<h1>Free invoices. Offline.</h1><p>Your records stay on your computer.</p></div>${shot(list(), { zoom: 0.5, at: 'left:1010px;top:70px' })}`;

/* ---------- Carousel: "Your first invoice in Manta", from docs/guide.md ("Create your first invoice") ---------- */
const slide = (n, title, body, note) => () =>
  `<header class="top">${brand(34)}<span class="pg">${n} / 4</span></header><h1>${title}</h1><div class="ui" inert aria-hidden="true">${body}</div><p class="note">${note}</p><span class="next" aria-hidden="true">${icon('ArrowRight')}</span>`;
const sample = invoiceOf('INV-0148');
const two = sample.lines.slice(0, 2);
const twoSum = two.reduce((s, l) => s + l.total, 0);

const SLIDES = [
  () =>
    `<header class="top">${brand(34)}<span class="pg">1 / 4</span></header><h1>Your first invoice in Manta</h1><p class="lead">Three steps from the guide. Swipe.</p><span class="next big" aria-hidden="true">${icon('ArrowRight')}</span>`,
  slide(
    2,
    '1. Set up your profile',
    `<div class="card stack">${field('Business name', BUSINESS.name)}${field('Email', BUSINESS.email)}${field('Logo', 'PNG, JPG or SVG', { type: 'select' })}</div>`,
    'Settings → Profile. Then check number, currency and tax in Settings → Invoices.'
  ),
  slide(
    3,
    '2. Add a client and lines',
    `<div class="card stack">${field('Client', clientOf(sample.client).company, { type: 'select' })}${table(
      [
        { label: 'Item', cls: 'wide', sort: false },
        { label: 'Qty', cls: 'end', sort: false },
        { label: 'Subtotal', cls: 'end', sort: false },
      ],
      two.map(l => [l.name, l.qty, amount(l.total)]),
      { label: 'Items', cls: 'keep' }
    )}<dl class="sums"><div class="total"><dt>Subtotal</dt><dd>${amount(twoSum)}</dd></div></dl></div>`,
    'Select New Invoice. Reuse items from the catalog and check the total.'
  ),
  slide(
    4,
    '3. Save and preview',
    `<div class="card stack"><div class="between">${badge('draft')}<span class="num">${sample.number}</span></div><div class="row">${btn('Save Draft')}${btn('Save & Preview', { kind: 'primary' })}</div><div class="row">${btn('Export PDF', { icon: 'FileDown' })}${btn('Email Invoice', { icon: 'Mail' })}</div></div>`,
    'Export a PDF, open an email, or export XRechnung or Factur-X.'
  ),
];

/* ---------- YouTube banner: 2560x1440, and the 1546x423 centre that every screen shows ---------- */
const banner = guide =>
  `${guide ? '<div class="guide" aria-hidden="true"><span>Visible on every screen: 1546 x 423</span></div>' : ''}<div class="tx">${brand(120)}<h1>Free invoices for freelancers and small workshops.</h1></div><div class="wash" aria-hidden="true">${mark({ cls: 'a' })}${mark({ cls: 'b' })}${mark({ cls: 'c' })}</div>`;

export default {
  key: 'social',
  order: 9,
  area: 'social',
  label: 'Social images',
  board: [
    ['1440', 470],
    ['800', 260],
    ['390', 190],
  ],
  pages: [
    page(
      'og-home',
      'Open Graph: home',
      [1200, 630],
      'Open Graph, home',
      () =>
        `<div class="tx">${brand(44)}<h1>Invoices that stay on your computer.</h1><p>Free and open source.</p></div>${shot(list(), { zoom: 0.6, at: 'left:640px;top:150px' })}`
    ),
    page(
      'og-einvoice',
      'Open Graph: e-invoices',
      [1200, 630],
      'Open Graph, e-invoices',
      () =>
        `<div class="tx">${brand(44)}<h1>E-invoices, offline.</h1><p>XRechnung and Factur-X, made on your computer.</p></div><div class="files" aria-hidden="true"><div class="file"><b>XRechnung</b><span>UBL XML</span>${icon('FileCode')}</div><div class="file"><b>Factur-X</b><span>EN 16931 PDF</span>${icon('FileText')}</div></div><div class="sheet-art" aria-hidden="true" inert>${PAPER_CSS}${paper('minimal', sample)}</div>`
    ),
    page(
      'og-release',
      'Open Graph: a release',
      [1200, 630],
      'Open Graph, release',
      () =>
        `<div class="tx">${brand(44)}<p class="kicker">New release</p><h1>Manta ${VERSION}</h1><p>For macOS, Windows and Linux.</p></div><div class="big-mark" aria-hidden="true">${mark()}</div>`
    ),
    page(
      'github',
      'GitHub social preview',
      [1280, 640],
      'GitHub social preview',
      () =>
        `<div class="icon" aria-hidden="true">${mark()}</div><div class="tx"><h1>Manta</h1><p class="lead">A free desktop app for invoices, estimates and payments.</p>${PLATFORMS}</div>`
    ),
    page('x-header', 'X header', [1500, 500], 'X header', header),
    page(
      'x-post',
      'X post',
      [1600, 900],
      'X post',
      () =>
        `<h1>Your records stay on your computer.</h1><p class="lead">Free. Open source. Offline.</p>${brand(54)}<div class="big-mark" aria-hidden="true">${mark()}</div>`
    ),
    page(
      'linkedin-cover',
      'LinkedIn company cover',
      [1128, 191],
      'LinkedIn company cover',
      () =>
        `<div class="tx"><h1>Free invoicing for freelancers and small workshops.</h1></div><div class="m" aria-hidden="true">${mark()}</div>`
    ),
    page(
      'linkedin-post',
      'LinkedIn post',
      [1200, 627],
      'LinkedIn post',
      () =>
        `<div class="tx">${brand(36)}<h1>Estimates, invoices and payments in one free app.</h1></div>${shot(editor(), { zoom: 0.62, at: 'left:300px;top:340px' })}`
    ),
    page(
      'instagram-post',
      'Instagram post 4:5',
      [1080, 1350],
      'Instagram post',
      () =>
        `${brand(56)}<h1><span>Free.</span><span>Open source.</span><span class="a">Offline.</span></h1>${PLATFORMS}`
    ),
    page(
      'instagram-square',
      'Instagram square',
      [1080, 1080],
      'Instagram square',
      () =>
        `${shot(list(), { zoom: 0.68, at: 'left:65px;top:50px' })}<div class="tx"><h1>All your invoices, one list.</h1>${brand(44)}</div>`
    ),
    page(
      'instagram-story',
      'Instagram story',
      [1080, 1920],
      'Instagram story',
      () =>
        `<div class="mid">${brand(56)}<h1>Nine languages.</h1><ul class="langs">${LANGUAGES.map(([name, code]) => `<li lang="${code}"${code === 'ur' ? ' dir="rtl"' : ''}>${name}</li>`).join('')}</ul></div>`
    ),
    page(
      'facebook-cover',
      'Facebook cover',
      [1640, 624],
      'Facebook cover',
      () =>
        `<div class="tx">${brand(46)}<h1>Free invoicing, offline.</h1></div>${shot(list(), { zoom: 0.62, at: 'left:372px;top:236px' })}`
    ),
    {
      key: 'social-mastodon-bluesky',
      label: 'Mastodon and Bluesky header',
      frame: [1500, 500],
      draw: () => ({
        title: 'Mastodon and Bluesky header',
        ...frame(1500, 500, 'x-header', header()),
      }),
    },
    page(
      'youtube-thumbnail',
      'YouTube thumbnail',
      [1280, 720],
      'YouTube thumbnail',
      () =>
        `<div class="tx"><h1>Your first <em>invoice</em></h1><p class="lead">Five steps</p></div>${shot(editor(), { zoom: 0.7, at: 'left:640px;top:290px' })}`
    ),
    page(
      'youtube-banner',
      'YouTube channel banner',
      [2560, 1440],
      'YouTube channel banner',
      () => banner(false)
    ),
    page(
      'youtube-banner-safe',
      'YouTube banner, safe area',
      [2560, 1440],
      'YouTube channel banner with safe area',
      () => banner(true)
    ),
    page(
      'producthunt-1',
      'Product Hunt gallery 1: list',
      [1270, 760],
      'Product Hunt, the list',
      () =>
        `<div class="tx"><h1>Every invoice in one list.</h1><p>See what is paid, pending and overdue.</p></div>${shot(list(), { zoom: 0.8, at: 'left:59px;top:250px' })}`
    ),
    page(
      'producthunt-2',
      'Product Hunt gallery 2: editor',
      [1270, 760],
      'Product Hunt, the editor',
      () =>
        `<div class="tx"><h1>Add lines. Check the total.</h1><p>Reuse clients and items.</p></div>${shot(editor(), { zoom: 0.6, at: 'left:380px;top:130px' })}`
    ),
    page(
      'producthunt-3',
      'Product Hunt gallery 3: preview',
      [1270, 760],
      'Product Hunt, the preview',
      () =>
        `${shot(preview(), { zoom: 0.62, at: 'left:188px;top:36px' })}<div class="tx"><h1>Preview it. Export the PDF.</h1><p>Or XRechnung and Factur-X.</p></div>`
    ),
    page(
      'producthunt-thumbnail',
      'Product Hunt thumbnail',
      [240, 240],
      'Product Hunt thumbnail',
      () => `<div class="m" aria-hidden="true">${mark()}</div>`
    ),
    page(
      'profile',
      'Profile picture',
      [800, 800],
      'Profile picture',
      () => `<div class="m" aria-hidden="true">${mark()}</div>`
    ),
    ...SLIDES.map((draw, i) =>
      page(
        `carousel-${i + 1}`,
        `Carousel ${i + 1} of 4`,
        [1080, 1350],
        `Your first invoice in Manta, slide ${i + 1}`,
        draw
      )
    ),
  ],
};
