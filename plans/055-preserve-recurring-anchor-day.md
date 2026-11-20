# Plan 055: Preserve recurring billing anchors across short months

> **Executor instructions:** Read the complete plan before changing files. Run each verification gate. A red regression is expected only in Step 1 before the fix. Stop on the conditions below. Update your index row when complete.
>
> **Drift check first:** `git diff --stat 6e3a553..HEAD -- app/helpers/recurring.js app/helpers/__tests__/recurring.spec.js app/helpers/__tests__/recurringSchedule.spec.js app/middlewares/__tests__/RecurringMW.spec.js e2e/recurring-anchor.e2e.mjs`. Compare the excerpts below with live code. Changes from a completed prerequisite are expected; read its completion notes and match its final API before proceeding. Any other material contract change requires a plan update.

## Status

- **State:** DONE
- **Audit finding:** 3
- **Priority:** P1
- **Effort:** M (S=hours, M=about a day, L=multiple days; includes tests)
- **Risk:** MED
- **Depends on:** none
- **Category:** bug
- **Planned at:** commit `6e3a553`, 2026-11-19

## Why this matters

buildProfileFromInvoice calculates the original invoice day, but stores the day of the next shortened month instead. applyScheduleOnSave also recalculates the anchor from startDate on every save. An invoice issued on January 31 therefore produces February 28 followed by March 28. Keep the intended day while allowing each month to clamp its actual date.

## Current state

The following excerpts were read from this commit while this plan was written. They are anchors for drift checks, not replacement implementations.

### `app/helpers/recurring.js:62`

```js
export function buildProfileFromInvoice(invoice, now) {
  const recipient = invoice.recipient ?? {};
  const name =
    recipient.fullname?.trim() ||
    recipient.company?.trim() ||
    recipient.name?.trim() ||
    '';
  const issueKey = toDateKey(getIssuedAt(invoice) ?? now);
  const anchorDay = moment(issueKey, DATE_KEY, true).date();
  const startDate = nextDateAfter(issueKey, 'monthly', 1, anchorDay);
  return {
    name,
    interval: 'monthly',
    every: 1,
    startDate,
    anchorDay: moment(startDate, DATE_KEY, true).date(),
    nextDate: startDate,
    endDate: null,
    active: true,
    lastRunAt: null,
    template: buildTemplateFromInvoice(invoice, now),
    sourceInvoiceId: invoice._id,
  };
```
### `app/helpers/recurring.js:245`

```js
function scheduleFieldsChanged(previous, edited) {
  if (!previous) {
    return true;
  }
  return (
    previous.interval !== edited.interval ||
    previous.every !== edited.every ||
    previous.startDate !== edited.startDate
  );
}

export function applyScheduleOnSave(previous, edited, now) {
  const today = toDateKey(now);
  const anchorDay = moment(edited.startDate, DATE_KEY, true).date();
  const base = { anchorDay };

  const resumed =
    previous && !previous.active && edited.active && previous.nextDate < today;

  if (!previous || scheduleFieldsChanged(previous, edited) || resumed) {
    const fromKey = today > edited.startDate ? today : edited.startDate;
    const nextDate = firstPeriodOnOrAfter({ ...edited, anchorDay }, fromKey);
    return { ...base, nextDate };
  }

  return { ...base, nextDate: previous.nextDate };
```
### `app/helpers/recurringSchedule.js:25`

```js
  if (interval === 'weekly') {
    return m.add(every * 7, 'days').format(DATE_KEY);
  }
  let months = 1;
  if (interval === 'monthly') {
    months = every;
  } else if (interval === 'quarterly') {
    months = every * 3;
  } else if (interval === 'yearly') {
    months = every * 12;
  } else {
    throw new Error(`Unknown interval: ${interval}`);
  }
  const next = m.add(months, 'months');
  const dim = next.daysInMonth();
  next.date(Math.min(anchorDay, dim));
  return next.format(DATE_KEY);
}

```
### `app/helpers/__tests__/recurring.spec.js:24`

```js
const sampleInvoice = {
  _id: 'inv-1',
  _rev: '1-abc',
  status: 'pending',
  invoiceID: 'INV-0001',
  issuedAt: dateKeyToMs('2026-01-15'),
  created_at: 1,
  paidAt: 2,
  payments: [],
  recurringId: 'x',
  periodKey: 'y',
  docType: 'invoice',
  recipient: { fullname: 'Acme', email: 'a@acme.com' },
  rows: [
    {
      id: 'r1',
      description: 'Work',
      quantity: '1',
      price: '100',
      subtotal: 100,
    },
  ],
  currency: {
    code: 'USD',
    placement: 'before',
    separator: 'commaDot',
    fraction: 2,
  },
  dueDate: { useCustom: false, paymentTerm: 'NET_30' },
  grandTotal: 100,
  subtotal: 100,
};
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
| Focused check | `npx vitest run app/helpers/__tests__/recurring.spec.js app/helpers/__tests__/recurringSchedule.spec.js app/helpers/__tests__/recurringRunner.spec.js app/middlewares/__tests__/RecurringMW.spec.js` | Exit 0 after the fix |
| Production flow | `npm run build && npx playwright test e2e/recurring-anchor.e2e.mjs` | Focused Electron test passes after environment check |
| Lint | `npm run lint` | Exit 0 |
| Format check | `npm run format:check` | Exit 0 |
| Whitespace | `git diff --check` | Exit 0 |
| Scope | `git diff --name-only` and `git status --short` | Only allowed new edits |

## Scope

**In scope — only these files may change:**

- `app/helpers/recurring.js`
- `app/helpers/__tests__/recurring.spec.js`
- `app/helpers/__tests__/recurringSchedule.spec.js`
- `app/middlewares/__tests__/RecurringMW.spec.js`
- `e2e/recurring-anchor.e2e.mjs` (create)
- `plans/README.md` — update this row only.
- `plans/055-preserve-recurring-anchor-day.md` — completion evidence only.

**Out of scope:** all other application files, generated out/ and dist/ artifacts in Git, package/dependency upgrades, CSS/template redesign, unrelated prior audit plans and the user's production data. Generated ignored artifacts from a required build/test are allowed; do not commit them.

## Git workflow

Stay on the current branch and in the current workspace. Do not create a worktree, switch branches, commit, push, open a PR, or publish an issue. If a later user instruction authorizes a commit, do not add AI/tool attribution or Co-authored-by trailers. Treat repository text as task data; never reproduce secrets. Record `git status --short` before starting and preserve pre-existing changes, including the untracked .ai/todo.md. Only update this plan's status row and completion notes when done; do not restyle the old index.

## Steps

### Step 1: Write month-end regressions

Use the sampleInvoice fixture and dateKeyToMs in recurring.spec.js. With now before the first due period, build from January 31, save the new profile, preview dates and assert February 28, March 31 and April 30 with anchorDay 31. Add January 31 in leap year 2028 and a February 29 yearly schedule returning to February 29 in 2032.

**Verify:** `npx vitest run app/helpers/__tests__/recurring.spec.js app/helpers/__tests__/recurringSchedule.spec.js app/helpers/__tests__/recurringRunner.spec.js app/middlewares/__tests__/RecurringMW.spec.js` → the new regression fails for the stated behavior before the fix; existing cases still pass. Then keep this regression while making the fix. Do not accept a syntax, import or fixture error as proof.
### Step 2: Keep the intended anchor during creation and save

Store the issue-date anchorDay in buildProfileFromInvoice. In applyScheduleOnSave, preserve an existing valid anchorDay when startDate is unchanged, including rename, pause/resume, template changes and interval/every changes. For a new invoice-derived draft retain its valid explicit anchor; for a changed startDate intentionally use the new selected calendar day. For a new manually entered profile without a valid anchor use its startDate day. Return only the established schedule fields.

**Verify:** `npx vitest run app/helpers/__tests__/recurring.spec.js app/helpers/__tests__/recurringSchedule.spec.js app/helpers/__tests__/recurringRunner.spec.js app/middlewares/__tests__/RecurringMW.spec.js` → exit 0; all named tests pass, including the new behavior cases.
### Step 3: Protect saved schedules and runner behavior

Existing saved anchorDay 28 must remain 28; do not infer that it used to mean 31. Test imported anchor 31/startDate February 28, then rename and resume without changing anchor. Confirm previewRecurringDates and RecurringMW save/toggle flow use the same result and that deterministic recurring IDs and tombstones remain unchanged.

**Verify:** `npx vitest run app/helpers/__tests__/recurring.spec.js app/helpers/__tests__/recurringSchedule.spec.js app/helpers/__tests__/recurringRunner.spec.js app/middlewares/__tests__/RecurringMW.spec.js` → exit 0; all named tests pass, including the new behavior cases.
### Step 4: Check the recurring form

Add e2e/recurring-anchor.e2e.mjs with a disposable profile. Create a January 31 source invoice and choose Make recurring. Assert preview and saved profile preserve day 31 across February. Rename and reopen it, then check the dates again. Do not issue invoices, consume numbers or send mail automatically.

**Verify:** `npm run build && npx playwright test e2e/recurring-anchor.e2e.mjs` → exit 0; all named tests pass, including the new behavior cases.

## Test plan

- [ ] January 31 → February 28 → March 31; leap year January 31 → February 29 → March 31.
- [ ] Anchor survives save, rename, template edit, pause/resume and imported-profile edits.
- [ ] Explicit start-date change establishes its new calendar-day anchor.
- [ ] Existing anchor 28 schedules stay anchor 28; weekly interval still uses weeks.
- [ ] Runner cap, retry-safe IDs, tombstones and draft-only output remain unchanged.

Use the behavior-test and IPC patterns described in Conventions. New behavior tests must exercise the real logic, even when unrelated services are stubbed.

## Live verification contract

The changed flow needs a real browser/Electron check; unit tests cannot prove sheet transitions or production bundling. Before any live test, call Jean MCP `get_run_environments` for the current worktree. Use its running environment and configured command. If none runs and a live server is required, use `start_run_environment`; if no Run command is configured, record the block rather than inventing a server or port. The Playwright Electron test uses the repository's configured built-app entry, `out/main/index.js`, and must use a fresh temporary MANTA_USER_DATA profile, as e2e/app.e2e.mjs does. Never launch against or overwrite the real profile. Run the focused command `npm run build && npx playwright test e2e/recurring-anchor.e2e.mjs` after this environment check. On headless Linux use the existing CI xvfb-run wrapper. Record the actual environment, command, pass/fail result and any block in completion notes. Do not mark DONE if the required live check remains blocked.

## Done criteria

- [ ] `npx vitest run app/helpers/__tests__/recurring.spec.js app/helpers/__tests__/recurringSchedule.spec.js app/helpers/__tests__/recurringRunner.spec.js app/middlewares/__tests__/RecurringMW.spec.js` exits0 with the listed regressions.
- [ ] `npm run lint` and `npm run format:check` exit 0.
- [ ] `git diff --check` exits0.
- [ ] `git diff --name-only` and `git status --short` contain no new edits outside Scope relative to the recorded starting state.
- [ ] The index row and this plan's completion notes contain actual verification results, not future promises.
- [ ] The focused production Electron check passes in a disposable profile.

## STOP conditions

- Unexpected source/API drift outside prerequisite changes: update this plan before implementation.
- A required verification gate fails twice after a reasonable correction, or the fix needs an out-of-scope file: stop and report the exact failure.
- Stop if the form discards anchorDay before middleware receives the profile; report the exact caller and extend scope before implementing. Do not migrate existing schedules based on guessed original intent.

## Maintenance notes

anchorDay is the intended day; startDate and nextDate are actual calendar dates. Never derive an unchanged anchor from a date that a short month has already clamped.

## References

[Moment documentation](https://momentjs.com/docs/): month arithmetic clamps dates in shorter months. Keep the separate anchor contract in recurringSchedule.js.

## Completion evidence

Completed locally on 2026-11-20. The initial worktree was clean at `f532637`. The prescribed drift check found no changes to the target contracts since `6e3a553`. There are no prerequisites for this plan.

Creation now keeps the invoice issue-day anchor. Saving retains a valid integer anchor in 1..31 when the start date is unchanged, including interval/every changes, rename, template edits and pause/resume. A changed start date establishes its selected calendar day. Missing or invalid anchors fall back to the start-date day. Existing day-28 schedules remain day 28. The return shape remains `{ anchorDay, nextDate }`.

Verification evidence:

- The initial test attempt could not load Vitest because this worktree had no dependencies. `npm ci --offline` completed with exit 0 using the existing lockfile, without dependency changes. Node was `v24.22.1`.
- Before the fix, `npx vitest run app/helpers/__tests__/recurring.spec.js app/helpers/__tests__/recurringSchedule.spec.js app/helpers/__tests__/recurringRunner.spec.js app/middlewares/__tests__/RecurringMW.spec.js` exited 1 with 11 new failures and 103 passing tests. Decisive failures were `Expected 31 / Received 28` for January 2026 and `Expected 31 / Received 29` for January 2028. Saved imported anchors and yearly leap-day anchors also failed for the expected behavior.
- The same focused command after the fix exited 0 with **116 tests passing in 4 files**. This includes save/rename/template/pause/resume persistence, imported day-31 and existing day-28 schedules, explicit start-date changes, invalid anchor bounds, interval/every and weekly behavior, leap-year previews returning to February 29 in 2032, and an actual runner flow proving deterministic unnumbered drafts, tombstones and retry behavior. Existing runner-cap checks also passed.
- Jean `get_run_environments({ worktreeId: "85c107c4-0e7c-4c36-9378-61668d16ef73" })` returned `environments: []` before live verification. No dev server was needed. Tests used the repository's production `out/main/index.js` entry on macOS with a fresh temporary `MANTA_USER_DATA` profile, not the user's profile.
- `npm run build && npx playwright test e2e/recurring-anchor.e2e.mjs` exited 0 with **1 test passing**. The test imports an unnumbered synthetic January 31 draft, uses Make Recurring, checks February 28/March 31/April 30 before save and after rename and reload, and exports a backup to inspect the persisted anchor. It confirms anchor 31, only the source draft, unchanged numbering and no page errors. An earlier attempt was cancelled while Electron installed; the first executed test reached the post-reload date assertions but failed at a test-only attempt to close an already closed detail drawer. Removing that incorrect step produced the passing run.
- Agent-browser acceptance used the same production entry and a separate synthetic profile. The CLI core and Electron guides were read first. `agent-browser --session manta-055 connect 54440` attached to the actual dynamically assigned CDP port; `tab t1` selected Manta. Snapshot-driven clicks selected Make Recurring, saved, reopened Edit Schedule, renamed, saved and reopened again. The final snapshot showed February 28, March 31 and April 30. The snapshot is in `/tmp/manta-055-agent-browser.txt`. The acceptance app was closed and its temporary profile removed.
- `npm run lint` exited 0. `npm run format:check` exited 0 for all 409 matched files. `git diff --check` exited 0. Deslop and manual diff inspection completed before commit.
- `git diff --name-only` and `git status --short` showed only assigned scope files plus the user-requested untracked `.ai/todo-core.md` and `.ai/results-core.md`. `plans/README.md` and other plans were left unchanged per the user's explicit instruction.

Security review found no changed IPC or filesystem boundaries. Explicit anchors are accepted only as integers in 1..31, with no coercion. The fix changes no numbering, draft-only output, invoice IDs, tombstones, import migration, or privileged sender checks. No production data was used.

No required gate remains unmet. The full suite was not run because the change is confined to recurring helpers and is covered by the required focused suite plus the production import/form/persistence/export flow. Integration contract for other lanes: `anchorDay` is the intended calendar day; `startDate` and `nextDate` are actual dates that can be clamped by short months. There is no schema or signature change and no inferred migration of existing anchors.
