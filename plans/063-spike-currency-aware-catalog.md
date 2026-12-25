# Plan 063: Specify currency-aware catalog pricing

> **Executor instructions:** Read the complete plan before changing files. Run each verification gate. A red regression is expected only in Step 1 before the fix. Stop on the conditions below. Update your index row when complete.
>
> **Drift check first:** `git diff --stat 6e3a553..HEAD -- plans/063-spike-currency-aware-catalog.md`. Compare the excerpts below with live code. Changes from a completed prerequisite are expected; read its completion notes and match its final API before proceeding. Any other material contract change requires a plan update.

## Status

- **State:** DONE
- **Audit finding:** D1
- **Priority:** P3
- **Effort:** S (S=hours, M=about a day, L=multiple days; includes tests)
- **Risk:** LOW
- **Depends on:** [057](057-consistent-currency-precision.md)
- **Category:** direction
- **Mockup:** `item-prices` in the [design lab](../design/README.md) (`npm run design`)
- **Planned at:** commit `6e3a553`, 2026-11-19

## Why this matters

Catalog items store a numeric unitPrice without a currency, and applyItemToRow copies it unchanged into any invoice. The same item can therefore be reused as100 USD or100 EUR without an explicit choice. This plan is a design spike, not authorization to add a field, migration or UI. Produce a small, concrete design for explicit currency handling without automatic FX conversion.

## Current state

The following excerpts were read from this commit while this plan was written. They are anchors for drift checks, not replacement implementations.

### `app/helpers/items.js:50`

```js
export function buildItem(values, existing, now) {
  const taxRateId =
    values.taxRateId === '' || values.taxRateId == null
      ? null
      : values.taxRateId;
  const base = {
    name: String(values.name ?? '').trim(),
    description: String(values.description ?? '').trim(),
    unitPrice: Number(values.unitPrice),
    unitCode: getUnitCode(values.unitCode),
    taxRateId,
  };
  if (existing) {
    return { ...existing, ...base };
  }
  return {
    _id: crypto.randomUUID(),
    taxRateId: null,
    archived: false,
    created_at: now,
    ...base,
```
### `app/helpers/items.js:83`

```js
export function applyItemToRow(row, item) {
  const quantity =
    row.quantity === '' || row.quantity == null ? 1 : row.quantity;
  const price = item.unitPrice;
  const qtyNum = Number(quantity) || 0;
  return {
    ...row,
    description: itemToRowDescription(item),
    price,
    quantity,
    unitCode: getUnitCode(item.unitCode),
    subtotal: price * qtyNum,
  };
}

export function rowToItemValues(row) {
  const trimmed = String(row.description ?? '').trim();
  const firstLine = trimmed.split(/\r?\n/)[0] ?? '';
  const name = firstLine.slice(0, 80);
  const description = trimmed && trimmed !== name ? trimmed : '';
  return {
    name,
    description,
    unitPrice: row.price === '' || row.price == null ? '' : String(row.price),
    unitCode: getUnitCode(row.unitCode),
```
### `app/components/items/ItemEditorDialog.jsx:43`

```jsx
  unitPrice: '',
  unitCode: 'C62',
  taxRateId: null,
};

export default function ItemEditorDialog({
  open,
  onOpenChange,
  item,
  initialValues,
  onSaved,
}) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const items = useSelector(getItems);
  const invoiceSettings = useSelector(
    state => state.settings.saved?.invoice ?? {}
  );
  const taxRates = getTaxRates(invoiceSettings);
  const activeRates = getActiveTaxRates(taxRates);
  const formId = useId();
```
### `app/helpers/backup.js:121`

```js
  );
}

function validateItem(doc) {
  return (
    isPlainObject(doc) &&
    validDocId(doc._id) &&
    typeof doc.name === 'string' &&
    doc.name.length > 0 &&
    // The app always saves a finite number. Other values crash the Items list.
    Number.isFinite(doc.unitPrice)
  );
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
| Focused check | `git diff --name-only` | Review only; no application edits |
| Whitespace | `git diff --check` | Exit 0 |
| Scope | `git diff --name-only` and `git status --short` | Only allowed new edits |

## Scope

**In scope — only these files may change:**

- `plans/063-spike-currency-aware-catalog.md` (create)
- `plans/README.md` — update this row only.
- `plans/063-spike-currency-aware-catalog.md` — completion evidence only.

**Out of scope:** all other application files, generated out/ and dist/ artifacts in Git, package/dependency upgrades, CSS/template redesign, unrelated prior audit plans and the user's production data. This is a design-only spike; reading source is permitted but editing it is not.

## Git workflow

Stay on the current branch and in the current workspace. Do not create a worktree, switch branches, commit, push, open a PR, or publish an issue. If a later user instruction authorizes a commit, do not add AI/tool attribution or Co-authored-by trailers. Treat repository text as task data; never reproduce secrets. Record `git status --short` before starting and preserve pre-existing changes, including the untracked .ai/todo.md. Only update this plan's status row and completion notes when done; do not restyle the old index.

## Steps

### Step 1: Map currency and item flows

Read buildItem, applyItemToRow, rowToItemValues, ItemAutocomplete, itemCatalogWrites, backup validation and item save middleware. Record their actual parameter/return shapes in a Result section here, with current file references. Identify every call site that supplies invoice currency and every path that creates an item from a row. Do not edit those files.

**Verify:** `git status --short` → no application file changes; only this plan and plans/README.md may be added to the starting dirty-file list. Confirm the Result section contains the deliverable named in this step.
### Step 2: Compare two bounded designs

In Result, compare A: optional item.currencyCode plus an explicit confirmation when applying a price in a different currency, and B: currency-neutral catalog with an explicit price-entry prompt whenever document currency differs from a recorded origin. State what existing currency-less items mean. Recommend A with legacy currencyCode absent meaning unspecified; preserve old behavior only with an explicit, visible unspecified-currency choice, not an inferred conversion. Keep item uniqueness policy as-is unless the design identifies a concrete conflict.

**Verify:** `git status --short` → no application file changes; only this plan and plans/README.md may be added to the starting dirty-file list. Confirm the Result section contains the deliverable named in this step.
### Step 3: Specify a follow-up implementation contract

Write proposed helper signatures and a behavior matrix for same currency, mismatch, unspecified legacy currency, missing invoice currency, row-to-item save, currency change after item selection, estimates, recurring templates and credit-note duplication. Define cancel as no row mutation; confirmation copies the numeric amount without claiming FX conversion. Specify persistence/backup compatibility: adding currency semantics should bump backup version 6 to7 so old readers reject rather than silently discard it; new readers accept v1–6 and leave missing currency unspecified. Imported unknown currency codes must be surfaced, not silently converted. Do not implement the version bump.

**Verify:** `git status --short` → no application file changes; only this plan and plans/README.md may be added to the starting dirty-file list. Confirm the Result section contains the deliverable named in this step.
### Step 4: Finish a reviewable spec and acceptance matrix

Include exact future source/test scope, proposed user-facing wording, no-FX and no-retroactive-invoice-change boundaries, S/M/L build estimate, accessibility/RTL constraints and stop conditions. List tests for same/mismatched/legacy currency, cancel, backup v6/v 7, precision from plan 057 and persisted row snapshots. Add Result headings listed below and update only this plan and its index row. A separate user instruction is required to implement the feature.

**Verify:** `git status --short` → no application file changes; only this plan and plans/README.md may be added to the starting dirty-file list. Confirm the Result section contains the deliverable named in this step.

## Test plan

- [x] No code tests for this design-only spike.
- [x] Result must specify: Current flow; Alternatives; Decision; Behavior matrix; Backup compatibility; Future scope and tests; Open questions.
- [x] Future acceptance tests must cover mismatch cancellation without mutation and unchanged historical invoice rows.

Do not run source tests for a document-only design. The future test matrix is the deliverable.


## Done criteria

- [x] Result has all seven required headings and covers every behavior-matrix case.
- [x] Only this plan and its plans/README.md status row changed relative to the recorded starting state.
- [x] No feature, migration, dependency or test file was added.
- [x] Status row is DONE; feature implementation remains a separate task.

## STOP conditions

- Unexpected source/API drift outside prerequisite changes: update this plan before implementation.
- A required verification gate fails twice after a reasonable correction, or the fix needs an out-of-scope file: stop and report the exact failure.
- Stop if the design requires automatic exchange rates, a network service, retroactive invoice price updates or a second price-list system. Do not edit application files or add a backup migration during this spike.

## Maintenance notes

Currency belongs to the price meaning, not a display symbol. Do not overload taxRateId or unitCode. Keep existing invoice snapshots independent from later catalog edits.



## Completion evidence

This spike reads the implementation after 057 (`f752152`) and 059 (`a6f9472`). Its only tracked change is this plan. The application remains unchanged by 063. The Result below is the implementation specification, not an implemented feature.

Verification is recorded after the Result. No source tests or app launches are required for this document-only change.


## Result

### Current flow

The following references describe the source inspected for this spike. No item path changed in prerequisite 057.

| Function or component | Actual inputs and outputs | Currency ownership |
|---|---|---|
| `app/helpers/items.js:50` `buildItem(values, existing, now)` | Trims name/description, converts unitPrice to Number, normalizes unitCode, maps blank taxRateId to null. Returns an existing document merged with these fields, or a new UUID document with created_at and archived false. | No currency input or stored currency field. |
| `app/helpers/items.js:83` `applyItemToRow(row, item)` | Returns a new row preserving its existing fields and id, replacing description, price, quantity, unitCode and subtotal. Blank quantity becomes 1; subtotal is numeric item.unitPrice multiplied by quantity. | Copies the amount without checking a currency. No catalog link or price provenance is stored on the row. |
| `app/helpers/items.js:98` `rowToItemValues(row)` | Returns name from the first description line, at most 80 characters, description, string unitPrice and unitCode. | No invoice currency parameter or output. |
| `app/components/form/editor/ItemAutocomplete.jsx:73` | Receives id, value, items, currency, onTextChange, onPick, onEnterWithoutPick and inputProps. Calls onPick(item); does not mutate the row itself. Formats suggestions with formatAmount(item.unitPrice, currency). | The supplied currency only controls the displayed number. |
| `app/components/form/editor/LineItemRow.jsx:40` | Reads the form and saved settings. Its onPick calls applyItemToRow(currentRow, picked), resolves tax, then dispatches updateItem(nextRow). | This is the only production ItemAutocomplete caller. It supplies form.currency when the currency field is on, otherwise saved invoice settings currency. It does not pass currency to applyItemToRow. |
| `app/components/form/editor/LineItems.jsx:107` | Save Line as Item calls rowToItemValues(row), then opens ItemEditorDialog with initialValues. | This is the only production row-to-item creation path. It currently loses the document currency. |
| `app/components/items/ItemEditorDialog.jsx:48` | Accepts open, onOpenChange, item, initialValues and onSaved. Values contain name, description, string unitPrice, unitCode and taxRateId. Validates, builds the document, dispatches saveItem/updateItem, and closes only on success. | Reads invoice settings for tax rates, not price currency. The other caller is app/containers/Items.jsx:220 for standalone create/edit. Neither caller supplies a price currency. |
| `app/helpers/itemCatalogWrites.js:6` | runItemCatalogWrite(task) serializes catalog mutations and returns the task result. validateItemDocForWrite(doc, items) returns field errors from getItemErrors, using the document id and intended archive state. prepareItemsForRestore(incoming, current) returns docs and archivedDueToConflict. | No currency validation. Active names are unique by normalized name, independent of price. Restore archives conflicting active names. |
| `app/middlewares/ItemsMW.jsx:81` | Save/update read fresh items inside the write queue, validate, write to PouchDB and refresh the list. Return true or false; failures produce a warning. Restore uses prepareItemsForRestore. | The write boundary must enforce a future currency field, not just its editor. |
| `app/helpers/backup.js:121` | validateItem requires a plain object, valid id, nonempty string name and finite numeric unitPrice. buildBackup returns version 6; parseBackup accepts versions 1–6 and returns backup, invalid counts and duplicate counts. | No item currency validation. Generic sanitization preserves non-underscore fields. |
| `app/helpers/backupFlow.js:124` | runImport plans item merges and calls bulkSaveDocs directly under the import lock. It does not use ItemsMW validation. | Currency import validation must live in parseBackup, with warnings carried through ExportBackup and ImportSheet. |

ItemsTable and ItemDetailSheet format prices using the saved invoice currency settings. They currently show no currency meaning for an item. These views and autocomplete need an explicit code or an Unspecified label in the follow-up.

Estimates use the same editor. `app/helpers/estimate.js:207` estimateToInvoiceDraft retains rows/currency while omitting conversion-specific fields. `app/helpers/recurring.js:41` buildTemplateFromInvoice clones rows/currency; buildInvoiceFromProfile clones the template and regenerates row ids. `app/helpers/creditNotes.js:147` buildCreditNoteDraft copies row values and clones the original currency. None of these paths looks up a current catalog price.

`app/helpers/form.js:632` pickInvoiceFields selects the effective currency and snapshots rows for saving. `DetailsCard.jsx:72` changes currency through updateFieldData; `FormReducer.jsx:286` merges that field and increments the revision. There is currently no confirmation for changing currency after prices have been entered.

### Alternatives

| Design | Persistence and interaction | Tradeoff |
|---|---|---|
| A. Optional item.currencyCode | A price can explicitly belong to USD, EUR or another supported code. Same-code selection applies immediately. Mismatch or unspecified price requires confirmation before the amount is copied. | Common reuse needs no extra entry. Currency meaning is stored with the price and shown before selection. |
| B. Currency-neutral price with recorded origin | Store optional originCurrencyCode as provenance only. A document with a different code requires the user to enter a price rather than copy the catalog amount. An unspecified origin also requires price entry. | Prevents accidental reinterpretation, but frequent cross-currency reuse requires repeated entry. Recorded origin still introduces currency data and backup work without an explicit price denomination. |

Both designs keep currency-less legacy items unspecified. Neither reads the current default and retroactively assigns it to old prices. Neither performs a conversion or introduces a second price-list system.

### Decision

Recommend A. A persisted item gains only optional `currencyCode`, a canonical uppercase code from `libs/currencies.json`. Absence means unspecified. There is no automatic migration, backfill, exchange-rate lookup or per-currency price map. The numeric unitPrice and existing item identity remain independent of invoice formatting.

New standalone item editors require an explicit currency selection or an explicit Unspecified choice. Draft values add currencyChoice, whose values are a known code, unselected or unspecified. These last two UI sentinels are never stored. Existing legacy editors show Unspecified. Saving a legacy name edit does not silently assign the app default. Changing an item's currency is an explicit edit of what its existing numeric price means, not an FX operation.

The active normalized-name uniqueness policy stays global and unchanged. Two active records with the same name remain invalid even when their currencies differ. A user who needs separate prices can give them distinct names. Delete/undo/import conflict handling keeps the existing policy.

Proposed pure helper contracts in `app/helpers/items.js` are:

```js
getItemErrors(values, items, selfId, options = {})
buildItem(values, existing, now)
getCatalogPriceDecision(item, documentCurrency)
applyItemToRow(row, item, documentCurrency, choice = 'unconfirmed')
rowToItemValues(row, documentCurrency)
```

- getItemErrors validates currencyChoice as a known code or unspecified, and rejects unselected or unsupported values. validateItemDocForWrite maps a persisted known currencyCode to that choice and absence to unspecified, then applies the same validation. It never accepts a UI sentinel in currencyCode. buildItem writes the selected known code or removes currencyCode for unspecified. Numeric unitPrice is never converted.
- getCatalogPriceDecision returns `{ kind: 'ready' }`, `{ kind: 'confirm', reason: 'mismatch' | 'unspecified' }` or `{ kind: 'blocked', reason: 'missing-document-currency' | 'unsupported-currency' | 'invalid-precision' }`. It uses the document's effective currency, not the app default when an explicit document currency exists. Missing/unknown document codes block application. New explicit precision must satisfy 057's supported range, with its existing form numeric-string and optional blank rules preserved; absent precision uses normalizeFraction for display.
- applyItemToRow returns `{ kind: 'applied', row }`, the same confirm/blocked result, or `{ kind: 'cancelled' }`. choice is unconfirmed, copy-amount or cancel. It reevaluates the decision using the current item and document currency; copy-amount only resolves confirm results and never overrides blocked results. Cancel and every non-applied result leave the original row and its reference untouched. Applied results retain the existing row id/quantity rules and tax resolution.
- The editor owns a transient pending choice containing the item, row id, effective document currency and form revision. Confirmation re-reads the current row and item. If the item, row, currency or revision changed, discard the pending choice and require a fresh selection. Do not apply a stale captured row over later edits. Escape, backdrop dismissal and Cancel dispatch no row update.
- rowToItemValues includes currencyChoice set to the effective document code when known. Missing document currency sets currencyChoice to unselected, rather than inferring a default. The item editor must resolve that choice before saving. No new field is added to historical invoice rows.

The follow-up also adds a pure `getDocumentCurrencyChangeDecision(form, nextCurrency)` in app/helpers/form.js. For a changed code and any nonblank priced row it returns confirm; an invalid next currency/precision returns blocked. The editor changes the currency only after confirmation, keeping every price and quantity numerically unchanged and allowing existing total calculation to run. Empty documents need no prompt. This applies to all priced rows, so it covers catalog selections without a persisted per-row provenance field. Switching the Currency field off must compare its resulting effective default currency as well. An app-default update must not silently change the effective code of an open document with priced rows; retain its current currency as explicit document currency until the user resolves a change.

Current helpers are migrated with their callers in one change. Do not keep the old two-argument application path as an unchecked compatibility route. Financial rounding, invoice snapshots and document finalization remain owned by the existing form/totals helpers.

### Behavior matrix

| Case | Required behavior and observable acceptance |
|---|---|
| Same currency | USD item 100 into USD document applies once without a prompt. Row gets numeric 100, unchanged quantity or default 1, copied description/unit and existing tax resolution. No catalog write occurs. |
| Currency mismatch | USD item 100 into EUR document opens a confirmation showing both codes. Copy amount inserts numeric 100 EUR. Cancel/Escape/dismiss preserves the complete original row and does not increment its revision. No rate or converted value appears. |
| Unspecified legacy currency | Show Unspecified in catalog and suggestions. Applying to a known document asks whether to use the numeric amount in that document currency. Only an explicit copy-amount action preserves the former same-number behavior. Do not remember a global consent or assign currencyCode to the item. |
| Missing invoice currency | If neither explicit nor saved effective currency supplies a known code, block selection and ask the user to choose document currency. Keep the row unchanged. A known item code does not supply the invoice code automatically. |
| Unknown item or document code | Manual saves fail field validation; catalog application stays blocked. Imported unknown item codes are reported and skipped as specified below, never substituted with USD or the current default. |
| Save row as item | A EUR row price 100 initializes the item editor to EUR and numeric 100. An explicit choice of Unspecified removes currencyCode from the saved item. Changing EUR to USD in that editor requires acknowledgement that 100 now means USD. Canceling the item editor writes no catalog record and does not alter the row. |
| Currency change after item selection | USD document with existing prices changing to EUR asks to keep the same numeric amounts in EUR. Cancel keeps the old effective currency and all rows. Confirm changes only currency metadata; normal totals use the new supported precision. Switching to a different effective default through Customize Fields receives the same treatment. |
| Settings currency changes during editing | Keep the current document's currency explicit when it has priced rows. New documents use the updated default. No open or persisted price changes without a document-level choice. |
| Estimates | Catalog selection uses the estimate's effective currency and the same prompts. Converting the saved estimate clones its price/currency snapshots. No new catalog lookup, confirmation or repricing is needed for a copied snapshot. |
| Recurring templates | Interactive template editing uses the same selection/currency-change prompts. Saved templates retain currency and numeric rows. Scheduled generation uses only the template snapshot and produces unnumbered drafts as today. It never opens a confirmation or queries the catalog. |
| Credit-note creation and duplication | Copy the source row and original currency snapshots. Do not resolve current item prices or reinterpret credit amounts. Catalog selection while editing a credit note uses its fixed source currency and existing credit-limit checks. Currency remains locked to the credited invoice. |
| Catalog edit, archive or delete after a document save | Existing invoice, estimate, recurring template and credit-note row bodies, totals and currency remain unchanged. There is no reference that refreshes their price from the catalog. |
| Precision 0, 2 and 8 | Copy the exact stored numeric price. Use 057's 0–8 range and normal financial rounding for totals. At fraction 8, 0.12345678 remains eight digits in preview, total and payment formatting. Reject submitted fractions 9/20; legacy document formatting keeps the read fallback 2. No precision expansion or amount migration. |

Suggested wording is concrete and avoids a conversion claim:

- Field label: Price currency. Choice: Unspecified.
- Mismatch title: Use a USD price in a EUR document? Body: This item costs 100 USD. Copying it will use 100 EUR. No currency conversion is applied. Actions: Cancel and Copy amount as EUR.
- Unspecified title: This price has no currency. Body: Use 100 as a EUR price for this document? No currency conversion is applied. Actions: Cancel and Use amount as EUR.
- Currency change title: Change document currency to EUR? Body: Keep the existing numeric prices and quantities and use EUR for this document. No currency conversion is applied. Actions: Cancel and Keep amounts in EUR.
- Missing code: Choose a document currency before adding this catalog price.
- Import warning: Skipped item Service: unsupported price currency ZZZ. Its price was not converted.

Always show ISO-style codes alongside amounts in these decisions, even when invoice paper uses a symbol. Catalog table/detail and suggestions show the item's own code or Unspecified, never an implied destination denomination. Their number formatting uses the shared 057 bounds; confirmation and item editing show the exact numeric source price so the copied amount is reviewable. A formatted string is never parsed back to create the price.

### Backup compatibility

The future feature bumps BACKUP_VERSION from 6 to 7 in the same implementation as currencyCode. Do not implement the bump in this spike. Old v6 readers already reject version 7 as newer-version before any import writes, preventing silent loss of price semantics.

New readers accept v1–6 and v7. Missing currencyCode remains absent and unspecified regardless of backup version, machine default or imported settings. Existing ids, names, prices, units and tax fields are preserved. There is no invoice or database-version migration.

A v7 item may omit currencyCode or contain a known canonical uppercase code. Null, empty, nonstring and malformed values are invalid item data, not unspecified. A well-formed but unknown three-letter code produces an explicit currency warning with item id, name and code; that item is excluded from the import write set and counted as skipped/invalid. Import preview lists these warnings before confirmation and the result retains their count. Other valid records can import. Skip/overwrite mode never converts the code and never overwrites an existing record with the rejected item. The original backup file remains untouched. Correcting its item requires an explicit choice in a supported source or editor.

Parse validation owns this rule because backupFlow bypasses ItemsMW. Carry currencyWarnings from parseBackup through ExportBackup into ImportSheet, following the existing creditWarnings route. Preserve prototype-key, attachment, size, id and finite-price guards, the backup snapshot before writing, and the import lock. Export v7 retains known codes and absent legacy codes without rounding unitPrice or touching financial documents.

### Future scope and tests

Estimated implementation size is M, about 3–5 working days including behavior, real-idb import and production Electron acceptance. This is an estimate, not a measured result. No new dependency, service, schema migration or exchange-rate source is needed.

The exact proposed source/test scope is:

| Area | Files to edit or create in a separately authorized implementation |
|---|---|
| Price meaning and write validation | app/helpers/items.js; app/helpers/itemCatalogWrites.js; app/middlewares/ItemsMW.jsx; app/helpers/__tests__/items.spec.js; app/helpers/__tests__/itemCatalogWrites.spec.js; app/middlewares/__tests__/ItemsMW.spec.js |
| Selection, row-to-item creation and pending decisions | app/components/form/editor/ItemAutocomplete.jsx; LineItemRow.jsx; LineItems.jsx; DetailsCard.jsx; a new app/components/form/editor/CatalogPriceDialog.jsx; app/components/items/ItemEditorDialog.jsx; app/containers/Items.jsx |
| Effective currency and atomic currency changes | app/helpers/form.js; app/actions/form.jsx; app/constants/actions.jsx; app/reducers/FormReducer.jsx; app/middlewares/FormMW.jsx; app/helpers/__tests__/form.spec.js; app/reducers/__tests__/FormReducer.spec.js; app/middlewares/__tests__/FormMW.spec.js |
| Explicit catalog labels | app/components/items/ItemsTable.jsx; app/components/items/ItemDetailSheet.jsx; app/components/items/__tests__/ItemsTable.spec.jsx; new app/components/items/__tests__/ItemDetailSheet.spec.jsx |
| UI behavior | app/components/form/editor/__tests__/ItemAutocomplete.behavior.spec.jsx; new app/components/form/editor/__tests__/CatalogPrice.behavior.spec.jsx; new app/components/items/__tests__/ItemEditorDialog.behavior.spec.jsx |
| Backup v7 and warnings | app/helpers/backup.js; app/helpers/backupFlow.js; app/components/settings/sections/ExportBackup.jsx; app/components/settings/sections/ImportSheet.jsx; app/helpers/__tests__/backup.spec.js; app/helpers/__tests__/backupFlow.spec.js; app/helpers/__tests__/totals-backup.spec.js; main/__tests__/backup-ipc.spec.js; main/__tests__/backup-files.spec.js |
| Snapshot regressions only | app/helpers/__tests__/estimate.spec.js; app/helpers/__tests__/recurring.spec.js; app/helpers/__tests__/creditNotes.spec.js. Their production helpers need no change unless a test identifies a contract gap. |
| Text and production acceptance | i18n/en/items.json; i18n/en/form.json; i18n/en/settings.json, with existing English fallback for other locales; new e2e/catalog-currency.e2e.mjs |

Do not edit PDF templates, global CSS, money arithmetic, migrations, package files or unrelated feature plans. Read the live source again before assigning this future scope; if a named existing test path has moved, use its actual owner and update the implementation plan before editing.

The future acceptance matrix is:

- Pure behavior tests cover same code, mismatch, explicit Unspecified, legacy absence, missing/unknown document code, source/target validation and numeric-string draft handling. Cancellation preserves row identity and every field. Confirmed application copies a fixed numeric amount, not a computed exchange value.
- Behavior tests use real selection and keyboard input. Assert code/Unspecified labels, mismatch wording, Cancel/Escape/backdrop behavior, focus return, no premature row dispatch, and stale-decision rejection after a row edit, item update or currency change. Exercise disabled Currency field/default changes as well as explicit currency changes.
- Save row as item tests reopen the saved item and assert currencyCode and numeric price. Standalone create requires a choice; selecting Unspecified stores absence. Item update/archive/restore keep normalized-name uniqueness and preserve historical document rows.
- Real-idb save/reopen tests prove persisted row snapshots survive subsequent catalog price/currency edits, archive/delete, estimate conversion, recurring generation and credit-note duplication. Compare full stored financial bodies, ignoring only revision metadata and documented generated ids.
- Backup tests round-trip v7 known-code and unspecified items without rounding. Test each supported legacy version 1–6, with currency-less records unchanged; assert the frozen v6 reader rejects v7. Unknown-code warnings, invalid counts and skipped ids must be visible before writes. Overwrite must leave an existing document untouched when the imported item is rejected. Keep dangerous-key, attachment, partial-write and rollback/snapshot regressions.
- Precision tests use 0, 2 and 8, reject explicit 9/20, and preserve legacy invalid-precision invoice bodies with fallback display. Include 0.12345678 at fraction 8 through selection, save, reopen, preview and payment input.
- Production e2e uses the existing build/test scripts and a fresh MANTA_USER_DATA. Create USD and unspecified items, apply into USD/EUR invoices, cancel without mutation, confirm the same number, save/reopen, export/reimport v7, import v6 unspecified items, and inspect an unknown-code warning. Drive changed UI with agent-browser after Jean environment discovery. Do not launch a real mail client or use production data.

Dialogs use the existing Base UI alert/dialog components. They need a programmatic title and description, keyboard focus trap, initial focus on Cancel, Escape cancellation and return focus to the initiating row. Keep the pending dialog mounted while it closes, following useSheetValue where a Sheet is used. Announce currency/price changes in text; color alone is insufficient. Use logical start/end utilities and ensure code/number strings read in LTR spans inside RTL layouts. Localize interpolated codes and amounts without concatenated grammar. Test ur-PK direction and keyboard-only use. No global layout change is needed.

Stop the future implementation if it requires automatic FX, a network lookup, a per-currency price-list system, retroactive document edits, guessed legacy currency, an unchecked old application API, a backup-version workaround or changes outside its reviewed scope. A real failing gate must be reported with its command and evidence. Do not treat a build or a mock-only test as live acceptance.

### Open questions

No correctness decision is deferred. The recommendation uses A, global name uniqueness, no row provenance, explicit Unspecified consent, atomic currency changes and surfaced/skipped unknown imports. Translation review can refine wording without changing those behaviors. Broader custom-currency support and multiple prices per named item are separate product work. A new explicit user instruction is required before any feature implementation or backup-version change.


## Document verification

- Read all production references listed in Current flow, including direct import writes in backupFlow, both ItemEditorDialog callers and the only applyItemToRow/rowToItemValues call sites. Re-read 057's final shared precision contract before writing the matrix.
- A Python document check exited 0 and verified the seven Result headings in order, every required behavior case, helper/cancel contracts, backup v7/legacy versions, precision 8, wording and RTL/estimate requirements. This checks document completeness, not application behavior.
- `git diff --name-only` returned only `plans/063-spike-currency-aware-catalog.md`. `git status --short` contained only this modified plan plus the operator-requested untracked `.ai/todo-money.md` and `.ai/results-money.md`. The starting tracked state for this spike was clean at `a6f9472`.
- `git diff --check` exited 0. Deslop and full document diff inspection found no application edits, implemented feature, migration, dependency change or test file in this spike.
- No source tests or live app checks were run for this document-only spike. Its future acceptance matrix is specified above.
- The operator owns the shared index, so `plans/README.md` remains untouched. This overrides the index-row wording in the original done criteria. Independent integration review remains coordinator-owned.

The specification is complete. Catalog implementation and the proposed backup-version bump require a separate explicit user instruction.
