# Money lane results

Goal: fully implement 057, 059 and the specification-only deliverable in 063. Local work only. No PR, push, publication, merge, branch switching, worktree creation/deletion or delegation.

## Starting state

- Worktree `/Users/james/jean/manta/plans-057-059-063-money` began clean at `6e3a553` without plans 052–063. Coordinator advanced the current branch to `f532637` before source edits. Plan 052 and all plans then existed. No initial user changes were overwritten.
- Read worker.md first; read AGENTS.md, .ai/lessons.md, poteto-mode and complete assigned/prerequisite plans. Used architect, unslop, technical-writing, boundary discipline, sequence-verifiable-units, test-behavior-not-implementation, agent-browser, systematic-debugging and deslop guidance. Implementation was performed directly by this session.
- Node v24.22.1. Dependencies were absent. `npm ci --no-audit --no-fund` exited 0 and installed the lockfile without dependency changes.
- Read current Playwright Electron docs at https://playwright.dev/docs/api/class-electron and Intl number formatting docs at https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat before external API use.

## Plan 057

Outcome: complete. Commit `f752152` (`fix: align currency precision across financial paths`).

- Shared strict numeric `isSupportedFraction` and `MAX_CURRENCY_FRACTION = 8`. Form numeric strings and optional blanks keep their existing acceptance rules. Settings require a numeric integer 0–8.
- normalizeFraction supplies fallback 2 for unsupported, missing, blank and null values. Supported numeric strings remain readable. Totals, editor and shared formatter agree without rewriting document bodies. Precision inputs expose min/max/step.
- Regressions prove eight-digit totals/editor/payment formatting, invalid settings import reporting, unchanged legacy currency/grandTotal/payment payloads in backups, and saved-document validation.
- Focused command: `npx vitest run app/helpers/__tests__/money.spec.js app/helpers/__tests__/form.spec.js app/helpers/__tests__/settings.spec.js app/helpers/__tests__/editorAmount.spec.js helpers/__tests__/formatNumber.spec.js app/helpers/__tests__/payments.spec.js app/helpers/__tests__/totals.spec.js app/helpers/__tests__/backup.spec.js`. Before fix, unsupported precision behavior failed as expected. An incomplete backup fixture was corrected and is excluded from red evidence. Final focused run exited 0, 206 passed. Log `/tmp/manta-money-057-green.log`.
- Production command: `npm run build && npx playwright test e2e/currency-precision.e2e.mjs`. Exit 0, 2 passed. Logs `/tmp/manta-money-057-build-verified.log` and `/tmp/manta-money-057-verified.log`.
- Production acceptance rejects settings/document fraction 9, persists 8, saves and reloads 8/2/0-digit documents with totals 0.12345678/12.34/42, then exports a real ordinary PDF and checks `%PDF` plus rendered total `$ 24.68`.
- Early e2e attempts exposed incorrect test assumptions about settings subpage, accessible Total capitalization, USD list labels and a required subtotal in the legacy fixture. Final passing evidence is the focused command above, not those attempts.

## Plan 059

Outcome: complete. Commit `a6f9472` (`fix: share mail-safe email validation across forms`).

- helpers/emailAddress.js is pure and imports nothing. Contacts, final forms and privileged email draft validation share its isValidEmail function. helpers/email.js keeps its public export without an app-layer import. All old regex consumers were migrated; no compatibility layer was added.
- Ordinary/plus addresses and surrounding trim are accepted. Nonstring values, missing parts, recipient lists, internal whitespace, query separators and CR/LF anywhere are rejected. Existing mailto escaping and bounds remain unchanged.
- Focused command: `npx vitest run helpers/__tests__/emailAddress.spec.js helpers/__tests__/email.spec.js app/helpers/__tests__/clients.spec.js app/helpers/__tests__/form.spec.js`. Before fix exited 1, 9 failed/154 passed for real boundary behavior. After extraction exited 0, 163 passed. Logs `/tmp/manta-money-059-red.log` and `/tmp/manta-money-059-green.log`.
- Production command: `npm run build && npx playwright test e2e/email-alias.e2e.mjs`. Exit 0, 1 passed. Logs `/tmp/manta-money-059-build-verified.log` and `/tmp/manta-money-059-production-verified.log`.
- Test creates a plus-alias contact, reloads and reopens it, finalizes an invoice with a distinct new plus-alias recipient, verifies its visible saved preview, reloads, and reopens the persisted invoice with the exact alias. It never opens a real mail client.
- Initial automation had duplicate New Client selectors and a timed-out preview Close lookup. One premature rerun still used the old selector. Final test selects a specific New Client action and reloads the saved visible preview for persistence. These were test-driver failures, not passing evidence.

## Shared verification and security

- Jean `get_run_environments({worktreeId:"2f2591ca-6a22-4e0c-bb28-7ba4ce1707f7"})` returned `environments: []` before live tests. No server was required. Used the existing production entry out/main/index.js through repository Playwright tests, always with fresh temporary MANTA_USER_DATA.
- Agent-browser skills core and electron were read. Dedicated session `money-8b900f45a6cd` attached to the Playwright-created synthetic app via its DevToolsActivePort, not an invented dev port. It drove settings rejection/persistence, invoice precision validation and saved preview, plus-alias contact save/reopen and new-recipient invoice save/reload/reopen. Both browser sessions were closed. No production data was accessed.
- `npm test` ran once after the final application implementation. Exit 0. 94 files passed, 4 skipped; 1454 tests passed, 2 skipped, 2 todo. Log `/tmp/manta-money-full-suite.log`. Later changes only corrected e2e driver code and wrote documents.
- `npm run lint`, `npm run format:check` and `git diff --check` exited 0 before commits. Initial lint/format failures came only from temporary diagnostic scripts, which were removed before final checks. Precommit hooks also ran oxlint and oxfmt successfully. No application edit followed the passing suite.
- Inspected changed financial and email boundaries. No changes to main-frame authorization, URL scheme checks, request bounds, export containment, arithmetic range, stored invoice amounts or payment bodies. CR/LF rejection is stricter than the previous edge-trim behavior.
- Deslop and staged diff review performed before each commit. No attribution trailers or tool-generated attribution in commit messages.

## Plan 063

Outcome: complete, specification only. Commit `0cd5322` (`docs: specify currency-aware catalog pricing`).

- Result contains Current flow, Alternatives, Decision, Behavior matrix, Backup compatibility, Future scope and tests, and Open questions.
- Maps every production item application and row-to-item path. Recommends optional item.currencyCode with explicit mismatch/Unspecified consent and no automatic FX. Defines helper results, cancel/stale-choice semantics, currency changes, estimates, recurring templates and credit-note snapshot behavior.
- Specifies future backup v7, accepting v1–6 missing currency as unspecified, visible/skipped unknown codes, exact future source/test scope, wording, accessibility/RTL, estimate and stop conditions. No catalog code or backup bump was implemented.
- `python3 -c 'from pathlib import Path; s=Path("plans/063-spike-currency-aware-catalog.md").read_text().split("## Result\n",1)[1]; expected=["Current flow","Alternatives","Decision","Behavior matrix","Backup compatibility","Future scope and tests","Open questions"]; assert [x[4:] for x in s.splitlines() if x.startswith("### ")] == expected; print("063 headings verified")'` exited 0. The earlier inline completeness check also verified every required matrix case, helper/cancel contracts, backup v7/legacy versions, precision 8, wording and RTL/estimate requirements.
- `git diff --name-only` before commit returned only plans/063-spike-currency-aware-catalog.md. `git diff --check` exited 0. `git show --stat --oneline 0cd5322` confirmed the commit changes only that plan. No source tests were run for the spike.

## Integration contracts

- Retain helpers/money.js exports `MAX_CURRENCY_FRACTION`, `isSupportedFraction`, `normalizeFraction`, `roundMoney`. The first two are strict validation; normalizeFraction is a read fallback. Do not reintroduce 9–20 acceptance or expand floating-point semantics.
- Current form optional rules remain intact. Settings and imported settings reject invalid precision; backups preserve invoice bodies.
- helpers/email.js now imports and re-exports isValidEmail from `./emailAddress.js`. Core lane plans 056 and 060 modify other parts of this file. Keep the pure import/re-export and its CR/LF rejection while integrating logo limits and filenames. Main/emailDraft consumers can continue importing helpers/email.js.
- No edits to plans/README.md or other plans. Independent integration review and the shared index remain coordinator-owned.

## Remaining issues

No required implementation gate remains unmet for 057 or 059. No known user-facing bug remains from this lane. The 063 feature itself is deliberately unimplemented and requires separate authorization; only its specification is in scope. Cross-lane integration checks are coordinator-owned.


## Final local state

- Ordered commits: `f752152`, `a6f9472`, `0cd5322`.
- `git diff --exit-code HEAD -- . ':!.ai/results-money.md' ':!.ai/todo-money.md'` exited 0. No tracked edits remain.
- `git diff --exit-code f532637 -- plans/README.md package.json package-lock.json` exited 0. Index and dependencies are unchanged.
- `git diff --check f532637..HEAD` exited 0. Full changed-file list contains only the assigned plans and their allowed implementation/test files.
- `git status --short` shows only untracked `.ai/results-money.md` and `.ai/todo-money.md`; neither is committed.
- Temporary diagnostic scripts were removed. Dedicated agent-browser connections were closed and the two leftover synthetic inspection profiles were removed. Production test profiles clean themselves in afterAll. No real user data was used.
