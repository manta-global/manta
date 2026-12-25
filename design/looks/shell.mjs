// The app window: title bar, navigation, page, and what lies on top. The DOM is the same in each look; the skins move it.
import { btn, icon, iconBtn, kbd, mark } from '../shared/kit.mjs';
import { KPI } from '../shared/data.mjs';

const SALES = [
  ['dashboard', 'Dashboard', 'LayoutDashboard'],
  ['invoices', 'Invoices', 'ReceiptText'],
  ['estimates', 'Estimates', 'ClipboardList'],
  ['recurring', 'Recurring', 'Repeat'],
];
const LIBRARY = [
  ['clients', 'Clients', 'Users'],
  ['items', 'Items', 'Package'],
];
const FOOT = [
  ['settings-profile', 'Settings', 'Settings'],
  ['shortcuts', 'Help', 'CircleHelp'],
];

const link =
  active =>
  ([key, label, glyph]) =>
    `<a class="nav-item" href="${key}.html"${key === active ? ' aria-current="page"' : ''} title="${label}">${icon(glyph)}<span>${label}</span>${key === 'invoices' && KPI.overdueCount ? `<b class="count" aria-label="${KPI.overdueCount} overdue">${KPI.overdueCount}</b>` : ''}</a>`;

/**
 * One page of the app.
 *   active   the key of the navigation item that is on
 *   title, sub, actions   the page header. `head: ''` removes it
 *   body, foot            the page, and a bar that stays at its bottom
 *   sheet, dialog, over   what lies on top: a panel at the side, a box in the middle, or free HTML (toast, selection bar)
 *   cls                   a class for the page, for example "editor"
 */
export const appPage = ({
  active,
  title,
  sub = '',
  actions = '',
  head,
  body,
  foot = '',
  sheet = '',
  dialog = '',
  over = '',
  cls = '',
}) => ({
  title,
  cls: 'app',
  body: `<div class="win ${cls}"${sheet ? ' data-sheet' : ''}${dialog ? ' data-dialog' : ''}>
<header class="titlebar"><span class="os-mac" aria-hidden="true"><i></i><i></i><i></i></span>${iconBtn('PanelLeft', 'Hide the sidebar', { cls: 'side-toggle' })}<a class="search" href="search.html">${icon('Search')}<span>Search or jump to…</span>${kbd('⌘K')}</a><span class="os-win" aria-hidden="true">${icon('Minus')}${icon('Square')}${icon('X')}</span></header>
<nav class="nav" aria-label="Main"><a class="nav-mark" href="dashboard.html" aria-label="Manta">${mark()}</a><a class="nav-new" href="new-invoice.html">${icon('Plus')}<span>New Invoice</span>${kbd('⌘N')}</a><div class="nav-list">${SALES.map(link(active)).join('')}</div><p class="nav-label">Library</p><div class="nav-list">${LIBRARY.map(link(active)).join('')}</div><div class="nav-list nav-foot">${FOOT.map(link(active)).join('')}</div></nav>
<main class="panel" id="main">${head ?? `<header class="page-head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${actions ? `<div class="actions">${actions}</div>` : ''}</header>`}<div class="page-body">${body}</div>${foot ? `<footer class="page-foot">${foot}</footer>` : ''}</main>
<nav class="tabbar" aria-label="Main, small screen">${[SALES[0], SALES[1]].map(link(active)).join('')}<a class="tab-new" href="new-invoice.html" aria-label="New Invoice">${icon('Plus')}</a>${[LIBRARY[0], ['more', 'More', 'Ellipsis']].map(link(active)).join('')}</nav>
${sheet ? `<div class="scrim">${sheet}</div>` : ''}${dialog ? `<div class="scrim middle">${dialog}</div>` : ''}${over}
</div>`,
});

/** A panel at the side. `close` is the page behind it. */
export const sheet = ({
  title,
  sub = '',
  badge = '',
  body,
  foot = '',
  close = 'dashboard',
  wide = false,
}) =>
  `<section class="sheet${wide ? ' wide' : ''}" role="dialog" aria-modal="true" aria-label="${title}"><header><div><h2>${title}${badge}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${iconBtn('X', 'Close', { href: close })}</header><div class="sheet-body">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</section>`;
/** A question in the middle of the window. */
export const dialog = ({
  title,
  text = '',
  body = '',
  actions = '',
  cls = '',
}) =>
  `<section class="dialog ${cls}" role="alertdialog" aria-modal="true" aria-label="${title}"><h2>${title}</h2>${text ? `<p>${text}</p>` : ''}${body}${actions ? `<footer>${actions}</footer>` : ''}</section>`;
export const toast = (text, action = '') =>
  `<div class="toast" role="status">${icon('CircleCheck')}<span>${text}</span>${action ? btn(action, { kind: 'outline', cls: 'small' }) : ''}${iconBtn('X', 'Close message', { cls: 'small' })}</div>`;
/** Search and filters above a list. */
export const filters = (placeholder, names, extra = '') =>
  `<div class="filters"><label class="filter-search">${icon('Search')}<input type="search" placeholder="${placeholder}" aria-label="${placeholder}"></label>${names.map(n => `<button type="button" class="btn filter">${icon('ListFilter')}<span>${n}</span></button>`).join('')}${extra}</div>`;
