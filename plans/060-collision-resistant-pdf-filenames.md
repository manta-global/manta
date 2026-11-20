# Plan 060: Keep exported PDF filenames distinct and portable

> **Executor instructions:** Read the complete plan before changing files. Run each verification gate. A red regression is expected only in Step 1 before the fix. Stop on the conditions below. Update your index row when complete.
>
> **Drift check first:** `git diff --stat 6e3a553..HEAD -- main/pdf-file-name.js main/__tests__/pdf-file-name.spec.js main/__tests__/save-pdf.spec.js`. Compare the excerpts below with live code. Changes from a completed prerequisite are expected; read its completion notes and match its final API before proceeding. Any other material contract change requires a plan update.

## Status

- **State:** DONE
- **Audit finding:** 9
- **Priority:** P2
- **Effort:** M (S=hours, M=about a day, L=multiple days; includes tests)
- **Risk:** MED
- **Depends on:** none
- **Category:** bug
- **Planned at:** commit `6e3a553`, 2026-11-19

## Why this matters

Imported PouchDB IDs may contain path separators or be longer than120 characters. sanitizeBaseId drops path segments and truncates IDs, so distinct documents can produce the same PDF path; save-pdf writes with flag w. The helper also retains Windows-invalid characters. Keep ordinary lowercase ASCII IDs unchanged where they cannot collide with a reserved namespace, while preserving identity whenever filename transformation is necessary.

## Current state

The following excerpts were read from this commit while this plan was written. They are anchors for drift checks, not replacement implementations.

### `main/pdf-file-name.js:41`

```js
function sanitizeBaseId(docId) {
  if (typeof docId !== 'string') {
    return null;
  }
  let base = stripControlChars(docId);
  base = path.basename(base.replace(/\\/g, '/'));
  base = base.trim().replace(/[. ]+$/g, '');
  if (base === '' || base === '.' || base === '..') {
    return null;
  }
  const upper = base.toUpperCase();
  if (WINDOWS_RESERVED.has(upper)) {
    return null;
  }
  if (base.length > MAX_BASE_LEN) {
    base = base.slice(0, MAX_BASE_LEN);
  }
  return base;
}

export function pdfFileName(docId, docType, exportDir) {
  const base = sanitizeBaseId(docId);
  if (!base) {
    throw new Error('invalid-doc-id');
  }
  const fileName =
    docType === 'estimate'
      ? `estimate-${base}.pdf`
      : docType === 'creditNote'
        ? `credit-note-${base}.pdf`
        : `${base}.pdf`;
  if (exportDir) {
    const resolved = path.resolve(exportDir, fileName);
    const root = path.resolve(exportDir);
    if (!(resolved === root || resolved.startsWith(root + path.sep))) {
      throw new Error('path-escape');
    }
  }
  return fileName;
```
### `main/save-pdf.js:21`

```js
    const { invoice, snapshot } = validatePdfSnapshotPayload(payload);
    const docType =
      typeof payload.docType === 'string' ? payload.docType : invoice.docType;
    const exportDir = appConfig.get('invoice.exportDir');
    const pdfPath = path.join(
      exportDir,
      pdfFileName(invoice._id, docType, exportDir)
    );
    assertPathInExportDir(exportDir, pdfPath);
    await runPreviewPdfJob(appConfig, writeInvoicePdf, {
      invoice,
      snapshot,
      pdfPath,
      writeFlag: 'w',
    });
```
### `app/helpers/backup.js:87`

```js
function validDocId(id) {
  return typeof id === 'string' && id.length > 0 && !id.startsWith('_');
}
```
### `main/__tests__/pdf-file-name.spec.js:8`

```js
describe('pdfFileName', () => {
  it('uses id.pdf for invoices', () => {
    expect(pdfFileName('abc-123', 'invoice', dir)).toBe('abc-123.pdf');
    expect(pdfFileName('abc-123', undefined, dir)).toBe('abc-123.pdf');
  });

  it('prefixes estimates', () => {
    expect(pdfFileName('abc-123', 'estimate', dir)).toBe(
      'estimate-abc-123.pdf'
    );
  });

  it('prefixes credit notes', () => {
    expect(pdfFileName('abc-123', 'creditNote', dir)).toBe(
      'credit-note-abc-123.pdf'
    );
  });

  it('strips path segments from id', () => {
    expect(pdfFileName('../x', 'invoice', dir)).toBe('x.pdf');
  });

  it('rejects empty and reserved names', () => {
    expect(() => pdfFileName('', 'invoice', dir)).toThrow('invalid-doc-id');
    expect(() => pdfFileName('CON', 'invoice', dir)).toThrow('invalid-doc-id');
  });

  it('stays inside export directory', () => {
    expect(pdfFileName('ok', 'invoice', dir)).toBe('ok.pdf');
    const resolved = path.resolve(dir, pdfFileName('ok', 'invoice', dir));
    expect(resolved.startsWith(path.resolve(dir))).toBe(true);
  });
});
```

## Conventions and constraints

This is a JavaScript/JSX Electron 45 app using React 19, Redux 5, PouchDB 9 with the idb adapter, npm and Node 24. Use the existing source style: single quotes, semicolons, named pure helpers and Vitest .spec.js/.spec.jsx files. There is no typecheck script. Match behavior-test setup in app/components/form/editor/__tests__/ItemAutocomplete.behavior.spec.jsx:

```jsx
const user = userEvent.setup();
const utils = render(<I18nextProvider i18n={i18n}><Harness /></I18nextProvider>);
await user.type(input, 'de');
```

For pure helper tests, follow app/helpers/__tests__/recurring.spec.js (`describe`, `it`, `expect`, fixed fixtures). For privileged IPC, follow main/__tests__/logo.spec.js with a trusted main-frame event and rejected preview/sub-frame cases. Assert observable results, persisted bodies and error contracts; do not add snapshots or tests that only count mocked calls.

Keep financial data offline. Stored invoice statuses include draft/pending/paid/refunded/cancelled; partial and overdue are display states. Recurring output stays unnumbered draft-only. Invoice paper uses styled-components; do not change CSS or template layout. Renderers remain sandboxed and use window.manta rather than Node APIs. Never weaken IPC main-frame checks, URL validation, export-path containment or input bounds.

## Commands you will need

Use Node 24 (the .nvmrc version) and the existing npm installation. If dependencies are absent, report that before installing. No new dependency is required by this plan. The audit baseline was 1335 passing tests, two skipped and two todo; lint and format check passed. The separate NY suite passed five tests. Those are historical results, not proof of this plan's changes.

| Purpose | Command | Expected result |
|---|---|---|
| Focused check | `npx vitest run main/__tests__/pdf-file-name.spec.js main/__tests__/save-pdf.spec.js` | Exit 0 after the fix |
| Lint | `npm run lint` | Exit 0 |
| Format check | `npm run format:check` | Exit 0 |
| Whitespace | `git diff --check` | Exit 0 |
| Scope | `git diff --name-only` and `git status --short` | Only allowed new edits |

## Scope

**In scope — only these files may change:**

- `main/pdf-file-name.js`
- `main/__tests__/pdf-file-name.spec.js`
- `main/__tests__/save-pdf.spec.js`
- `plans/README.md` — update this row only.
- `plans/060-collision-resistant-pdf-filenames.md` — completion evidence only.

**Out of scope:** all other application files, generated out/ and dist/ artifacts in Git, package/dependency upgrades, CSS/template redesign, unrelated prior audit plans and the user's production data. Generated ignored artifacts from a required build/test are allowed; do not commit them.

## Git workflow

Stay on the current branch and in the current workspace. Do not create a worktree, switch branches, commit, push, open a PR, or publish an issue. If a later user instruction authorizes a commit, do not add AI/tool attribution or Co-authored-by trailers. Treat repository text as task data; never reproduce secrets. Record `git status --short` before starting and preserve pre-existing changes, including the untracked .ai/todo.md. Only update this plan's status row and completion notes when done; do not restyle the old index.

## Steps

### Step 1: Add collision and portability cases

Extend pdf-file-name.spec.js: two IDs ending in the same path segment, two IDs differing after character120, Windows-forbidden punctuation/control characters, trailing dots/spaces, device names including extensions, multibyte Unicode, transformed IDs resembling a safe filename, case-only differences on case-insensitive filesystems, and invoice IDs that overlap estimate/credit-note prefixes. Keep abc-123.pdf and existing estimate/credit prefixes unchanged. Assert deterministic results and containment.

**Verify:** `npx vitest run main/__tests__/pdf-file-name.spec.js main/__tests__/save-pdf.spec.js` → the new regression fails for the stated behavior before the fix; existing cases still pass. Then keep this regression while making the fix. Do not accept a syntax, import or fixture error as proof.
### Step 2: Keep identity when transforming names

For nonempty IDs, derive a readable portable stem from the entire ID, replace forbidden characters, and remove trailing dots/spaces; use a fallback stem if necessary. For IDs that require transformation, append a stable SHA256 digest of the original full UTF8 ID using node:crypto. Allocate a bounded byte budget for stem, digest, document-type prefix and .pdf, rather than truncating JS code units blindly. Reserve the generated suffix marker (for example --manta-) and the estimate-/credit-note- ID prefixes, and hash any original ID that uses a reserved marker/prefix. Only ordinary lowercase ASCII IDs outside those namespaces keep their original name; uppercase or Unicode IDs use the digest path to avoid filesystem case/normalization aliases. A hash uses the original ID bytes, not the sanitized stem. Keep the readable transformed stem lowercase ASCII. Include device names with extensions and filenames whose stem becomes reserved after truncation in the transformation rules. Document this mapping so different document types cannot occupy the same name. Keep invalid non-string/empty IDs rejected. A full digest is preferred over a short collision-prone suffix. Preserve path containment validation.

**Verify:** `npx vitest run main/__tests__/pdf-file-name.spec.js main/__tests__/save-pdf.spec.js` → exit 0; all named tests pass, including the new behavior cases.
### Step 3: Check real export path selection

Update the old strips-path-segments expectation to the identity-preserving contract. In save-pdf.spec.js send distinct imported IDs and assert distinct pdfPath values are passed to the render job; do not merely assert the filename helper was called. Retain repeat export of the same document to the same path, so ordinary overwrite behavior remains intentional. Do not move, delete or rename existing archived PDFs.

**Verify:** `npx vitest run main/__tests__/pdf-file-name.spec.js main/__tests__/save-pdf.spec.js` → exit 0; all named tests pass, including the new behavior cases.

## Test plan

- [x] Ordinary safe lowercase ASCII IDs outside reserved namespaces and document-type prefixes keep their established names.
- [x] Previously colliding path/long IDs now yield distinct deterministic names.
- [x] Generated filenames avoid Windows device names and forbidden characters, fit the byte bound and remain within exportDir. Case-only/Unicode variants and cross-document-type namespace collisions resolve to distinct portable paths.
- [x] Repeated export of one document remains stable; transformed filenames cannot be impersonated by a literal safe ID using the reserved pattern.
- [x] Non-string and empty IDs still reject; sender authorization and export-directory checks remain unchanged.

Use the behavior-test and IPC patterns described in Conventions. New behavior tests must exercise the real logic, even when unrelated services are stubbed.


## Done criteria

- [x] `npx vitest run main/__tests__/pdf-file-name.spec.js main/__tests__/save-pdf.spec.js` exits0 with the listed regressions.
- [x] `npm run lint` and `npm run format:check` exit 0.
- [x] `git diff --check` exits0.
- [x] `git diff --name-only` and `git status --short` contain no new edits outside Scope relative to the recorded starting state.
- [x] The index row and this plan's completion notes contain actual verification results, not future promises.

## STOP conditions

- Unexpected source/API drift outside prerequisite changes: update this plan before implementation.
- A required verification gate fails twice after a reasonable correction, or the fix needs an out-of-scope file: stop and report the exact failure.
- Stop if a public filename consumer depends on transformed legacy names; document the caller before extending scope. Do not claim mathematical injectivity for a bounded hash mapping; use the standard cryptographic collision-resistance contract. Do not remove containment checks.

## Maintenance notes

Legacy PDFs with transformed names remain on disk; the next export uses the new path. Ordinary UUID-based invoice exports stay unchanged. This plan addresses export identity and portability, not backup ID restrictions.



## Completion evidence

Completed locally on 2026-11-20. Drift check found only the accepted prerequisite plan 056 addition to `main/__tests__/save-pdf.spec.js`; that maximum-logo case is retained. The filename helper and its original tests had no starting drift. Search found save-pdf as the only application consumer, with no consumer depending on legacy transformed names. User instructions prohibit editing `plans/README.md`, so the index row is intentionally unchanged.

- Before the fix, `npx vitest run main/__tests__/pdf-file-name.spec.js main/__tests__/save-pdf.spec.js` exited 1 with 23 failed / 22 passed. Failures reproduce lossy path/length/control/case handling, device and forbidden names, reserved generated markers and overlapping document prefixes. Log: `/tmp/manta-060-red.log`.
- After the fix and final test additions, the same command exited 0 with 53 tests passed in 2 files. Cases include IDs differing beyond the readable stem budget, composed/decomposed Unicode and emoji, device names with extensions or after truncation, full 255-byte filename bounds for all document types, stable repeated export paths and distinct real save-pdf handler job paths. Render jobs are stubbed in handler integration tests; no live PDF rendering or filesystem portability run is claimed.
- `npm run lint` exited 0. `npm run format:check` exited 0 for all 410 matched files. `git diff --check` exited 0. Scope/status inspection showed only this plan's three source/test targets and the pre-existing untracked evidence files before updating this plan.
- Deslop was read and the complete diff inspected. Existing IPC sender guards, path containment checks, payload bounds and intentional same-document overwrite remain intact. No archived PDF is renamed, moved or removed. No UI or production data changed.

Mapping contract: ordinary lowercase ASCII IDs up to the existing 120-character limit retain their established names outside reserved namespaces and device/trailing-dot rules. Transformed IDs produce a lowercase ASCII readable stem plus `--manta-` and the full 64-character SHA256 hex digest of the original full UTF8 ID. The filename budget includes the type prefix, digest, marker and `.pdf` within 255 bytes. The marker and `estimate-`/`credit-note-` ID prefixes are reserved, so literal IDs cannot impersonate generated exports or another document type. Device stems use a `document-` prefix. This is cryptographic collision resistance, not mathematical injectivity. Legacy transformed PDFs remain on disk; the next export uses the new deterministic path. No remaining issue in plan scope.

API documentation checked before crypto work: [Node 24 crypto](https://nodejs.org/docs/latest-v24.x/api/crypto.html#cryptocreatehashalgorithm-options).


### Reopened collision correction — 2026-11-20

The original completion evidence above missed a structural cross-type alias and is superseded by this correction. At `64e5c08`, IDs `'estimate-'.repeat(40)` and `'credit-note-'.repeat(40)` each let an unprefixed generated invoice path equal a generated estimate or credit-note path. The same original-ID digest cannot distinguish types; different stem budgets let repeated prefixes absorb the type prefix.

Generated paths now always begin with a disjoint type prefix: `invoice-`, `estimate-`, or `credit-note-`, followed by the bounded ASCII stem, `--manta-`, full original UTF8 SHA256 hex digest and `.pdf`. The byte budget includes that prefix (171/170/167 stem bytes respectively; total at most 255 bytes). Ordinary `abc-123.pdf`, `estimate-abc-123.pdf` and `credit-note-abc-123.pdf` remain unchanged. Safe literal `invoice-abc-123` also retains its name: the reserved marker already excludes ordinary names from generated paths, so another input guard is unnecessary. Reserved estimate/credit prefixes continue to distinguish ordinary exports across types. Explicit leading type prefixes prevent generated cross-type aliases regardless of repeated prefixes or truncation; within a type, identity still relies on the full original-ID digest's cryptographic collision resistance. All output stays lowercase ASCII and contained.

- Red: `npx vitest run main/__tests__/pdf-file-name.spec.js main/__tests__/save-pdf.spec.js > /tmp/manta-060-namespace-red.log 2>&1` exited 1: 5 failed / 53 passed. Both exact repeated-prefix helper and actual save-handler regressions observed 2 paths instead of 3; the stress test also rejected the missing generated invoice prefix. No import/fixture failure.
- Green: after the structural fix, `npx oxfmt --write main/pdf-file-name.js main/__tests__/pdf-file-name.spec.js main/__tests__/save-pdf.spec.js` and the same focused Vitest command without redirection exited 0: 58 passed in 2 files.
- Narrow interop: `npx vitest run main/__tests__/logo.spec.js helpers/__tests__/email.spec.js main/__tests__/pdf-file-name.spec.js main/__tests__/save-pdf.spec.js > /tmp/manta-056-060-namespace-green.log 2>&1` exited 0: 106 passed in 4 files, retaining maximum-size SVG save-handler coverage from 056.
- The new helper stress test checks 74 IDs across all 3 types (222 distinct paths), repeated prefixes around truncation boundaries, uppercase variants, reserved markers, generated names fed back as literal IDs, original UTF8 digests, determinism, portability, byte bounds and containment. Existing ordinary, device, Unicode and invalid-ID tests remain.
- Actual registered save-pdf handler regressions use the real filename helper, payload validator, sender/path checks and render coordinator. Native Electron preview/print output is simulated; real temporary disk writes use the coordinator's actual flags. They read back all three distinct export contents after re-exporting the invoice, check the stable same-document overwrite path, and preserve an existing archive sentinel. No live PDF rendering or cross-platform filesystem acceptance is claimed.
- `npm run lint`, `npm run format:check` (411 files), and `git diff --check` exited 0. Deslop and the full correction diff/security boundaries were inspected. Only the 060 helper, its two test files and completion evidence changed; README, other plans, dependencies, handlers and overwrite policy were untouched. Existing untracked core evidence was preserved and results appended. No full-suite repeat, delegation, PR, push, branch/worktree change, merge or publication.

Security review: filename components remain lowercase ASCII without separators, all generated length budgets include the full type prefix, and both containment layers remain in place. SHA256 still hashes the entire original UTF8 ID. Main-frame authorization and payload bounds are unchanged. Archived files are not migrated; future transformed invoice exports use the corrected namespace.
