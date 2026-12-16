# Money lane checklist

Initial state clean at 6e3a553. Coordinator advanced branch to f532637 before source work. Preserve all later unrelated changes.

- [x] Read worker, poteto-mode, assigned plans, prerequisites, AGENTS.md and lessons.
- [x] Trace the affected subsystem.
- [x] Architect for the shape. 057 uses one strict numeric range predicate, boundary coercion only for form strings, and one read fallback. Alternative duplicated checks rejected. 059 uses pure shared validator instead of importing app code.
- [x] Blocking first steps. Prerequisite 052 available at f532637. No source drift.
- [x] Independent workstreams. n/a: operator requires direct implementation in this lane.
- [x] Shared mutable state. Other lanes isolated. Coordinator integrates email/logo overlap.
- [x] Smallest safe decomposition. One owner implements and commits each plan in order.
- [x] 057 Step 1 boundary regressions fail for behavior.
- [x] 057 shared precision contract and preserved documents/backups.
- [x] 057 focused, full suite, lint, format, whitespace, production Electron/PDF and agent-browser acceptance.
- [x] 057 deslop, inspect diff, completion evidence, local commit.
- [x] 059 acceptance/safety regressions fail for behavior.
- [x] 059 pure shared email validator and production persistence.
- [x] 059 focused, lint, format, whitespace, Electron and agent-browser acceptance.
- [x] 059 deslop, inspect diff, completion evidence, local commit.
- [x] 063 map all item/currency flows, alternatives, required specification and matrix.
- [x] 063 document gates, deslop, inspect diff, completion evidence, local commit.
- [x] Record final results and contracts in .ai/results-money.md.
- [ ] Opening a PR. skip: operator forbids PR, push, publication and merge.
