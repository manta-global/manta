import { test, expect, _electron as electron } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

let app;
let userData;

test.afterAll(async () => {
  await app?.close();
  if (userData) fs.rmSync(userData, { recursive: true, force: true });
});

test('plus aliases survive contact and new-recipient invoice saves', async () => {
  userData = fs.mkdtempSync(path.join(os.tmpdir(), 'manta-email-alias-'));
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
    .poll(async () => {
      page = app.windows().find(p => p.url().includes('/app/index.html'));
      return page?.title();
    })
    .toBe('Manta');
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows().find(
      w => w.getTitle() === 'Manta'
    );
    win.setBounds({ x: 20, y: 20, width: 1450, height: 950 });
    win.show();
    win.focus();
  });
  const nav = name =>
    page
      .locator('[data-slot="sidebar"]')
      .getByRole('button', { name, exact: true });
  await nav('Clients').click();
  await page
    .getByRole('button', { name: 'New Client', exact: true })
    .first()
    .click();
  const create = page.getByRole('dialog', { name: 'New Client', exact: true });
  await create.getByLabel('Full Name', { exact: false }).fill('Alias Contact');
  await create
    .getByLabel('Email', { exact: false })
    .fill('billing+accounts@example.com');
  await create.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(create).toBeHidden();
  await page.reload();
  await nav('Clients').click();
  await page
    .locator('table tbody tr')
    .filter({ hasText: 'Alias Contact' })
    .click();
  const detail = page.getByRole('dialog', {
    name: 'Alias Contact',
    exact: true,
  });
  await expect(detail).toContainText('billing+accounts@example.com');
  await detail.getByRole('button', { name: 'Edit', exact: true }).click();
  const edit = page.getByRole('dialog', { name: 'Edit Client', exact: true });
  await expect(edit.getByLabel('Email', { exact: false })).toHaveValue(
    'billing+accounts@example.com'
  );
  await edit.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(edit).toBeHidden();

  await nav('New Invoice').click();
  await page.locator('#client-fullname').fill('New Alias Recipient');
  await page.locator('#client-email').fill('invoices+new@example.com');
  await page.getByLabel('Description for item 1').fill('Alias invoice work');
  await page.getByLabel('Price for item 1').fill('25');
  await page.getByLabel('Quantity for item 1').fill('1');
  await page
    .getByRole('button', { name: 'Save & Preview', exact: true })
    .click();
  const preview = page
    .locator('[data-slot="sheet-content"]')
    .filter({ has: page.getByRole('heading', { name: /^Preview INV-/ }) });
  await expect(preview).toBeVisible();
  await expect(preview).toContainText('invoices+new@example.com');
  // The preview opens when the invoice write finishes. The new client
  // write finishes after that. Reload only after the client exists.
  await expect(page.getByText('Client saved', { exact: true })).toBeAttached();
  await page.reload();
  await nav('Invoices').click();
  const invoice = page
    .locator('table tbody tr')
    .filter({ hasText: 'New Alias Recipient' });
  await expect(invoice).toContainText('Pending');
  await invoice.click();
  const invoiceDetail = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Edit', exact: true }) });
  await invoiceDetail
    .getByRole('button', { name: 'Edit', exact: true })
    .click();
  await expect(
    page
      .locator('[data-slot="card"]')
      .filter({ has: page.locator('#client-fullname') })
      .getByText('invoices+new@example.com', { exact: true })
  ).toBeVisible();
  expect(errors).toEqual([]);
});
