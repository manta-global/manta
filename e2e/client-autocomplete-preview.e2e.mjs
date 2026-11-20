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

test('saving a typed new client opens preview without reopening client suggestions', async () => {
  userData = fs.mkdtempSync(path.join(os.tmpdir(), 'manta-client-preview-'));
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
  page.on('pageerror', error => errors.push(error.message));
  const nav = name =>
    page
      .locator('[data-slot="sidebar"]')
      .getByRole('button', { name, exact: true });
  const preview = page.locator('[data-slot="sheet-content"]').filter({
    has: page.getByRole('heading', { name: /^Preview INV-/ }),
  });
  const client = page.locator('#client-fullname');
  const save = page.getByRole('button', {
    name: 'Save & Preview',
    exact: true,
  });

  await nav('New Invoice').click();
  await page.locator('#client-email').fill('typed-client@example.com');
  await page.getByLabel('Description for item 1').fill('Client preview work');
  await page.getByLabel('Price for item 1').fill('25');
  await page.getByLabel('Quantity for item 1').fill('1');
  // Type last: the no-match input must still own focus when save begins.
  await client.pressSequentially('Typed Preview Client');
  await expect(client).toBeFocused();
  await expect(client).toHaveAttribute('aria-expanded', 'false');
  await save.click();

  await expect(preview).toBeVisible();
  await expect(client).toHaveValue('');
  await expect(client).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(preview.locator('.paper')).toContainText('Typed Preview Client');
  await expect(preview.locator('.paper')).toContainText(
    'typed-client@example.com'
  );
  // One Escape must close the drawer itself, without a popup consuming it.
  await page.keyboard.press('Escape');
  await expect(preview).toBeHidden();

  await page.reload();
  await nav('Invoices').click();
  const invoice = page
    .locator('table tbody tr')
    .filter({ hasText: 'Typed Preview Client' });
  await expect(invoice).toContainText('Pending');
  await invoice.click();
  const detail = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Edit', exact: true }) });
  await detail.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(client).toHaveValue('Typed Preview Client');
  await expect(
    page.locator('[data-slot="card"]').filter({ has: client })
  ).toContainText('typed-client@example.com');

  // The persisted client is still available through normal keyboard selection.
  await nav('New Invoice').click();
  await client.fill('Typed');
  await expect(page.getByRole('option')).toContainText(
    'typed-client@example.com'
  );
  await client.press('ArrowDown');
  await client.press('Enter');
  await expect(client).toHaveValue('Typed Preview Client');
  await expect(client).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#client-email')).toHaveCount(0);
  expect(errors).toEqual([]);
});
