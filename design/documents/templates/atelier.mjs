// Atelier: engraved stationery. One centre axis, a double hairline frame, the lines set as a formal menu.
import { isDoc, lineOf, logo, pageOf } from './common.mjs';

const TEXT = {
  en: { accepted: 'Accepted by' },
  de: { accepted: 'Angenommen von' },
};
const SHOW_BANK = /^(invoice|reminder|statement)$/;

const brand = (m, first) => {
  const s = m.seller;
  if (!first)
    return `<header class="at-run">${s.company} · ${m.title}${m.number ? ` ${m.number}` : ''}</header>`;
  const ids = [s.taxId, s.vatId].filter(Boolean).join(' · ');
  return `<header class="at-brand">${m.opt.showLogo ? `<span class="at-logo">${logo(m, true)}</span>` : ''}<h2>${s.company}</h2><p>${s.street} · ${s.zipCity}</p><p>${[s.email, s.phone].filter(Boolean).join(' · ')}</p><p>${ids}</p></header>`;
};

const title = m =>
  `<section class="at-title"><h1>${m.title}</h1>${m.number ? `<p class="at-no">${m.number}</p>` : ''}</section>`;

const client = m => {
  if (!m.opt.showRecipient) return '';
  const b = m.buyer;
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  const [street, ...rest] = b.address;
  return `<section class="at-to"><p class="at-lab">${m.t('preview:common:billedTo')}</p><h3>${b.company || b.person}</h3>${b.company ? lineOf(b.person) : ''}${lineOf(street)}${lineOf(rest.join(', '))}${refs.map(r => `<p class="at-ref">${r}</p>`).join('')}</section>`;
};

const dates = m => {
  const cells = m.meta.map(x =>
    x.text
      ? `<div class="at-wide"><dd>${x.text}</dd></div>`
      : `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`
  );
  if (m.kind === 'invoice' && m.termText)
    cells.push(`<div><dt>${m.M.terms}</dt><dd>${m.termText}</dd></div>`);
  return `<dl class="at-dates">${cells.join('')}</dl>`;
};

const prose = m =>
  m.letter
    ? `<section class="at-prose">${[m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(lineOf).join('')}</section>`
    : '';

const aging = m =>
  m.buckets
    ? `<dl class="at-aging">${m.buckets.map(b => `<div><dt>${b.label}</dt><dd>${b.value}</dd></div>`).join('')}</dl>`
    : '';

/** One entry of the menu: the name, a line of detail, and the amount. */
const entry = (m, r, i) => {
  const c = m.cols;
  const lab = k => c.find(x => x.k === k)?.label;
  let name, detail, amount;
  if (isDoc(m)) {
    name = r.name;
    detail = [r.desc, `${r.qty} × ${r.price}`].filter(Boolean).join(' · ');
    amount = r.net;
  } else if (m.kind === 'receipt') {
    name = r.cells[1];
    detail = `${lab('n')} ${r.cells[0]}`;
    amount = r.cells[2];
  } else {
    name = r.cells[0];
    detail = `${lab('issued')} ${r.cells[1]} · ${lab('due')} ${r.cells[2]} · ${lab('days')} ${r.cells[3]}`;
    amount = r.cells[4];
  }
  return `<li><p class="at-nm">${name}<span class="at-am">${amount}</span></p><p class="at-ds">${detail}</p></li>`;
};

const menu = (m, pg) => {
  const items = pg.rows.map((r, i) => entry(m, r, i)).join('');
  const carry = (label, v) =>
    `<li class="at-carry"><p class="at-nm at-cl"><span class="at-ds">${label}</span><span class="at-am">${v}</span></p></li>`;
  return `<ol class="at-menu">${pg.carryIn ? carry(m.M.brought, pg.carryIn) : ''}${items}${pg.carryOut ? carry(m.M.carried, pg.carryOut) : ''}</ol>`;
};

const sums = m => {
  const last = m.sums.at(-1).k;
  return `<dl class="at-sums">${m.sums
    .map(
      s =>
        `<div class="at-sum${s.k === last ? ' at-final' : ''}" data-k="${s.k}"><dt>${s.label}${s.note ? ` <small>(${s.note})</small>` : ''}</dt><dd>${s.neg ? '−' : ''}${s.value}</dd></div>`
    )
    .join('')}</dl>`;
};

const close = (m, pg) => {
  if (!pg.last) return '';
  const s = m.seller;
  const sign =
    m.kind === 'estimate'
      ? `<div class="at-sign"><p>${TEXT[m.lang].accepted}</p><div><span>${m.M.signature}</span><span>${m.M.signDate}</span></div></div>`
      : '';
  const bank =
    SHOW_BANK.test(m.kind) && s.ibanOnly
      ? `<p class="at-bank"><span>${m.M.bankDetails}</span> <span class="at-nb">IBAN ${s.ibanOnly}</span> · <span class="at-nb">BIC ${s.bicOnly}</span></p>`
      : '';
  return `${sums(m)}${m.note ? `<p class="at-note">${m.note}</p>` : ''}${sign}${bank}`;
};

export default {
  caps: { solo: 6, first: 11, mid: 16, last: 11 },
  capsLetter: { solo: 5, first: 8, mid: 13, last: 10 },
  sheet: (m, pg) => {
    const top = pg.first
      ? brand(m, true) + title(m) + client(m) + dates(m) + prose(m) + aging(m)
      : brand(m, false);
    const foot = `<footer class="at-foot">${pageOf(m, pg)}</footer>`;
    return `<div class="at-sheet"><i class="at-frame"></i><div class="at-body">${top}${menu(m, pg)}${close(m, pg)}</div>${foot}</div>`;
  },
};
