# Dependency advisory fixes
- [x] Record baseline audit and exact consumer paths.
- [x] Read upstream patched releases and APIs; select minimal compatible changes.
- [x] Install fixes and verify installed and locked trees.
- [x] Exercise persistence, builder/config/packaging, generators, and build.
- [x] Record evidence and commit exact remediation changes.

## Review
Only package manifest and lockfile changed. Both advisories eliminated in clean installed and locked trees. Build, real persistence, Electron draft save, consumer comparisons, security reproductions, and universal packaging passed. Detailed evidence is in advisory-results.md. Final integrated suite is coordinator-owned.
