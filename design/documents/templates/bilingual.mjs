// Bilingual: every label in two languages. The labels of the document's language stand at the left, the values in the middle,
// the same labels in the other language (teal, italic) at the right. Amounts and dates appear once, in the format of the document.
// The second language comes from a second model of the same document; only its labels are used, never its values.
import { model } from '../model.mjs';
import { isDoc } from './common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const TEXT = {
  en: { to: 'Billed to' },
  de: { to: 'Rechnung an' },
};
const NB = '\u00a0';
const S = (m, k) => m.sums.find(s => s.k === k);
/** The value of a "label: value" text of the model. */
const valueOf = (text, label) => text.replace(label, '').replace(/^[:\s]+/, '');

const row = (l1, value, l2, cls = '') =>
  `<div class="bl-row ${cls}"><p class="bl-l">${l1}</p><div class="bl-v">${value}</div><p class="bl-r">${l2 === l1 ? '' : l2}</p></div>`;

export default {
  caps: { solo: 6, first: 9, mid: 17, last: 14 },
  capsLetter: { solo: 5, first: 7, mid: 16, last: 12 },
  sheet: (m, pg) => {
    const o = model(m.doc, { lang: m.lang === 'de' ? 'en' : 'de' });
    const T = TEXT[m.lang],
      T2 = TEXT[o.lang];
    const s = m.seller,
      b = m.buyer;
    const d = m.doc;
    const first = pg.i === 0;
    const pageText = `${m.fill(m.M.page, { n: pg.i + 1, of: pg.of })}<i lang="${o.lang}">${o.fill(o.M.page, { n: pg.i + 1, of: pg.of })}</i>`;

    /* ----- the amount and the date: the first thing to read ----- */
    const total = S(m, 'total'),
      total2 = S(o, 'total'),
      paid = S(m, 'paid'),
      balance = S(m, 'balance');
    const showBank = !/^(estimate|receipt|creditNote)$/.test(m.kind);
    const ref = m.number || m.invoice?.number;
    const settled = m.kind === 'invoice' && paid && d.balance === 0;
    let key;
    if (m.kind === 'invoice' && !settled)
      key = [
        [m.M.amountDue, (balance ?? total).value, o.M.amountDue],
        [m.M.payBy, m.date(d.due), o.M.payBy],
      ];
    else if (settled)
      key = [
        [total.label, total.value, total2.label],
        [m.M.paid, m.date(d.payments.at(-1).date), o.M.paid],
      ];
    else if (m.kind === 'estimate')
      key = [
        [m.M.estimateTotal, total.value, o.M.estimateTotal],
        [m.M.validFor, m.date(d.due), o.M.validFor],
      ];
    else if (m.kind === 'creditNote')
      key = [
        [total.label, total.value, total2.label],
        [m.M.forInvoice, d.credits, o.M.forInvoice],
      ];
    else if (m.kind === 'reminder')
      key = [
        [m.M.openAmount, total.value, o.M.openAmount],
        [m.M.payBy, m.payBy, o.M.payBy],
      ];
    else if (m.kind === 'statement')
      key = [
        [total.label, total.value, total2.label],
        [m.M.asOf, m.date(d.issued), o.M.asOf],
      ];
    else
      key = [
        [m.M.received, total.value, o.M.received],
        [m.M.date, m.date(m.payment.date), o.M.date],
      ];
    const pay = showBank
      ? row(
          m.M.payTo,
          `<b class="bl-iban">${s.ibanOnly.replace(/ /g, NB)}</b><br>${s.bicOnly}${ref ? `${NB}·${NB}${m.M.reference}${NB}${ref}` : ''}`,
          o.M.payTo,
          'bl-pay'
        )
      : '';
    const keyHtml = `<section class="bl-key">${row(...key[0], 'bl-amount')}${row(...key[1], 'bl-date')}${pay}</section>`;

    /* ----- the parties and the dates ----- */
    const taxL = m.t('preview:tax:taxId'),
      vatL = m.t('preview:tax:vatId');
    const addr = p => p.address.join(', ');
    const sellerLines = [
      `<b>${s.company}</b>${s.person ? ` · ${s.person}` : ''}`,
      addr(s),
      [s.email, s.phone].filter(Boolean).join(' · '),
    ];
    const clientLines = [
      `<b>${b.company || b.person}</b>${b.company && b.person ? ` · ${b.person}` : ''}`,
      addr(b),
      b.email,
    ];
    const lines = a =>
      a
        .filter(Boolean)
        .map(x => `<p>${x}</p>`)
        .join('');
    const refs = [];
    if (m.opt.showBuyerReference && b.buyerRef)
      refs.push(
        row(
          m.t('preview:einvoice:buyerReference'),
          b.buyerRefValue,
          o.t('preview:einvoice:buyerReference')
        )
      );
    if (b.vatId)
      refs.push(
        row(
          m.t('preview:tax:recipientTaxId'),
          b.vatIdValue,
          o.t('preview:tax:recipientTaxId')
        )
      );
    const metaRows = m.meta
      .filter(
        x => !x.text && x.label !== key[1][0] && !(x.k === 'due' && !settled)
      )
      .map(x =>
        row(x.label, x.value, o.meta.find(y => y.k === x.k)?.label ?? '')
      );
    const i = m.meta.findIndex(x => x.text);
    if (i >= 0) metaRows.push(row('', m.meta[i].text, o.meta[i].text));
    if (m.kind === 'invoice')
      metaRows.push(row(m.M.terms, m.termText, o.M.terms));
    const parties = `<section class="bl-block">${row(m.M.from, lines(sellerLines), o.M.from)}${s.taxId ? row(taxL, valueOf(s.taxId, taxL), o.t('preview:tax:taxId')) : ''}${s.vatId ? row(vatL, valueOf(s.vatId, vatL), o.t('preview:tax:vatId')) : ''}</section>${m.opt.showRecipient ? `<section class="bl-block">${row(T.to, lines(clientLines), T2.to)}${refs.join('')}</section>` : ''}<section class="bl-block">${metaRows.join('')}</section>`;

    /* ----- the lines ----- */
    const idx = (isDoc(m) ? KEYS : m.cols.map(c => c.k))
      .map(k => m.cols.findIndex(c => c.k === k))
      .filter(i => i >= 0);
    const cls = i => `${m.cols[i].num ? 'num ' : ''}k-${m.cols[i].k}`;
    const head = idx
      .map(
        i =>
          `<th scope="col" class="${cls(i)}">${m.cols[i].label}<i lang="${o.lang}">${o.cols[i].label === m.cols[i].label ? '' : o.cols[i].label}</i></th>`
      )
      .join('');
    const body = pg.rows.map(
      r =>
        `<tr>${idx.map(i => `<td class="${cls(i)}">${r.cells[i]}</td>`).join('')}</tr>`
    );
    const carry = (l1, l2, v) =>
      `<tr class="carry"><td colspan="${idx.length - 1}">${l1}${l1 === l2 ? '' : `<i lang="${o.lang}">${l2}</i>`}</td><td class="num">${v}</td></tr>`;
    if (pg.carryIn) body.unshift(carry(m.M.brought, o.M.brought, pg.carryIn));
    if (pg.carryOut) body.push(carry(m.M.carried, o.M.carried, pg.carryOut));
    const table = `<table class="bl-tbl"><thead><tr>${head}</tr></thead><tbody>${body.join('')}</tbody></table>`;

    /* ----- sums, note, signature ----- */
    let end = '';
    if (pg.last) {
      const rows = m.sums
        .map((x, i) =>
          row(
            `${x.label}${x.note ? `<small>${x.note}</small>` : ''}`,
            `${x.neg ? '−' : ''}${x.value}`,
            o.sums[i].label,
            `bl-sum`
          ).replace(
            'class="bl-row bl-sum"',
            `class="bl-row bl-sum" data-k="${x.k}"`
          )
        )
        .join('');
      const note = m.note
        ? row(m.M.message, `<p>${m.note}</p>`, o.M.message)
        : '';
      const sign =
        m.kind === 'estimate'
          ? row(
              m.M.accepted,
              '<i class="bl-line"></i>',
              o.M.accepted,
              'bl-sign'
            ) +
            row(
              m.M.signDate,
              '<i class="bl-line"></i>',
              o.M.signDate,
              'bl-sign'
            )
          : '';
      end = `<section class="bl-block bl-end">${rows}${note}${sign}</section>`;
    }
    const letter = m.letter
      ? `<div class="bl-letter">${[
          m.letter.subject && `<b>${m.letter.subject}</b>`,
          m.letter.hello,
          ...m.letter.paragraphs,
          m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`,
        ]
          .filter(Boolean)
          .map(x => `<p>${x}</p>`)
          .join('')}</div>`
      : '';
    const aging = m.buckets
      ? `<dl class="bl-aging">${m.buckets.map((x, i) => `<div><dt>${x.label}<i lang="${o.lang}">${o.buckets[i].label}</i></dt><dd>${x.value}</dd></div>`).join('')}</dl>`
      : '';

    const logo = m.opt.showLogo
      ? `<span class="bl-logo">${m.opt.logo ?? m.mark(true)}</span>`
      : '';
    const top = first
      ? `<header class="bl-top"><h1>${m.title}</h1><p class="bl-no">${logo}${m.number}</p><h1 class="bl-r" lang="${o.lang}">${o.title}</h1></header>${keyHtml}${parties}`
      : `<header class="bl-top bl-run"><h1>${m.title}</h1><p class="bl-no">${m.number}</p><h1 class="bl-r" lang="${o.lang}">${o.title}</h1></header>`;
    return `<div class="bl-sheet">${top}<div class="bl-main">${first ? letter + aging : ''}${table}${end}</div><footer class="bl-foot"><span>${s.company}</span><span>${pageText}</span></footer></div>`;
  },
};
