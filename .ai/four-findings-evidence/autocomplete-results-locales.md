# Plan062 results

Goal: verify production date locales in both Electron renderer paths and register only missing supported locale data.

Verdict: DONE. The finding was reproduced before application import changes. All nine supported languages now pass production checks.

## Starting state and constraints

- Worktree `/Users/james/jean/manta/plans-062-date-locales`, branch `plans-062-date-locales`, starting HEAD `560255b`.
- Starting `git status --short` was empty. The requested drift command below produced no differences.
- Read the worker instructions, complete plan062, repository AGENTS.md, `.ai/lessons.md`, relevant settings/i18n/drawer/template/PDF coordinator code, agent-browser core and Electron guides, and deslop.
- Node 24.22.1, Electron 45.3.3, Playwright 1.65.1, Moment 2.31.0, electron-vite 6.0.0 on macOS.
- Dependencies were absent. `npm ci` exited 0 with the existing lockfile. It reported 11 moderate advisories; no dependency versions or lockfile contents changed.
- Jean `get_run_environments({worktreeId: "177d6ede-fe8f-4e33-a6b4-d2717c59b0b4"})` returned `environments: []` before live checks. No Run command/server was invented. Electron launched the built entry `out/main/index.js` directly.
- Every Electron launch overrode `MANTA_USER_DATA` with a new `fs.mkdtempSync` profile. PDF exports stayed inside that profile. No user profile was read or copied.
- No delegation, branch/worktree changes, README edits, other-plan edits, PR, push, publication, or attribution.

Drift command, exit 0 with no output:

```sh
git diff --stat 6e3a553..HEAD -- helpers/dateLocales.js helpers/__tests__/dateLocales.spec.js i18n/i18n.js e2e/date-locales.e2e.mjs
```

## Production reproduction before imports

Exact shell command, build exit 0 and Playwright exit 1:

```sh
npm run build > .ai/build-before-locales.log 2>&1 && npx playwright test e2e/date-locales.e2e.mjs > .ai/production-before-locales.log 2>&1
```

Result: 1 passed, 8 failed in 2.8 minutes. Each non-English case failed three observable checks: Settings date text, the main drawer paper, and the hidden PDF renderer paper after a real PDF export. There were 24 localized-date assertion differences. Numeric dates, amounts, PDF creation, app language keys and RTL checks passed.

For German the decisive differences were:

```text
Settings expected: 15/Januar/2026 (DD/MMMM/YYYY)
Settings received: 15/January/2026 (DD/MMMM/YYYY)▼
Drawer expected: 15/Januar/2026
Drawer received: Erstellt: 15/January/2026
PDF renderer expected: 15/Januar/2026
PDF renderer received: Erstellt: 15/January/2026
```

Baseline case results:

```text
✓  1 e2e/date-locales.e2e.mjs:104:3 › en: settings, main drawer and production PDF renderer localize January (10.1s)
✘  2 e2e/date-locales.e2e.mjs:104:3 › de: settings, main drawer and production PDF renderer localize January (19.0s)
✘  3 e2e/date-locales.e2e.mjs:104:3 › fr: settings, main drawer and production PDF renderer localize January (19.0s)
✘  4 e2e/date-locales.e2e.mjs:104:3 › id: settings, main drawer and production PDF renderer localize January (19.8s)
✘  5 e2e/date-locales.e2e.mjs:104:3 › it: settings, main drawer and production PDF renderer localize January (18.9s)
✘  6 e2e/date-locales.e2e.mjs:104:3 › sk: settings, main drawer and production PDF renderer localize January (19.0s)
✘  7 e2e/date-locales.e2e.mjs:104:3 › ur-PK: settings, main drawer and production PDF renderer localize January (19.1s)
✘  8 e2e/date-locales.e2e.mjs:104:3 › zh-CN: settings, main drawer and production PDF renderer localize January (19.2s)
✘  9 e2e/date-locales.e2e.mjs:104:3 › vi: settings, main drawer and production PDF renderer localize January (18.7s)
```

The fixed fixture was January 15, 2026 at noon. The format `DD/MMMM/YYYY` is offered by Settings and the document controls. Month expectations came from installed definitions, not from the renderer under test:

| App key | Moment key | January |
| --- | --- | --- |
| en | en | January |
| de | de | Januar |
| fr | fr | janvier |
| id | id | Januari |
| it | it | gennaio |
| sk | sk | január |
| ur-PK | ur | جنوری |
| zh-CN | zh-cn | 一月 |
| vi | vi | tháng 1 |

Earlier fixture probes corrected select-arrow text, the drawer's actual combobox ordering, `$ 25.00` spacing, and current `Save Style`/`File Exported` capitalization. The corrected English control passed before the full baseline. An initial `-g '^en:'` filter matched no tests; `-g 'en: settings'` selected the intended control. Those fixture errors were not treated as product regressions.

## Root cause and supported-locale fix

The baseline renderer retained Moment's dynamic locale require without registering the supported data. A first attempt with `moment/locale/*` passed the 272 focused unit tests but still failed production for de/fr/id/it. That run was stopped after inspecting the compiled bundle; the next case was interrupted, not counted as a locale failure.

The built artifact showed two instances: `node_modules/moment/dist/moment.js` for bare renderer imports and `node_modules/moment/moment.js` for CommonJS locale imports. Moment's manifest has `jsnext:main: ./dist/moment.js`; its `dist/locale/*` files import `../moment`.

The final helper imports exactly de, fr, id, it, sk, ur, vi and zh-cn from `moment/dist/locale/*`. It maps the nine app keys to their Moment keys and falls back to en for unknown keys. i18n calls this helper on startup and language changes. The final renderer has one Moment implementation. Existing per-document `.locale(language)` calls resolve the loaded parent locales. No templates, styles, stored tokens, IPC boundaries, or dependencies changed.

The initial unit test run before the helper existed reported an unresolved proposed helper and 247 existing tests passed. That missing-file error is not the production reproduction evidence.

## Final gates

| Exact command | Outcome |
| --- | --- |
| `npx vitest run helpers/__tests__/dateLocales.spec.js i18n/__tests__/locales.spec.js` | Exit 0, 272 passed across 2 files, including 25 new behavior cases. |
| `npm test > .ai/full-unit-locales.log 2>&1` | Exit 0, 94 files passed and 4 skipped; 1,388 passed, 2 skipped, 2 todo. |
| `npm run build > .ai/build-final-locales.log 2>&1 && npx playwright test e2e/date-locales.e2e.mjs > .ai/production-final-locales.log 2>&1` | Exit 0, 10 passed in 1.5 minutes. |
| `npm run lint` | Exit 0. |
| `npm run format:check` | Exit 0, 412 matched files formatted. |
| `git diff --check` | Exit 0. |

The final run followed the last test changes. Each language checks settings, main paper, real PDF creation and hidden renderer content; document language differs from the English main app. Numeric `MM/DD/YYYY` stays `01/15/2026`, the app's stored format stays `DD/MMMM/YYYY`, and `12.50 × 2` stays `$ 25.00`. The tenth case switches German to French to English and exports successive French, German and English invoices in one process, checking each invoice's own date and amount. Page error collections stayed empty.

```text
✓   1 e2e/date-locales.e2e.mjs:141:3 › en: settings, main drawer and production PDF renderer localize January (8.1s)
✓   2 e2e/date-locales.e2e.mjs:141:3 › de: settings, main drawer and production PDF renderer localize January (8.1s)
✓   3 e2e/date-locales.e2e.mjs:141:3 › fr: settings, main drawer and production PDF renderer localize January (8.8s)
✓   4 e2e/date-locales.e2e.mjs:141:3 › id: settings, main drawer and production PDF renderer localize January (8.4s)
✓   5 e2e/date-locales.e2e.mjs:141:3 › it: settings, main drawer and production PDF renderer localize January (8.7s)
✓   6 e2e/date-locales.e2e.mjs:141:3 › sk: settings, main drawer and production PDF renderer localize January (8.4s)
✓   7 e2e/date-locales.e2e.mjs:141:3 › ur-PK: settings, main drawer and production PDF renderer localize January (8.8s)
✓   8 e2e/date-locales.e2e.mjs:141:3 › zh-CN: settings, main drawer and production PDF renderer localize January (8.6s)
✓   9 e2e/date-locales.e2e.mjs:141:3 › vi: settings, main drawer and production PDF renderer localize January (8.5s)
✓  10 e2e/date-locales.e2e.mjs:213:1 › German to French to English switches and successive document exports keep their own language (15.6s)
10 passed (1.5m)
```

## Agent-browser acceptance

Used task session `locales062-25825b977874`. The fresh acceptance launch wrote the actual endpoint from its owned profile's `DevToolsActivePort`:

```text
ws://127.0.0.1:59438/devtools/browser/c7df3a1d-68a9-43af-914f-7b3f8a7b4317
```

The connection command was `agent-browser --session locales062-25825b977874 --cdp 59438 snapshot -i`. Subsequent commands always specified the same session. The port was read from Electron, not guessed.

Observed through snapshot refs and UI clicks:

- Settings German -> French -> English displayed `15/Januar/2026`, `15/janvier/2026`, then `15/January/2026`.
- Urdu displayed `15/جنوری/2026`; DOM inspection returned `{lang: "ur-PK", dir: "rtl"}`.
- Created synthetic Acceptance Client invoice INV-0001 with price 12.5 and quantity 2, selected French, saved its style and exported a PDF.
- Main renderer returned `lang: en` and paper text `Date d’émission : 15/janvier/2026`, with `$ 25.00`.
- `agent-browser --session locales062-25825b977874 tab t2` selected Previewer. Its actual `.print-area` returned the same French date and `$ 25.00`.
- The exported synthetic PDF was 27,697 bytes with `%PDF` header.

Relevant inspection commands:

```sh
agent-browser --session locales062-25825b977874 eval '({lang:document.documentElement.lang,dir:document.documentElement.dir})'
agent-browser --session locales062-25825b977874 eval '({lang:document.documentElement.lang,paper:document.querySelector(".paper").innerText})'
agent-browser --session locales062-25825b977874 tab t2
agent-browser --session locales062-25825b977874 eval '({lang:document.documentElement.lang,paper:document.querySelector(".print-area").innerText})'
```

An autocomplete popup initially covered the drawer control after creating the fixture; reloading and reopening the persisted invoice cleared it. An immediate export also raced style persistence. Acceptance waited for the saved-style state and re-exported successfully. The final e2e helper now waits for that state and the intended saved language/date selection before exporting. A transient format-check failure named only the temporary acceptance script; that script was removed and the final format check passed.

## Scope, review and cleanup

Deslop review inspected the implementation and tests against starting HEAD. Kept the ESM-instance comment because it explains the demonstrated bundling trap. No broad refactoring, redundant guards, new mocks, library migration, or security changes were introduced. The only existing application source change is i18n's locale selection; the new helper has the exact supported locale table. Renderer sandboxing and trusted IPC/PDF path handling are unchanged.

Test cleanup closes each Electron application in teardown and removes its profile in `finally`. Acceptance used profiles `manta-locales-acceptance-G0DWAp` and `manta-locales-acceptance-iLuA95`; both were removed. The latter runner logged `{cleanup:true, profileRemoved:true, errors:[]}` after `agent-browser --session locales062-25825b977874 close` and `kill -INT 17204`. Its exit 130 was the deliberate shutdown after acceptance.

Final process inspection found no Electron executable from this worktree. Enumerating `os.tmpdir()` found zero `manta-date-locales-*` or `manta-locales-acceptance-*` profiles. Other workers' processes were left alone. Temporary scripts/logs were consolidated into this report and removed. Generated out/ and node_modules remain ignored local artifacts.

Only these six paths are committed: helpers/dateLocales.js, helpers/__tests__/dateLocales.spec.js, i18n/i18n.js, e2e/date-locales.e2e.mjs, plans/062-verify-and-load-date-locales.md, and this report. `.ai/todo-locales.md` stays untracked. The operator explicitly excluded README/index edits, superseding the plan's index-row instruction.
