// Sentence: the invoice as one large sentence in the top half. The names, the amount and the date are marked with a yellow line.
// The sentence is written for each kind of document and each language; its type size follows its length so that it stays in the top half.
import { grid, hasBank, headline, isDoc, pageOf, settled } from '../common.mjs';

const KEYS = ['item', 'qty', 'price', 'net'];
const NB = '\u00a0';
const p = v => (v ? `<p>${v}</p>` : '');
const mk = v => `<mark>${v}</mark>`;
const plain = h => h.replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, 'x');

/** The goods in words: the first line and the number of the others. */
const what = m => {
  const lines = m.invoice?.lines ?? m.lines;
  const name = lines[0]?.name ?? '';
  const item =
    m.lang === 'en' && /^[A-Z][a-z]/.test(name)
      ? name[0].toLowerCase() + name.slice(1)
      : name;
  return lines.length > 1
    ? m.t('document:sentence:more', { item, count: lines.length - 1 })
    : item;
};

/** The sentence of this document, with the key facts marked. */
const sentenceOf = m => {
  const T = m.M.sentence;
  const d = m.doc;
  const sum = k => m.sums.find(s => s.k === k)?.value;
  const vars = {
    seller: mk(m.seller.company),
    client: mk(m.buyer.company || m.buyer.person),
    amount: mk(sum('balance') && !settled(m) ? sum('balance') : sum('total')),
    items: what(m),
  };
  const say = (text, more) => m.fill(text, { ...vars, ...more });
  // The sentences of the language all name the client. Without the recipient, the facts stand in a short line.
  if (!m.opt.showRecipient) {
    const a = headline(m);
    return `${vars.seller}: ${a.label} ${mk(a.amount)}, ${a.byLabel} ${mk(a.by)}.`;
  }
  const day = key => mk(m.date(key));
  /** The sentence with the date, or the one without it. */
  const until = (key, more) =>
    say(T[d.due ? key : `${key}NoDate`], { date: day(d.due), ...more });
  return {
    invoice: () => {
      if (settled(m))
        return `${say(T.paidOn, { date: day(d.payments.at(-1).date) })} ${m.M.paidInFull}`;
      return sum('balance')
        ? until('rest', { paid: sum('paid'), total: sum('total') })
        : until('toPay');
    },
    estimate: () => until('estimate'),
    creditNote: () =>
      d.credits ? say(T.credit, { number: d.credits }) : say(T.creditNoNumber),
    reminder: () =>
      say(T.reminder, {
        number: m.invoice.number,
        due: m.date(m.invoice.due),
        date: mk(m.payBy),
      }),
    statement: () =>
      m.t('document:sentence:statement', {
        ...vars,
        date: day(d.issued),
        count: m.items.length,
      }),
    receipt: () =>
      say(T.receipt, {
        amount: mk(sum('total')),
        number: m.invoice.number,
        date: day(m.payment.date),
      }),
  }[m.kind]();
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
  const T = m.M;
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
  const T = m.M;
  const s = m.seller;
  const rows = m.sums
    .map(
      x =>
        `<div class="z-sum" data-k="${x.k}"><dt>${x.label}${x.note ? `<small>${x.note}</small>` : ''}</dt><dd>${x.neg ? '−' : ''}${x.value}</dd></div>`
    )
    .join('');
  const showBank = hasBank(m);
  const ref = m.number || m.invoice?.number;
  const bank = showBank
    ? `<section class="z-bank"><h2>${settled(m) ? m.M.bankDetails : T.howToPay}</h2><p><b class="z-iban">${s.iban.replace(/ /g, NB)}</b></p><p>${[s.company, s.bic && `BIC ${s.bic}`].filter(Boolean).join(' · ')}</p>${ref ? `<p>${m.M.reference}: ${ref}</p>` : ''}</section>`
    : '';
  const sign =
    m.kind === 'estimate'
      ? `<div class="z-sign"><div><i></i><span>${m.M.accepted} · ${m.M.signature}</span></div><div><i></i><span>${m.M.date}</span></div></div>`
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
      ? `<span class="z-logo">${m.logo(true)}</span>`
      : '';
    let head;
    if (first) {
      const s = sentenceOf(m);
      head = `<header class="z-top"><p class="z-title">${logo}<span>${m.title}${m.number ? `${NB}${m.number}` : ''}</span></p></header>
<h1 class="z-sentence" style="font-size:${sizeOf(s, m)}px">${s}</h1>`;
    } else {
      head = `<header class="z-top z-run"><p class="z-title"><span>${m.title}${NB}<span class="nb">${m.number}</span></span></p><p>${m.seller.company}</p></header>`;
    }
    const body = first ? facts(m) + letter(m) + aging(m) : '';
    return `<div class="z-sheet ${isDoc(m) ? 'z-doc' : 'z-other'}">${head}${body}<div class="z-lines">${html}</div>${foot(m, pg)}<footer class="z-foot"><span>${m.seller.company}</span><span>${pageOf(m, pg)}</span></footer></div>`;
  },
};
