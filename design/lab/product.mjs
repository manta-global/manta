// Takes a PNG of every screen of the real Manta app, filled with design/shared/data.mjs.
// Usage: node design/lab/product.mjs [screen,screen|all] [outDir=/tmp/manta-product] [--dark] [--size=1440x900]
import { _electron as electron } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import * as D from '../shared/data.mjs';

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..'
);

/* ---------- data.mjs to a Manta backup ---------- */
const ms = key => new Date(`${key}T12:00:00`).getTime();
const UNIT = {
  Metre: 'MTR',
  Piece: 'C62',
  Hour: 'HUR',
  'Flat rate': 'LS',
  'Square metre': 'MTK',
};
const INTERVAL = {
  Monthly: 'monthly',
  Quarterly: 'quarterly',
  Yearly: 'yearly',
};
const cid = id => `client-${id}`;
// A numbered document keeps its number in the id. A draft gets a UUID, as the app makes one.
const uuid = text =>
  createHash('md5')
    .update(text)
    .digest('hex')
    .replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12}).*$/, '$1-$2-4$3-8$4-$5');
const did = (kind, number, n) =>
  number ? `${kind}-${number}`.toLowerCase() : uuid(`${kind}${n}`);
const currency = code => ({
  code,
  placement: 'before',
  separator: 'commaDot',
  fraction: 2,
});
const RATES = [
  { id: 'vat19', name: D.VAT.name, rate: 19, category: 'S', isDefault: true },
  { id: 'vat7', name: D.VAT_REDUCED.name, rate: 7, category: 'S' },
].map(r => ({ exemptionReason: '', active: true, isDefault: false, ...r }));

const B = D.BUSINESS;
const profile = {
  fullname: B.person,
  company: B.name,
  legalName: '',
  address: `${B.street}\n${B.zip} ${B.city}\n${B.country}`,
  email: B.email,
  phone: B.phone,
  website: B.website,
  taxId: B.taxNumber,
  vatId: B.vatId,
  postalAddress: {
    street: B.street,
    additional: '',
    postcode: B.zip,
    city: B.city,
    region: '',
    countryCode: B.countryCode,
  },
  bank: { accountName: B.name, iban: B.iban, bic: B.bic },
};
const seller = {
  version: 1,
  taxId: B.taxNumber,
  vatId: B.vatId,
  legalName: '',
  fullname: B.person,
  company: B.name,
  email: B.email,
  phone: B.phone,
  address: profile.address,
  postalAddress: profile.postalAddress,
  bank: profile.bank,
};

const contact = c => {
  const [city, region = ''] = c.city.split(', ');
  return {
    _id: cid(c.id),
    created_at: ms('2026-01-05'),
    fullname: c.name,
    company: c.company,
    email: c.email,
    phone: c.phone,
    taxId: c.vatId ?? '',
    buyerReference: c.buyerReference ?? '',
    postalAddress: {
      street: c.street,
      additional: '',
      postcode: c.zip,
      city,
      region,
      countryCode: c.countryCode,
    },
  };
};
const contacts = D.CLIENTS.map(contact);
const recipientOf = id => contacts.find(c => c._id === cid(id));

const rowsOf = (docId, d) =>
  d.lines.map((l, i) => ({
    id: `${docId}-row${i + 1}`,
    description: `${l.name}\n${l.description}`,
    price: l.price,
    quantity: l.qty,
    subtotal: l.total,
    unitCode: UNIT[l.unit] ?? 'C62',
    ...(d.vat
      ? { taxRateId: 'vat19', taxRate: 19, taxCategory: 'S' }
      : { taxRate: 0, taxCategory: 'Z' }),
    taxExemptionReason: '',
  }));

const baseDoc = (docType, docId, d) => ({
  _id: docId,
  docType,
  ...(d.number ? { invoiceID: d.number } : {}),
  recipient: recipientOf(d.client),
  rows: rowsOf(docId, d),
  currency: currency(d.currency),
  taxMode: 'line',
  taxCalc: 1,
  ...(d.discount
    ? { discount: { type: 'percentage', amount: d.discount } }
    : {}),
  ...(d.note ? { note: d.note } : {}),
  seller,
  issuedAt: ms(d.issued),
  created_at: ms(d.issued),
  subtotal: d.subtotal,
  grandTotal: d.total,
});

const invoices = D.INVOICES.map((d, n) => {
  const docId = did('inv', d.number, n);
  const stored =
    { partial: 'pending', overdue: 'pending' }[d.status] ?? d.status;
  const payments = d.payments.map((p, i) => ({
    id: `${docId}-pay${i + 1}`,
    date: ms(p.date),
    amount: p.amount,
    method: 'bank',
    note: '',
  }));
  return {
    ...baseDoc('invoice', docId, d),
    status: stored,
    dueDate: { useCustom: true, selectedDate: ms(d.due), paymentTerm: null },
    payments,
    ...(stored === 'paid' ? { paidAt: payments.at(-1)?.date } : {}),
  };
});
const invoiceId = number => invoices.find(i => i.invoiceID === number)?._id;

const estimates = D.ESTIMATES.map((d, n) => {
  const docId = did('est', d.number, n);
  const stored = d.status === 'expired' ? 'sent' : d.status;
  return {
    ...baseDoc('estimate', docId, d),
    status: stored,
    validUntil: ms(d.due),
    ...(d.invoice ? { convertedInvoiceId: invoiceId(d.invoice) } : {}),
  };
});
const est40 = estimates.find(e => e.invoiceID === 'EST-0040');
invoices.find(i => i.invoiceID === 'INV-0148').sourceEstimateId = est40._id;

const creditNotes = D.CREDIT_NOTES.map((d, n) => {
  const docId = did('cn', d.number, n);
  const src = D.invoiceOf(d.credits);
  return {
    ...baseDoc('creditNote', docId, d),
    status: d.status,
    creditedInvoiceId: invoiceId(d.credits) ?? did('inv', d.credits, 0),
    creditedInvoice: {
      invoiceID: d.credits,
      issuedAt: src ? ms(src.issued) : ms('2026-08-20'),
    },
  };
});

const recurring = D.RECURRING.map(r => {
  const docId = `recurring-${r.id}`;
  const d = { ...r, client: r.client };
  const interval = INTERVAL[r.every];
  return {
    _id: docId,
    name: r.name,
    interval,
    every: 1,
    startDate: D.addDays(r.next, -365),
    anchorDay: Number(r.next.slice(8)),
    nextDate: r.next,
    endDate: null,
    active: r.active,
    lastRunAt: null,
    template: {
      docType: 'invoice',
      recipient: recipientOf(r.client),
      rows: rowsOf(docId, d),
      currency: currency(r.currency),
      taxMode: 'line',
      taxCalc: 1,
      dueDate: {
        useCustom: true,
        offsetDays: 14,
        paymentTerm: null,
        selectedDate: null,
      },
    },
  };
});
// The draft that the Brandt schedule already made for this month.
const draft = invoices.find(
  i => !i.invoiceID && i.recipient.company === 'Brandt Shipping'
);
draft._id = 'rec-recurring-brandt-chairs-2026-12-21';
draft.recurringId = 'recurring-brandt-chairs';
draft.periodKey = '2026-12-21';

const items = D.ITEMS.map(i => ({
  _id: `item-${i.id}`,
  created_at: ms('2026-01-05'),
  name: i.name,
  description: i.description,
  unitPrice: i.price,
  unitCode: UNIT[i.unit] ?? 'C62',
  taxRateId: 'vat19',
  archived: false,
}));

export const backup = {
  app: 'Manta',
  version: 6,
  appVersion: '1.1.4',
  exportedAt: `${D.TODAY}T09:30:00.000Z`,
  settings: {
    profile,
    invoice: {
      template: 'minimal',
      dateFormat: 'MM/DD/YYYY',
      currency: currency('EUR'),
      taxRates: RATES,
      required_fields: {
        invoiceID: false,
        dueDate: true,
        currency: false,
        discount: false,
        tax: true,
        note: true,
      },
      numbering: { prefix: 'INV-', next: 149, padding: 4 },
      estimateNumbering: { prefix: 'EST-', next: 43, padding: 4 },
      creditNoteNumbering: { prefix: 'CN-', next: 10, padding: 4 },
      eInvoice: { enabled: true, format: 'xrechnung-ubl' },
      useBuyerReference: true,
    },
  },
  invoices: [...invoices, ...estimates, ...creditNotes],
  contacts,
  items,
  recurring,
};

/* ---------- the run ---------- */
const sleep = ms => new Promise(r => setTimeout(r, ms));
const args = process.argv.slice(2);
const flag = name => args.find(a => a.startsWith(`--${name}`));
const plain = args.filter(a => !a.startsWith('--'));
const DARK = Boolean(flag('dark'));
const [W, H] = (flag('size')?.split('=')[1] ?? '1440x900')
  .split('x')
  .map(Number);
const OUT = plain[1] ?? '/tmp/manta-product';
const WANT = (plain[0] ?? 'all').split(',');

const sidebar = p => p.locator('[data-slot="sidebar"]');
const E = { exact: true };

/** Every screen, in the order it must run. `empty` screens run before the data is imported. */
const SCREENS = [];
const screen = (key, run, { empty = false } = {}) =>
  SCREENS.push({ key, run, empty });

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT))
    if (f.startsWith('FAILED-')) fs.rmSync(path.join(OUT, f));
  const todo = SCREENS.filter(
    s => WANT.includes('all') || WANT.includes(s.key)
  );
  const unknown = WANT.filter(
    k => k !== 'all' && !SCREENS.some(s => s.key === k)
  );
  const failed = unknown.map(k => [k, 'unknown screen']);
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'manta-product-'));
  const backupFile = path.join(userData, 'backup.json');
  fs.writeFileSync(backupFile, JSON.stringify(backup));
  const app = await electron.launch({
    cwd: ROOT,
    args: [
      'out/main/index.js',
      ...(process.platform === 'linux' ? ['--no-sandbox'] : []),
    ],
    env: { ...process.env, MANTA_USER_DATA: userData, NODE_ENV: 'production' },
    colorScheme: null,
  });
  const saved = [];
  try {
    let page;
    for (let i = 0; i < 60 && !page; i += 1) {
      for (const w of app.windows())
        if ((await w.title().catch(() => '')) === 'Manta') page = w;
      if (!page) await sleep(500);
    }
    if (!page) throw new Error('main window not found');
    page.setDefaultTimeout(7000);
    const resize = async (w, h) => {
      await app.evaluate(
        ({ BrowserWindow }, [w, h]) => {
          const win = BrowserWindow.getAllWindows().find(
            x => x.getTitle() === 'Manta'
          );
          win.setMinimumSize(800, 560);
          win.show();
          win.setContentSize(w, h);
          win.center();
        },
        [w, h]
      );
      await page.waitForFunction(
        ([w, h]) => innerWidth === w && innerHeight === h,
        [w, h]
      );
      await sleep(300);
    };
    await app.evaluate(({ dialog }, file) => {
      dialog.showOpenDialog = async () => ({
        canceled: false,
        filePaths: [file],
      });
    }, backupFile);
    await resize(W, H);
    await page.clock.install({ time: new Date(`${D.TODAY}T10:00:00`) });
    await page.reload();
    await page.waitForLoadState('load');
    const theme = DARK ? 'dark' : 'light';
    await page.evaluate(t => window.manta.ipc.send('set-theme', t), theme);
    await page.waitForFunction(
      dark => matchMedia('(prefers-color-scheme: dark)').matches === dark,
      DARK
    );
    await page.getByRole('button', { name: 'Dashboard', ...E }).waitFor();

    const ctx = { app, page, resize, size: [W, H] };
    ctx.settle = async () => {
      await page.mouse.move(W / 2, 4);
      await page
        .waitForFunction(
          () => !document.querySelector('[data-slot="toast"]') || null,
          null,
          { timeout: 12000 }
        )
        .catch(() => {});
      await page.waitForFunction(
        () => !/Loading|Saving/.test(document.body.innerText),
        null,
        { timeout: 8000 }
      );
      await sleep(300);
    };
    ctx.shot = async (key, { toast = false } = {}) => {
      if (!toast) await ctx.settle();
      await page.screenshot({
        path: path.join(OUT, `${key}.png`),
        scale: 'css',
      });
      saved.push(key);
    };

    let imported = false;
    for (const s of todo) {
      if (!s.empty && !imported) {
        await importData(
          ctx,
          WANT.includes('all') || WANT.includes('settings-import')
        );
        imported = true;
      }
      try {
        if (process.env.MANTA_LAB_LOG) console.log('..', s.key);
        await s.run(ctx, s.key);
        if (!saved.includes(s.key)) throw new Error('no picture saved');
      } catch (err) {
        failed.push([s.key, String(err.message).split('\n')[0]]);
        await page
          .screenshot({
            path: path.join(OUT, `FAILED-${s.key}.png`),
            scale: 'css',
          })
          .catch(() => {});
        await recover(ctx);
      }
    }
  } finally {
    await app.close().catch(() => {});
    fs.rmSync(userData, { recursive: true, force: true });
  }
  console.log(`saved ${saved.length}: ${saved.join(' ')}`);
  for (const [k, why] of failed) console.log(`FAILED ${k}: ${why}`);
  process.exitCode = failed.length ? 1 : 0;
}

// Closes sheets, dialogs and menus, and leaves the editor, so the next screen starts clean.
async function recover({ page, settle }) {
  for (let i = 0; i < 3; i += 1)
    await page.keyboard.press('Escape').catch(() => {});
  await sleep(300);
  const discard = page.getByRole('button', { name: 'Discard', ...E });
  if (await discard.isVisible().catch(() => false)) await discard.click();
  await settle().catch(() => {});
}

async function importData({ page, shot, settle }, withPicture) {
  await go(page, 'Settings');
  await settings(page, 'Exports');
  await page.getByRole('button', { name: 'Import', ...E }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('switch', { name: /Import Settings/ }).click();
  await sheet.getByText('Already in Manta').waitFor();
  if (withPicture) await shot('settings-import');
  await sheet.getByRole('button', { name: 'Import', ...E }).click();
  await page.getByText(/Imported \d+ new/).waitFor();
  // The editor reads the form defaults when the app starts, so start it again with the new settings.
  await page.reload();
  await page.getByRole('button', { name: 'Dashboard', ...E }).waitFor();
  await settle();
}

async function go(page, name) {
  await sidebar(page)
    .getByRole('button', { name: new RegExp(`^${name}`) })
    .first()
    .click();
  await sleep(300);
}

const settings = (page, name) =>
  page
    .getByRole('navigation', { name: 'Settings' })
    .getByRole('button', { name, ...E })
    .click()
    .then(() => sleep(400));
const row = (page, text) =>
  page.getByRole('row').filter({ hasText: text }).first();
const openRow = async (page, text) => {
  await row(page, text).getByText(text, E).first().click();
  await page.getByRole('dialog').waitFor();
  await sleep(350);
};
const actions = async (page, text, label) => {
  await row(page, text)
    .getByRole('button', { name: label, ...E })
    .click();
  await page.getByRole('menu').waitFor();
};
const esc = async page => {
  await page.keyboard.press('Escape');
  await sleep(300);
};
const toTop = async page => {
  await page.evaluate(() =>
    document.querySelectorAll('*').forEach(e => (e.scrollTop = 0))
  );
  await sleep(300);
};
const scrollEnd = async loc => {
  await loc.evaluate(el => {
    let n = el;
    while (
      n &&
      !(
        n.scrollHeight > n.clientHeight + 20 &&
        /auto|scroll/.test(getComputedStyle(n).overflowY)
      )
    )
      n = n.parentElement;
    if (n) n.scrollTop = n.scrollHeight;
  });
  await sleep(400);
};

/* ----- before the data ----- */
const emptyList = (key, tab) =>
  screen(
    key,
    async ({ page, shot }, k) => {
      await go(page, tab);
      await shot(k);
    },
    { empty: true }
  );
screen(
  'dashboard-empty',
  async ({ page, shot }, k) => {
    await go(page, 'Dashboard');
    await page.getByText('Get started with Manta').waitFor();
    await shot(k);
  },
  { empty: true }
);
emptyList('invoices-empty', 'Invoices');
emptyList('estimates-empty', 'Estimates');
emptyList('recurring-empty', 'Recurring');
emptyList('clients-empty', 'Clients');
emptyList('items-empty', 'Items');

// The picture is taken while the data is imported, see importData.
screen('settings-import', async () => {});

/* ----- lists and sheets ----- */
// The checklist is on until the user closes it, so one picture has it and the next does not.
screen('dashboard-checklist', async ({ page, shot }, k) => {
  await go(page, 'Dashboard');
  await page.getByText('3 of 5 done').waitFor();
  await shot(k);
});
screen('dashboard', async ({ page, shot }, k) => {
  await go(page, 'Dashboard');
  await page.getByText('Recent Invoices').waitFor();
  const close = page
    .getByText('Get started with Manta')
    .locator('xpath=ancestor::*[.//button][1]')
    .getByRole('button')
    .first();
  if (await close.isVisible().catch(() => false)) await close.click();
  await page.getByText('Get started with Manta').waitFor({ state: 'hidden' });
  await shot(k);
});
screen('invoices', async ({ page, shot }, k) => {
  await go(page, 'Invoices');
  await row(page, 'INV-0148').waitFor();
  await shot(k);
});
screen('invoices-selected', async ({ page, shot }, k) => {
  await page.getByRole('checkbox', { name: /Select Invoice INV-0147/ }).click();
  await page.getByRole('checkbox', { name: /Select Invoice INV-0146/ }).click();
  await sleep(400);
  await shot(k);
  await page.getByRole('checkbox', { name: /Select Invoice INV-0147/ }).click();
  await page.getByRole('checkbox', { name: /Select Invoice INV-0146/ }).click();
});
screen('invoice-detail', async ({ page, shot }, k) => {
  await openRow(page, 'INV-0145');
  await shot(k);
  await esc(page);
});
screen('invoice-menu', async ({ page, shot }, k) => {
  await actions(page, 'INV-0145', 'Invoice Actions');
  await shot(k);
  await esc(page);
});
screen('record-payment', async ({ page, shot }, k) => {
  await actions(page, 'INV-0145', 'Invoice Actions');
  await page.getByRole('menuitem', { name: 'Record Payment…' }).click();
  await page.getByRole('dialog').waitFor();
  await shot(k);
  await esc(page);
});
screen('credit-notes', async ({ page, shot }, k) => {
  await page.getByRole('tab', { name: /^Credit Notes/ }).click();
  await row(page, 'CN-0009').waitFor();
  await shot(k);
});
screen('credit-note-detail', async ({ page, shot }, k) => {
  await openRow(page, 'CN-0009');
  await shot(k);
  await esc(page);
  await page.getByRole('tab', { name: /^Invoices/ }).click();
});
screen('estimates', async ({ page, shot }, k) => {
  await go(page, 'Estimates');
  await row(page, 'EST-0042').waitFor();
  await shot(k);
});
screen('estimate-menu', async ({ page, shot }, k) => {
  await actions(page, 'EST-0042', 'Estimate Actions');
  await shot(k);
  await esc(page);
});
screen('recurring', async ({ page, shot }, k) => {
  await go(page, 'Recurring');
  await row(page, 'Brandt chair service').waitFor();
  await shot(k);
});
screen('recurring-detail', async ({ page, shot }, k) => {
  await openRow(page, 'Brandt chair service');
  await shot(k);
  await esc(page);
});
screen('recurring-edit', async ({ page, shot }, k) => {
  await actions(page, 'Brandt chair service', 'Recurring Invoice Actions');
  await page.getByRole('menuitem', { name: 'Edit Schedule' }).click();
  await page.getByRole('dialog').waitFor();
  await shot(k);
  await esc(page);
});
screen('clients', async ({ page, shot }, k) => {
  await go(page, 'Clients');
  await row(page, 'Café Nordlicht').waitFor();
  await shot(k);
});
screen('client-detail', async ({ page, shot }, k) => {
  await openRow(page, 'Café Nordlicht');
  await shot(k);
});
screen('client-edit', async ({ page, shot }, k) => {
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Edit', ...E })
    .click();
  await page.getByRole('dialog').getByLabel('Full Name *').waitFor();
  await shot(k);
  await esc(page);
});
screen('items', async ({ page, shot }, k) => {
  await go(page, 'Items');
  await row(page, 'Oak shelving').waitFor();
  await shot(k);
});
screen('item-detail', async ({ page, shot }, k) => {
  await openRow(page, 'Oak shelving');
  await shot(k);
});
screen('item-edit', async ({ page, shot }, k) => {
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Edit', ...E })
    .click();
  await page.getByRole('dialog').getByLabel(/Name/).first().waitFor();
  await shot(k);
  await esc(page);
});

/* ----- the editor ----- */
const leaveEditor = async page => {
  await page.getByRole('button', { name: 'Cancel', ...E }).click();
  await sleep(500);
};
screen('new-invoice', async ({ page, shot }, k) => {
  await sidebar(page)
    .getByRole('button', { name: /^New Invoice/ })
    .click();
  await page.getByRole('button', { name: 'Customize Fields' }).waitFor();
  await sleep(500);
  await toTop(page);
  await shot(k);
});
screen('customize-fields', async ({ page, shot }, k) => {
  await page.getByRole('button', { name: 'Customize Fields' }).click();
  await page.getByRole('menu').waitFor();
  await shot(k);
  await esc(page);
});
screen('editor-800', async ({ page, shot, resize, size }, k) => {
  await resize(800, 560);
  await page.evaluate(() => document.activeElement?.blur());
  await shot(k);
  await resize(...size);
  await leaveEditor(page);
});
screen('new-estimate', async ({ page, shot }, k) => {
  await go(page, 'Estimates');
  await page
    .getByRole('button', { name: 'New Estimate', ...E })
    .first()
    .click();
  await page.getByRole('button', { name: 'Customize Fields' }).waitFor();
  await sleep(500);
  await toTop(page);
  await shot(k);
  await leaveEditor(page);
});
screen('edit-invoice', async ({ page, shot }, k) => {
  await go(page, 'Invoices');
  await actions(page, 'INV-0148', 'Invoice Actions');
  await page.getByRole('menuitem', { name: 'Edit', ...E }).click();
  await page.getByText('Edit Invoice', E).first().waitFor();
  await page.getByLabel('Full Name *').waitFor();
  await sleep(600);
  await toTop(page);
  await shot(k);
});
screen('edit-invoice-end', async ({ page, shot }, k) => {
  await scrollEnd(page.getByText('Line Items', E).first());
  await shot(k);
});
screen('unsaved-changes', async ({ page, shot }, k) => {
  await page.getByLabel('Note', E).fill('Thank you. Payment within 14 days.');
  await leaveEditor(page);
  await page.getByText('Discard changes?').waitFor();
  await shot(k);
  await page.getByRole('button', { name: 'Discard', ...E }).click();
  await sleep(500);
});

/* ----- preview drawer ----- */
const openPreview = async (page, tab, text, label) => {
  await go(page, tab);
  await actions(page, text, label);
  await page.getByRole('menuitem', { name: 'Preview', ...E }).click();
  await page
    .getByRole('dialog')
    .getByText(/^Template$/)
    .waitFor();
  await sleep(900);
};
screen('preview', async ({ page, shot }, k) => {
  await openPreview(page, 'Invoices', 'INV-0148', 'Invoice Actions');
  await shot(k);
});
screen('einvoice', async ({ page, shot }, k) => {
  await scrollEnd(page.getByRole('dialog').getByText(/^Template$/));
  await shot(k);
  await page
    .getByRole('dialog')
    .getByText(/^Template$/)
    .evaluate(el => {
      let n = el;
      while (n && n.scrollTop === 0) n = n.parentElement;
      if (n) n.scrollTop = 0;
    });
});
screen('einvoice-ok', async ({ page, shot }, k) => {
  await esc(page);
  await openPreview(page, 'Invoices', 'INV-0147', 'Invoice Actions');
  await scrollEnd(page.getByRole('dialog').getByText(/^Template$/));
  await shot(k);
  await esc(page);
  await openPreview(page, 'Invoices', 'INV-0148', 'Invoice Actions');
});
screen('preview-templates', async ({ page, shot }, k) => {
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Template', ...E })
    .click();
  await sleep(300);
  await shot(k);
});
screen('preview-business', async ({ page, shot }, k) => {
  const side = page.getByRole('dialog').getByRole('complementary');
  await side.getByRole('button', { name: 'Business', ...E }).click();
  await side.getByRole('button', { name: 'Back', ...E }).click();
  await sleep(800);
  await shot(k);
  await esc(page);
});
screen('preview-estimate', async ({ page, shot }, k) => {
  await openPreview(page, 'Estimates', 'EST-0042', 'Estimate Actions');
  await shot(k);
  await esc(page);
});

/* ----- settings ----- */
const settingsScreen = (key, name) =>
  screen(key, async ({ page, shot }, k) => {
    if (
      !(await page
        .getByRole('heading', { level: 1, name: 'Settings' })
        .isVisible())
    )
      await go(page, 'Settings');
    await settings(page, name);
    await shot(k);
  });
settingsScreen('settings-profile', 'Profile');
settingsScreen('settings-invoice', 'Invoices');
const scrollPart = (key, part) =>
  screen(key, async ({ page, shot }, k) => {
    await page.evaluate(part => {
      const box = [...document.querySelectorAll('*')]
        .filter(
          e =>
            e.scrollHeight > e.clientHeight + 20 &&
            e.clientWidth > 500 &&
            /auto|scroll/.test(getComputedStyle(e).overflowY)
        )
        .sort((a, b) => b.scrollHeight - a.scrollHeight)[0];
      if (box) box.scrollTop = part * box.clientHeight * 0.85;
    }, part);
    await sleep(500);
    await shot(k);
  });
scrollPart('settings-invoice-2', 1);
scrollPart('settings-invoice-3', 2);
screen('settings-templates', async ({ page, shot }, k) => {
  await page.getByRole('button', { name: 'Template', ...E }).click();
  await page.getByRole('dialog', { name: 'Choose a template' }).waitFor();
  await sleep(400);
  await shot(k);
  await esc(page);
});
screen('settings-tax-dialog', async ({ page, shot }, k) => {
  await page.evaluate(() => {
    const box = [...document.querySelectorAll('*')].filter(
      e =>
        e.scrollHeight > e.clientHeight + 20 &&
        e.clientWidth > 500 &&
        /auto|scroll/.test(getComputedStyle(e).overflowY)
    )[0];
    if (box) box.scrollTop = 0;
  });
  await page.getByRole('button', { name: /Actions for VAT$/ }).click();
  await page.getByRole('menuitem', { name: 'Edit', ...E }).click();
  await page.getByRole('dialog').waitFor();
  await shot(k);
  await esc(page);
});
settingsScreen('settings-appearance', 'Appearance');
settingsScreen('settings-language', 'Languages');
settingsScreen('settings-export', 'Exports');
settingsScreen('settings-sounds', 'Sounds');
settingsScreen('settings-updates', 'Updates');

/* ----- everything else ----- */
screen('search', async ({ page, shot }, k) => {
  await go(page, 'Invoices');
  await page.keyboard.press('ControlOrMeta+k');
  await page.getByPlaceholder('Type a command or search…').fill('nord');
  await page.getByRole('option').first().waitFor();
  await sleep(500);
  await shot(k);
  await esc(page);
});
screen('shortcuts', async ({ page, shot }, k) => {
  await sidebar(page).getByRole('button', { name: /^Help/ }).click();
  await page.getByRole('menuitem', { name: /Keyboard Shortcuts/ }).click();
  await page
    .getByRole('dialog')
    .getByText('Keyboard Shortcuts')
    .first()
    .waitFor();
  await shot(k);
  await esc(page);
});
screen('sidebar-collapsed', async ({ page, shot }, k) => {
  await go(page, 'Invoices');
  const toggle = page.getByRole('button', { name: 'Toggle Sidebar' }).first();
  await toggle.click();
  await sleep(600);
  await shot(k);
  await toggle.click();
  await sleep(600);
});
// Every list in the smallest window.
for (const [key, area] of [
  ['window-800', 'Invoices'],
  ['window-800-estimates', 'Estimates'],
  ['window-800-recurring', 'Recurring'],
  ['window-800-clients', 'Clients'],
  ['window-800-items', 'Items'],
])
  screen(key, async ({ page, shot, resize, size }, k) => {
    await go(page, area);
    await resize(800, 560);
    await shot(k);
    await resize(...size);
  });
screen('window-800-credit-notes', async ({ page, shot, resize, size }, k) => {
  await go(page, 'Invoices');
  await page.getByRole('tab', { name: /^Credit Notes/ }).click();
  await resize(800, 560);
  await shot(k);
  await resize(...size);
  await page.getByRole('tab', { name: /^Invoices/ }).click();
});
screen('window-800-shortcuts', async ({ page, shot, resize, size }, k) => {
  await sidebar(page).getByRole('button', { name: /^Help/ }).click();
  await page.getByRole('menuitem', { name: /Keyboard Shortcuts/ }).click();
  await page.getByRole('dialog').waitFor();
  await resize(800, 560);
  await shot(k);
  await esc(page);
  await resize(...size);
});
// Delete has no confirm dialog: the row goes at once and a toast offers Undo.
screen('undo-toast', async ({ page, shot }, k) => {
  await go(page, 'Invoices');
  await actions(page, 'INV-0136', 'Invoice Actions');
  await page.getByRole('menuitem', { name: 'Delete', ...E }).click();
  await page.getByText('Invoice deleted').waitFor();
  await page.evaluate(() =>
    document.querySelectorAll('*').forEach(e => (e.scrollTop = 0))
  );
  await sleep(400);
  await shot(k, { toast: true });
  await page.getByRole('button', { name: 'Undo', ...E }).click();
  await page.getByText('Invoice restored').waitFor();
});

main().catch(err => {
  console.error(err);
  process.exit(1);
});
