// Sentence: the invoice as one large sentence in the top half. The names, the amount and the date are marked with a yellow line.
// The sentence is written for each kind of document and each language; its type size follows its length so that it stays in the top half.
import { grid, isDoc, pageOf, settled } from './common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const NB = '\u00a0';
const p = v => (v ? `<p>${v}</p>` : '');
const TEXT = {
  en: {
    from: 'From',
    to: 'To',
    dates: 'Dates',
    pay: 'How to pay',
    others: n => `${n} other item${n === 1 ? '' : 's'}`,
    invoices: n => `${n} open invoice${n === 1 ? '' : 's'}`,
  },
  de: {
    from: 'Von',
    to: 'An',
    dates: 'Daten',
    pay: 'So zahlen Sie',
    others: n => `${n} weitere Position${n === 1 ? '' : 'en'}`,
    invoices: n => `${n} offenen Rechnung${n === 1 ? '' : 'en'}`,
  },
};
const mk = v => `<mark>${v}</mark>`;
const plain = h => h.replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, 'x');

/** The goods in words: the first line and the number of the others. */
const what = m => {
  const T = TEXT[m.lang];
  const lines = (m.invoice ?? m.doc).lines ?? [];
  if (!lines.length) return '';
  const name = m.esc(lines[0].name);
  const first =
    m.lang === 'en' && /^[A-Z][a-z]/.test(name)
      ? name[0].toLowerCase() + name.slice(1)
      : name;
  const n = lines.length - 1;
  return n > 0
    ? `${first} ${m.lang === 'en' ? 'and' : 'und'} ${T.others(n)}`
    : first;
};

/** The sentence of this document, with the key facts marked. */
const sentenceOf = m => {
  const T = TEXT[m.lang];
  const S = mk(m.seller.company);
  const B = mk(m.buyer.company || m.buyer.person);
  const d = m.doc;
  const sum = k => m.sums.find(s => s.k === k)?.value;
  const w = what(m);
  const en = m.lang === 'en';
  const mc = {
    invoice: () => {
      const paid = d.payments?.length;
      if (paid && d.balance === 0) {
        const on = mk(m.date(d.payments.at(-1).date));
        return en
          ? `${B} paid ${S} ${mk(sum('total'))} for ${w} on ${on}. The invoice is paid in full.`
          : `${B} hat ${S} am ${on} ${mk(sum('total'))} für ${w} bezahlt. Die Rechnung ist beglichen.`;
      }
      if (paid)
        return en
          ? `${S} asks ${B} to pay the remaining ${mk(sum('balance'))} for ${w} by ${mk(m.date(d.due))}. ${sum('paid')} of ${sum('total')} is already paid.`
          : `${S} bittet ${B}, den Restbetrag von ${mk(sum('balance'))} für ${w} bis zum ${mk(m.date(d.due))} zu überweisen. ${sum('paid')} von ${sum('total')} sind bereits bezahlt.`;
      return en
        ? `${S} asks ${B} to pay ${mk(sum('total'))} for ${w} by ${mk(m.date(d.due))}.`
        : `${S} bittet ${B}, ${mk(sum('total'))} für ${w} bis zum ${mk(m.date(d.due))} zu überweisen.`;
    },
    estimate: () =>
      en
        ? `${S} offers ${B} ${w} for ${mk(sum('total'))}, valid until ${mk(m.date(d.due))}.`
        : `${S} bietet ${B} ${w} für ${mk(sum('total'))} an, gültig bis ${mk(m.date(d.due))}.`,
    creditNote: () =>
      en
        ? `${S} credits ${B} with ${mk(sum('total'))} for ${w}, against invoice ${d.credits}.`
        : `${S} schreibt ${B} ${mk(sum('total'))} für ${w} gut, zur Rechnung ${d.credits}.`,
    reminder: () =>
      en
        ? `${S} reminds ${B} that ${mk(sum('total'))} on invoice ${m.invoice.number} was due on ${m.date(m.invoice.due)} and asks for payment by ${mk(m.payBy)}.`
        : `${S} erinnert ${B} an ${mk(sum('total'))} aus Rechnung ${m.invoice.number}, fällig am ${m.date(m.invoice.due)}, und bittet um Zahlung bis zum ${mk(m.payBy)}.`,
    statement: () =>
      en
        ? `As of ${mk(m.date(d.issued))}, ${B} owes ${S} ${mk(sum('total'))} on ${T.invoices(m.items.length)}.`
        : `Zum ${mk(m.date(d.issued))} schuldet ${B} ${S} ${mk(sum('total'))} aus ${T.invoices(m.items.length)}.`,
    receipt: () =>
      en
        ? `${S} confirms that ${B} paid ${mk(sum('total'))} for invoice ${m.invoice.number} on ${mk(m.date(m.payment.date))}.`
        : `${S} bestätigt, dass ${B} am ${mk(m.date(m.payment.date))} ${mk(sum('total'))} für Rechnung ${m.invoice.number} bezahlt hat.`,
  };
  return mc[m.kind]();
};

/** Type size in px: the sentence fills the top half and no more. */
const sizeOf = (html, m) => {
  const room = m.opt.size === 'letter' ? 400 : 440;
  const chars = plain(html).length;
  return Math.max(
    27,
    Math.min(64, Math.floor(Math.sqrt((room * 690) / (0.86 * chars))))
  );
};

const facts = m => {
  const T = TEXT[m.lang];
  const s = m.seller,
    b = m.buyer;
  const dl = [
    ...(m.number && isDoc(m) ? [[m.title, m.number]] : []),
    ...m.meta.filter(x => !x.text).map(x => [x.label, x.value]),
    ...(m.kind === 'invoice' && m.termText ? [[m.M.terms, m.termText]] : []),
  ];
  const texts = m.meta
    .filter(x => x.text)
    .map(x => p(x.text))
    .join('');
  const refs = [m.opt.showBuyerReference && b.buyerRef, b.vatId].filter(
    Boolean
  );
  const from = `<section><h2>${T.from}</h2><p><b>${s.company}</b></p>${s.address.map(p).join('')}${p(s.taxId)}${p(s.vatId)}</section>`;
  const to = m.opt.showRecipient
    ? `<section><h2>${T.to}</h2><p><b>${b.company || b.person}</b></p>${b.company ? p(b.person) : ''}${b.address.map(p).join('')}${refs.map(p).join('')}</section>`
    : '';
  const dates = `<section><h2>${T.dates}</h2><dl>${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${texts}</section>`;
  return `<div class="z-facts">${from}${to}${dates}</div>`;
};

const letter = m =>
  m.letter
    ? `<div class="z-letter">${[m.letter.subject && `<b>${m.letter.subject}</b>`, m.letter.hello, ...m.letter.paragraphs, m.letter.bye && `${m.letter.bye}<br>${m.letter.who}`].filter(Boolean).map(p).join('')}</div>`
    : '';

const aging = m =>
  m.buckets
    ? `<dl class="z-aging">${m.buckets.map(x => `<div><dt>${x.label}</dt><dd>${x.value}</dd></div>`).join('')}</dl>`
    : '';

const foot = (m, pg) => {
  if (!pg.last) return '';
  const T = TEXT[m.lang];
  const s = m.seller;
  const rows = m.sums
    .map(
      x =>
        `<div class="z-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  const showBank = !/^(estimate|receipt|creditNote)$/.test(m.kind);
  const ref = m.number || m.invoice?.number;
  const bank = showBank
    ? `<section class="z-bank"><h2>${settled(m) ? m.M.bankDetails : T.pay}</h2><p><b class="z-iban">${s.ibanOnly.replace(/ /g, NB)}</b></p><p>${s.company} · BIC ${s.bicOnly}</p>${ref ? `<p>${m.M.reference}: ${ref}</p>` : ''}</section>`
    : '';
  const sign =
    m.kind === 'estimate'
      ? `<div class="z-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.signDate}</span></div></div>`
      : '';
  return `<div class="z-end"><div class="z-left">${bank}${m.note ? `<p class="z-note">${m.note}</p>` : ''}</div><dl class="z-sums">${rows}</dl></div>${sign}`;
};

export default {
  caps: { solo: 8, first: 12, mid: 32, last: 24 },
  capsLetter: { solo: 7, first: 11, mid: 30, last: 22 },
  sheet: (m, pg) => {
    const { html } = grid(m, pg, {
      keys: isDoc(m) ? KEYS : undefined,
      cls: 'z-tbl',
    });
    const first = pg.i === 0;
    const logo = m.opt.showLogo
      ? `<span class="z-logo">${m.opt.logo ?? m.mark(true)}</span>`
      : '';
    let head;
    if (first) {
      const s = sentenceOf(m);
      head = `<header class="z-top"><p class="z-title">${logo}<span>${m.title}${m.number ? `${NB}${m.number}` : ''}</span></p></header>
<h1 class="z-sentence" style="font-size:${sizeOf(s, m)}px">${s}</h1>`;
    } else {
      head = `<header class="z-top z-run"><p class="z-title"><span>${m.title}${NB}${m.number}</span></p><p>${m.seller.company}</p></header>`;
    }
    const body = first ? facts(m) + letter(m) + aging(m) : '';
    return `<div class="z-sheet ${isDoc(m) ? 'z-doc' : 'z-other'}">${head}${body}<div class="z-lines">${html}</div>${foot(m, pg)}<footer class="z-foot"><span>${m.seller.company}</span><span>${pageOf(m, pg)}</span></footer></div>`;
  },
};
