// Installer and store pictures: fixed frames at the exact pixel sizes of electron-builder and the stores. Colours come from --art-*.
import { field, mark } from '../../shared/kit.mjs';
import { appPage } from '../shell.mjs';
import sales from './app-sales.mjs';

/** The other groups load after this file, so they are looked up when a page is drawn, not when this file loads. */
let groups = [];
import('../render.mjs').then(
  m => {
    groups = m.GROUPS;
  },
  () => {}
);
const found = (...keys) =>
  groups.flatMap(g => g.pages).find(p => keys.includes(p.key));
const fromSales = key => sales.pages.find(p => p.key === key).draw();
const editorFallback = () =>
  appPage({
    active: 'invoices',
    title: 'New Invoice',
    sub: 'Draft',
    body: `<div class="fallback-form">${field('Client', 'Jonas Petersen', { type: 'select' })}${field('Issued', '12/18/2026', { type: 'date' })}${field('Due', '01/01/2027', { type: 'date' })}${field('Note', 'Thank you. Please use the invoice number as the payment reference.', { type: 'area' })}</div>`,
  });
/** The body of an app page: the page of another group when it exists, otherwise a stand-in. */
const appBody = (look, opt, keys, fallback) => {
  const page = found(...keys);
  try {
    if (page) return page.draw(look, opt).body;
  } catch {
    /* use the stand-in */
  }
  return fallback().body;
};

const art = (w, h, cls, name, inner) => ({
  title: name,
  cls: 'install',
  body: `<div class="art ${cls}" style="width:${w}px;height:${h}px"><h1 class="sr">${name}</h1>${inner}</div>`,
});
const plate = cls =>
  `<span class="plate ${cls}">${mark({ flat: true })}</span>`;

const dmg = () =>
  art(
    540,
    380,
    'dmg',
    'Mac disk image background',
    `<div class="lock">${mark({ flat: true })}<span>Manta</span></div><p class="head">Drag Manta to Applications</p><i class="ring" style="left:130px;top:220px"></i><i class="ring" style="left:410px;top:220px"></i><svg class="arrow" viewBox="0 0 120 24" aria-hidden="true"><path d="M2 12h112M104 3l11 9-11 9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><p class="small">If macOS warns you the first time, open System Settings, then Privacy &amp; Security, and click Open Anyway.</p>`
  );
const sidebar = () =>
  art(
    164,
    314,
    'sidebar',
    'Windows installer sidebar',
    `${plate('big')}<p class="word">Manta</p><p class="small">Estimates, invoices and payments. Your records stay on your computer.</p>`
  );
const header = () =>
  art(
    150,
    57,
    'header',
    'Windows installer header',
    `<div class="lock">${mark({ flat: true })}<span>Manta</span></div>`
  );
const splash = () =>
  art(
    480,
    300,
    'splash',
    'Splash screen',
    `<div class="lock">${mark({ flat: true })}<span>Manta</span></div><div class="load"><i></i></div><p class="small">Opening your records</p>`
  );

const LINUX_ZOOM = 1280 / 1440;
const linux = (look, opt) =>
  art(
    1280,
    720,
    'linux',
    'Linux store screenshot',
    `<div class="shot on-linux" aria-hidden="true" inert style="zoom:${LINUX_ZOOM}">${appBody(look, opt, ['invoices'], () => sales.pages[0].draw())}</div>`
  );

const TOPICS = [
  [
    'list',
    'Every invoice and what is still owed, in one list.',
    ['invoices'],
    () => sales.pages[0].draw(),
  ],
  [
    'editor',
    'Build an invoice from your own clients and items.',
    ['edit-invoice', 'new-invoice', 'editor'],
    editorFallback,
  ],
  [
    'preview',
    'See the PDF before you send it.',
    ['preview'],
    () => fromSales('invoice-detail'),
  ],
];
const ZOOM = 0.78;
const store =
  (os, name) =>
  ([topic, caption, keys, fallback]) => ({
    key: `install-${os === 'mac' ? 'mas' : 'mss'}-${topic}`,
    label: `${name}, ${topic} (2880 x 1800)`,
    frame: [1440, 900],
    draw: (look, opt) =>
      art(
        1440,
        900,
        `store for-${os}`,
        `${name}: ${topic}`,
        `<p class="head">${caption}</p><div class="shot on-${os}" aria-hidden="true" inert style="zoom:${ZOOM}">${appBody(look, opt, keys, fallback)}</div>`
      ),
  });

const box = () =>
  art(
    1080,
    1080,
    'tile box',
    'Microsoft Store box art',
    `${plate('huge')}<p class="word">Manta</p><p class="tag">Estimates, invoices and payments. Your records stay on your computer.</p>`
  );
const poster = () =>
  art(
    720,
    1080,
    'tile poster',
    'Microsoft Store poster art',
    `${plate('huge')}<p class="word">Manta</p><p class="tag">Free invoicing for macOS, Windows and Linux.</p><ul><li>Estimates and invoices</li><li>Payments and credit notes</li><li>PDF, XRechnung and Factur-X</li></ul>`
  );

export default {
  key: 'install',
  order: 11,
  area: 'install',
  label: 'Installers and stores',
  dark: true,
  os: false,
  board: [['1440', 480]],
  pages: [
    {
      key: 'install-dmg',
      label: 'Mac disk image, 540 x 380 (and background@2x.png at 1080 x 760)',
      frame: [540, 380],
      board: [['540', 360]],
      draw: dmg,
    },
    {
      key: 'install-nsis-sidebar',
      label: 'Windows installer sidebar, 164 x 314',
      frame: [164, 314],
      board: [['164', 164]],
      draw: sidebar,
    },
    {
      key: 'install-nsis-header',
      label: 'Windows installer header, 150 x 57',
      frame: [150, 57],
      board: [['150', 150]],
      draw: header,
    },
    {
      key: 'install-splash',
      label: 'Splash, 480 x 300',
      frame: [480, 300],
      board: [['480', 360]],
      draw: splash,
    },
    {
      key: 'install-linux-shot',
      label:
        'Linux AppStream and Flathub screenshot, 1280 x 720 (light and dark)',
      frame: [1280, 720],
      board: [['1280', 600]],
      draw: linux,
    },
    ...TOPICS.map(store('mac', 'Mac App Store')),
    ...TOPICS.map(store('win', 'Microsoft Store')),
    {
      key: 'install-tile-box',
      label: 'Microsoft Store box art, 1080 x 1080',
      frame: [1080, 1080],
      board: [['1080', 300]],
      draw: box,
    },
    {
      key: 'install-tile-poster',
      label: 'Microsoft Store poster art, 720 x 1080',
      frame: [720, 1080],
      board: [['720', 200]],
      draw: poster,
    },
  ],
};
