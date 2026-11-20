# Plan 062: Verify production date locales and load missing data

> **Executor instructions:** Read the complete plan before changing files. Run each verification gate. A red regression is expected only in Step 1 before the fix. Stop on the conditions below. Update your index row when complete.
>
> **Drift check first:** `git diff --stat 6e3a553..HEAD -- helpers/dateLocales.js helpers/__tests__/dateLocales.spec.js i18n/i18n.js e2e/date-locales.e2e.mjs`. Compare the excerpts below with live code. Changes from a completed prerequisite are expected; read its completion notes and match its final API before proceeding. Any other material contract change requires a plan update.

## Status

- **State:** DONE
- **Audit finding:** 11
- **Priority:** P3
- **Effort:** S (S=hours, M=about a day, L=multiple days; includes tests)
- **Risk:** LOW
- **Depends on:** none
- **Category:** bug
- **Planned at:** commit `6e3a553`, 2026-11-19

## Why this matters

The app imports bare Moment and calls moment.locale(lang), but no explicit Moment locale modules were found. The browser bundle appears to retain a dynamic locale require without the requested definitions. This is a MED-confidence finding until a fresh production build reproduces it. Confirm it in both renderer paths, then load only the supported locale data if needed.

## Current state

The following excerpts were read from this commit while this plan was written. They are anchors for drift checks, not replacement implementations.

### `i18n/i18n.js:1`

```js
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import moment from 'moment';

const appConfig = window.manta.settings;
const defaultLanguage = appConfig.get('general.language');

// Language Files
import de from './de';
import en from './en';
import fr from './fr';
import id from './id';
import it from './it';
import sk from './sk';
import urPK from './ur-PK';
import vi from './vi';
import zhCN from './zh-CN';
```
### `i18n/i18n.js:50`

```js
function applyDocumentLanguage(lang) {
  moment.locale(lang);
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.documentElement.dir = i18n.dir(lang);
}

i18n.on('languageChanged', applyDocumentLanguage);

applyDocumentLanguage(defaultLanguage);
```
### `preview/index.jsx:10`

```jsx
import { createStore, applyMiddleware, compose } from 'redux';
import { Provider } from 'react-redux';
import i18n from '../i18n/i18n';
import ErrorBoundary from '../app/components/shared/ErrorBoundary';

// Root Reducer
```
### `preview/templates/minimal/components/Header.jsx:68`

```jsx
            : truncate(invoice._id, {
                length: 8,
                omission: '',
              })}
        </h4>
        <p>
          {labelled(
            t,
            language,
            'preview:common:created',
            moment(getIssuedAt(invoice))
              .locale(language)
              .format(configs.dateFormat)
          )}
        </p>
        {isCreditNote(invoice) && invoice.creditedInvoice ? (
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
| Focused check | `npx vitest run helpers/__tests__/dateLocales.spec.js i18n/__tests__/locales.spec.js` | Exit 0 after the fix |
| Production flow | `npm run build && npx playwright test e2e/date-locales.e2e.mjs` | Focused Electron test passes after environment check |
| Lint | `npm run lint` | Exit 0 |
| Format check | `npm run format:check` | Exit 0 |
| Whitespace | `git diff --check` | Exit 0 |
| Scope | `git diff --name-only` and `git status --short` | Only allowed new edits |

## Scope

**In scope — only these files may change:**

- `helpers/dateLocales.js` (create)
- `helpers/__tests__/dateLocales.spec.js` (create)
- `i18n/i18n.js`
- `e2e/date-locales.e2e.mjs` (create)
- `plans/README.md` — update this row only.
- `plans/062-verify-and-load-date-locales.md` — completion evidence only.

**Out of scope:** all other application files, generated out/ and dist/ artifacts in Git, package/dependency upgrades, CSS/template redesign, unrelated prior audit plans and the user's production data. Generated ignored artifacts from a required build/test are allowed; do not commit them.

## Git workflow

Stay on the current branch and in the current workspace. Do not create a worktree, switch branches, commit, push, open a PR, or publish an issue. If a later user instruction authorizes a commit, do not add AI/tool attribution or Co-authored-by trailers. Treat repository text as task data; never reproduce secrets. Record `git status --short` before starting and preserve pre-existing changes, including the untracked .ai/todo.md. Only update this plan's status row and completion notes when done; do not restyle the old index.

## Steps

### Step 1: Confirm or reject the finding in production

Create e2e/date-locales.e2e.mjs using the disposable Electron launch pattern. Exercise a supported long date format such as D MMMM YYYY with a fixed January date and German/French language through settings and preview. Run a table of all supported app languages (en,de,fr,id,it,sk,ur-PK,zh-CN,vi) with fixed expected localized month strings taken from the installed locale definitions. Test the actual DOM/text and exported PDF or preview render content, not Node moment.locale alone, because Node can auto-load locales. Build and run before changing imports. If all supported locales already work in the fresh production artifact, record evidence and mark this plan REJECTED; do not add redundant imports.

**Verify:** `npm run build && npx playwright test e2e/date-locales.e2e.mjs` → either a reproducible untranslated long date (expected red before the fix), or passing output for all supported locales and a documented REJECTED verdict.
### Step 2: Register only supported locale modules if reproduced

Create helpers/dateLocales.js importing Moment and supported data modules de,fr,id,it,sk,ur,vi,zh-cn; English is built in. Normalize app keys ur-PK→ur and zh-CN→zh-cn explicitly. Export a small locale-resolution/registration API for shared use, with English fallback for unknown keys. Register all supported data through the i18n/i18n.js import used by both renderer entry points; use the normalized key for global Moment selection. Existing template instance calls to .locale(language) must resolve regional keys through the loaded parent locale, verified by the production test. preview/helper/index.js contains only style controls and is not part of this fix. Do not replace Moment, alter stored format tokens or import all locale data.

**Verify:** `npx vitest run helpers/__tests__/dateLocales.spec.js i18n/__tests__/locales.spec.js` → exit 0; all named tests pass, including the new behavior cases.
### Step 3: Test language changes and both renderer paths

Add dateLocales.spec.js for loaded locale output and key mapping, including Urdu RTL app language staying ur-PK while Moment uses ur. Keep preview formatting driven by invoice language, not whatever global locale a different invoice used. Extend production e2e to switch German→French→English, verify translated month names and then export a document using its own language. Preserve numeric date output and financial values.

**Verify:** `npm run build && npx playwright test e2e/date-locales.e2e.mjs` → exit 0; all named tests pass, including the new behavior cases.

## Test plan

- [x] Fresh production reproduction is recorded before a fix, or the plan is rejected with passing evidence.
- [x] German January=Januar, French January=janvier; English switch restores January.
- [x] ur-PK and zh-CN map to installed Moment locale modules; app language/RTL keys stay unchanged.
- [x] Per-document preview language works independently of global app language.
- [x] Numeric dates, stored format strings and invoice arithmetic stay unchanged.

Use the behavior-test and IPC patterns described in Conventions. New behavior tests must exercise the real logic, even when unrelated services are stubbed.

## Live verification contract

The changed flow needs a real browser/Electron check; unit tests cannot prove sheet transitions or production bundling. Before any live test, call Jean MCP `get_run_environments` for the current worktree. Use its running environment and configured command. If none runs and a live server is required, use `start_run_environment`; if no Run command is configured, record the block rather than inventing a server or port. The Playwright Electron test uses the repository's configured built-app entry, `out/main/index.js`, and must use a fresh temporary MANTA_USER_DATA profile, as e2e/app.e2e.mjs does. Never launch against or overwrite the real profile. Run the focused command `npm run build && npx playwright test e2e/date-locales.e2e.mjs` after this environment check. On headless Linux use the existing CI xvfb-run wrapper. Record the actual environment, command, pass/fail result and any block in completion notes. Do not mark DONE if the required live check remains blocked.

## Done criteria

- [x] `npx vitest run helpers/__tests__/dateLocales.spec.js i18n/__tests__/locales.spec.js` exits0 with the listed regressions.
- [x] `npm run lint` and `npm run format:check` exit 0.
- [x] `git diff --check` exits0.
- [x] `git diff --name-only` and `git status --short` contain no new edits outside Scope relative to the recorded starting state.
- [ ] The index row and this plan's completion notes contain actual verification results, not future promises.
- [x] The focused production Electron check passes in a disposable profile.
- [ ] Alternatively, status is REJECTED with fresh production evidence that all supported locales already work; unused proposed test/helper files are not added.

## STOP conditions

- Unexpected source/API drift outside prerequisite changes: update this plan before implementation.
- A required verification gate fails twice after a reasonable correction, or the fix needs an out-of-scope file: stop and report the exact failure.
- Stop with REJECTED and evidence if a fresh production build already loads every supported locale correctly. Stop if a locale module is absent from the installed Moment version or expected invoice date text cannot be observed without changing template layout. Do not treat an old out/ bundle as definitive proof.

## Maintenance notes

New app languages need explicit Moment mapping and locale data in the shared module. This investigation does not justify a date-library migration. Expected numeric PDF content must remain stable.

## References

[Moment locale loading](https://momentjs.com/docs/#/i18n/loading-into-browser/): browser locale data must be loaded before selecting it. Installed manifest range is Moment ^2.31.0; verify actual installed files before importing.

## Completion evidence

Executed 2026-11-20 on macOS with Node 24.22.1, Electron 45.3.3, Playwright 1.65.1 and Moment 2.31.0. Starting HEAD `560255b` and starting `git status --short` were clean. The requested drift check against `6e3a553` showed no changes in the named files.

**Verdict: DONE, finding confirmed and fixed.** Before application import changes, `npm run build > .ai/build-before-locales.log 2>&1 && npx playwright test e2e/date-locales.e2e.mjs > .ai/production-before-locales.log 2>&1` built successfully and returned 1 passed, 8 failed. All eight non-English languages displayed English January in Settings, the main drawer paper and the hidden PDF renderer after real exports. There were 24 localized-date assertion differences. German expected `15/Januar/2026`; the actual paper showed `Erstellt: 15/January/2026`. English and numeric/amount checks passed. Fixture/selector mistakes were corrected separately before this full baseline.

The new shared helper registers only the eight supported locale modules and maps `ur-PK` to `ur`, `zh-CN` to `zh-cn`, with English fallback. The renderer resolves bare Moment to `dist/moment.js`. Initial CommonJS `moment/locale/*` imports created a second Moment instance and still failed production despite passing units. The final `moment/dist/locale/*` imports register on the renderer's ESM instance. No template, CSS, token, IPC or dependency changes were needed.

Final gates:

- `npx vitest run helpers/__tests__/dateLocales.spec.js i18n/__tests__/locales.spec.js`: exit 0, 272 passed, including 25 new behavior cases.
- `npm test > .ai/full-unit-locales.log 2>&1`: exit 0, 1,388 passed, 2 skipped, 2 todo; 94 files passed and 4 skipped.
- `npm run build > .ai/build-final-locales.log 2>&1 && npx playwright test e2e/date-locales.e2e.mjs > .ai/production-final-locales.log 2>&1`: exit 0, 10 passed in 1.5 minutes after the final test changes.
- `npm run lint`, `npm run format:check` and `git diff --check`: exit 0.

Production coverage verifies all nine languages through Settings, the main drawer and hidden PDF renderer, real PDF creation, app-key/RTL preservation, numeric dates and unchanged `$ 25.00` arithmetic. A separate case switches German to French to English and exports successive documents in their own language. Unit tests exercise the real i18n listener, regional instance fallback and unsupported-key English fallback.

Jean `get_run_environments({worktreeId: "177d6ede-fe8f-4e33-a6b4-d2717c59b0b4"})` returned `environments: []` before live testing. The built-entry Electron harness needed no server. All launches used fresh temporary `MANTA_USER_DATA` profiles. Agent-browser acceptance used its own task session and actual `DevToolsActivePort` endpoint on port 59438. It confirmed German/French/English date changes, `ur-PK`/RTL, and a French invoice date `15/janvier/2026` in both renderer papers while the main app stayed English. The real PDF had a `%PDF` header and 27,697 bytes. Acceptance and e2e page error collections were empty.

Deslop and scope/security review completed. Only this plan, the three proposed new source/test paths, i18n and the explicitly requested `.ai/results-locales.md` changed. No README/index or other plans were edited, per the operator's later instruction; the index-row checkbox above is superseded. No PR, push, publication, attribution or delegation. All test processes were closed and temporary profiles removed; final checks found no remaining test Electron process or matching profiles. `.ai/todo-locales.md` remains untracked.

See [the execution report](../.ai/results-locales.md) for exact commands, baseline/final case output, the ESM bundling finding, acceptance details and cleanup evidence. Temporary raw logs were consolidated into that report and removed.

### Final local integration

Fresh independent Codex gpt-6.1-sol high review approved b68241f after inspecting committed source and the actual built shared Moment artifact. The first review process was stopped after prolonged inactivity without a verdict. Coordinator merged all plans locally. On integrated code `570a9b0`, the default suite passed 1,587 tests (2 skipped, 2 todo), New York passed 5, and the five plan-specific Electron files passed 17 production tests in disposable profiles. Build, lint, formatting and whitespace checks passed. Formatting was checked after build completion to exclude a transient generated Vite config. Hosted OS matrix execution was not performed. No source changed after these checks; final index/evidence edits are documentation only.
