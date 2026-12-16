# Dependency advisory remediation

## Result

Local commit: `98bb0570a33e444ecb9574d77f3e9a9b6679c214` (`fix(deps): resolve minimatch and uuid advisories`).

Both target advisories are absent from the installed and locked dependency tree. A clean `npm ci` reports zero vulnerabilities. `npm audit --json` reports zero vulnerabilities at every severity, and `npm ls --all --json` has no `problems`. Only `package.json` and `package-lock.json` are changed for commit. No application source, scripts, direct dependency versions, branch, remote, PR, or main workspace changed.

Base: `2f68d5f627451ebb078948e51060f9d0da6ef076`, branch `fix-dependency-advisories`, isolated worker tree `/Users/james/jean/manta/fix-dependency-advisories`. Initial tracked state was clean. Node `v24.22.1`; npm `11.19.1`.

## Root causes and exact changes

| Consumer path | Before | Installed after | Decision |
| --- | --- | --- | --- |
| electron-builder 26.18.0 → app-builder-lib 26.18.0 → minimatch | 10.2.6 | 11.0.9 | Exact consumer selector; child selector `minimatch@^10.2.5` |
| electron-builder → app-builder-lib → @electron/universal 2.0.3 → minimatch | 9.0.9 | 11.0.9 | Exact consumer selector; child selector `minimatch@^9.0.3` |
| shadcn 4.23.0 → ts-morph 26.0.0 → @ts-morph/common 0.27.0 → minimatch | 10.2.6 | 11.0.9 | Exact consumer selector; child selector `minimatch@^10.0.1` |
| pouchdb-browser 9.0.0 → uuid | 8.3.2 | 11.1.1 | Consumer selector matches direct dependency spec `pouchdb-browser@^9.0.0` |

The baseline audit had 11 moderate entries: the two vulnerable packages and nine dependent-package entries. The audit's proposed fixes were old-major downgrades of Electron Builder, shadcn, and PouchDB; these do not provide a current upstream upgrade path. Registry metadata showed electron-builder 26.18.0, shadcn 4.23.0, and pouchdb-browser 9.0.0 were already latest.

The minimatch advisory affects `>=7.0.0 <11.0.1`. Version 11.0.9 also contains later fixes (including the 11.0.8 pattern-cache fix), so the remediation does not introduce a known issue fixed since 11.0.1. The uuid advisory is fixed on the CommonJS-compatible 11.x line in 11.1.1. Newer uuid versions remove CommonJS and are unnecessary for PouchDB.

No global minimatch override is used. npm nested overrides can otherwise apply to descendant consumers with incompatible APIs; child version selectors keep asar/glob/dir-compare on their existing unaffected minimatch 3.1.5 and filelist on 5.1.9. The final lock was resolved from the original lock and proved by a fresh install, rather than retaining intermediate resolution state.

## Compatibility proof

- app-builder-lib uses `new Minimatch`, `.match`, `.negate`, and `.set`. Its magic check distinguishes strings from other elements. Minimatch 11's Matcher objects preserve this distinction. It never calls removed `makeRe`, `regexp`, `AST`, or internal parser methods.
- @electron/universal uses the named `minimatch` function with `matchBase: true`; this API is preserved. Its ASAR merging accepts allowed architecture-specific files and rejects disallowed files in both trees.
- @ts-morph/common uses the named `minimatch` function for file selection. Its actual Project file selection, brace patterns, and exclusions give the same result in both trees. The actual shadcn style transformer also gives identical JSX output.
- PouchDB uses only named `v4()` with no arguments. Both CommonJS and browser module builds in uuid 11 support that call and still return UUID strings. Manta's build, real IndexedDB persistence tests, and the Electron renderer draft-save flow passed.
- Node 24 satisfies patched minimatch's `20 || >=22` engine requirement.

## Upstream sources read before changes

- [minimatch GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249): affected and fixed ranges; preprocessing amplification.
- [uuid GHSA-w5hq-g745-h8pq](https://github.com/advisories/GHSA-w5hq-g745-h8pq): fixed CommonJS-compatible 11.1.1 release and buffer-bound failure.
- [minimatch changelog](https://github.com/isaacs/minimatch/blob/main/changelog.md): exact 11.x removals, set representation, and optimization limits.
- [minimatch README](https://github.com/isaacs/minimatch/blob/v11.0.7/README.md): named function and Minimatch API.
- [minimatch 11.0.9 release](https://github.com/isaacs/minimatch/releases/tag/v11.0.9).
- [minimatch pattern-cache advisory](https://github.com/isaacs/minimatch/security/advisories/GHSA-hqmv-qgp3-jx75): 11.0.8 fixes 11.0.3–11.0.7.
- [uuid 11.1.1 README](https://github.com/uuidjs/uuid/blob/v11.1.1/README.md): CommonJS and ESM named v4 calls, version-specific changes.
- [uuid releases](https://github.com/uuidjs/uuid/releases).
- [Electron Universal releases](https://github.com/electron/universal/releases): version 3 exists but adds an ESM/asar migration that is broader than the checked matching API update.
- [Electron Builder CLI](https://www.electron.build/cli/): local directory packaging and never-publish mode.
- [shadcn CLI](https://ui.shadcn.com/docs/cli): generator commands.

Registry metadata was checked with `npm view` for direct latest releases, @electron/universal, @ts-morph/common, ts-morph, minimatch, and uuid exports/engines. The latest ts-morph 28/common 0.29 supports minimatch 11 upstream, but shadcn currently specifies ts-morph 26; changing that larger API is unnecessary.

## Verification and evidence

| Check | Command / evidence | Result |
| --- | --- | --- |
| Baseline reproduction | `npm ci`; `npm audit --json`; `npm ls minimatch uuid --all` | 11 moderate entries; exact paths above. `audit-before.json`, `npm-ci-before.log`. |
| Reproducible clean install | `npm ci` | Success; zero vulnerabilities. `npm-ci-fixed.log`. |
| Complete installed tree | `npm ls --all --json` | Exit 0; no problems. `npm-ls-after.json`. |
| Final audit | `npm audit --json` | Exit 0; all severities 0. `audit-after.json`. |
| Actual consumer comparison | `node .ai/check-consumers.cjs .ai/baseline` and `node .ai/check-consumers.cjs .`; `cmp .ai/consumers-before.json .ai/consumers-after.json` | Identical. 11 builder filter cases; 5 magic checks; directory recursion; dependency exclusions; ts-morph selection; shadcn transform; ASAR merge and rejection. |
| Security regressions | `node .ai/check-security.cjs` | Original uuid silently overwrites short buffer; patched version throws RangeError and preserves buffer. Original minimatch permits optimization expansion above braceExpandMax 32; patched version throws RangeError. `security-regressions.jsonl`. |
| Persistence regression | `npm run test -- app/helpers/__tests__/pouchDB.spec.js app/helpers/__tests__/totals-backup.spec.js` | 23 passed; 1 pre-existing skipped test/file. Real PouchDB/fake-indexeddb including CRUD, conflict handling, migration, reopen, and partial writes. `persistence-tests.log`. |
| Build | `npm run build` | Main, preload, app renderer, and preview renderer compile. `build.log`. |
| Browser-side persistence | `node node_modules/@playwright/test/cli.js test e2e/app.e2e.mjs --grep 'draft save advances invoice numbering'` | 1 passed. Real Electron renderer creates client/invoice, saves draft, and advances number to INV-0002. `browser-persistence.log`. |
| Generator configuration | `node node_modules/shadcn/dist/index.js info --json` | Reads Manta config and resolves aliases/CSS. `shadcn-info.json`. |
| Universal packaging | `CSC_IDENTITY_AUTO_DISCOVERY=false node node_modules/electron-builder/cli.js --mac --dir --universal --publish never -c.mac.identity=null` | Exit 0; actual x64 and arm64 packaging and universal merging. `package-universal.log`. |
| Packaged artifact | ASAR extraction/assertions; `lipo -archs dist/mac-universal/Manta.app/Contents/MacOS/Manta` | Both architectures; main/preload/both renderer entries/static present; .env, lockfile, and app source absent; packaged uuid is 11.1.1. `package-inspection.json`. |
| Diff check | `git diff --check` | Exit 0. |

The baseline comparison installation is in untracked `.ai/baseline` with original package files and ignored install scripts; the final installed tree used normal `npm ci`. Evidence scripts use actual installed packages, not mocked implementations. No new shallow tests were added to the project. No full suite was run; the coordinator owns final integrated checks.

## Limits and maintenance

- Packaging is local and unsigned; no installer signing, notarization, publishing, push, or PR was attempted. Windows/Linux packaging was not run; actual shared builder matching and universal macOS paths were checked.
- Jean reported no running environment and no configured Run command for this worker. No dev server was invented or started. Existing Electron e2e uses the built local artifact and an isolated test profile.
- The existing skipped `totals-backup` test remains skipped. Electron-winstaller's existing unapproved install-script notice remains; no allowScripts setting was changed.
- Exact consumer-version overrides need review when those consumers are upgraded. This is deliberate: unrelated future dependency paths are not silently forced to a major version.
- No new application security surface was added. The only found security issues were the two targeted advisories; both are eliminated.
