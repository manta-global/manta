// Email: what Manta does today (a plain text draft in the mail app), planned HTML emails from the user's business, and mail from the Manta project.
import fs from 'node:fs';
import { icon, mark } from '../../shared/kit.mjs';
import {
  BUSINESS,
  CLIENTS,
  CREDIT_NOTES,
  ESTIMATES,
  INVOICES,
  TODAY,
  amount,
  clientOf,
  date,
  daysTo,
  invoiceOf,
  invoicesOf,
  money,
  plural,
} from '../../shared/data.mjs';

const TEXTS = JSON.parse(
  fs.readFileSync(
    new URL('../../../i18n/en/email.json', import.meta.url),
    'utf8'
  )
);
const fill = (template, vars) =>
  template.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? '');
const PROJECT = 'github.com/jamesso/manta';

/* ---------- Today: the plain text draft in a mail app ---------- */
const draftVars = i => {
  const c = clientOf(i.client);
  return {
    number: i.number,
    client: c.name,
    total: money(i.total, i.currency),
    balance: money(i.balance, i.currency),
    dueDate: date(i.due),
    company: BUSINESS.name,
  };
};
const compose = (kind, number, hint) => {
  const i = invoiceOf(number),
    c = clientOf(i.client),
    vars = draftVars(i),
    t = TEXTS.defaults[kind];
  const file = `${number}.pdf`,
    other = `${INVOICES[INVOICES.findIndex(x => x.number === number) + 1].number}.pdf`;
  return {
    title: `Email draft for ${number}`,
    cls: 'mail-today',
    body: `<main class="today">
<h1 class="sr">Email draft for ${number}, as Manta opens it today</h1>
<section class="window" aria-label="New message in your mail app">
<header class="w-bar"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><b>New Message</b><span class="w-send" aria-hidden="true">${icon('Send')}Send</span></header>
<div class="w-row"><span>To</span><span>${c.email}</span></div>
<div class="w-row"><span>Subject</span><span>${fill(t.subject, vars)}</span></div>
<pre class="w-body">${fill(t.body, vars)}</pre>
<div class="w-attach"><span class="chip">${icon('Paperclip')}<span>${file}</span><small>not attached yet</small></span></div>
</section>
<section class="folder" aria-label="The folder that Manta opens">
<p class="f-toast">${icon('CircleCheck')}<span>${TEXTS.toast.opened}</span></p>
<ul><li>${icon('FileText')}<span>${other}</span></li><li class="on">${icon('FileText')}<span>${file}</span><small>selected</small></li></ul>
<p class="hint">${hint}</p>
</section></main>`,
  };
};
const HINT =
  'Manta opens a draft in your mail app and selects the PDF in its folder. You attach the file and press Send. Manta sends nothing itself.';

/* ---------- Planned: HTML emails from the business ---------- */
const sentWith = `<p class="em-with">${mark({ flat: true })}<span>Sent with Manta</span></p>`;
const foot = `<p>${BUSINESS.name}, ${BUSINESS.street}, ${BUSINESS.zip} ${BUSINESS.city}, ${BUSINESS.country}</p><p>VAT ID ${BUSINESS.vatId}</p>${sentWith}`;
const cell = (cls, inner) => `<tr><td class="${cls}">${inner}</td></tr>`;
const pairs = list =>
  `<table role="presentation" class="em-rows">${list.map(([a, b, cls = '']) => `<tr class="${cls}"><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</table>`;
const lines = d =>
  `<table class="em-lines" aria-label="Items"><thead><tr><th scope="col">Item</th><th scope="col" class="end">Amount</th></tr></thead><tbody>${d.lines.map(l => `<tr><td>${l.name}<small>${plural(l.qty, l.unit.toLowerCase())} at ${amount(l.price)}</small></td><td class="end">${amount(l.total)}</td></tr>`).join('')}</tbody></table>`;
const sums = d =>
  pairs([
    ['Subtotal', amount(d.subtotal)],
    ...(d.tax ? [[`${d.vat}% VAT`, amount(d.tax)]] : [['VAT', '0.00']]),
    ['Total', money(d.total, d.currency), 'strong'],
  ]);
const pay = number =>
  `<h2>How to pay</h2>${pairs([
    ['Bank transfer', BUSINESS.iban],
    ['BIC', BUSINESS.bic],
    ['Reference', number],
  ])}`;
const sign = `<p>${BUSINESS.person}<br><span class="dim">${BUSINESS.name}</span></p>`;

/** One 600 px column. `hero`: title, a big figure, a line for the date, and the one button. */
const email = ({
  title,
  hero,
  figure,
  when,
  button,
  body,
  sender = BUSINESS.name,
  footer = foot,
  from,
  subject,
  brand,
}) => ({
  title,
  cls: 'mail-page',
  body: `<div class="client"><header class="msg-head"><dl><div><dt>From</dt><dd>${from ?? `${sender} &lt;${BUSINESS.email}&gt;`}</dd></div><div><dt>Subject</dt><dd>${subject ?? title}</dd></div></dl></header>
<div class="canvas"><table role="presentation" class="em" width="600"><tbody>
${cell('em-brand', brand ?? sender)}
${cell('em-hero', `<h1>${hero}</h1><p class="em-figure">${figure}</p><p class="em-when">${when}</p><p class="em-act"><a class="em-btn" href="#">${button}</a></p>`)}
${cell('em-body', body)}
${cell('em-foot', footer)}
</tbody></table></div></div>`,
});

const invoiceMail = () => {
  const i = invoiceOf('INV-0148'),
    c = clientOf(i.client),
    n = daysTo(i.due);
  return email({
    title: `Invoice ${i.number} from ${BUSINESS.name}`,
    hero: `Invoice ${i.number}`,
    figure: money(i.total, i.currency),
    when: `Due ${date(i.due)}, in ${plural(n, 'day')}`,
    button: 'Open the invoice PDF',
    body: `<p>Hello ${c.name.split(' ')[0]},</p><p>Invoice ${i.number} is below. The PDF is attached. Please use the invoice number as the payment reference.</p>${lines(i)}${sums(i)}${pay(i.number)}<p>Thank you for your business.</p>${sign}`,
  });
};
const reminderMail = () => {
  const i = invoiceOf('INV-0144'),
    c = clientOf(i.client);
  return email({
    title: `Payment reminder: invoice ${i.number}`,
    hero: `Invoice ${i.number} is open`,
    figure: money(i.balance, i.currency),
    when: `Was due ${date(i.due)}, ${plural(-daysTo(i.due), 'day')} ago`,
    button: 'Open the invoice PDF',
    body: `<p>Hello ${c.name.split(' ')[0]},</p><p>This is a friendly reminder that invoice ${i.number} for ${money(i.total, i.currency)} was due on ${date(i.due)}. The open balance is ${money(i.balance, i.currency)}.</p>${pay(i.number)}<p>If you have already paid, please ignore this message.</p>${sign}`,
  });
};
const estimateMail = () => {
  const e = ESTIMATES[0],
    c = clientOf(e.client);
  return email({
    title: `Estimate ${e.number} from ${BUSINESS.name}`,
    hero: `Estimate ${e.number}`,
    figure: money(e.total, e.currency),
    when: `Valid until ${date(e.due)}, ${plural(daysTo(e.due), 'day')} left`,
    button: 'Open the estimate PDF',
    body: `<p>Hello ${c.name.split(' ')[0]},</p><p>Here is the estimate for the reading table. The PDF is attached.</p>${lines(e)}${sums(e)}<p>${e.note}</p><p>To accept, reply to this email.</p>${sign}`,
  });
};
const creditMail = () => {
  const n = CREDIT_NOTES[0],
    c = clientOf(n.client);
  return email({
    title: `Credit note ${n.number} from ${BUSINESS.name}`,
    hero: `Credit note ${n.number}`,
    figure: money(n.total, n.currency),
    when: `Issued ${date(n.issued)}, for invoice ${n.credits}`,
    button: 'Open the credit note PDF',
    body: `<p>Hello ${c.name.split(' ')[0]},</p><p>Credit note ${n.number} reduces invoice ${n.credits} by the amount below. The PDF is attached.</p>${lines(n)}${sums(n)}${sign}`,
  });
};
const receiptMail = () => {
  const i = invoiceOf('INV-0145'),
    c = clientOf(i.client),
    [p] = i.payments;
  return email({
    title: `Payment received for invoice ${i.number}`,
    hero: `Payment received`,
    figure: money(p.amount, i.currency),
    when: `On ${date(p.date)}. ${money(i.balance, i.currency)} is still due ${date(i.due)}`,
    button: 'Open the invoice PDF',
    body: `<p>Hello ${c.name.split(' ')[0]},</p><p>Thank you. We received your payment for invoice ${i.number}.</p>${pairs(
      [
        ['Invoice total', money(i.total, i.currency)],
        [`Paid on ${date(p.date)}`, amount(p.amount)],
        ['Balance due', money(i.balance, i.currency), 'strong'],
      ]
    )}${sign}`,
  });
};
const statementMail = () => {
  const open = CLIENTS.map(c => ({
    c,
    list: invoicesOf(c.id).filter(i => i.balance > 0),
  })).sort((a, b) => b.list.length - a.list.length)[0];
  const total = open.list.reduce((s, i) => s + i.balance, 0),
    first = open.c.name.split(' ')[0];
  const late = open.list.filter(i => daysTo(i.due) < 0);
  return email({
    title: `Statement of open invoices, ${date(TODAY)}`,
    hero: 'Statement',
    figure: money(total, open.list[0].currency),
    when: `${plural(open.list.length, 'open invoice')} on ${date(TODAY)}${late.length ? `, ${late.length} past due` : ''}`,
    button: 'Open the statement PDF',
    body: `<p>Hello ${first},</p><p>These invoices are open on ${date(TODAY)}.</p><table class="em-lines" aria-label="Open invoices"><thead><tr><th scope="col">Invoice</th><th scope="col">Due</th><th scope="col" class="end">Open</th></tr></thead><tbody>${open.list.map(i => `<tr><td>${i.number}</td><td${daysTo(i.due) < 0 ? ' class="late"' : ''}>${date(i.due)}${daysTo(i.due) < 0 ? '<small>past due</small>' : ''}</td><td class="end">${amount(i.balance)}</td></tr>`).join('')}</tbody></table>${pairs([['Total open', money(total, open.list[0].currency), 'strong']])}${pay(open.list[0].number)}<p>If you have paid since, thank you and please ignore this statement.</p>${sign}`,
  });
};

/* ---------- From the Manta project ---------- */
const projectFoot = `<p>Manta is free software under the GPL-3.0 license. Your records stay on your computer.</p><p>${PROJECT}</p>`;
const FOLDERS = [
  ['macOS', '~/Library/Application Support/Manta'],
  ['Windows', '%APPDATA%\\Manta'],
  ['Linux', '~/.config/Manta'],
];
const releaseMail = () =>
  email({
    title: 'A new version of Manta is ready',
    sender: 'The Manta project',
    from: `The Manta project &lt;${PROJECT}&gt;`,
    brand: `<span class="em-logo">${mark()}<b>Manta</b></span>`,
    hero: 'A new version of Manta is ready',
    figure: 'macOS, Windows and Linux',
    when: 'Free. Your records stay on your computer.',
    button: 'Download the latest release',
    footer: projectFoot,
    body: `<h2>What it runs on</h2><ul class="em-list"><li>Electron 45, with one universal macOS build for Apple Silicon and Intel.</li><li>macOS 13 or later, Windows 10 or 11, and 64-bit Linux.</li><li>Sandboxed windows with context isolation. Built pages have a Content Security Policy.</li></ul><h2>Before you update</h2><p>The new version reads your existing invoices, contacts and settings. Back up the data folder first.</p>${pairs(FOLDERS)}<p>Manta updates from the releases of this repository. If you still use the original 1.1.x app, download this version once and install it over the old one.</p>`,
  });
const signature = () => ({
  title: 'Email signature for Manta project mail',
  cls: 'mail-page',
  body: `<main class="sig-page"><h1 class="sr">Email signature for Manta project mail</h1>
<section class="window" aria-label="A reply with the signature"><header class="w-bar"><b>Re: Question about backups</b></header>
<div class="w-body"><p>Hello,</p><p>Open Settings, then Exports, and save a JSON backup. Keep it private.</p><p>Best,</p>
<div class="sig"><span class="sig-mark">${mark()}</span><div><b>The Manta project</b><p>Free desktop app for macOS, Windows and Linux</p><p><a href="#">${PROJECT}</a></p></div></div></div></section>
<section class="window" aria-label="The same signature in plain text"><header class="w-bar"><b>Plain text version</b></header><pre class="w-body">--
The Manta project
Free desktop app for macOS, Windows and Linux
https://${PROJECT}</pre></section></main>`,
});

const BOARD = [
  ['820', 420],
  ['390', 210],
];
export default {
  key: 'mail',
  order: 8,
  area: 'mail',
  label: 'Email',
  dark: true,
  board: BOARD,
  pages: [
    {
      key: 'mail-invoice-draft',
      label: 'Invoice draft in your mail app (today)',
      draw: () => compose('invoice', 'INV-0148', HINT),
    },
    {
      key: 'mail-reminder-draft',
      label: 'Reminder draft in your mail app (today)',
      draw: () => compose('reminder', 'INV-0144', HINT),
    },
    {
      key: 'mail-invoice',
      label: 'Invoice email (planned)',
      draw: invoiceMail,
    },
    {
      key: 'mail-reminder',
      label: 'Payment reminder email (planned)',
      draw: reminderMail,
    },
    {
      key: 'mail-estimate',
      label: 'Estimate email (planned)',
      draw: estimateMail,
    },
    {
      key: 'mail-credit-note',
      label: 'Credit note email (planned)',
      draw: creditMail,
    },
    {
      key: 'mail-receipt',
      label: 'Payment receipt email (planned)',
      draw: receiptMail,
    },
    {
      key: 'mail-statement',
      label: 'Statement email (planned)',
      draw: statementMail,
    },
    {
      key: 'mail-release',
      label: 'Release announcement (planned)',
      draw: releaseMail,
    },
    {
      key: 'mail-signature',
      label: 'Email signature for project mail (planned)',
      draw: signature,
    },
  ],
};
