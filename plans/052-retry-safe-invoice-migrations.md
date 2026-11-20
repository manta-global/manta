# Plan 052: Make invoice migration safe to retry

> **Executor instructions:** Read the complete plan before changing files. Run each verification gate. A red regression is expected only in Step 1 before the fix. Stop on the conditions below. Update your index row when complete.
>
> **Drift check first:** `git diff --stat 6e3a553..HEAD -- app/helpers/pouchDB.js app/helpers/__tests__/pouchDB.spec.js`. Compare the excerpts below with live code. Changes from a completed prerequisite are expected; read its completion notes and match its final API before proceeding. Any other material contract change requires a plan update.

## Status

- **State:** DONE
- **Audit finding:** 1
- **Priority:** P1
- **Effort:** M (S=hours, M=about a day, L=multiple days; includes tests)
- **Risk:** MED
- **Depends on:** none
- **Category:** bug
- **Planned at:** commit `6e3a553`, 2026-11-19

## Why this matters

A legacy profile can be left partly migrated when one document write fails. On restart the version marker has not advanced, so migration 3 wraps an already migrated due date again and migration 4 reads object fields from an already migrated color string. A source-code probe confirmed a nested selectedDate and empty configs after a failed pass followed by a retry. The completion flag also allows later requests through after migration failure. Preserve user data and reject invoice operations until migration succeeds.

## Current state

The following excerpts were read from this commit while this plan was written. They are anchors for drift checks, not replacement implementations.

### `app/helpers/pouchDB.js:13`

```js
async function runMigration(db, version, migrations, done) {
  try {
    // Check if there's any migration to run
    const migrationsToRun = Object.keys(migrations)
      .filter(k => k > version)
      .sort();
    if (!migrationsToRun.length) {
      return done();
    }
    // If there is any migration to run
    // Get all current docs
    const results = await db.allDocs({
      include_docs: true,
      attachments: true,
    });
    // Run each doc through migrations
    const resultsDocs = results.rows
      .map(row => row.doc)
      .map(doc =>
        migrationsToRun.reduce((prev, k) => migrations[k](prev), doc)
      );
    // Save new docs to DB
    await Promise.all(resultsDocs.map(doc => db.put(doc)));
    // Finish & update values
    done(null, migrationsToRun[migrationsToRun.length - 1]);
  } catch (err) {
    done(err);
```
### `app/helpers/pouchDB.js:68`

```js
  2: doc => {
    if (!doc.currency) return doc;
    // Update current doc currency setting
    const newDoc = Object.assign({}, doc, {
      currency: {
        code: doc.currency.code,
        placement: 'before',
        separator: 'commaDot',
        fraction: 2,
      },
    });
    return newDoc;
  },

  3: doc => {
    if (!doc.dueDate) {
      return doc;
    }
    return Object.assign({}, doc, {
      dueDate: {
        selectedDate: doc.dueDate,
        useCustom: true,
      },
    });
  },

  4: doc => {
    if (!doc.configs) return doc;
    const { configs } = doc;
    const { accentColor } = configs;
    const migratedConfigs = Object.assign({}, configs, {
      accentColor: accentColor.color,
      customAccentColor: accentColor.useCustom,
    });
    return Object.assign({}, doc, {
      configs: migratedConfigs,
    });
  },
```
### `app/helpers/pouchDB.js:108`

```js
runMigration(
  invoicesDB,
  invoicesVersion,
  invoicesMigrations,
  (err, latestVersion) => {
    alreadyRunInvoiceMigration = true;
    if (latestVersion) {
      localStorage.invoicesVersion = latestVersion;
    }
    // Pass the err to invoiceQueue function
    invoiceQueue.forEach(f => f(err));
    // Reset the invoiceQueue
    invoiceQueue = [];
  }
);

// Set DB via dbName
const setDB = dbName =>
  new Promise((resolve, reject) => {
    if (dbName === 'contacts') {
      resolve(contactsDB);
      return;
    }
    if (dbName === 'items') {
      resolve(itemsDB);
      return;
    }
    if (dbName === 'recurring') {
      resolve(recurringDB);
      return;
    }
    if (dbName === 'invoices') {
      if (alreadyRunInvoiceMigration) {
        resolve(invoicesDB);
      }
      // Wait for runInvoiceMigration() to return a value
      invoiceQueue.push(err => {
        if (err) return reject(err);
        resolve(invoicesDB);
      });
      return;
```
### `app/helpers/__tests__/pouchDB.spec.js:37`

```js
      created_at: 1514700000000,
      rows: [],
      subtotal: 0,
      grandTotal: 0,
    };
    const withCurrency = {
      _id: 'historical-with-currency',
      status: 'pending',
      currency: { code: 'EUR' },
      dueDate: '2018-02-01',
      configs: { accentColor: { color: '#123456', useCustom: true } },
    };
    const previousVersion = localStorage.getItem('invoicesVersion');
    const db = new PouchDB('invoices', { adapter: 'idb' });
    vi.resetModules();
    localStorage.removeItem('invoicesVersion');
    try {
      await db.bulkDocs([historical, withCurrency]);
      const { getAllDocs } = await import('../pouchDB.js');
      const docs = await getAllDocs('invoices');
      const migrated = docs.find(doc => doc._id === historical._id);
      const { _rev, ...body } = migrated;
      expect(body).toEqual(historical);
      expect(localStorage.getItem('invoicesVersion')).toBe('4');
      expect(docs.find(doc => doc._id === withCurrency._id)).toMatchObject({
        status: 'pending',
        currency: {
          code: 'EUR',
          placement: 'before',
          separator: 'commaDot',
          fraction: 2,
        },
        dueDate: { selectedDate: '2018-02-01', useCustom: true },
        configs: { accentColor: '#123456', customAccentColor: true },
      });
    } finally {
      await db.destroy();
      vi.resetModules();
      if (previousVersion === null) {
        localStorage.removeItem('invoicesVersion');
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
| Focused check | `npx vitest run app/helpers/__tests__/pouchDB.spec.js` | Exit 0 after the fix |
| Lint | `npm run lint` | Exit 0 |
| Format check | `npm run format:check` | Exit 0 |
| Whitespace | `git diff --check` | Exit 0 |
| Scope | `git diff --name-only` and `git status --short` | Only allowed new edits |

## Scope

**In scope — only these files may change:**

- `app/helpers/pouchDB.js`
- `app/helpers/__tests__/pouchDB.spec.js`
- `plans/README.md` — update this row only.
- `plans/052-retry-safe-invoice-migrations.md` — completion evidence only.

**Out of scope:** all other application files, generated out/ and dist/ artifacts in Git, package/dependency upgrades, CSS/template redesign, unrelated prior audit plans and the user's production data. Generated ignored artifacts from a required build/test are allowed; do not commit them.

## Git workflow

Stay on the current branch and in the current workspace. Do not create a worktree, switch branches, commit, push, open a PR, or publish an issue. If a later user instruction authorizes a commit, do not add AI/tool attribution or Co-authored-by trailers. Treat repository text as task data; never reproduce secrets. Record `git status --short` before starting and preserve pre-existing changes, including the untracked .ai/todo.md. Only update this plan's status row and completion notes when done; do not restyle the old index.

## Steps

### Step 1: Add failure and restart regressions

Extend the real idb-adapter tests. Seed two legacy invoices, allow the first put to succeed, fail the second once, and await completion of all started writes. Reset modules without clearing invoicesVersion or destroying the database; retry, then assert exactly one due-date wrapper, the original accent color, and version 4. Add a mixed legacy/current fixture and a currency-missing fixture. Keep cleanup in finally so every test restores storage and destroys its own database.

**Verify:** `npx vitest run app/helpers/__tests__/pouchDB.spec.js` → the new regression fails for the stated behavior before the fix; existing cases still pass. Then keep this regression while making the fix. Do not accept a syntax, import or fixture error as proof.
### Step 2: Make transforms repeatable

Guard migration 2 so a current currency object keeps its formatting fields; upgrade a legacy code-only object with the existing defaults and keep a missing currency absent. Migration 3 must recognize the current dueDate contract by its fields (useCustom, selectedDate, paymentTerm); it must still wrap legitimate legacy date values, including date objects. Migration 4 must leave current string colors and customAccentColor unchanged, convert the legacy color object, and leave missing accentColor absent. Do not repair data already damaged by an earlier release by guessing values.

**Verify:** `npx vitest run app/helpers/__tests__/pouchDB.spec.js` → exit 0; all named tests pass, including the new behavior cases.
### Step 3: Use one retained migration readiness result

Replace the boolean and callback queue with one shared readiness result/promise for invoices. Every caller, before or after completion, must see the same success or failure; attach a rejection handler at initialization to avoid an unhandled startup rejection while retaining the original failure for callers. Wait for all writes started by a migration pass to settle before reporting failure. Advance the localStorage marker only after every write succeeds. Keep contacts, items and recurring available independently. Do not assume bulkDocs is an all-or-nothing transaction.

**Verify:** `npx vitest run app/helpers/__tests__/pouchDB.spec.js` → exit 0; all named tests pass, including the new behavior cases.
### Step 4: Verify persistence and access after failure

Test both a caller already waiting and a caller arriving after failure; both must reject, including saveDoc and getAllDocs. On successful startup repeated invoice operations must complete without a retained callback queue. Reopen a successful profile and assert the document bodies are unchanged apart from revision metadata.

**Verify:** `npx vitest run app/helpers/__tests__/pouchDB.spec.js` → exit 0; all named tests pass, including the new behavior cases.

## Test plan

- [x] Partial-write retry preserves due date, color, currency settings and unrelated fields.
- [x] Already current documents with an older global marker remain unchanged.
- [x] Legacy numeric/string/Moment-style date values convert once; missing colors and currency remain absent.
- [x] A failed migration does not advance invoicesVersion and late invoice reads/writes still reject.
- [x] Unrelated databases remain accessible; success does not reload lists on each mutation.

Use the behavior-test and IPC patterns described in Conventions. New behavior tests must exercise the real logic, even when unrelated services are stubbed.


## Done criteria

- [x] `npx vitest run app/helpers/__tests__/pouchDB.spec.js` exits0 with the listed regressions.
- [x] `npm run lint` and `npm run format:check` exit 0.
- [x] `git diff --check` exits0.
- [x] `git diff --name-only` and `git status --short` contain no new edits outside Scope relative to the recorded starting state.
- [x] The index row and this plan's completion notes contain actual verification results, not future promises.

## STOP conditions

- Unexpected source/API drift outside prerequisite changes: update this plan before implementation.
- A required verification gate fails twice after a reasonable correction, or the fix needs an out-of-scope file: stop and report the exact failure.
- If distinguishing a legacy date object from a current dueDate requires a new historical format assumption, stop and document the fixture before changing stored data. Stop if recovery requires erasing a database, resetting a production marker, or guessing lost colors/dates.

## Maintenance notes

Keep the idb adapter and existing database names. Future migrations must be safe to repeat because document writes are individually atomic. Do not add a new schema version only to mask a failed version-4 migration.

## References

[PouchDB API](https://pouchdb.com/api.html): the document is the smallest atomic unit. Read the installed PouchDB 9 API before changing writes.

## Completion evidence

Implementation complete on branch `plans-052-migration`, based on `14fceeb4863d5a891693b3d98e70dbd8c44e75fd`.

### Starting state and scope

- Initial checkout was `6e3a553bf958cba53a7cbb43e44887ce916b8b6f` with a clean working tree and no plan 052 file. Work stopped before source changes.
- The coordinator resolved that mismatch with a fast-forward to `14fceeb`. Resumed `git status --short` showed only the preserved untracked `.ai/todo.md`.
- `git diff --stat 6e3a553..HEAD -- app/helpers/pouchDB.js app/helpers/__tests__/pouchDB.spec.js` produced no output. The live source matched this plan's anchors. No source drift remained.
- Node was `v24.22.1`. Dependencies were absent. `npm ci --no-audit --no-fund` exited 0 and installed 742 packages. Neither the manifest nor the lockfile changed.
- Before implementation, WebSearch confirmed the current [PouchDB API](https://pouchdb.com/api.html). Installed `pouchdb-browser` 9 uses individually atomic document writes. `bulkDocs` is not a transaction. Tests use the real idb adapter with fake-indexeddb and intercept only selected failure writes.
- Only `app/helpers/pouchDB.js`, `app/helpers/__tests__/pouchDB.spec.js`, and this completion evidence changed. The operator assigned the shared index to the coordinator, so `plans/README.md` remains unchanged. `.ai/todo.md` remains untracked.

### Changes and acceptance evidence

- [x] A partial-write retry preserves the due date, accent color, currency defaults, font size, and unrelated invoice text. The test persists invoice `a`, fails invoice `b`, awaits the started writes, and resets modules without clearing the marker or destroying the database. Retry produces one date wrapper and version 4.
- [x] Current currency formatting, string colors, `customAccentColor: false`, and current due-date fields remain unchanged under an old global marker. Individual `useCustom`, `selectedDate`, and `paymentTerm` shapes are recognized by field presence.
- [x] Legacy string, numeric, epoch-zero, and Moment-style date objects convert once. The object fixture uses the existing `{ years, months, date }` contract already present in `app/reducers/__tests__/InvoicesReducer.spec.js`. Missing currency and missing accentColor stay absent. No lost value is guessed or repaired.
- [x] The invoice readiness promise retains its failure for early and late reads and saves. A rejection observer handles startup failure even when there is no invoice caller. No boolean or callback queue remains.
- [x] A controlled pending write proves that early callers remain pending after another write fails. The version marker remains absent. Once released, the write persists and both early callers receive the original failure. Late reads and saves reject with that same error and create no documents. Cleanup releases and awaits all pending writes.
- [x] Contacts, items, and recurring saves, reads, and deletes work after invoice startup failure.
- [x] A new module instance reopens the successful database with version 4 and preserves every document body apart from revision metadata. Repeated invoice save, get, and update operations succeed. An injected next-list failure remains available for the subsequent explicit list call, which proves that mutations did not reload the list.
- [x] The idb adapter, database names, schema version, production profiles, and unrelated source remain unchanged. Security inspection found no new external inputs, authorization paths, privileged calls, or secrets.

### Commands and results

| Command | Actual result |
|---|---|
| `npx vitest run app/helpers/__tests__/pouchDB.spec.js` before the fix | Exit 1. 4 failed, 19 passed. Retry nested `selectedDate` and lost color fields. Mixed fields hit the missing-color dereference. Early callers settled while a write was pending. A late read resolved after failure. These were behavior failures, not setup errors. |
| `npx vitest run app/helpers/__tests__/pouchDB.spec.js` after the fix | Exit 0. 23 passed. |
| `npx oxfmt --write app/helpers/pouchDB.js app/helpers/__tests__/pouchDB.spec.js` | Exit 0. Applied the existing source format. |
| `npx vitest run app/helpers/__tests__/pouchDB.spec.js` after final source and test edits | Exit 0. 23 passed. |
| `npm run lint` | Exit 0. |
| `npm run format:check` | Exit 0. All matched files use the correct format. |
| `git diff --check` | Exit 0. |
| `git diff --name-only` and `git status --short` | Only the three allowed files above and the pre-existing untracked checklist. |
| `git diff --exit-code 14fceeb -- plans/README.md package.json package-lock.json` | Exit 0. No index or dependency changes. |

No live Electron or browser check was run. This is backend persistence code, verified with real idb regression tests. No full test suite was run. Documentation-only evidence edits need no additional behavior test. No required implementation gate remains unmet. Independent pre-landing review and the shared index remain coordinator-owned. No PR, push, publication, new worker, branch switch, or merge was performed by this implementation session.

### Independent review and local integration

- Implementation commit `5e1276d4e670127f8e29b2032389c18f75099d36` was reviewed against `14fceeb` with Jean `run_review`, backend `codex`, model `gpt-6.1-sol`, reasoning effort `high`. Verdict: approved, no findings. The reviewer checked actual code and tests without executing them.
- Coordinator inspected the actual source and test diff, then fast-forwarded local `main` to the implementation commit. No conflicts occurred.
- On integrated main, `npx vitest run app/helpers/__tests__/pouchDB.spec.js` passed all 23 tests. `npm run lint`, `npm run format:check`, and `git diff --check` each exited 0.
- Updated only plan 052's index row. No live dev environment check was needed for this persistence-only change. Tests use synthetic idb data. No PR, push, publication, attribution or production profile changes.
