- [x] Read rules, trace autocomplete and save flow; load browser and Base UI docs.
- [x] Reproduce with real typed input in an owned Electron profile.
- [x] Add regression and fix the popup lifecycle boundary.
- [x] Run narrow behavior/e2e tests and real browser acceptance.
- [x] Deslop, lint/format/diff; clean owned runtime/profile resources.
- [x] Commit local source/test changes as d6b1cec; keep these task/result notes untracked.

Review: local blur clears the no-match open request before contact insertion/form reset can revive it. 10 component tests, 1 typed-save persistence e2e, and 2 drawer/style/PDF e2e tests passed. No security issue introduced. Details in autocomplete-results.md.
