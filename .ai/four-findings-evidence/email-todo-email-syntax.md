# Email syntax task

- [x] Read shared validation, consumers, tests, rules and standards.
- [x] Add failing parsing and consumer regression tests.
- [x] Implement bounded shared syntax and preserve raw validation at recipient resolution.
- [x] Run focused tests, narrow lint/format, diff/deslop/security checks.
- [x] Commit locally and write results.

Policy: single ASCII mail-safe mailbox; local letters/digits/underscore/plus/hyphen with interior single dots; <=64 local chars; <=254 total chars; domain labels 1–63 alnum/hyphen chars with alnum ends; >=2 labels; final alphabetic label 2–63 chars. Trim outside whitespace but reject CR/LF before trim. Do not widen existing local syntax or accept lists/query syntax, quoted forms, Unicode or domain literals. No DNS existence check.

Review: 37 baseline regressions; 274 focused tests pass in 7 files; narrow lint and format pass. Production scope is the shared validator and raw-before-trim recipient resolution. No package, autocomplete, UI component, IPC authorization, URL scheme or export-path changes. Deslop found no extra guards, comments or abstractions.

Sources: [RFC 5321](https://www.rfc-editor.org/rfc/rfc5321.html#section-4.5.3.1), [RFC 1035](https://www.rfc-editor.org/rfc/rfc1035.html#section-2.3.4), [RFC 1123](https://www.rfc-editor.org/rfc/rfc1123.html#section-2.1), [IANA](https://www.iana.org/domains/root/db).
