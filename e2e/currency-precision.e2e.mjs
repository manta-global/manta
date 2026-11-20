import { test, expect, _electron as electron } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

let app;
let userData;
let page;
const errors = [];

test.beforeAll(async () => {
  userData = fs.mkdtempSync(path.join(os.tmpdir(), 'manta-precision-'));
  app = await electron.launch({
    args: [
      'out/main/index.js',
      ...(process.platform === 'linux' ? ['--no-sandbox'] : []),
    ],
    env: { ...process.env, MANTA_USER_DATA: userData, NODE_ENV: 'production' },
    colorScheme: null,
  });
  await expect
    .poll(async () => {
      page = app.windows().find(p => p.url().includes('/app/index.html'));
      return page?.title();
    })
    .toBe('Manta');
  page.on('pageerror', e => errors.push(e.message));
  await app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows().find(
      w => w.getTitle() === 'Manta'
    );
    win.setBounds({ x: 20, y: 20, width: 1450, height: 950 });
    win.show();
    win.focus();
  });
});

test.afterAll(async () => {
  await app?.close();
  if (userData) fs.rmSync(userData, { recursive: true, force: true });
});

// Use the DOM setter, as in app.e2e.mjs, so controlled number inputs keep exact decimals.
async function input(locator, value) {
  await locator.evaluate((el, v) => {
    Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value'
    ).set.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

const nav = name =>
  page
    .locator('[data-slot="sidebar"]')
    .getByRole('button', { name, exact: true });

test('settings rejects unsupported precision and persists eight digits', async () => {
  await nav('Settings').click();
  await page
    .getByRole('navigation', { name: 'Settings' })
    .getByRole('button', { name: 'Invoices', exact: true })
    .click();
  const fraction = page.locator('input[type="number"][max="8"]');
  await input(fraction, '9');
  await fraction.blur();
  await expect(
    page.getByText('Enter a whole number from 0 to 8', { exact: true })
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => window.manta.settings.get('invoice.currency').fraction
    )
  ).toBe(2);
  await input(fraction, '8');
  await fraction.blur();
  await expect
    .poll(() =>
      page.evaluate(
        () => window.manta.settings.get('invoice.currency').fraction
      )
    )
    .toBe(8);
  await nav('Dashboard').click();
  await nav('Settings').click();
  await page
    .getByRole('navigation', { name: 'Settings' })
    .getByRole('button', { name: 'Invoices', exact: true })
    .click();
  await expect(fraction).toHaveValue('8');
});

test('document save, persisted preview and PDF use the same supported precision', async () => {
  for (const [fraction, price, formatted] of [
    [8, '0.12345678', '0.12345678'],
    [2, '12.34', '12.34'],
    [0, '42', '42'],
  ]) {
    await nav('New Invoice').click();
    await input(page.locator('#client-fullname'), `Precision ${fraction}`);
    await input(
      page.locator('#client-email'),
      `precision${fraction}@example.com`
    );
    await input(page.getByLabel('Description for item 1'), `Work ${fraction}`);
    await input(page.getByLabel('Price for item 1'), price);
    await input(page.getByLabel('Quantity for item 1'), '1');
    await page
      .getByRole('button', { name: 'Customize Fields', exact: true })
      .click();
    const currencyField = page.getByRole('menuitemcheckbox', {
      name: 'Currency',
      exact: true,
    });
    if ((await currencyField.getAttribute('aria-checked')) !== 'true')
      await currencyField.click();
    await page.keyboard.press('Escape');
    if (fraction === 8) {
      await input(page.locator('#currency-fraction'), '9');
      await page
        .getByRole('button', { name: 'Save & Preview', exact: true })
        .click();
      await expect(page.locator('#currency-fraction')).toHaveAttribute(
        'aria-invalid',
        'true'
      );
      await expect(
        page.getByRole('heading', { name: /^Preview INV-/ })
      ).toHaveCount(0);
    }
    await input(page.locator('#currency-fraction'), String(fraction));
    await expect(page.locator('footer')).toContainText(`USD ${formatted}`);
    await page
      .getByRole('button', { name: 'Save & Preview', exact: true })
      .click();
    const sheet = page
      .locator('[data-slot="sheet-content"]')
      .filter({ has: page.getByRole('heading', { name: /^Preview INV-/ }) });
    await expect(sheet).toBeVisible();
    const total = sheet
      .locator('.paper tr')
      .filter({ has: page.getByRole('cell', { name: /^total$/i }) });
    await expect(total).toContainText(`$ ${formatted}`);
    await sheet
      .getByRole('button', { name: 'Close', exact: true })
      .first()
      .click();
    await expect(sheet).toBeHidden();
    await page.reload();
    await expect(nav('Invoices')).toBeVisible();
    await nav('Invoices').click();
    const row = page
      .locator('table tbody tr')
      .filter({ hasText: `Precision ${fraction}` });
    await expect(row).toContainText(`USD ${formatted}`);
  }
  const exportDir = path.join(userData, 'exports');
  fs.mkdirSync(exportDir);
  const invoice = {
    _id: 'ordinary-two-decimal',
    invoiceID: 'INV-PDF-2',
    status: 'pending',
    created_at: Date.UTC(2026, 0, 15),
    issuedAt: Date.UTC(2026, 0, 15),
    recipient: { fullname: 'PDF Client', email: 'pdf@example.com' },
    rows: [
      {
        id: 'r1',
        description: 'Ordinary work',
        quantity: 2,
        price: 12.34,
        subtotal: 24.68,
      },
    ],
    currency: {
      code: 'USD',
      fraction: 2,
      placement: 'before',
      separator: 'commaDot',
    },
    subtotal: 24.68,
    grandTotal: 24.68,
    configs: {
      template: 'minimal',
      language: 'en',
      dateFormat: 'MM/DD/YYYY',
      fontSize: '200',
      logoSize: '20',
      alignItems: 'middle',
      showLogo: false,
      showRecipient: true,
      useSymbol: true,
      accentColor: '#2CCCE4',
      customAccentColor: true,
    },
  };
  await page.evaluate(dir => {
    window.manta.settings.set('invoice', {
      ...window.manta.settings.get('invoice'),
      exportDir: dir,
    });
  }, exportDir);
  await app.evaluate(({ shell }) => {
    shell.openPath = async () => '';
  });
  const result = await page.evaluate(
    inv =>
      window.manta.ipc.invoke('save-pdf', {
        invoice: inv,
        snapshot: {
          profile: window.manta.settings.get('profile'),
          configs: inv.configs,
          language: 'en',
        },
        docType: 'invoice',
      }),
    invoice
  );
  expect(result.ok, result.error).toBe(true);
  expect(path.dirname(result.pdfPath)).toBe(exportDir);
  expect(fs.readFileSync(result.pdfPath).subarray(0, 4).toString()).toBe(
    '%PDF'
  );
  const preview = app
    .windows()
    .find(p => p.url().includes('/preview/index.html'));
  await expect(
    preview.locator('.paper tr').filter({
      has: preview.getByRole('cell', { name: /^total$/i }),
    })
  ).toContainText('$ 24.68');
  expect(errors).toEqual([]);
});
