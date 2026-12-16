# Baseline findings resolved in follow-up

All four findings below are closed on local main `3886ac9`. The original dependency-audit.json is a historical baseline with 11 moderate entries. The current audit is ../four-findings-evidence/final-audit.json and reports zero vulnerabilities.

| ID | Original severity | Finding | Resolution |
|---|---|---|---|
| B1 | Moderate | [minimatch amplification advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249) | Scoped vulnerable edges use 11.0.9; commit 98bb057. |
| B2 | Moderate | [uuid buffer-bound advisory](https://github.com/advisories/GHSA-w5hq-g745-h8pq) | PouchDB uses patched CommonJS-compatible 11.1.1; commit 98bb057. |
| B3 | Low | Permissive email dot/domain syntax | Bounded shared syntax validation and raw-before-trim recipient selection; commit 7dd2624. |
| B4 | Low | Client suggestions reopen over preview | Input blur clears retained local popup intent; commit d6b1cec. |

No issue, PR, push or external message was published. Exact scope, compatibility checks and final validation are in ../followup-four-findings.md and ../four-findings-evidence/.
