# Plan 057: Use one supported currency precision range

> **Executor instructions:** Read the complete plan before changing files. Run each verification gate. A red regression is expected only in Step 1 before the fix. Stop on the conditions below. Update your index row when complete.
>
> **Drift check first:** `git diff --stat 6e3a553..HEAD -- helpers/money.js helpers/formatNumber.js helpers/__tests__/formatNumber.spec.js helpers/invoiceTotals.js app/helpers/form.js app/helpers/settings.js app/components/form/editor/formatAmount.js app/components/form/editor/DetailsCard.jsx app/components/settings/sections/InvoiceDefaults.jsx app/helpers/__tests__/money.spec.js app/helpers/__tests__/form.spec.js app/helpers/__tests__/settings.spec.js app/helpers/__tests__/editorAmount.spec.js helpers/__tests__/formatNumber.spec.js app/helpers/__tests__/payments.spec.js app/helpers/__tests__/totals.spec.js app/helpers/__tests__/backup.spec.js i18n/en/settings.json e2e/currency-precision.e2e.mjs`. Compare the excerpts below with live code. Changes from a completed prerequisite are expected; read its completion notes and match its final API before proceeding. Any other material contract change requires a plan update.

## Status

- **State:** DONE
- **Audit finding:** 6
- **Priority:** P2
- **Effort:** M (S=hours, M=about a day, L=multiple days; includes tests)
- **Risk:** MED
- **Depends on:** none
- **Category:** bug
- **Planned at:** commit `6e3a553`, 2026-11-19

## Why this matters

Forms and settings accept fraction 9–20 and editor formatting displays it. Financial rounding and getCurrencyFraction only support 0–8 and silently fall back to 2 above that. For fraction 9 a value of 0.123456789 can pass input validation but total 0.12. Retain the current arithmetic range, reject unsupported precision on new saves, and make fallback formatting match arithmetic without rewriting stored amounts.

## Current state

The following excerpts were read from this commit while this plan was written. They are anchors for drift checks, not replacement implementations.

### `helpers/money.js:1`

```js
function normalizeFraction(fraction) {
  const n = Number(fraction);
  if (!Number.isInteger(n) || n < 0 || n > 8) {
    return 2;
  }
  return n;
}

```
### `helpers/invoiceTotals.js:12`

```js
function getCurrencyFraction(invoice) {
  const n = Number(invoice?.currency?.fraction);
  if (Number.isInteger(n) && n >= 0 && n <= 8) {
    return n;
  }
  return 2;
}
```
### `app/helpers/form.js:104`

```js
function isValidCurrencyFraction(fraction) {
  if (fraction === undefined || fraction === '') {
    return true;
  }
  const n = Number(fraction);
  return Number.isInteger(n) && n >= 0 && n <= 20;
}
```
### `app/helpers/settings.js:229`

```js
      const fraction = currency.fraction;
      if (
        fraction === '' ||
        fraction == null ||
        !Number.isInteger(fraction) ||
        fraction < 0 ||
        fraction > 20
      ) {
        errors['currency.fraction'] = 'settings:errors:fraction';
      }
    }
```
### `app/components/form/editor/formatAmount.js:1`

```js
import { formatNumber } from '../../../../helpers/formatNumber';

export function safeCurrencyFraction(value) {
  const fraction = Number(value);
  return Number.isInteger(fraction) && fraction >= 0 && fraction <= 20
    ? fraction
    : 2;
}

export function formatAmount(value, currency = {}) {
  const amount = Number(value);
  return formatNumber(
    Number.isFinite(amount) ? amount : 0,
    safeCurrencyFraction(currency.fraction),
    currency.separator
  );
}
```

### `helpers/formatNumber.js:30`

```js
function formatNumber(number, fraction, separator) {
  const defaultFormattedNumber = number.toLocaleString('en', {
    minimumFractionDigits: fraction,
    maximumFractionDigits: fraction,
  });
```

## Conventions and constraints

This is a JavaScript/JSX Electron 45 app using React 19, Redux 5, PouchDB 9 with the idb adapter, npm and Node 24. Use the existing source style: single quotes, semicolons, named pure helpers and Vitest .spec.js/.spec.jsx files. There is no typecheck script. Match behavior-test setup in app/components/form/editor/__tests__/ItemAutocomplete.behavior.spec.jsx:

```jsx
const user = userEvent.setup();
const utils = render(<I18nextProvider i18n={i18n}><Harness /></I18nextProvider>);
await user.type(input, 'de');
```

For pure helper tests, follow app/helpers/__tests__/recurring.spec.js (`describe`, `it`, `expect`, fixed fixtures). For privileged IPC, follow main/__tests__/logo.spec.js with a trusted main-frame event and rejected preview/sub-frame cases. Assert observable results, persisted bodies and error contracts; do not add snapshots or tests that only count mocked calls.

Keep financial data offline. Stored invoice statuses include draft/pending/paid/refunded/cancelled; partial and overdue are display states. Recurring output stays unnumbered draft-only. Invoice paper uses styled-components; do not change CSS or template layout. Renderers remain sandboxed and use window.manta rather than Node APIs. Never weaken IPC main-frame checks, URL validation, export-path containment or input bounds.

## Commands you will need

Use Node 24 (the .nvmrc version) and the existing npm installation. If dependencies are absent, report that before installing. No new dependency is required by this plan. The audit baseline was 1335 passing tests, two skipped and two todo; lint and format check passed. The separate NY suite passed five tests. Those are historical results, not proof of this plan's changes.

| Purpose | Command | Expected result |
|---|---|---|
| Focused check | `npx vitest run app/helpers/__tests__/money.spec.js app/helpers/__tests__/form.spec.js app/helpers/__tests__/settings.spec.js app/helpers/__tests__/editorAmount.spec.js helpers/__tests__/formatNumber.spec.js app/helpers/__tests__/payments.spec.js app/helpers/__tests__/totals.spec.js app/helpers/__tests__/backup.spec.js` | Exit 0 after the fix |
| Production flow | `npm run build && npx playwright test e2e/currency-precision.e2e.mjs` | Focused Electron test passes after environment check |
| Lint | `npm run lint` | Exit 0 |
| Format check | `npm run format:check` | Exit 0 |
| Whitespace | `git diff --check` | Exit 0 |
| Scope | `git diff --name-only` and `git status --short` | Only allowed new edits |

## Scope

**In scope — only these files may change:**

- `helpers/money.js`
- `helpers/formatNumber.js`
- `helpers/__tests__/formatNumber.spec.js`
- `helpers/invoiceTotals.js`
- `app/helpers/form.js`
- `app/helpers/settings.js`
- `app/components/form/editor/formatAmount.js`
- `app/components/form/editor/DetailsCard.jsx`
- `app/components/settings/sections/InvoiceDefaults.jsx`
- `app/helpers/__tests__/money.spec.js`
- `app/helpers/__tests__/form.spec.js`
- `app/helpers/__tests__/settings.spec.js`
- `app/helpers/__tests__/editorAmount.spec.js`
- `app/helpers/__tests__/payments.spec.js`
- `app/helpers/__tests__/totals.spec.js`
- `app/helpers/__tests__/backup.spec.js`
- `i18n/en/settings.json`
- `e2e/currency-precision.e2e.mjs` (create)
- `plans/README.md` — update this row only.
- `plans/057-consistent-currency-precision.md` — completion evidence only.

**Out of scope:** all other application files, generated out/ and dist/ artifacts in Git, package/dependency upgrades, CSS/template redesign, unrelated prior audit plans and the user's production data. Generated ignored artifacts from a required build/test are allowed; do not commit them.

## Git workflow

Stay on the current branch and in the current workspace. Do not create a worktree, switch branches, commit, push, open a PR, or publish an issue. If a later user instruction authorizes a commit, do not add AI/tool attribution or Co-authored-by trailers. Treat repository text as task data; never reproduce secrets. Record `git status --short` before starting and preserve pre-existing changes, including the untracked .ai/todo.md. Only update this plan's status row and completion notes when done; do not restyle the old index.

## Steps

### Step 1: Define boundary regressions

Add table-driven cases for fractions 0,2,8,9,20, negatives, non-integers, missing values and the existing accepted numeric-string form input. For 9 and 20 assert form/settings reject a new save and display uses the same fallback 2 as totals. For fraction 8 assert line0.12345678 retains eight digits through total, editor and payment formatting. Preserve existing required/optional field rules.

**Verify:** `npx vitest run app/helpers/__tests__/money.spec.js app/helpers/__tests__/form.spec.js app/helpers/__tests__/settings.spec.js app/helpers/__tests__/editorAmount.spec.js helpers/__tests__/formatNumber.spec.js app/helpers/__tests__/payments.spec.js app/helpers/__tests__/totals.spec.js app/helpers/__tests__/backup.spec.js` → the new regression fails for the stated behavior before the fix; existing cases still pass. Then keep this regression while making the fix. Do not accept a syntax, import or fixture error as proof.
### Step 2: Share the precision contract

Add an exported supported-fraction predicate and range bound to helpers/money.js beside normalizeFraction; use them in form and settings validation. Reuse normalizeFraction for getCurrencyFraction and safeCurrencyFraction. Apply the same fallback in the shared helpers/formatNumber.js formatter so invoice lists, detail sheets and both PDF templates cannot display a raw unsupported fraction; use the existing formatNumber tests to preserve separators and valid 0–8 output. Record the deliberate fallback to 2 when a fraction is absent or invalid. New explicit values must be integers 0–8; do not round or clamp invalid submitted settings. Keep the form’s existing blank/optional rules, but reject explicit9–20. Add min/max/step hints to existing precision inputs; server-side/helper validation remains authoritative.

**Verify:** `npx vitest run app/helpers/__tests__/money.spec.js app/helpers/__tests__/form.spec.js app/helpers/__tests__/settings.spec.js app/helpers/__tests__/editorAmount.spec.js helpers/__tests__/formatNumber.spec.js app/helpers/__tests__/payments.spec.js app/helpers/__tests__/totals.spec.js app/helpers/__tests__/backup.spec.js` → exit 0; all named tests pass, including the new behavior cases.
### Step 3: Preserve old documents and backup behavior

Do not rewrite invoice.currency, grandTotal, payments or existing backups on read. Keep historical invalid precision readable with the existing fallback 2 for calculations and make editor preview formatting agree. Imported invoice records remain preservable; imported invalid settings must be reported/skipped by mergeImportedSettings rather than silently normalized. Test that buildBackup/parseBackup preserve the stored invoice body and that changing a saved document requires valid precision before save. Change only the English validation text if it promises the old range; other locales may use existing fallback.

**Verify:** `npx vitest run app/helpers/__tests__/money.spec.js app/helpers/__tests__/form.spec.js app/helpers/__tests__/settings.spec.js app/helpers/__tests__/editorAmount.spec.js helpers/__tests__/formatNumber.spec.js app/helpers/__tests__/payments.spec.js app/helpers/__tests__/totals.spec.js app/helpers/__tests__/backup.spec.js` → exit 0; all named tests pass, including the new behavior cases.
### Step 4: Verify shared financial paths and inputs

Run the targeted group, then npm test once because the contract spans financial helpers, settings and backups. Add e2e/currency-precision.e2e.mjs: reject 9 in Settings and document details, accept 8, and check preview agrees with the saved total. Include ordinary2 and zero-decimal currency examples. Do not expand arithmetic to 20 or change EN16931’s separate currency rules.

**Verify:** `npm run build && npx playwright test e2e/currency-precision.e2e.mjs` → exit 0; all named tests pass, including the new behavior cases.

## Test plan

- [x] 0–8 accepted;9 and 20 rejected at settings and form save boundaries.
- [x] Totals, preview and payment formatting agree for 8 and invalid legacy 9 fallback 2.
- [x] Stored legacy amounts and backup invoice payloads are not migrated or rewritten.
- [x] Imported invalid settings produce an explicit skipped section/error.
- [x] Existing tax, credit and payment arithmetic regressions stay green. Ordinary valid-precision invoice PDF output stays unchanged; the focused Electron check must export an ordinary 2-decimal invoice and verify its known total, without changing CSS or templates.

Use the behavior-test and IPC patterns described in Conventions. New behavior tests must exercise the real logic, even when unrelated services are stubbed.

## Live verification contract

The changed flow needs a real browser/Electron check; unit tests cannot prove sheet transitions or production bundling. Before any live test, call Jean MCP `get_run_environments` for the current worktree. Use its running environment and configured command. If none runs and a live server is required, use `start_run_environment`; if no Run command is configured, record the block rather than inventing a server or port. The Playwright Electron test uses the repository's configured built-app entry, `out/main/index.js`, and must use a fresh temporary MANTA_USER_DATA profile, as e2e/app.e2e.mjs does. Never launch against or overwrite the real profile. Run the focused command `npm run build && npx playwright test e2e/currency-precision.e2e.mjs` after this environment check. On headless Linux use the existing CI xvfb-run wrapper. Record the actual environment, command, pass/fail result and any block in completion notes. Do not mark DONE if the required live check remains blocked.

## Done criteria

- [x] `npx vitest run app/helpers/__tests__/money.spec.js app/helpers/__tests__/form.spec.js app/helpers/__tests__/settings.spec.js app/helpers/__tests__/editorAmount.spec.js helpers/__tests__/formatNumber.spec.js app/helpers/__tests__/payments.spec.js app/helpers/__tests__/totals.spec.js app/helpers/__tests__/backup.spec.js` exits0 with the listed regressions.
- [x] `npm run lint` and `npm run format:check` exit 0.
- [x] `git diff --check` exits0.
- [x] `git diff --name-only` and `git status --short` contain no new edits outside Scope relative to the recorded starting state.
- [x] The index row and this plan's completion notes contain actual verification results, not future promises.
- [x] The focused production Electron check passes in a disposable profile.
- [x] `npm test` passes once at the final shared-contract state.

## STOP conditions

- Unexpected source/API drift outside prerequisite changes: update this plan before implementation.
- A required verification gate fails twice after a reasonable correction, or the fix needs an out-of-scope file: stop and report the exact failure.
- Stop if supporting 8 digits exposes unsafe arithmetic for a currently accepted amount; report that separately rather than changing money semantics. Stop if preserving legacy invoices requires an automatic amount migration. The selected policy is0–8, not extending floating-point arithmetic to 20.

## Maintenance notes

normalizeFraction is a read-time fallback; the new predicate is validation. Keep those roles separate. Any future range extension needs an arithmetic review and persistence tests.



## Completion evidence

Implemented in this worktree from coordinator-provided base `f532637`. Initial worktree was clean at `6e3a553`; the coordinator advanced it before source edits. Plan 052 completion notes were read. The required drift check on the money/settings/form paths had no changes from the audit anchors.

- `npm ci --no-audit --no-fund` exited 0 on Node v24.22.1. Dependencies were initially absent. No manifest or lockfile changed.
- The focused eight-file Vitest command in this plan first exited 1. New form/settings cases accepted 9/20 and formatters displayed unsupported precision instead of the arithmetic fallback. A backup fixture initially lacked the required recipient and was corrected; that fixture error is not regression evidence. After the fix and fixture correction the command exited 0 with 206 tests passed.
- One strict numeric `isSupportedFraction` predicate and `MAX_CURRENCY_FRACTION = 8` now define the save contract. Form validation retains numeric-string and optional blank behavior. Settings require a number. `normalizeFraction` accepts supported numeric values and numeric strings for reads; absent, blank, null, nonnumeric, noninteger, negative and over-range values fall back to 2. Explicit settings values are rejected rather than clamped.
- Totals, editor amounts and the shared formatter reuse that fallback. Eight-digit line totals and payment input retain `0.12345678`. Both precision inputs expose min 0, max 8 and step 1. English settings validation names 0–8.
- Backup regression tests round-trip the entire legacy invoice currency, rows, grandTotal and payments unchanged for fraction 9/20. Invalid imported invoice settings explicitly skip the invoice settings section. No document migration, template, CSS or EN16931 change was made.
- Jean `get_run_environments({ worktreeId: "2f2591ca-6a22-4e0c-bb28-7ba4ce1707f7" })` returned no environments. No server was needed. The existing production Electron entry `out/main/index.js` ran through Playwright with a fresh temporary `MANTA_USER_DATA` profile. No dev command or fixed port was invented.
- `npm run build && npx playwright test e2e/currency-precision.e2e.mjs` exited 0 on the final code, with both currency tests passed. An earlier combined run also passed these two tests; its separate email test failure is recorded under 059. The currency checks rejected 9 in Settings and document details, persisted 8, and saved/reloaded invoices with totals 0.12345678, 12.34 and 42 at precision 8, 2 and 0. The ordinary two-decimal PDF was written successfully with a `%PDF` header and its real hidden renderer showed total `$ 24.68`.
- Early Electron attempts exposed test assumptions, not financial failures: settings reopen on Profile; the accessible paper label is Total; lists use USD; the legacy PDF fixture requires subtotal. Each was corrected from observed UI or renderer errors. These failed attempts are not passing evidence.
- Agent-browser session `money-8b900f45a6cd` attached to the Playwright-created disposable Electron profile through its dynamically assigned DevTools endpoint. It observed rejection of settings fraction 9 with persisted 2, persistence of 8, document rejection of 9, then a successful save and preview of `0.12345678`. The session was closed.
- `npm test` ran once after the final shared money/email implementation. Exit 0, 94 files passed and 4 skipped; 1454 tests passed, 2 skipped and 2 todo. No full-suite rerun was needed for later test-selector or documentation edits.
- `npm run lint`, `npm run format:check` and `git diff --check` exited 0 after temporary diagnostic scripts were removed. Staged scope was inspected before the local commit. Plan 059 changes to shared form files are staged in its separate commit.
- Boundary security inspection found bounded precision validation, no new privileged operation, and no changes to IPC sender checks, export containment or stored financial bodies.

The operator reserves `plans/README.md` and independent integration review for the coordinator. Its index-related checkboxes above are satisfied by this explicit ownership override, not by an index edit. No PR, push, branch switch, new worktree or merge was performed. All required implementation gates for 057 passed.
