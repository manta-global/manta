// Letter: a quiet business letter. The address sits in the window of a DIN 5008 (form B) envelope. Black on white, no colour.
// Positions are in mm from the top left of the sheet: address field 45 mm from the top and 20 mm from the left (85 x 45 mm),
// information block at 125 mm, subject at 98.5 mm, fold marks at 105 and 210 mm, hole mark at 148.5 mm.
import { grid, hasBank, isDoc, lineOf, pageOf, settled } from './common.mjs';

const KEYS = ['n', 'item', 'qty', 'price', 'net'];
const TEXT = {
  en: {
    hello: n => `Dear ${n},`,
    bye: 'Kind regards,',
    invoice: m =>
      `Thank you for your order. Our invoice for the work follows. Please pay by ${m.date(m.doc.due)} (${m.termText}), with the invoice number as the payment reference.`,
    paid: m =>
      `Thank you for your order. Our invoice for the work follows. The payment term was ${m.termText}. We received your payment on ${m.date(m.doc.payments.at(-1).date)}, so nothing is left to pay.`,
    estimate: m =>
      `Thank you for your request. Our estimate follows. It is valid until ${m.date(m.doc.due)}. To accept it, sign below and send it back.`,
    creditNote: m =>
      `We have credited the items below. The credit note belongs to invoice ${m.doc.credits} of ${m.creditedOn}.`,
    receipt: m =>
      `We confirm that we received ${m.money(m.payment.amount)} on ${m.date(m.payment.date)} for invoice ${m.invoice.number}.`,
    accepted: 'Accepted. Place, date and signature',
  },
  de: {
    hello: n => `Guten Tag ${n},`,
    bye: 'Mit freundlichen Grüßen',
    invoice: m =>
      `vielen Dank für Ihren Auftrag. Unsere Rechnung für die Arbeiten folgt. Bitte zahlen Sie bis zum ${m.date(m.doc.due)} (${m.termText}) und geben Sie die Rechnungsnummer als Verwendungszweck an.`,
    paid: m =>
      `vielen Dank für Ihren Auftrag. Unsere Rechnung für die Arbeiten folgt. Das Zahlungsziel war ${m.termText}. Ihre Zahlung ist am ${m.date(m.doc.payments.at(-1).date)} eingegangen, es ist nichts mehr offen.`,
    estimate: m =>
      `vielen Dank für Ihre Anfrage. Unser Angebot folgt. Es gilt bis zum ${m.date(m.doc.due)}. Zur Annahme unterschreiben Sie bitte unten und senden es zurück.`,
    creditNote: m =>
      `wir haben die folgenden Positionen gutgeschrieben. Die Gutschrift gehört zur Rechnung ${m.doc.credits} vom ${m.creditedOn}.`,
    receipt: m =>
      `wir bestätigen den Eingang von ${m.money(m.payment.amount)} am ${m.date(m.payment.date)} zur Rechnung ${m.invoice.number}.`,
    accepted: 'Angenommen. Ort, Datum und Unterschrift',
  },
};

const info = (m, pg) => {
  const b = m.buyer,
    s = m.seller;
  const pairs = [
    ...(isDoc(m) ? [[m.title, m.number]] : []),
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
  ];
  if (b.vatIdValue)
    pairs.push([m.t('preview:tax:recipientTaxId'), b.vatIdValue]);
  if (m.opt.showBuyerReference && b.buyerRefValue)
    pairs.push([m.t('preview:einvoice:buyerReference'), b.buyerRefValue]);
  return `<dl class="l-info">${pairs
    .filter(p => p[1])
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
    .join(
      ''
    )}<div class="l-contact"><dt>${m.M.contact}</dt><dd>${s.person}<br>${s.phone}<br>${s.email}</dd></div></dl>`;
};

const address = m => {
  const b = m.buyer,
    s = m.seller;
  return `<div class="l-addr"><p class="l-ret">${s.company} · ${s.street} · ${s.zipCity}</p><address>${b.company ? `<b>${b.company}</b>` : ''}${b.company && b.person ? `<br>${b.person}` : b.person ? `<b>${b.person}</b>` : ''}${b.address.map(x => `<br>${x}`).join('')}</address></div>`;
};

const intro = m => {
  const T = TEXT[m.lang];
  if (m.letter)
    return [m.letter.hello, ...m.letter.paragraphs]
      .filter(Boolean)
      .map(lineOf)
      .join('');
  const name = m.buyer.person;
  const body = {
    invoice: settled(m) ? T.paid : T.invoice,
    estimate: T.estimate,
    creditNote: T.creditNote,
    receipt: T.receipt,
  }[m.kind](m);
  const text =
    m.lang === 'de' && m.kind !== 'receipt'
      ? body[0].toUpperCase() + body.slice(1)
      : body;
  return `<p>${T.hello(name)}</p><p>${m.lang === 'de' && m.kind === 'receipt' ? text[0].toUpperCase() + text.slice(1) : text}</p>`;
};

const sums = (m, pg) => {
  if (!pg.last) return '';
  const rows = m.sums
    .map(
      x =>
        `<tr data-k="${x.k}"><th scope="row">${x.label}${x.note ? `<small>${x.note}</small>` : ''}</th><td>${x.neg ? '−' : ''}${x.value}</td></tr>`
    )
    .join('');
  return `<table class="l-sums"><tbody>${rows}</tbody></table>`;
};

const close = (m, pg) => {
  if (!pg.last) return '';
  const T = TEXT[m.lang];
  const bye = m.letter ? m.letter.bye : T.bye;
  const who = m.seller.person;
  const note = m.note ? `<p class="l-note">${m.note}</p>` : '';
  const sign =
    m.kind === 'estimate'
      ? `<div class="l-sign"><span>${T.accepted}</span></div>`
      : '';
  return `${note}<p class="l-bye">${bye}</p><p class="l-who">${who}</p>${sign}`;
};

const footer = m => {
  const s = m.seller;
  return `<footer class="l-foot"><div><b>${s.company}</b><br>${s.street}<br>${s.zipCity}<br>${s.website}</div><div>${hasBank(m) ? `${m.M.bankDetails}<br>IBAN ${s.ibanOnly}<br>BIC ${s.bicOnly}` : ''}</div><div>${s.taxId ?? ''}<br>${s.vatId ?? ''}<br>${s.email}<br>${s.phone}</div></footer>`;
};

export default {
  caps: { solo: 6, first: 9, mid: 18, last: 13 },
  capsLetter: { solo: 4, first: 8, mid: 17, last: 12 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'l-tbl',
    });
    const first = pg.i === 0;
    const s = m.seller;
    const head = first
      ? `<header class="l-head"><span class="l-logo">${m.opt.logo ?? m.mark(true)}</span><b>${s.company}</b></header>${address(m)}${info(m, pg)}<h1 class="l-subject">${m.letter?.subject || `${m.title} ${m.number}`}</h1>`
      : `<header class="l-run">${m.title} ${m.number} · ${pageOf(m, pg)}</header>`;
    const aging =
      first && m.buckets
        ? `<table class="l-aging"><thead><tr>${m.buckets.map(b => `<th scope="col">${b.label}</th>`).join('')}</tr></thead><tbody><tr>${m.buckets.map(b => `<td>${b.value}</td>`).join('')}</tr></tbody></table>`
        : '';
    return `<div class="l-sheet"><i class="l-fold" style="top:105mm"></i><i class="l-fold l-hole" style="top:148.5mm"></i><i class="l-fold" style="top:210mm"></i>${head}<div class="l-body${first ? '' : ' l-cont'}">${first ? intro(m) : ''}${aging}${html}${sums(m, pg)}${close(m, pg)}</div>${first ? `<p class="l-page">${pageOf(m, pg)}</p>` : ''}${footer(m)}</div>`;
  },
};
