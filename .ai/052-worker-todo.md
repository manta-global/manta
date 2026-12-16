# Plan 052

Initial resumed state: HEAD 14fceeb4863d5a891693b3d98e70dbd8c44e75fd, branch plans-052-migration; only pre-existing untracked .ai/todo.md. Source drift check against 6e3a553 empty. Earlier baseline mismatch resolved by coordinator.

- [x] Read required instructions, full plan, lessons, scripts and index rules.
- [x] Check drift and current official PouchDB API. Node v24.22.1; dependencies absent, installing with npm ci.
- [x] Reproduce with real idb regression tests before implementation.
- [x] Implement repeatable transformations and retained readiness.
- [x] Verify focused tests, lint, format, whitespace and scope.
- [x] Record acceptance evidence; inspect and remove needless changes.
- [x] Create local commit; leave shared index unchanged.

## Design

Data remains existing invoice JSON. Current currency has placement/separator/fraction; current dueDate has useCustom/selectedDate/paymentTerm; legacy dates include scalar and Moment-style date objects. Current color is a string, legacy color is an object. No historical repair.

Candidate A retains boolean/error/queue states. Candidate B owns readiness in one Promise<database>, with an initialization rejection observer. Choose B to remove divergent early/late behavior. runMigration returns latest version only after allSettled writes and throws the first failed result. A synchronous put failure is captured per started task so other writes are still awaited. Public helpers remain unchanged.

Bug-fix playbook: reproduce, isolate cause, plan, verify are inline per operator. Separate failing-test commit and PR steps skipped because operator asks for one ready local implementation commit and prohibits publication. Independent review is coordinator-owned; no workers created.

## Review and results

Meaningful red observed before fix: 4 failed, 19 passed. Final focused run: 23 passed. npm run lint and npm run format:check exited 0. git diff --check exited 0. Final source diff inspected; removed unrelated numeric-sort change. No security issue found in the scoped change. Plan completion evidence records all acceptance checks. Shared index unchanged by operator instruction. Tests use synthetic real idb databases, no live dev environment or production profiles. No independent review performed here; coordinator owns it.

Local commit: 5e1276d4e670127f8e29b2032389c18f75099d36. Hooks passed oxlint --fix and oxfmt --write. Post-commit inspection found no extra source changes. Final tracked tree clean; only this preserved untracked checklist remains.
