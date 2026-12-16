# Email syntax results

Base: `2f68d5f627451ebb078948e51060f9d0da6ef076`
Local commit: `7dd2624` — `fix(email): validate recipient syntax boundaries`

## Policy and changes

- `helpers/emailAddress.js` is the only syntax policy. It accepts one ASCII mailbox. The local part uses letters, digits, underscore, plus and hyphen, with dots only between nonempty atoms. Leading/trailing/consecutive local dots are rejected.
- The local part is at most 64 ASCII characters; the whole trimmed address is at most 254. ASCII makes these character limits equal to octet limits. Domain labels are 1–63 characters, contain only letters/digits/hyphens, and start/end with a letter or digit. There must be at least two labels.
- The final label is 2–63 ASCII letters. This retains the existing two-character minimum and existing exclusion of internationalized/punycode TLDs while accepting ordinary modern long TLDs such as `.technology` and `.international`. Syntax does not check registration, DNS, deliverability, or whether a mailbox exists. A 63-letter synthetic TLD is a syntax-boundary fixture.
- Plus aliases and surrounding whitespace trimming remain supported. Raw CR/LF is rejected before trimming. Quotes, display names, domain literals, Unicode, lists and risky local characters (including `%`, `=`, `,`, `;`, `?`, `&`, `#`, brackets, slashes and whitespace) remain unsupported. Percent-encoded injection strings are rejected as input, rather than decoded.
- `app/helpers/emailDraft.js` validates raw stored candidates before returning trimmed output. CR/LF-bearing or malformed contact addresses fall back to a valid saved invoice address, or return empty to require a new address. This closes a pretrim bypass of the existing shared CR/LF rule.
- Parsing regressions cover dot and domain-label edges, malformed/duplicate @ syntax, 63/64 label and TLD boundaries, 64/65 local boundaries and 254/255 total boundaries. Consumer regressions exercise actual contact validation/normalization, final-form validation, stored recipient fallback, request validation, and exact encoded mailto output. No new mocks or static tests were added.
- Implementation uses bounded, simple part checks. No dependencies, compatibility scaffold, package files, autocomplete files, UI components, IPC authorization checks, URL scheme policy or export path logic changed.

Policy sources checked with WebSearch before selecting limits:

- [RFC 5321, section 4.5.3.1](https://www.rfc-editor.org/rfc/rfc5321.html#section-4.5.3.1): 64-octet local part and 256-octet SMTP path, including angle brackets (254 for the mailbox).
- [RFC 1035, section 2.3.4](https://www.rfc-editor.org/rfc/rfc1035.html#section-2.3.4): 63-octet DNS labels.
- [RFC 1123, section 2.1](https://www.rfc-editor.org/rfc/rfc1123.html#section-2.1): digit-leading host labels and alphabetic highest-level label.
- [IANA root zone database](https://www.iana.org/domains/root/db): modern long alphabetic TLD examples.

## Commands and results

Environment: Node `v24.22.1`; dependencies were absent in this worktree. Linked the existing main installation with `ln -s /Users/james/Code/jamesso/manta/node_modules node_modules`. No install or package change.

1. Before production edits: `npx vitest run helpers/__tests__/emailAddress.spec.js helpers/__tests__/email.spec.js app/helpers/__tests__/clients.spec.js app/helpers/__tests__/form.spec.js app/helpers/__tests__/emailDraft.spec.js > .ai/email-syntax-red.log 2>&1; tail -35 .ai/email-syntax-red.log`.
   Vitest reported **37 failed, 220 passed** in five test files. Failures were assertions accepting malformed addresses or selecting a CR/LF-bearing stored candidate, not import, fixture or syntax failures. The shell wrapper ended in `tail`, so its exit code was 0; the Vitest failure counts are the red evidence.
2. After production edits: `npx vitest run helpers/__tests__/emailAddress.spec.js helpers/__tests__/email.spec.js app/helpers/__tests__/clients.spec.js app/helpers/__tests__/form.spec.js app/helpers/__tests__/emailDraft.spec.js app/helpers/__tests__/emailFlow.spec.js main/__tests__/email-invoice.spec.js` — **exit 0, 274 passed in seven files**.
3. `npx oxlint helpers/emailAddress.js helpers/__tests__/emailAddress.spec.js helpers/__tests__/email.spec.js app/helpers/emailDraft.js app/helpers/__tests__/clients.spec.js app/helpers/__tests__/form.spec.js app/helpers/__tests__/emailDraft.spec.js` — **exit 0**.
4. `npx oxfmt --check helpers/emailAddress.js helpers/__tests__/emailAddress.spec.js helpers/__tests__/email.spec.js app/helpers/emailDraft.js app/helpers/__tests__/clients.spec.js app/helpers/__tests__/form.spec.js app/helpers/__tests__/emailDraft.spec.js` — **exit 0**, all seven files formatted.
5. `git diff --check` and `git diff --cached --check` — **exit 0**.
6. Read the full production/test diff and all `isValidEmail` call sites. Applied the deslop review: no further edits needed. Security review confirmed raw CR/LF checks, one recipient, rejection of list/query/encoded injection syntax, no unbounded nested regex, and unchanged IPC/URL/path boundaries. No new security issue found.
7. `git commit ...` — **exit 0**, local commit `7dd2624`, seven files, 119 insertions and nine deletions. No attribution trailers.

No live dev environment or browser run: this lane changes pure parsing/validation and recipient selection, proved by real focused helper and boundary tests. Coordinator owns the final integrated full suite and live checks. No PR, push, publication, branch switch, worktree operation or merge was performed. `.ai/todo-email-syntax.md`, this report and the red log remain untracked.
