# Core results

Only plan 055 was assigned to this worker. Other plans, plans/README.md, branches and other worktrees were untouched. Initial status was clean at f532637. Work is local only.

## Plan 055

Outcome: implemented and all required gates passed. Commit: `bba829453037f0943fc4c6cefcce4dc209bae32e` (`fix(recurring): preserve billing anchor days`).

The invoice issue day now becomes the recurring anchor. An unchanged start date preserves the previous valid anchor, even across interval/every changes, rename, template changes and pause/resume. A changed start date resets the anchor to that calendar day. New explicit anchors must be integers in 1..31; missing or invalid values use the start-date day. Existing anchor 28 remains 28.

Exact verification commands and results:

- `git diff --stat 6e3a553..HEAD -- app/helpers/recurring.js app/helpers/__tests__/recurring.spec.js app/helpers/__tests__/recurringSchedule.spec.js app/middlewares/__tests__/RecurringMW.spec.js e2e/recurring-anchor.e2e.mjs`: no drift at start.
- `node -v`: v24.22.1. Initial Vitest startup could not resolve vitest/config because dependencies were absent. `npm ci --offline`: exit 0, 742 packages added, no manifest or lockfile changes.
- `npx vitest run app/helpers/__tests__/recurring.spec.js app/helpers/__tests__/recurringSchedule.spec.js app/helpers/__tests__/recurringRunner.spec.js app/middlewares/__tests__/RecurringMW.spec.js`: before fix exit 1, 11 new behavioral failures / 103 passed. Expected 31, received 28 for January 2026 and 29 for January 2028. After fix and final test edits exit 0, 116 passed in 4 files.
- Jean `get_run_environments({worktreeId:"85c107c4-0e7c-4c36-9378-61668d16ef73"})`: empty environments, checked before live runs. Production Electron tests require no dev server. No dev command or fixed port invented.
- `npm run build && npx playwright test e2e/recurring-anchor.e2e.mjs`: final exit 0, 1 passed. Uses built out/main/index.js and a temporary MANTA_USER_DATA profile on macOS. Checks the January 31 source draft, Make Recurring preview, save, rename, reopen after page reload, persisted anchor via exported backup, unchanged numbering, no additional invoices and no page errors. Initial setup run cancelled during Electron binary installation. First executed test failed only at closing an already closed detail drawer after all date assertions; that incorrect test step was removed and the next run passed.
- `agent-browser skills get core` and `agent-browser skills get electron`: guides read before CLI browser commands.
- `node /tmp/manta-055-acceptance.mjs`: temporary helper reuses the e2e production launch/import setup and prepares a separate synthetic profile. Dynamic CDP port read from that profile's DevToolsActivePort, not guessed.
- `agent-browser --session manta-055 connect 54440`, `tab t1`, `snapshot -i`, snapshot-driven `click`, `fill`, `wait --text 'Recurring invoice saved'`, and final `snapshot`: Make Recurring, save, reopen Edit Schedule, rename, save, reopen. Dates remained 02/28/2026, 03/31/2026, 04/30/2026. Final snapshot saved by `agent-browser --session manta-055 snapshot > /tmp/manta-055-agent-browser.txt`. Helper stopped after acceptance, app closed and temporary profile removed. The e2e fixture's row totals were then filled in for valid monetary display and the final production test passed with that complete fixture.
- `npm run lint`: exit 0.
- `npm run format:check`: exit 0, all 409 matched files correctly formatted.
- `git diff --check`: exit 0.
- `git diff --name-only` and `git status --short`: only plan 055 scope files and these two authorized untracked evidence files. `git diff --cached --check` also exited 0 before commit.

Test Behavior, Not Implementation shaped literal date, persisted document and draft identity assertions. Prove It Works shaped the production reload and exported-backup checks. Deslop was read and the complete source/test diff inspected before commit. No delegation or independent review was requested because the user explicitly required this worker to do the work itself. No full-suite run was needed for this confined helper change after required focused and production integration gates passed.

Security: explicit anchors require integer 1..31 without coercion. No IPC, filesystem, numbering or sender trust boundaries changed. Only synthetic data was used.

Review contracts for other lanes: applyScheduleOnSave still returns only {anchorDay,nextDate}. anchorDay is intended day; startDate/nextDate are actual clamped dates. Existing valid anchors are authoritative until startDate changes. No schema migration, compatibility layer or edits to other plans. Runner IDs, tombstones, draft-only output and cap remain unchanged.

Remaining issues: none in assigned scope. No PR, push, publication, merge or branch switch performed. These evidence files remain untracked and must not be committed.

Post-commit checks: `git log -1 --format=full` confirmed the intended commit with no attribution trailers. `git show --stat --oneline HEAD` confirmed only five plan 055 files. `git diff HEAD^ HEAD --check` exited 0. `git status --short` contained only untracked .ai/results-core.md and .ai/todo-core.md. Commit hooks ran oxlint --fix and oxfmt --write successfully; the committed implementation and tests match the verified files.

## Continuation scope: plans 056, 060, 061

Goal: implement only 056, then 060, then 061 in the existing worktree. Initial HEAD `bba829453037f0943fc4c6cefcce4dc209bae32e`; starting status contained only the existing untracked `.ai/todo-core.md` and `.ai/results-core.md`. Previous evidence above is preserved. No delegation, coordinator session, branch/worktree change, PR, push, publication, merge or plans/README.md edits.

### Plan 056

Outcome: implemented. Commit `d73296d` (`fix(logo): share upload and PDF size limits`). All required local gates passed.

- `git diff --stat 6e3a553..HEAD -- helpers/logoLimits.js main/logo.js helpers/email.js main/__tests__/logo.spec.js helpers/__tests__/email.spec.js main/__tests__/save-pdf.spec.js` before changes: no drift.
- `node -v`: v24.22.1; installed dependencies reused.
- `npx vitest run main/__tests__/logo.spec.js helpers/__tests__/email.spec.js main/__tests__/save-pdf.spec.js` before fix: Vitest reported 2 failed / 38 passed, both failures `invalid-request` from `validateLogoString` for accepted 1,600,046- and 2,097,152-byte SVG uploads. Output saved to `/tmp/manta-056-red.log`; shell tail command itself exited 0, but the saved output records the actual regression failures.
- Same focused command after fix: exit 0, 57 passed in 3 files. Repeated once after final formatting: exit 0, 57 passed. Covers actual upload-to-validator contract, raw and encoded caps, stale stat/read size, raster output, saved forms, malformed/non-image data URLs, text/object limits, trust guards, and maximum-size logo reaching save-pdf render-job parameters. Render job/native image/filesystem are stubbed as appropriate; this is not live PDF output or UI acceptance.
- `npx oxfmt --write helpers/logoLimits.js main/logo.js helpers/email.js main/__tests__/logo.spec.js helpers/__tests__/email.spec.js main/__tests__/save-pdf.spec.js`: exit 0.
- `npm run lint`: exit 0. `npm run format:check`: exit 0, all 410 matched files formatted. `git diff --check` and `git diff --cached --check`: exit 0. Scope/status inspection confirmed only the seven authorized plan files plus existing untracked evidence.
- Deslop read and full diff inspected before commit. Commit hooks passed oxlint and oxfmt.

Boundary Discipline kept limits at upload and PDF/email/share payload boundaries. Test Behavior, Not Implementation shaped upload-return-to-real-validator assertions and actual save-pdf job parameters. Sender trust checks remain before file access. No UI, layout, dependency or production-data change. No live UI gate applies to this plan's changes.

Other-lane contract: shared pure `helpers/logoLimits.js` exports `MAX_LOGO_BYTES = 2097152` and `MAX_LOGO_DATA_URL = 2796268` (base64 expansion plus 64 prefix characters). `helpers/email.js` imports the encoded bound; email validation signatures/semantics, saved logo URI forms, ordinary 10,000-character strings and depth limits stay unchanged. Raw read length and final SVG/raster encoded output are checked. Plan 059 can retain its current email boundary. Remaining issues: none in plan 056 scope.

### Plan 060

Outcome: implemented. Commit `64e5c08` (`fix(pdf): preserve identity in portable export names`). All required local gates passed.

- `git diff --stat 6e3a553..HEAD -- main/pdf-file-name.js main/__tests__/pdf-file-name.spec.js main/__tests__/save-pdf.spec.js`: only the expected 056 save-pdf regression had drift. Source and filename tests matched. Application consumer search found only `main/save-pdf.js`; no public consumer requires legacy transformed filenames.
- `npx vitest run main/__tests__/pdf-file-name.spec.js main/__tests__/save-pdf.spec.js` before fix: exit 1, 23 failed / 22 passed. Actual collisions, device/invalid output and namespace overlaps are recorded in `/tmp/manta-060-red.log`. After implementation: exit 0, 45 passed. After expanded long-ID, Unicode, repeat-export and document-type handler checks: exit 0, 52 passed. Final focused run including post-truncation device case: exit 0, 53 passed in 2 files.
- `npx oxfmt --write main/pdf-file-name.js main/__tests__/pdf-file-name.spec.js main/__tests__/save-pdf.spec.js`, then the final edited filename test: exit 0.
- `npm run lint`: exit 0. `npm run format:check`: exit 0, all 410 matched files formatted. `git diff --check` and `git diff --cached --check`: exit 0. Scope/status inspection confirmed the four authorized files plus existing untracked evidence. Deslop read and complete diff inspected before commit. Hooks passed oxlint and oxfmt.
- Read current [Node 24 crypto documentation](https://nodejs.org/docs/latest-v24.x/api/crypto.html#cryptocreatehashalgorithm-options) before implementing SHA256.

Other-lane contract: `pdfFileName(docId, docType, exportDir)` retains its API. Ordinary lowercase ASCII IDs up to 120 characters retain their established names unless reserved/device/trailing-dot rules apply. Transformed names use a bounded lowercase ASCII stem plus `--manta-` and the full original UTF8 SHA256 hex digest. Full output, including type prefix and `.pdf`, fits 255 bytes. `--manta-`, `estimate-` and `credit-note-` are reserved ID namespaces. Device stems get `document-`. Full digest gives standard cryptographic collision resistance, not mathematical injectivity. Archived old PDFs stay in place. Same document repeats the same new path with intentional overwrite.

Security: original containment checks, IPC main-frame guards and payload bounds are unchanged. Forbidden/control/Unicode filename output is converted to ASCII; no path segments escape. Test Behavior, Not Implementation shaped actual filename, path containment and save-pdf job-path assertions. Rendering is stubbed for handler tests, as required by the plan; no live cross-platform filesystem or PDF-render check is claimed. No UI changed. Remaining issues: none in plan 060 scope.

### Plan 061

Outcome: implementation and all listed local command gates passed. Commit `ab11ebc023a3fe0a5100ee73ed5403b8621853f8` (`test(ci): run dashboard timezone regressions`). Hosted cross-platform acceptance remains unexecuted, as detailed below.

- `git diff --stat 6e3a553..HEAD -- scripts/test-dashboard-ny.mjs package.json .github/workflows/ci.yml .github/workflows/release.yml vitest.america-new-york.config.mjs`: no starting drift.
- `node -p "JSON.stringify(require('./node_modules/vitest/package.json').bin)"`: `{"vitest":"./vitest.mjs"}`, matching the planned installed entry point. `.nvmrc` is 24; runtime is v24.22.1.
- `npm run test:dashboard-ny`: initial exit 0, exactly 5 tests passed in 1 file. Final run after failure-path correction: exit 0, exactly 5 passed. The existing beforeAll asserts TZ; tests cover real DST durations, month/due-date boundaries and midnight updates.
- `node /tmp/manta-061-failure-check.mjs`: final exit 0. The helper copies the unchanged runner to a disposable directory containing spaces, links installed dependencies, runs it from outside the repository and exercises real processes. A deliberately failing actual Vitest test exits 1; a Vitest config that exits 7 propagates 7; a Vitest child terminated by SIGTERM produces runner exit 1 plus the signal diagnostic; an actual ENOENT spawn using a missing executable produces runner exit 1 plus the launch diagnostic. Fixture removed in finally. No mocked spawn or static YAML tests added.
- The first failure probe returned exit 1 because its ENOENT assertion expected 1 but observed 254. Three preceding probes passed. Direct `node --input-type=module -e "import { spawn } from 'node:child_process'; const child = spawn('/manta-061-missing-node', []); child.on('error', error => console.log('error', error.code)); child.on('close', (code, signal) => console.log('close', {code, signal}));"` reported `error ENOENT` then `close { code: -2, signal: null }`. The close handler had overwritten the error handler's failure code with -2. Normalizing negative close codes to 1 resolved the failed probe; positive exit 7 remains unchanged.
- `npm test > /tmp/manta-core-final-tests.log 2>&1`: exit 0, 1,420 passed / 2 skipped / 2 todo; 93 files passed / 4 skipped. This was the only full-suite run in the continuation. No application/test source changed after that run; the later change only corrected the separate runner's launch-error exit handling, then its actual probes and NY tests passed.
- `npx vitest list --json > /tmp/manta-core-default-test-list.json` plus a Node assertion over the parsed list: exit 0, ordinary dashboard tests are discovered, NY file excluded. The default config still sets TZ UTC. No duplicate UTC execution of the NY suite.
- `npm run lint`: exit 0. `npm run format:check`: exit 0, all 411 matched files correctly formatted.
- `npm run build > /tmp/manta-core-final-build.log 2>&1`: exit 0. Confirms Electron main/preload/renderer bundling across these changes; this is not a live application test.
- `git diff --check` and `git diff --cached --check`: exit 0. Scope/status inspection before commit showed only five permitted implementation targets plus this assigned plan and the two existing untracked core evidence files. Deslop read and complete implementation/workflow diff inspected. Hooks passed oxlint and oxfmt.
- Read current [Node child-process docs](https://nodejs.org/api/child_process.html#child_processspawncommand-args-options) before implementation.

Other-lane contract: `npm run test:dashboard-ny` invokes `scripts/test-dashboard-ny.mjs`. The script launches the installed Vitest CLI with process.execPath, argument array, repository-root cwd and inherited stdio. It sets TZ America/New_York in the child's environment before startup. No shell, new dependency, lockfile change or application API change. Both CI and release run it directly after npm test, before build and packaging/publication. Their OS matrices, signing and publish conditions are unchanged.

Security: the command and argument list are fixed, no shell interpolation is used, no user data is read and workflow permissions are unchanged. Boundary Discipline keeps timezone setup at process creation. Test Behavior, Not Implementation shaped actual process/failure checks rather than mocked spawn assertions.

Acceptance limit: local runs used macOS and Node v24.22.1. No hosted macOS/Windows/Linux workflow ran because this task authorizes local work only. Cross-platform matrix acceptance remains for coordinator integration. The plan status explicitly limits completion to implementation/local gates. No local failure or missing implementation remains. These changes have no UI; agent-browser/live app acceptance is not applicable. No Jean run environment or application process was started in this continuation.

### Final continuation verification and contracts

- 056 commit: `d73296d7124e959a25d3e22227cca8381ad1d8c7`.
- 060 commit: `64e5c08e653f04a743da41cf0316905ba4585308`.
- 061 commit: `ab11ebc023a3fe0a5100ee73ed5403b8621853f8`.
- `git log -3 --format='%H %s'` confirmed the three separate ordered local commits. `git log -3 --format=%B` confirmed no attribution trailers.
- `git diff bba8294..HEAD --check`: exit 0. `git diff bba8294..HEAD --name-only` showed exactly the 16 assigned implementation/test/plan files. `git diff HEAD --exit-code`: exit 0. Commit hooks did not leave tracked changes.
- `git diff --exit-code bba8294..HEAD -- plans/README.md plans/055-preserve-recurring-anchor-day.md plans/062-verify-and-load-date-locales.md plans/063-spike-currency-aware-catalog.md`: exit 0. No unrelated plan changed. 055 was not repeated; 062 remains reserved; no 059/063 implementation was attempted.
- `git ls-files .ai/todo-core.md .ai/results-core.md`: no output. `git status --short` contains only these two original untracked evidence files. Neither was committed. Previous 055 results remain above.
- Review contracts are recorded per plan above. Shared email API remains intact for 059; import the encoded logo bound from helpers/logoLimits.js when integrating other email edits. Preserve both 056 and 060 additions to the shared save-pdf test. New filename mapping applies only to future exports; no archived-file migration. The NY script must stay a separate child process, with default-suite exclusion intact.

No PR, push, publication, merge, branch switch, worktree creation/deletion, delegation or external message occurred. No real user data was used. Remaining acceptance item: hosted OS matrix for 061. All requested implementation is committed and all local checks passed.


## Plan 060 reopened collision correction — 2026-11-20

Starting HEAD `ab11ebc023a3fe0a5100ee73ed5403b8621853f8`; only the existing untracked `.ai/results-core.md` and `.ai/todo-core.md` were present. Prior evidence is preserved. This correction supersedes the earlier 060 claim that all cross-type aliases were covered. The reviewer reproduction at `64e5c08` is confirmed: `'estimate-'.repeat(40)` and `'credit-note-'.repeat(40)` each generated the same invoice path as another document type, with intentional `w` writes exposing data loss. Root cause was an unprefixed generated invoice namespace combined with type-dependent truncation budgets; hashing the same original ID cannot separate types.

Correction contract: generated paths are `<type-prefix><ASCII-stem>--manta-<full-original-UTF8-SHA256>.pdf`, with explicit `invoice-`, `estimate-`, and `credit-note-` prefixes. Their stem budgets are 171, 170, and 167 bytes, so complete filenames fit 255 bytes. Generated type prefixes are pairwise disjoint regardless of stem content/truncation. Ordinary paths cannot contain the reserved `--manta-` marker, so safe literal `invoice-...` IDs need no new guard; ordinary invoice `abc-123.pdf` and estimate/credit-note names retain their established forms. Reserved estimate/credit-note input prefixes continue to keep ordinary cross-type exports separate. Within a type, the unchanged full original-ID digest provides standard cryptographic collision resistance. Lowercase ASCII output, device handling, containment and API are retained. Existing archives remain untouched; same-document overwrite stays intentional.

Exact verification commands/results:

- First read `/Users/james/.codex/plugins/cache/pstack-claude/pstack/0.9.145/skills/poteto-mode/worker.md`, then inspected `main/pdf-file-name.js` and actual `main/save-pdf.js` before outlining the structural correction. Read deslop, systematic debugging, test-first and verification instructions. No delegation or added approval gate.
- `node -v`: v24.22.1. Installed dependencies reused; no manifest/lock changes. `rg` was unavailable; subsequent local searches used grep/find.
- Red: `npx vitest run main/__tests__/pdf-file-name.spec.js main/__tests__/save-pdf.spec.js > /tmp/manta-060-namespace-red.log 2>&1`: exit 1, 5 failed / 53 passed. The exact repeated-prefix cases each found only 2 paths for 3 document types in both helper and actual registered handler tests; the namespace stress case detected a missing invoice prefix. All failures were behavioral assertions, not setup errors.
- `npx oxfmt --write main/pdf-file-name.js main/__tests__/pdf-file-name.spec.js main/__tests__/save-pdf.spec.js`: exit 0.
- Green: `npx vitest run main/__tests__/pdf-file-name.spec.js main/__tests__/save-pdf.spec.js`: exit 0, 58 passed in 2 files.
- Narrow 056/060 interop: `npx vitest run main/__tests__/logo.spec.js helpers/__tests__/email.spec.js main/__tests__/pdf-file-name.spec.js main/__tests__/save-pdf.spec.js > /tmp/manta-056-060-namespace-green.log 2>&1`: exit 0, 106 passed in 4 files. The 056 maximum-size SVG regression remains intact. No full-suite or build repeat.
- Helper namespace stress covers 74 IDs across 3 types, 222 distinct paths: repeated prefixes around truncation boundaries, reserved/mixed-case markers, safe literal and generated-basename IDs, uppercase variants, UTF8 originals, deterministic output, bounded portable ASCII and containment. Existing device/Unicode/ordinary-length tests remain.
- Actual save-handler tests run real helper/validation/security guards and real preview coordinator. Native Electron rendering is simulated at the boundary; coordinator flags drive real temporary filesystem writes. Readback proves all 3 type contents survive invoice re-export, the invoice keeps its stable overwrite path, and an existing archive sentinel survives. Temporary directories are removed in finally. This is not live PDF rendering/cross-platform acceptance.
- `npm run lint`: exit 0. `npm run format:check`: exit 0, 411 files formatted. `git diff --check`: exit 0. Full source/test diff inspected under deslop; no unrelated cleanup or behavior change. Security review confirms entire UTF8 IDs are hashed, generated type prefixes cannot alias, filename byte budget includes prefix, separators cannot emerge, and both containment checks, IPC main-frame guards and payload limits are intact.

Allowed tracked scope is only `main/pdf-file-name.js`, its helper/save-handler tests, and `plans/060-collision-resistant-pdf-filenames.md` completion evidence. No README, other plan, dependency, archived file, source handler or overwrite-policy change. Existing untracked evidence remains untracked; `.ai/todo-core.md` is untouched. No PR, push, publication, integration, branch/worktree change or further delegation. Coordinator owns integration.

Correction committed locally as `c2cf0caf01acd3b914ffa0b767aed9165e16301f` (`fix(pdf): separate generated document namespaces`). `git add main/pdf-file-name.js main/__tests__/pdf-file-name.spec.js main/__tests__/save-pdf.spec.js plans/060-collision-resistant-pdf-filenames.md`, `git diff --cached --check`, and `git commit -m 'fix(pdf): separate generated document namespaces'` exited 0. Hooks ran oxlint --fix and oxfmt --write successfully. Post-commit `git log -1 --format=full` confirmed no attribution; `git show --stat --oneline HEAD` confirmed exactly the four scoped files; `git diff HEAD^ HEAD --check` and `git diff HEAD --exit-code` exited 0. Inspected committed helper and handler regression; hook formatting did not change verified behavior. `git status --short` shows only the two preserved untracked core evidence files; `git ls-files .ai/results-core.md .ai/todo-core.md` is empty. No tracked work remains. All requested local correction gates passed; integration remains with coordinator.
