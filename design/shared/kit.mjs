// The parts that every page is made of. Each function returns HTML. The classes are in looks/css/app.css.
import fs from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as lucide from 'lucide-react';
import { TEMPLATE_GROUPS } from '../../preview/designs/catalog.mjs';

const EN = JSON.parse(
  fs.readFileSync(new URL('../../i18n/en/preview.json', import.meta.url))
);

const drawn = new Map();
/** A Lucide icon by its component name, the same set as the product: icon('ReceiptText'). */
export const icon = name => {
  if (!lucide[name]) throw new Error(`No Lucide icon "${name}"`);
  if (!drawn.has(name))
    drawn.set(
      name,
      renderToStaticMarkup(createElement(lucide[name], { size: 16 }))
    );
  return drawn.get(name);
};

const MARK =
  'M123.355556 196.151639c.9605-8.473102 4.468408-50.827172 6.325925-56.816337 3.200616-10.319694 7.732826-16.95206 13.596631-19.897097 17.913893-8.097367 19.923841-1.148693 47.690375-17.343426 12.091877-8.54722 13.435419-18.8938551 14.331114-37.3378568.895695-11.6961961 10.300488-35.5384422 23.288061-35.5384422 3.635756 0 6.717709 0 11.196183 2.2492685 6.717709 4.498537 4.030625-3.5988296 1.343541-6.2979518-9.404793-8.5472202-16.122503-10.7964887-27.318686-11.6961961-20.600977-1.7994148-36.72348 7.6475128-46.576121 5.3982444-9.852641-2.2492685-2.687084-17.92846067-10.748336-18.82816807-8.061251-.8997074-5.857303 12.36177337-12.987572 15.67919217C140.228985 17.2431884 132.748336 18.871845 122 18.871845c-10.748336 0-18.228985-1.6286566-21.496671-3.1489759C93.3730604 12.4054503 95.5770083-.85603047 87.5157565.04367693c-8.0612517.8997074-.8956946 16.57889957-10.7483356 18.82816807-9.852641 2.2492684-25.9751444-7.1976592-46.576121-5.3982444-11.1961829.8997074-17.9138927 3.1489759-27.31868637 11.6961961-2.6870839 2.6991222-5.3741678 10.7964888 1.34354195 6.2979518C8.69462866 29.21848 11.7765817 29.21848 15.4123384 29.21848c12.9875722 0 22.3923659 23.8422461 23.2880605 35.5384422.8956947 18.4440017 2.2392366 28.7906368 14.3311142 37.3378568 27.7665337 16.194733 30.203022 9.246059 48.1169149 17.343426 5.997497 3.012183 10.601988 9.881751 13.813472 20.608704 1.757626 5.870796 4.61392 48.019934 5.537049 56.201541.067273 2.351291 2.778385 2.351291 2.856607-.096811z';
let marks = 0;
/** The manta. `flat` takes the text colour; otherwise it has the violet of static/imgs/default_logo.svg. */
export const mark = ({ flat = false, cls = '' } = {}) => {
  const id = `mark${++marks % 1000}`;
  return `<svg class="mark ${cls}" viewBox="0 0 244 198" aria-hidden="true">${flat ? '' : `<defs><linearGradient id="${id}" x1="1" y1="1" x2="0" y2="0"><stop stop-color="var(--mark-1, #3023ae)"/><stop offset="1" stop-color="var(--mark-2, #c86dd7)"/></linearGradient></defs>`}<path fill="${flat ? 'currentColor' : `url(#${id})`}" d="${MARK}"/></svg>`;
};
export const lockup = ({ flat, cls = '' } = {}) =>
  `<span class="lockup ${cls}">${mark({ flat })}<span class="word">Manta</span></span>`;

/* ---------- Controls ---------- */
export const kbd = key => `<kbd>${key}</kbd>`;
/** kind: primary, outline (default), ghost, danger, link. An `href` is the key of a page in the same look. */
export const btn = (
  label,
  { kind = 'outline', icon: glyph, end, href, cls = '', off = false } = {}
) => {
  const inner = `${glyph ? icon(glyph) : ''}<span>${label}</span>${end ? icon(end) : ''}`;
  return href
    ? `<a class="btn ${kind} ${cls}" href="${href}.html">${inner}</a>`
    : `<button type="button" class="btn ${kind} ${cls}"${off ? ' disabled' : ''}>${inner}</button>`;
};
export const iconBtn = (glyph, label, { cls = '', href } = {}) =>
  href
    ? `<a class="btn ghost square ${cls}" href="${href}.html" aria-label="${label}">${icon(glyph)}</a>`
    : `<button type="button" class="btn ghost square ${cls}" aria-label="${label}">${icon(glyph)}</button>`;

const STATUS = {
  draft: ['Draft', 'draft', 'PencilLine'],
  pending: ['Pending', 'pending', 'Clock'],
  partial: ['Partially Paid', 'partial', 'ChartPie'],
  overdue: ['Overdue', 'overdue', 'CircleAlert'],
  paid: ['Paid', 'paid', 'CircleCheck'],
  refunded: ['Refunded', 'refunded', 'Undo2'],
  cancelled: ['Cancelled', 'cancelled', 'Ban'],
  sent: ['Sent', 'pending', 'Send'],
  accepted: ['Accepted', 'paid', 'CircleCheck'],
  declined: ['Declined', 'cancelled', 'CircleX'],
  expired: ['Expired', 'overdue', 'CalendarX'],
  converted: ['Converted', 'refunded', 'ArrowRightLeft'],
  issued: ['Issued', 'pending', 'CircleCheck'],
  void: ['Void', 'cancelled', 'Ban'],
  paused: ['Paused', 'cancelled', 'Pause'],
};
/** The status of a document, with the colour group of the product (StatusBadge.jsx). A label replaces the text. */
export const badge = (status, label) => {
  const [text, tone, glyph] = STATUS[status];
  return `<span class="badge" data-tone="${tone}">${icon(glyph)}${label ?? text}</span>`;
};

let ids = 0;
/** One form field: a label, a control and a hint. `type`: text, select, date, area, or `html` for an own control. */
export const field = (
  label,
  value = '',
  {
    type = 'text',
    hint = '',
    suffix = '',
    placeholder = '',
    cls = '',
    html = '',
    error = '',
    focus = false,
  } = {}
) => {
  const id = `f${++ids % 10000}`;
  const attrs = `id="${id}"${hint || error ? ` aria-describedby="${id}h"` : ''}${error ? ' aria-invalid="true"' : ''}${focus ? ' data-focus' : ''}`;
  const control =
    html ||
    {
      text: `<input ${attrs} value="${value}" placeholder="${placeholder}">`,
      area: `<textarea ${attrs} rows="3" placeholder="${placeholder}">${value}</textarea>`,
      select: `<button type="button" ${attrs} class="control">${value}${icon('ChevronDown')}</button>`,
      date: `<button type="button" ${attrs} class="btn outline date">${icon('Calendar')}<span>${value}</span></button>`,
    }[type];
  return `<div class="field ${cls}">${label ? `<label${html ? '' : ` for="${id}"`}>${label}</label>` : ''}${suffix ? `<div class="with-suffix">${control}<span>${suffix}</span></div>` : control}${error ? `<p class="error" id="${id}h">${error}</p>` : hint ? `<p class="hint" id="${id}h">${hint}</p>` : ''}</div>`;
};
export const toggle = (label, on = false, hint = '') =>
  `<div class="toggle-row"><div><b>${label}</b>${hint ? `<p class="hint">${hint}</p>` : ''}</div><button type="button" class="switch" role="switch" aria-checked="${on}" aria-label="${label}"></button></div>`;
/** One choice out of a few: segment(['Minimal', 'Business'], 'Minimal'). An option can be [label, icon, page]. */
export const segment = (options, on, label = 'Choice') =>
  `<div class="segment" role="group" aria-label="${label}">${options
    .map(o => {
      const [text, glyph, href] = [].concat(o);
      const at = text === on;
      const inner = `${glyph ? icon(glyph) : ''}${text}`;
      return href
        ? `<a href="${href}.html"${at ? ' aria-current="page"' : ''}>${inner}</a>`
        : `<button type="button" aria-pressed="${at}">${inner}</button>`;
    })
    .join('')}</div>`;
export const slider = (label, value, percent) =>
  `<div class="field slider"><div class="slider-top"><span>${label}</span><span class="num">${value}</span></div><div class="track" style="--at:${percent}%"><i></i></div></div>`;
export const check = (on, label) =>
  `<span class="check" role="checkbox" aria-checked="${on}" aria-label="${label}" tabindex="0">${on ? icon('Check') : ''}</span>`;

/* ---------- Blocks ---------- */
export const card = (title, body, { sub = '', cls = '', action = '' } = {}) =>
  `<section class="card ${cls}">${title ? `<header><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${action}</header>` : ''}${body}</section>`;
/** Label and value pairs: rows([['Client', 'Ada Okafor']]). */
export const rows = pairs =>
  `<dl class="rows">${pairs.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>`;
export const empty = (glyph, title, text, action = '') =>
  `<div class="empty"><span class="empty-icon">${icon(glyph)}</span><h2>${title}</h2><p>${text}</p>${action}</div>`;
/**
 * A list. A column: { label, cls, on }. `cls` places the cell:
 *   end (numbers), wide (takes the free space), low (hides below 1100 px), tiny (check boxes and menus).
 * `on` puts the cell on a phone, where each row becomes a card: 'a' (title), 'b' (under it), 'c' (top right), 'd' (under that).
 * A column without `on` hides on a phone. A row is a list of cells, or { cells, href, on } (on = selected).
 */
export const table = (columns, list, { label = 'List', cls = '' } = {}) => {
  const attrs = c =>
    `class="${c.cls ?? ''}"${c.on ? ` data-on="${c.on}"` : ''}`;
  const head = columns
    .map(
      c =>
        `<th scope="col" ${attrs(c)}>${c.sort === false || !c.label ? (c.label ?? '') : `<span class="sort">${c.label}${icon('ArrowUpDown')}</span>`}</th>`
    )
    .join('');
  const body = list
    .map(r => {
      const row = Array.isArray(r) ? { cells: r } : r;
      return `<tr${row.on ? ' aria-selected="true"' : ''}${row.href ? ` data-href="${row.href}.html"` : ''}${row.shown ? ' data-shown' : ''}>${columns.map((c, i) => `<td ${attrs(c)}>${row.cells[i] ?? ''}</td>`).join('')}</tr>`;
    })
    .join('');
  return `<div class="table ${cls}"><table aria-label="${label}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
};
/** A menu that is open: menu([['Preview', 'Eye'], '-', ['Delete', 'Trash2', 'danger']]). */
export const menu = (entries, { label = 'Actions', cls = '' } = {}) =>
  `<div class="menu ${cls}" role="menu" aria-label="${label}">${entries.map(e => (e === '-' ? '<hr>' : `<button type="button" role="menuitem" class="${e[2] ?? ''}">${e[1] ? icon(e[1]) : ''}<span>${e[0]}</span>${e[3] ? kbd(e[3]) : ''}</button>`)).join('')}</div>`;

/** The template control and the list that it opens. The pictures are those of the app. */
const picture = id =>
  `<img src="/static/imgs/templates/${id}.webp" alt="" width="210" height="297">`;
export const templateButton = ({ id, name }) =>
  `<button type="button" class="tpl-btn" aria-label="Template: ${name}">${picture(id)}${name}${icon('ChevronRight')}</button>`;
export const templateList = on =>
  TEMPLATE_GROUPS.map(
    g =>
      `<section class="tpl-group"><h3>${EN.templates.groups[g.key]}</h3><div>${g.templates.map(t => `<button type="button" aria-pressed="${t.id === on}">${picture(t.id)}${t.name}</button>`).join('')}</div></section>`
  ).join('');
