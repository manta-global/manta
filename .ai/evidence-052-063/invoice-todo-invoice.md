# Invoice lane

Goal: implement 053, 054, then 058 locally, with separate commits.

- [x] Read worker rules, plans, AGENTS.md, lessons, and live lane contracts.
- [x] Record initial state. Clean at 6e3a553. Assigned plans absent locally; read main checkout copies. Plan 052 integrated on main f532637. No merge or branch change.
- [x] Sketch ownership before implementation.
  - Rejected: callers supply credit notes, form resets on object identity, drawers resolve through table rows.
  - Chosen: sheet derives a memoized Map<invoiceId, creditNote[]> and retains closing context; payment session owns fields/UUID keyed by open state and invoice ID; drawer target resolves from supported live documents independently of filters.
- [x] 053 Step 1: Add credit-aware behavior coverage and observe expected red.
- [x] 053 Step 2: Derive notes in the shared sheet.
- [x] 053 Step 3: Complete Contacts entry-point wiring.
- [x] 053 Step 4: Check both entry points in disposable production Electron and agent-browser.
- [x] 053: lint, format, diff, scope, deslop, completion evidence, separate commit.
- [x] 054 Step 1: Add a bounded regression for the open session and observe expected red.
- [x] 054 Step 2: Initialize by session and target identity.
- [x] 054 Step 3: Preserve payment identity through submission.
- [x] 054 Step 4: Drive the real detail payment flow and row action.
- [x] 054: lint, format, diff, scope, deslop, completion evidence, separate commit.
- [x] 058 Step 1: Add a cross-document navigation regression and observe expected red.
- [x] 058 Step 2: Separate existence from the active table.
- [x] 058 Step 3: Drive links and deletion in Electron and agent-browser.
- [x] 058: lint, format, diff, scope, deslop, completion evidence, separate commit.
- [x] Write results with commit IDs, commands, evidence, and contracts.

User overrides skill approval/delegation/publication steps. Implement personally from assigned approved plans. No extra design approval, independent review gate, branch/worktree creation, PR, or index edits. Coordinator owns review and integration.

054 session contract: one { invoiceId, paymentId, pending } record owns an open target. Form fields are separate React state; current invoice and notes drive validation. Old asynchronous completion is ignored for a replaced session.

058 target contract: resolve supported live documents with getInvoicesPageDocs, exclude _deleted/recurringTombstone, and derive close-if-missing from that target. Keep table view and filters independent. No observed stale outgoing callback, so no extra close guard.

Full unit suite run once after the final lane source edits. Passed 1360 tests, with 2 skipped and 2 todo. Final production suite passed all 3 flows.

Final commits: 053 fa5fc7c; 054 4ac1026; 058 f7bd4dd. Local only. No remaining implementation gate. Coordinator owns review and integration.
