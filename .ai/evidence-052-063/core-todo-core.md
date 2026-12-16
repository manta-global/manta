# Plan 055

Initial state: clean checkout at f532637. Node v24.22.1; dependencies were absent and installed using npm ci --offline.
Scope: only plan 055. No delegation, branch changes, PR, push, plans/README.md edits, or todo commits.

- [x] Read worker rules, plan, AGENTS.md, lessons and poteto-mode.
- [x] Compare live contracts and drift. No drift in plan 055 target files.
- [x] Step 1: Write month-end regressions and run them red before the fix.
- [x] Step 2: Keep the intended anchor during creation and save.
- [x] Step 3: Protect saved schedules and runner behavior.
- [x] Step 4: Check the recurring form in a disposable production Electron profile.
- [x] Run focused checks, lint, formatting and whitespace gates.
- [x] Read deslop, inspect diff, update assigned plan evidence and commit plan 055.
- [x] Record exact commands, results, commit and integration contracts in results-core.md.

Poteto bug-fix playbook adaptations: reproduce, inspect cause, fix, verify. Skip delegation and PR steps because user explicitly forbids both. One commit per plan as requested. Existing function signatures and schedule field shapes remain unchanged. Test Behavior, Not Implementation means asserting returned dates and persisted records, plus the real production UI.
Jean current context unavailable for manual-prod client. Explicit project/worktree lookup resolved current worktree 85c107c4-0e7c-4c36-9378-61668d16ef73. get_run_environments for it returned an empty list. Production e2e launches the configured built entry without a dev server; no invented dev command/port.

Completed at bba829453037f0943fc4c6cefcce4dc209bae32e. Focused suite 116 passed; production Electron 1 passed; agent-browser acceptance, lint, format and whitespace passed. Final status contains only the two requested untracked evidence files. No remaining plan 055 issue.

# Continuation: plans 056, 060, 061

Initial state: HEAD bba8294. Only .ai/todo-core.md and .ai/results-core.md untracked. Preserve both. No other edits.

- [x] Read worker rules, full assigned plans, AGENTS.md, lessons and poteto-mode.
- [x] Compare drift and current contracts. No starting drift in assigned targets.
- [x] 056 reproduce upload-to-snapshot failure with valid large SVGs.
- [x] 056 share finite raw/encoded limits and check upload outputs, saved logos and save-pdf.
- [x] 056 focused tests, lint, format, diff/security inspection, evidence and separate commit.
- [x] 060 reproduce filename collisions and portability failures.
- [x] 060 implement bounded ASCII stem/full SHA256 mapping with reserved namespaces.
- [x] 060 verify real export path selection, focused tests, lint, format, diff/security inspection, evidence and separate commit.
- [x] 061 create portable timezone child runner and wire both workflows.
- [x] 061 run five NY tests, real runner failure checks, ordinary suite, lint/format/scope checks, evidence and separate commit.
- [x] Append final outcomes, commit IDs, exact verification and integration contracts to existing results.

Bug-fix playbook steps: reproduce; inspect cause; plan fix; verify on same surface; stage commits; open PR.
Adaptations explicitly required by user: do all work directly, no delegation or independent review, one passing commit per plan, no PR/publication. Existing plans are approved designs; no new approval/spec cycle. No plans/README.md edits. Driver acceptance applies if UI changes; these plans change no UI. Test Behavior, Not Implementation shapes public validator/upload/path assertions. Boundary Discipline keeps bounds at input/output IPC boundaries.

060 design before implementation: keep `pdfFileName(docId,docType,exportDir)` and its single save-pdf consumer. Option A keeps lossy sanitization plus collision counters, but export identity would depend on existing files. Option B uses a pure deterministic stem + full SHA256 of original UTF8 ID for transformations, with reserved marker/type namespaces. Choose B per plan; no filesystem state or new public API. Preserve unchanged ordinary IDs up to the existing 120-character limit. Allocate transformed stem within a 255-byte full filename budget including type prefix, marker, digest and extension. Output is lowercase ASCII; device-name stems get a document prefix. Only save-pdf consumes this helper; no public consumer of legacy transformed names exists. 056 drift in save-pdf test is expected and retained.


061 design: use Node spawn with process.execPath and installed Vitest path; shell TZ assignment/cross-env would either break Windows or add an unnecessary dependency. Child env owns the timezone before Node startup, keeping default UTC tests separate. Actual launch-error probe confirmed close code -2 for ENOENT; normalize negative launch errors without losing positive child exit codes. All local gates passed; hosted matrix acceptance cannot run without publication and is explicitly unclaimed.


Continuation finished locally at ab11ebc023a3fe0a5100ee73ed5403b8621853f8. Commits 056=d73296d, 060=64e5c08, 061=ab11ebc. All local gates passed. Hosted OS matrix remains unexecuted and explicitly unclaimed. Final tracked diff is clean; only original untracked results/todo files remain. Prior 055 evidence preserved.
