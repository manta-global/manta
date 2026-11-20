import { test, expect, _electron as electron } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

let app;
let page;
let userData;
const errors = [];

test.describe.configure({ mode: 'serial' });

async function launch() {
  app = await electron.launch({
    args: [
      'out/main/index.js',
      ...(process.platform === 'linux' ? ['--no-sandbox'] : []),
    ],
    env: { ...process.env, MANTA_USER_DATA: userData, NODE_ENV: 'production' },
    colorScheme: null,
  });
  const watch = p => p.on('pageerror', error => errors.push(error.message));
  app.windows().forEach(watch);
  app.on('window', watch);
  await expect
    .poll(
      async () => {
        for (const p of app.windows()) {
          if ((await p.title()) === 'Manta') page = p;
        }
        return Boolean(page);
      },
      { timeout: 30_000 }
    )
    .toBe(true);
  await app.evaluate(({ BrowserWindow }) => {
    const main = BrowserWindow.getAllWindows().find(
      w => w.getTitle() === 'Manta'
    );
    main.setBounds({ x: 40, y: 40, width: 1280, height: 900 });
    main.show();
    main.focus();
  });
  await expect(
    page.getByRole('heading', { name: 'Dashboard', exact: true })
  ).toBeVisible();
}

test.beforeAll(async () => {
  userData = fs.mkdtempSync(path.join(os.tmpdir(), 'manta-invoice-details-'));
  await launch();
});

test.afterAll(async () => {
  await app?.close();
  if (userData) fs.rmSync(userData, { recursive: true, force: true });
});

async function navigate(name) {
  await page
    .locator('[data-slot="sidebar"]')
    .getByRole('button', { name, exact: true })
    .click();
}

function invoiceSheet(number) {
  return page.getByRole('dialog', { name: `Invoice ${number}`, exact: true });
}

async function closeSheet(sheet) {
  await sheet
    .getByRole('button', { name: 'Close', exact: true })
    .first()
    .click();
  await expect(sheet).toBeHidden();
}

async function reactInput(locator, value) {
  await locator.evaluate((el, next) => {
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value'
    ).set;
    setter.call(el, next);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

async function createInvoice(number, client) {
  await navigate('New Invoice');
  await reactInput(page.locator('#client-fullname'), client);
  await reactInput(
    page.locator('#client-email'),
    `${number.toLowerCase()}@example.com`
  );
  await reactInput(page.locator('#invoice-number'), number);
  await reactInput(
    page.getByLabel('Description for item 1'),
    'Synthetic service'
  );
  await reactInput(page.getByLabel('Price for item 1'), '100');
  await reactInput(page.getByLabel('Quantity for item 1'), '1');
  await page
    .getByRole('button', { name: 'Save & Preview', exact: true })
    .click();
  const preview = page.getByRole('dialog', {
    name: `Preview ${number}`,
    exact: true,
  });
  await expect(preview).toBeVisible();
  await closeSheet(preview);
  await navigate('Invoices');
  await page.getByRole('tab', { name: /^Invoices/ }).click();
}

async function createCreditedInvoice(number, client, creditAmount) {
  await createInvoice(number, client);
  await page.getByRole('row').filter({ hasText: number }).click();
  const detail = invoiceSheet(number);
  await detail.getByRole('button', { name: 'Invoice Actions' }).click();
  await page
    .getByRole('menuitem', { name: 'Create Credit Note', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'New Credit Note', exact: true })
  ).toBeVisible();
  await page.getByLabel('Price for item 1').fill(String(creditAmount));
  await page
    .getByRole('button', { name: 'Issue Credit Note', exact: true })
    .click();
  await expect(page.getByRole('dialog', { name: /^Preview / })).toBeVisible();
  await closeSheet(page.getByRole('dialog', { name: /^Preview / }));
  await navigate('Invoices');
  await page.getByRole('tab', { name: /^Invoices/ }).click();
}

async function assertCreditContext(sheet, balance, credit) {
  await expect(
    sheet
      .getByText('Balance Due', { exact: true })
      .last()
      .locator('..')
      .locator('dd')
  ).toHaveText(balance);
  await expect(
    sheet.getByText('Credited', { exact: true }).locator('..').locator('dd')
  ).toHaveText(credit);
  await expect(
    sheet.getByRole('heading', { name: 'Credit Notes', exact: true })
  ).toBeVisible();
  const canPay = sheet.getByRole('button', {
    name: 'Record Payment…',
    exact: true,
  });
  if (balance === '0.00') await expect(canPay).toHaveCount(0);
  else await expect(canPay).toBeVisible();
  await sheet.getByRole('button', { name: 'Invoice Actions' }).click();
  await expect(
    page.getByRole('menu', { name: 'Invoice Actions', exact: true })
  ).toBeVisible();
  const create = page.getByRole('menuitem', {
    name: 'Create Credit Note',
    exact: true,
  });
  if (balance === '0.00') await expect(create).toHaveCount(0);
  else await expect(create).toBeVisible();
  await page.keyboard.press('Escape');
}

test('invoice, client and Dashboard entry points show credit context and Dashboard opens linked notes', async () => {
  test.setTimeout(120_000);
  await createCreditedInvoice('INV-PARTIAL', 'Partial Credit Client', 30);
  await createCreditedInvoice('INV-FULL', 'Full Credit Client', 100);
  for (const [number, client, balance, credit] of [
    ['INV-PARTIAL', 'Partial Credit Client', '70.00', '30.00'],
    ['INV-FULL', 'Full Credit Client', '0.00', '100.00'],
  ]) {
    await navigate('Invoices');
    await page.getByRole('tab', { name: /^Invoices/ }).click();
    await page.getByRole('row').filter({ hasText: number }).click();
    await assertCreditContext(invoiceSheet(number), balance, credit);
    await closeSheet(invoiceSheet(number));
    await navigate('Clients');
    await page.getByRole('row').filter({ hasText: client }).click();
    const clientSheet = page.getByRole('dialog', { name: client, exact: true });
    await clientSheet.getByRole('button', { name: new RegExp(number) }).click();
    await assertCreditContext(invoiceSheet(number), balance, credit);
    await closeSheet(invoiceSheet(number));
    await closeSheet(clientSheet);
    await navigate('Dashboard');
    await page
      .getByRole('button', { name: new RegExp(number) })
      .first()
      .click();
    const dashboardSheet = invoiceSheet(number);
    await assertCreditContext(dashboardSheet, balance, credit);
    const creditNumber = await dashboardSheet.getByText(/^CN-/).innerText();
    await dashboardSheet
      .getByRole('button', { name: new RegExp(creditNumber) })
      .click();
    await expect(dashboardSheet).toBeHidden();
    const creditSheet = page.getByRole('dialog', {
      name: `Credit Note ${creditNumber}`,
      exact: true,
    });
    await expect(creditSheet).toBeVisible();
    await closeSheet(creditSheet);
    await expect(
      page.getByRole('tab', { name: /Credit Notes/, selected: true })
    ).toBeVisible();
    await expect(
      page.getByRole('row').filter({ hasText: creditNumber })
    ).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('detail and row payment forms retain edited fields and persist each payment once', async () => {
  await navigate('Invoices');
  await page.getByRole('tab', { name: /^Invoices/ }).click();
  await page.getByRole('row').filter({ hasText: 'INV-PARTIAL' }).click();
  let detail = invoiceSheet('INV-PARTIAL');
  await detail
    .getByRole('button', { name: 'Record Payment…', exact: true })
    .click();
  const payment = page.getByRole('dialog', {
    name: 'Record Payment',
    exact: true,
  });
  await expect(payment.getByLabel('Amount', { exact: true })).toHaveValue(
    '70.00'
  );
  await payment.getByLabel('Amount', { exact: true }).fill('25');
  await payment
    .getByLabel('Note', { exact: true })
    .fill('Synthetic partial transfer');
  await payment.getByRole('combobox').click();
  await page.getByRole('option', { name: 'Cash', exact: true }).click();
  const yesterday = await page.evaluate(() => {
    const today = new Date();
    const day = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - 1
    );
    return {
      key: day.toLocaleDateString(),
      formatted: `${String(day.getMonth() + 1).padStart(2, '0')}/${String(day.getDate()).padStart(2, '0')}/${day.getFullYear()}`,
      previousMonth: day.getMonth() !== today.getMonth(),
    };
  });
  await payment.getByLabel('Payment Date').click();
  const calendar = page.locator('[data-slot="calendar"]');
  if (yesterday.previousMonth)
    await calendar.locator('.rdp-button_previous').click();
  await calendar.locator(`button[data-day="${yesterday.key}"]`).click();
  await payment.getByLabel('Payment Date').click();
  await expect(calendar).toBeHidden();
  await expect(payment.getByLabel('Amount', { exact: true })).toHaveValue('25');
  await expect(payment.getByLabel('Note', { exact: true })).toHaveValue(
    'Synthetic partial transfer'
  );
  await expect(payment.getByRole('combobox')).toContainText('Cash');
  await expect(payment.getByLabel('Payment Date')).toHaveText(
    yesterday.formatted
  );
  await payment
    .getByRole('button', { name: 'Record Payment', exact: true })
    .click();
  await expect(payment).toBeHidden();
  await expect(
    detail.getByRole('button', { name: /^Remove Payment of / })
  ).toHaveCount(1);
  const savedPayment = detail
    .getByRole('listitem')
    .filter({ hasText: 'Synthetic partial transfer' });
  await expect(savedPayment).toHaveCount(1);
  await expect(savedPayment).toContainText('Cash');
  await expect(savedPayment).toContainText(yesterday.formatted);
  await closeSheet(detail);
  await page.getByRole('row').filter({ hasText: 'INV-PARTIAL' }).click();
  detail = invoiceSheet('INV-PARTIAL');
  await expect(
    detail.getByRole('button', { name: /^Remove Payment of / })
  ).toHaveCount(1);
  await expect(
    detail
      .getByText('Balance Due', { exact: true })
      .last()
      .locator('..')
      .locator('dd')
  ).toHaveText('45.00');
  await closeSheet(detail);

  await page
    .getByRole('row')
    .filter({ hasText: 'INV-PARTIAL' })
    .getByRole('button', { name: 'Invoice Actions' })
    .click();
  await page
    .getByRole('menuitem', { name: 'Record Payment…', exact: true })
    .click();
  await expect(payment.getByLabel('Amount', { exact: true })).toHaveValue(
    '45.00'
  );
  await expect(payment.getByLabel('Note', { exact: true })).toHaveValue('');
  await payment.getByLabel('Amount', { exact: true }).fill('5');
  await payment
    .getByLabel('Note', { exact: true })
    .fill('Synthetic row payment');
  await payment
    .getByRole('button', { name: 'Record Payment', exact: true })
    .click();
  await expect(payment).toBeHidden();

  await app.close();
  page = null;
  await launch();
  await navigate('Invoices');
  await page.getByRole('tab', { name: /^Invoices/ }).click();
  await page.getByRole('row').filter({ hasText: 'INV-PARTIAL' }).click();
  detail = invoiceSheet('INV-PARTIAL');
  await expect(
    detail.getByRole('button', { name: /^Remove Payment of / })
  ).toHaveCount(2);
  await expect(
    detail
      .getByRole('listitem')
      .filter({ hasText: 'Synthetic partial transfer' })
  ).toHaveCount(1);
  await expect(
    detail.getByRole('listitem').filter({ hasText: 'Synthetic row payment' })
  ).toHaveCount(1);
  await expect(
    detail
      .getByText('Balance Due', { exact: true })
      .last()
      .locator('..')
      .locator('dd')
  ).toHaveText('40.00');
  await closeSheet(detail);
  expect(errors).toEqual([]);
});

test('linked drawers survive both list views and filters, while deletion and keyboard close still work', async () => {
  await navigate('Invoices');
  const search = page.getByRole('searchbox', { name: 'Filter Invoices' });
  await search.fill('INV-PARTIAL');
  await page
    .getByRole('toolbar')
    .getByRole('button', { name: 'Status', exact: true })
    .click();
  await page.getByRole('option', { name: /^Outstanding/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-slot="popover-content"]')).toBeHidden();
  await page
    .getByRole('toolbar')
    .getByRole('button', { name: 'Client', exact: true })
    .click();
  await page.getByRole('option', { name: /^Partial Credit Client/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-slot="popover-content"]')).toBeHidden();
  await page.getByRole('button', { name: 'INV-PARTIAL', exact: true }).click();
  const detail = invoiceSheet('INV-PARTIAL');
  const credit = page.getByRole('dialog', {
    name: 'Credit Note CN-0001',
    exact: true,
  });
  await detail.getByRole('button', { name: /^CN-0001/ }).click();
  await expect(detail).toBeHidden();
  await expect(credit).toHaveAttribute('data-open', '');
  await credit
    .getByRole('button', { name: /^Credits Invoice INV-PARTIAL/ })
    .click();
  await expect(credit).toBeHidden();
  await expect(detail).toHaveAttribute('data-open', '');
  await page.keyboard.press('Escape');
  await expect(detail).toBeHidden();
  await expect(search).toHaveValue('INV-PARTIAL');
  await expect(
    page
      .getByRole('toolbar')
      .getByRole('button', { name: /Status.*Outstanding/ })
  ).toBeVisible();
  await expect(
    page
      .getByRole('toolbar')
      .getByRole('button', { name: /Client.*Partial Credit Client/ })
  ).toBeVisible();
  await expect(page.getByRole('tab', { name: /^Invoices/ })).toHaveAttribute(
    'aria-selected',
    'true'
  );

  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.getByRole('tab', { name: /^Credit Notes/ }).click();
  await search.fill('CN-0001');
  await page.getByRole('button', { name: 'CN-0001', exact: true }).click();
  await credit
    .getByRole('button', { name: /^Credits Invoice INV-PARTIAL/ })
    .click();
  await expect(credit).toBeHidden();
  await expect(detail).toHaveAttribute('data-open', '');
  await detail.getByRole('button', { name: /^CN-0001/ }).click();
  await expect(detail).toBeHidden();
  await expect(credit).toHaveAttribute('data-open', '');
  await page.keyboard.press('Escape');
  await expect(credit).toBeHidden();
  await expect(search).toHaveValue('CN-0001');
  await expect(
    page.getByRole('tab', { name: /^Credit Notes/ })
  ).toHaveAttribute('aria-selected', 'true');

  await createInvoice('INV-DELETE', 'Deletion Client');
  const rowButton = page.getByRole('button', {
    name: 'INV-DELETE',
    exact: true,
  });
  const deletable = invoiceSheet('INV-DELETE');
  await rowButton.click();
  await expect(deletable).toHaveAttribute('data-open', '');
  await page.keyboard.press('Escape');
  await expect(deletable).toBeHidden();
  await expect(rowButton).toBeFocused();
  await rowButton.click();
  await deletable.getByRole('button', { name: 'Invoice Actions' }).click();
  await page.getByRole('menuitem', { name: 'Delete', exact: true }).click();
  await expect(deletable).toBeHidden();
  await expect(
    page.getByRole('heading', { name: 'Invoice deleted', exact: true })
  ).toBeVisible();
  await expect(rowButton).toHaveCount(0);
  expect(errors).toEqual([]);
});
