import { test, expect, _electron as electron } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Fixed expectations from the installed Moment 2.31.0 locale definitions.
const LOCALES = [
  ['en', 'January'],
  ['de', 'Januar'],
  ['fr', 'janvier'],
  ['id', 'Januari'],
  ['it', 'gennaio'],
  ['sk', 'január'],
  ['ur-PK', 'جنوری'],
  ['zh-CN', '一月'],
  ['vi', 'tháng 1'],
];
const languageName = code =>
  JSON.parse(fs.readFileSync(`i18n/${code}/settings.json`, 'utf8')).fields
    .language[code];
const FIXED_DATE = new Date(2026, 0, 15, 12);
let app;
let userData;
let main;
let preview;
const errors = [];

async function selectLanguage(select, code) {
  if ((await select.innerText()).includes(languageName(code))) return;
  await select.click();
  await main
    .getByRole('option', { name: languageName(code), exact: true })
    .click();
}

async function reactInput(locator, value) {
  await locator.evaluate((el, v) => {
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value'
    ).set;
    setter.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

async function createInvoice(name) {
  const sidebar = main.locator('[data-slot="sidebar"]');
  await sidebar
    .getByRole('button', { name: 'New Invoice', exact: true })
    .click();
  await expect(main.locator('#client-fullname')).toBeVisible();
  await reactInput(main.locator('#client-fullname'), name);
  await reactInput(main.locator('#client-email'), 'locales@example.com');
  await reactInput(
    main.getByLabel('Description for item 1'),
    'Locale verification'
  );
  await reactInput(main.getByLabel('Price for item 1'), '12.50');
  await reactInput(main.getByLabel('Quantity for item 1'), '2');
  await main
    .getByRole('button', { name: 'Save & Preview', exact: true })
    .click();
  const drawer = main.getByRole('dialog', { name: /^Preview INV-/ });
  await expect(drawer).toBeVisible();
  return drawer;
}

async function saveStyle(drawer, code, date) {
  const save = drawer.getByRole('button', { name: /^save style$/i });
  if (await save.isEnabled()) {
    await save.click();
    await expect(
      drawer.getByText('This document has its own style.', { exact: true })
    ).toBeVisible();
  }
  await expect(save).toBeDisabled();
  await expect(drawer.getByRole('combobox').nth(0)).toContainText(
    languageName(code)
  );
  await expect(drawer.getByRole('combobox').nth(1)).toContainText(date);
}

test.beforeEach(async () => {
  errors.length = 0;
  userData = fs.mkdtempSync(path.join(os.tmpdir(), 'manta-date-locales-'));
  fs.writeFileSync(
    path.join(userData, 'Settings'),
    JSON.stringify({
      general: { language: 'en', previewPDF: false },
      invoice: { dateFormat: 'DD/MMMM/YYYY', exportDir: userData },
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
  const watch = page =>
    page.on('pageerror', error => errors.push(error.message));
  app.windows().forEach(watch);
  app.on('window', watch);
  await expect
    .poll(
      async () => {
        for (const page of app.windows()) {
          const title = await page.title();
          if (title === 'Manta') main = page;
          if (title === 'Previewer') preview = page;
        }
        return Boolean(main && preview);
      },
      { timeout: 30_000 }
    )
    .toBe(true);
  await main.clock.setFixedTime(FIXED_DATE);
  await preview.clock.setFixedTime(FIXED_DATE);
  await app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows().find(
      w => w.getTitle() === 'Manta'
    );
    win.setBounds({ x: 50, y: 50, width: 1280, height: 900 });
    win.show();
    win.focus();
  });
});

test.afterEach(async () => {
  try {
    await app?.close();
  } finally {
    if (userData) fs.rmSync(userData, { recursive: true, force: true });
    app = main = preview = undefined;
  }
});

for (const [code, month] of LOCALES) {
  test(`${code}: settings, main drawer and production PDF renderer localize January`, async () => {
    const expectedDate = `15/${month}/2026`;
    const sidebar = main.locator('[data-slot="sidebar"]');
    await sidebar
      .getByRole('button', { name: 'Settings', exact: true })
      .click();
    await main
      .getByRole('navigation', { name: 'Settings' })
      .getByRole('button', { name: 'Languages', exact: true })
      .click();
    const language = main.getByRole('combobox').nth(0);
    const dateFormat = main.getByRole('combobox').nth(1);
    await selectLanguage(language, code);
    await expect(main.locator('html')).toHaveAttribute('lang', code);
    await expect(main.locator('html')).toHaveAttribute(
      'dir',
      code === 'ur-PK' ? 'rtl' : 'ltr'
    );
    await expect
      .soft(dateFormat)
      .toContainText(`${expectedDate} (DD/MMMM/YYYY)`);
    await expect
      .poll(() =>
        main.evaluate(() => window.manta.settings.get('general.language'))
      )
      .toBe(code);

    // The document must keep its own language while the app is English.
    await selectLanguage(language, 'en');
    await expect(main.locator('html')).toHaveAttribute('lang', 'en');
    const drawer = await createInvoice(`Locale ${code}`);
    await selectLanguage(drawer.getByRole('combobox').nth(0), code);
    await expect.soft(drawer.locator('.paper')).toContainText(expectedDate);
    await expect(drawer.locator('.paper')).toContainText('$ 25.00');
    await saveStyle(drawer, code, expectedDate);
    await drawer
      .getByRole('button', { name: 'Export PDF', exact: true })
      .click();
    await expect(main.getByText(/^file exported$/i)).toBeVisible();
    await expect
      .soft(preview.locator('.print-area'))
      .toContainText(expectedDate);
    await expect(preview.locator('.print-area')).toContainText('$ 25.00');
    await expect(main.locator('html')).toHaveAttribute('lang', 'en');
    expect(
      fs.readdirSync(userData).filter(file => file.endsWith('.pdf'))
    ).toHaveLength(1);
    const pdf = fs.readdirSync(userData).find(file => file.endsWith('.pdf'));
    expect(
      fs.readFileSync(path.join(userData, pdf)).subarray(0, 4).toString()
    ).toBe('%PDF');

    // Numeric tokens and the amount survive a document-only format change.
    await drawer.getByRole('combobox').nth(1).click();
    await main
      .getByRole('option', { name: '01/15/2026 (MM/DD/YYYY)', exact: true })
      .click();
    await expect(drawer.locator('.paper')).toContainText('01/15/2026');
    await expect(drawer.locator('.paper')).toContainText('$ 25.00');
    await saveStyle(drawer, code, '01/15/2026');
    await drawer
      .getByRole('button', { name: 'Export PDF', exact: true })
      .click();
    await expect(preview.locator('.print-area')).toContainText('01/15/2026');
    await expect(preview.locator('.print-area')).toContainText('$ 25.00');
    expect(
      await main.evaluate(() => window.manta.settings.get('invoice.dateFormat'))
    ).toBe('DD/MMMM/YYYY');
    expect(errors).toEqual([]);
  });
}

test('German to French to English switches and successive document exports keep their own language', async () => {
  const sidebar = main.locator('[data-slot="sidebar"]');
  await sidebar.getByRole('button', { name: 'Settings', exact: true }).click();
  await main
    .getByRole('navigation', { name: 'Settings' })
    .getByRole('button', { name: 'Languages', exact: true })
    .click();
  for (const [code, month] of [
    ['de', 'Januar'],
    ['fr', 'janvier'],
    ['en', 'January'],
  ]) {
    await selectLanguage(main.getByRole('combobox').nth(0), code);
    await expect(main.locator('html')).toHaveAttribute('lang', code);
    await expect(main.getByRole('combobox').nth(1)).toContainText(
      `15/${month}/2026 (DD/MMMM/YYYY)`
    );
  }
  for (const [code, month] of [
    ['fr', 'janvier'],
    ['de', 'Januar'],
    ['en', 'January'],
  ]) {
    const drawer = await createInvoice(`Sequential ${code}`);
    await selectLanguage(drawer.getByRole('combobox').nth(0), code);
    await expect(drawer.locator('.paper')).toContainText(`15/${month}/2026`);
    await saveStyle(drawer, code, `15/${month}/2026`);
    await drawer
      .getByRole('button', { name: 'Export PDF', exact: true })
      .click();
    await expect(preview.locator('.print-area')).toContainText(
      `Sequential ${code}`
    );
    await expect(preview.locator('.print-area')).toContainText(
      `15/${month}/2026`
    );
    await expect(preview.locator('.print-area')).toContainText('$ 25.00');
    await expect(main.locator('html')).toHaveAttribute('lang', 'en');
    await drawer
      .getByRole('button', { name: 'Close', exact: true })
      .first()
      .click();
    await expect(drawer).toBeHidden();
  }
  // The last file can still be on its way to the disk.
  await expect
    .poll(
      () => fs.readdirSync(userData).filter(file => file.endsWith('.pdf')),
      { timeout: 30_000 }
    )
    .toHaveLength(3);
  expect(errors).toEqual([]);
});
