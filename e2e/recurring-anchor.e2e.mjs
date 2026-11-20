import { test, expect, _electron as electron } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

let app;
let userData;

const sourceInvoice = {
  _id: 'anchor-source-invoice',
  docType: 'invoice',
  status: 'draft',
  issuedAt: new Date(2026, 0, 31, 12).valueOf(),
  created_at: new Date(2026, 0, 31, 12).valueOf(),
  recipient: { fullname: 'Anchor Client', email: 'anchor@example.com' },
  subtotal: 100,
  grandTotal: 100,
  rows: [
    {
      id: 'line-1',
      description: 'Monthly service',
      quantity: 1,
      price: 100,
      subtotal: 100,
    },
  ],
  currency: {
    code: 'USD',
    placement: 'before',
    separator: 'commaDot',
    fraction: 2,
  },
};

test.afterEach(async () => {
  await app?.close();
  if (userData) fs.rmSync(userData, { recursive: true, force: true });
});

async function openExports(page) {
  await page
    .locator('[data-slot="sidebar"]')
    .getByRole('button', { name: 'Settings', exact: true })
    .click();
  await page
    .getByRole('navigation', { name: 'Settings' })
    .getByRole('button', { name: 'Exports', exact: true })
    .click();
}

async function expectMonthEndPreview(sheet) {
  await expect(sheet.locator('li')).toHaveText([
    '02/28/2026',
    '03/31/2026',
    '04/30/2026',
  ]);
}

test('Make Recurring preserves January 31 through save, rename and reload', async () => {
  userData = fs.mkdtempSync(path.join(os.tmpdir(), 'manta-recurring-anchor-'));
  const importPath = path.join(userData, 'source.json');
  const exportPath = path.join(userData, 'saved.json');
  // Import an unnumbered synthetic draft so setup consumes no invoice numbers.
  fs.writeFileSync(
    importPath,
    JSON.stringify({
      app: 'Manta',
      version: 6,
      invoices: [sourceInvoice],
      contacts: [],
      items: [],
      recurring: [],
    })
  );
  app = await electron.launch({
    args: [
      'out/main/index.js',
      ...(process.platform === 'linux' ? ['--no-sandbox'] : []),
    ],
    env: { ...process.env, MANTA_USER_DATA: userData, NODE_ENV: 'production' },
    colorScheme: null,
  });
  let page;
  await expect
    .poll(
      async () => {
        for (const candidate of app.windows()) {
          if ((await candidate.title()) === 'Manta') page = candidate;
        }
        return Boolean(page);
      },
      { timeout: 30_000 }
    )
    .toBe(true);
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.clock.setFixedTime(new Date(2026, 0, 31, 12));
  await app.evaluate(
    ({ BrowserWindow, dialog }, { importPath, exportPath }) => {
      const main = BrowserWindow.getAllWindows().find(
        win => win.getTitle() === 'Manta'
      );
      main.setBounds({ x: 50, y: 50, width: 1280, height: 800 });
      main.show();
      main.focus();
      dialog.showOpenDialog = async () => ({
        canceled: false,
        filePaths: [importPath],
      });
      dialog.showSaveDialog = async () => ({
        canceled: false,
        filePath: exportPath,
      });
    },
    { importPath, exportPath }
  );
  const numberingBefore = await page.evaluate(() =>
    window.manta.settings.get('invoice.numbering')
  );
  await openExports(page);
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  const importSheet = page.getByRole('dialog', { name: 'Import Backup' });
  await expect(importSheet).toBeVisible();
  await importSheet
    .getByRole('button', { name: 'Import', exact: true })
    .click();
  await expect(importSheet).toBeHidden();
  await expect(
    page.getByText('Imported 1 new and replaced 0 items. Skipped 0.')
  ).toBeVisible();

  const sidebar = page.locator('[data-slot="sidebar"]');
  await sidebar.getByRole('button', { name: 'Invoices', exact: true }).click();
  await page
    .getByRole('row')
    .filter({ hasText: 'Anchor Client' })
    .getByRole('button', { name: 'Invoice Actions' })
    .click();
  await page
    .getByRole('menuitem', { name: 'Make Recurring', exact: true })
    .click();
  const sheet = page.getByRole('dialog', {
    name: 'New Recurring Invoice',
    exact: true,
  });
  await expectMonthEndPreview(sheet);
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByText('Recurring invoice saved')).toBeVisible();

  await page.getByRole('row').filter({ hasText: 'Anchor Client' }).click();
  await page
    .getByRole('button', { name: 'Edit Schedule', exact: true })
    .click();
  const edit = page.getByRole('dialog', {
    name: 'Edit Recurring Invoice',
    exact: true,
  });
  await expectMonthEndPreview(edit);
  await edit.locator('#recurring-name').fill('Renamed month end');
  await edit.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(edit).toBeHidden();
  await expect(
    page.getByRole('row').filter({ hasText: 'Renamed month end' })
  ).toBeVisible();

  await page.reload();
  await sidebar.getByRole('button', { name: 'Recurring', exact: true }).click();
  await page.getByRole('row').filter({ hasText: 'Renamed month end' }).click();
  await page
    .getByRole('button', { name: 'Edit Schedule', exact: true })
    .click();
  await expectMonthEndPreview(edit);
  await edit.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(edit).toBeHidden();
  await openExports(page);
  await page
    .getByRole('button', { name: 'Export Backup…', exact: true })
    .click();
  await expect(page.getByText('Backup Saved', { exact: true })).toBeVisible();
  const saved = JSON.parse(fs.readFileSync(exportPath, 'utf8'));
  expect(saved.recurring).toHaveLength(1);
  expect(saved.recurring[0]).toMatchObject({
    name: 'Renamed month end',
    anchorDay: 31,
    startDate: '2026-02-28',
    nextDate: '2026-02-28',
    sourceInvoiceId: sourceInvoice._id,
  });
  expect(saved.invoices).toHaveLength(1);
  expect(saved.invoices[0]).toMatchObject({
    _id: sourceInvoice._id,
    status: 'draft',
  });
  expect(saved.invoices[0].invoiceID).toBeUndefined();
  expect(saved.settings.invoice.numbering).toEqual(numberingBefore);
  expect(pageErrors).toEqual([]);
});
