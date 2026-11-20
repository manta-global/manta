# Plan 057: Use one supported currency precision range

> **Executor instructions:** Read the complete plan before changing files. Run each verification gate. A red regression is expected only in Step 1 before the fix. Stop on the conditions below. Update your index row when complete.
>
> **Drift check first:** `git diff --stat 6e3a553..HEAD -- helpers/money.js helpers/formatNumber.js helpers/__tests__/formatNumber.spec.js helpers/invoiceTotals.js app/helpers/form.js app/helpers/settings.js app/components/form/editor/formatAmount.js app/components/form/editor/DetailsCard.jsx app/components/settings/sections/InvoiceDefaults.jsx app/helpers/__tests__/money.spec.js app/helpers/__tests__/form.spec.js app/helpers/__tests__/settings.spec.js app/helpers/__tests__/editorAmount.spec.js helpers/__tests__/formatNumber.spec.js app/helpers/__tests__/payments.spec.js app/helpers/__tests__/totals.spec.js app/helpers/__tests__/backup.spec.js i18n/en/settings.json e2e/currency-precision.e2e.mjs`. Compare the excerpts below with live code. Changes from a completed prerequisite are expected; read its completion notes and match its final API before proceeding. Any other material contract change requires a plan update.

## Status

- **State:** TODO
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

- [ ] 0–8 accepted;9 and 20 rejected at settings and form save boundaries.
- [ ] Totals, preview and payment formatting agree for 8 and invalid legacy 9 fallback 2.
- [ ] Stored legacy amounts and backup invoice payloads are not migrated or rewritten.
- [ ] Imported invalid settings produce an explicit skipped section/error.
- [ ] Existing tax, credit and payment arithmetic regressions stay green. Ordinary valid-precision invoice PDF output stays unchanged; the focused Electron check must export an ordinary 2-decimal invoice and verify its known total, without changing CSS or templates.

Use the behavior-test and IPC patterns described in Conventions. New behavior tests must exercise the real logic, even when unrelated services are stubbed.

## Live verification contract

The changed flow needs a real browser/Electron check; unit tests cannot prove sheet transitions or production bundling. Before any live test, call Jean MCP `get_run_environments` for the current worktree. Use its running environment and configured command. If none runs and a live server is required, use `start_run_environment`; if no Run command is configured, record the block rather than inventing a server or port. The Playwright Electron test uses the repository's configured built-app entry, `out/main/index.js`, and must use a fresh temporary MANTA_USER_DATA profile, as e2e/app.e2e.mjs does. Never launch against or overwrite the real profile. Run the focused command `npm run build && npx playwright test e2e/currency-precision.e2e.mjs` after this environment check. On headless Linux use the existing CI xvfb-run wrapper. Record the actual environment, command, pass/fail result and any block in completion notes. Do not mark DONE if the required live check remains blocked.

## Done criteria

- [ ] `npx vitest run app/helpers/__tests__/money.spec.js app/helpers/__tests__/form.spec.js app/helpers/__tests__/settings.spec.js app/helpers/__tests__/editorAmount.spec.js helpers/__tests__/formatNumber.spec.js app/helpers/__tests__/payments.spec.js app/helpers/__tests__/totals.spec.js app/helpers/__tests__/backup.spec.js` exits0 with the listed regressions.
- [ ] `npm run lint` and `npm run format:check` exit 0.
- [ ] `git diff --check` exits0.
- [ ] `git diff --name-only` and `git status --short` contain no new edits outside Scope relative to the recorded starting state.
- [ ] The index row and this plan's completion notes contain actual verification results, not future promises.
- [ ] The focused production Electron check passes in a disposable profile.
- [ ] `npm test` passes once at the final shared-contract state.

## STOP conditions

- Unexpected source/API drift outside prerequisite changes: update this plan before implementation.
- A required verification gate fails twice after a reasonable correction, or the fix needs an out-of-scope file: stop and report the exact failure.
- Stop if supporting 8 digits exposes unsafe arithmetic for a currently accepted amount; report that separately rather than changing money semantics. Stop if preserving legacy invoices requires an automatic amount migration. The selected policy is0–8, not extending floating-point arithmetic to 20.

## Maintenance notes

normalizeFraction is a read-time fallback; the new predicate is validation. Keep those roles separate. Any future range extension needs an arithmetic review and persistence tests.



## Completion evidence

Not executed. Record exact commands, results, changed behavior and any remaining block here. Do not claim a live check from unit tests or a build alone.
