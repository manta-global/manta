# Client autocomplete / preview result

## Root cause and fix

ClientAutocomplete stores userOpen=true for a typed query even when no contacts match. Its controlled Base UI open prop is false in that state, so Base UI does not emit the popup's blur dismissal. Saving creates a contact and clears the form, which gives the retained open request matching contacts and mounts a portaled popup over the preview. The preview can also lose its modal focus boundary.

ClientAutocomplete now clears that local request on input blur and forwards inputProps.onBlur. No timer, document blur, preview workaround, drawer change, error suppression, dependency or email-validation change. Pointer and keyboard picking remain covered.

Base UI version: installed @base-ui/react 1.9.0. Current docs checked through web search: https://base-ui.com/react/components/autocomplete and https://base-ui.com/react/handbook/customization (controlled open and onOpenChange).

## Evidence

- Jean get_run_environments(worktreeId=5614f036-7cbf-4224-bc79-6c8a3cf61214) returned no environments. No dev server was started.
- Built app entry: out/main/index.js; own Playwright Electron harness used --remote-debugging-port=0 and disposable MANTA_USER_DATA. OS endpoints 58943 (baseline), 59259 (fixed). agent-browser session autocomplete-fbd926f95e5c.
- Real baseline UI: enter email/item/price/quantity, type client name last, click Save & Preview. Preview appeared but cleared #client-fullname had aria-expanded=true and listbox option Popup Client popup@example.com remained.
- Real fixed UI: same real typed interaction; #client-fullname value='', aria-expanded=false; listbox count=0; preview paper contained Fixed Popup Client and fixed@example.com.
- Component regression before fix: failed expected aria-expanded=false, received true. Keyboard and pointer cases already passed.
- New e2e before fix: failed as stale popup disturbed preview visibility (prior run also had only the stale listbox after drawer vanished). Restored fix and rebuilt; passed.

Commands and results:

- npm run build: passed (initial reproduction and final fixed build).
- node_modules/.bin/vitest run app/components/form/editor/__tests__/ClientAutocomplete.behavior.spec.jsx app/components/form/editor/__tests__/ItemAutocomplete.behavior.spec.jsx: 2 files / 10 tests passed. Logs /tmp/manta-autocomplete-unit.log and /tmp/manta-autocomplete-unit-final.log.
- node_modules/.bin/playwright test e2e/client-autocomplete-preview.e2e.mjs: 1 passed; checks real typing, no surviving popup, preview paper, one Escape closes drawer, reload/edit persisted recipient, keyboard selection of persisted client. Logs /tmp/manta-autocomplete-e2e-red.log and /tmp/manta-autocomplete-e2e-green.log.
- node_modules/.bin/playwright test e2e/preview-drawer.e2e.mjs: 2 passed (per-invoice style, PDF export, global invoice style).
- node_modules/.bin/oxlint app/components/form/editor/ClientAutocomplete.jsx app/components/form/editor/__tests__/ClientAutocomplete.behavior.spec.jsx e2e/client-autocomplete-preview.e2e.mjs: passed.
- node_modules/.bin/oxfmt --check [same three files]: passed.
- git diff --check: passed.
- Deslop reviewed the complete change; kept only the local blur-state fix and behavioral regressions. Security review: no new external inputs, resource IDs, network or persistence boundaries.

## Owned resources

Harness /tmp/manta-autocomplete-harness.cjs created profiles manta-autocomplete-owned-mCgnn8 and manta-autocomplete-owned-f9EYDJ under the OS temp directory. Harness processes 95297 and 97652 were terminated with SIGTERM; their app processes 95322 and 97660 were closed and both profiles removed by harness cleanup. Named agent-browser session closed. E2e profiles and export directory removed by afterAll cleanup. Local node_modules symlink was removed after validation; out and test-results are ignored build/test artifacts. No real profile used. No PR, push, branch switch, worktree operation or delegation.

Local commit: d6b1cec (fix: close client suggestions when input loses focus).
