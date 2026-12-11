# PLAN.md — Flagship Support Queue

Causes below are hypotheses to guide investigation, not confirmed diagnoses.
Baseline: __ passing, __ failing (fill in from `npm test` before starting).

## Order and why

1. FLAG-102  P0, tiny: kill-switch precedence
2. FLAG-108  P3 by ticket but foundation: central error mapping, key validation. Unblocks 107 and 103
3. FLAG-107  P1: reject operator objects (400 via the new handler)
4. FLAG-106  P2: pagination, total, search, limit cap (same route as 107; also makes the dashboard load)
5. FLAG-101  P1: deterministic rollout and exact 0%/100% boundaries
6. FLAG-104  P1: atomic toggle
7. FLAG-103  P2: PATCH whitelist, validation, returns updated doc
8. FLAG-105  P1: full audit (needs 103's PATCH and 104's toggle done first)
9. FLAG-109  P2: client; manual check needs 106 fixed
10. FLAG-110 clarification only


Dependencies: 108 → 107, 103. 106 → 107 (one filter test needs the pagination fix) and 109.
104 → 105 (audit records the final PATCH and toggle shapes).
Not building: Redis for 110 until we have latency data.
Verification: reproduce first, run the single ticket test, run the full suite, one commit per ticket.
Stop rule: if a ticket runs past about 10 minutes, note where I got to and move on.
Agent use: plan mode for analysis; I review every diff before it is applied.

Details below follow the execution order above.

---

## 1. FLAG-102 — Kill switch doesn't kill ([ticket](tickets/FLAG-102.md))

- **Symptom:** A disabled flag still evaluates as enabled for users matched by a targeting rule.
- **Impact:** P0; the kill switch fails during an incident, leaving a risky feature active for some users.
- **Effort:** Tiny
- **Layer:** API
- **Hint of cause:** Guess: rule matching is taking precedence over the disabled check in `server/src/lib/evaluate.js`.
- **Questions:** None required before starting.

## 2. FLAG-108 — Creating flags gives ugly errors and junk keys ([ticket](tickets/FLAG-108.md))

- **Symptom:** 4 checks: duplicate keys return a clean conflict; missing required fields return a client error; invalid keys are rejected while valid lowercase kebab-case keys (starting with a letter or digit, at most 64 characters) are accepted; responses never expose database-driver internals.
- **Impact:** P3 by ticket, but a foundation: invalid flag data can break SDK URLs, and opaque 500s leak internals.
- **Effort:** Small
- **Layer:** API, database
- **Hint of cause:** Guess: the create handler in `server/src/routes/flags.js` passes the request body to `Flag.create` without validation; the central handler in `server/src/app.js` returns 500 for all errors and exposes `err.message`.
- **Questions:** None required before starting.

## 3. FLAG-107 — Security review finding on list endpoint ([ticket](tickets/FLAG-107.md))

- **Depends on:** FLAG-108 (400 via the central handler)
- **Symptom:** 3 filter families need checks: operator-object query values for `environment`, `tag`, and `search` must be rejected rather than interpreted as database operators; ordinary string filters should still work.
- **Impact:** P1, medium security severity; callers may shape database filters and retrieve data outside the intended query.
- **Effort:** Small
- **Layer:** API
- **Hint of cause:** Guess: `GET /api/flags` in `server/src/routes/flags.js` builds a Mongo filter from query parameters without enforcing plain-string inputs.
- **Questions:** None required before starting.

## 4. FLAG-106 — Flag list pagination and search are off ([ticket](tickets/FLAG-106.md))

- **Symptom:** 5 checks: page 1 starts with the first results; `total` counts all matches, not just the current page; search is case-insensitive; punctuation such as `(` is treated literally; very large limits are capped.
- **Impact:** P2; users miss records, see misleading counts, can trigger search errors, and may cause expensive queries. The dashboard also shows an empty list until this is fixed.
- **Effort:** Medium
- **Layer:** API
- **Hint of cause:** Guess: skip/limit, count and regex construction in `server/src/routes/flags.js`.
- **Questions:** None required before starting.

## 5. FLAG-101 — Users see features flicker on and off ([ticket](tickets/FLAG-101.md))

- **Symptom:** 3 checks: the same user gets a consistent result for a flag across evaluations; 0% enables nobody; 100% enables everybody.
- **Impact:** P1; rollout behavior is unpredictable and operators cannot rely on rollout boundaries.
- **Effort:** Small
- **Layer:** API
- **Hint of cause:** Guess: bucketing in `server/src/lib/evaluate.js`, called by `POST /api/flags/evaluate`.
- **Questions:** What should happen when the user ID is missing?

## 6. FLAG-104 — Toggles occasionally get "stuck" ([ticket](tickets/FLAG-104.md))

- **Symptom:** 2 concerns: concurrent toggle requests can leave the flag in the wrong final state, and the outcome is hard to diagnose.
- **Impact:** P1; deployment automation can leave a flag unexpectedly enabled or disabled, potentially affecting a release.
- **Effort:** Medium
- **Layer:** API, database
- **Hint of cause:** Guess: `POST /api/flags/:key/toggle` reads then saves the flag, which can lose concurrent updates. The missing diagnostic history overlaps FLAG-105.
- **Questions:** Can the deployment automation use an idempotent "set enabled" operation instead of toggle?

## 7. FLAG-103 — Editing a flag behaves strangely ([ticket](tickets/FLAG-103.md))

- **Depends on:** FLAG-108 (validation errors must map to 400)
- **Symptom:** 3 checks: PATCH returns the saved values; rollout values outside 0–100 are rejected; a flag's key cannot be renamed through this API.
- **Impact:** P2; customers may retry successful edits, create nonsensical rollout settings, or break SDK integrations by changing a key.
- **Effort:** Small, after FLAG-108
- **Layer:** API, database
- **Hint of cause:** Guess: the PATCH handler may return the pre-update document and accept unrestricted update fields.
- **Questions:** None required before starting; use FLAG-108's shared error mapping.

## 8. FLAG-105 — Audit trail has gaps ([ticket](tickets/FLAG-105.md))

- **Depends on:** FLAG-103 (PATCH shape) and FLAG-104 (toggle shape)
- **Symptom:** 3 complaint groups: state changes need an actor and reconstructable before/after state (create, update, toggle, delete); audit entries must be newest-first; update entries must include the complete resulting flag, not just submitted fields.
- **Impact:** P1; compliance cannot attribute or reconstruct changes for the upcoming SOC 2 evidence pull.
- **Effort:** Medium
- **Layer:** API, database
- **Hint of cause:** Guess: `server/src/routes/flags.js` records create/update but may omit toggle/delete, stores the request body as `after`, and reads audit records without a newest-first sort. Audit persistence is in `server/src/lib/audit.js` and `server/src/models/AuditLog.js`.
- **Questions:** None required before starting.

## 9. FLAG-109 — Dashboard toggle button feels broken ([ticket](tickets/FLAG-109.md))

- **Depends on:** FLAG-106 (the list must load for the manual check)
- **Symptom:** 3 checks: toggle changes are visible without a refresh; a failed request is shown as a failure; fast successive searches cannot let an older response replace results for the latest query.
- **Impact:** P2; dashboard users cannot trust displayed state, get no feedback on failures, and may act on stale search results.
- **Effort:** Small
- **Layer:** Client
- **Hint of cause:** Guess: state updates and error handling in `client/src/App.jsx`; `handleSearch` has no ordering or cancellation guard.
- **Questions:** None required before starting.

## 10. FLAG-110 — "Make evaluation faster" ([ticket](tickets/FLAG-110.md))

- **Symptom:** The request proposes Redis caching but gives no measurements, customer examples, or endpoint details.
- **Impact:** Unknown; severity and affected users are not established.
- **Effort:** Tiny for clarification only; implementation effort is unestimated.
- **Layer:** None until clarified
- **Hint of cause:** None supportable from the ticket; caching is a proposed solution, not a diagnosed cause.
- **Questions:** Which endpoint is slow, and what are the latency numbers?

---

## Shared causes and follow-up

- FLAG-101 and FLAG-102 share the evaluation path (`POST /api/flags/evaluate` → `server/src/lib/evaluate.js`). Verify disabled-flag precedence as well as deterministic rollout and exact 0%/100% boundaries.
- FLAG-106 and FLAG-107 share `GET /api/flags`. Treat pagination, count, search construction and strict input validation as separate checks on that route.
- FLAG-108 is a prerequisite for FLAG-107 and FLAG-103: central error mapping must turn validation failures into 400 (and duplicate keys into 409) before their API checks can pass.
- FLAG-106 must be fixed before the FLAG-109 manual check, because the dashboard is empty until pagination is corrected.
- FLAG-104 and FLAG-105 both touch toggle behavior. Concurrency correctness and auditability are distinct requirements; an audit record is not a fix for lost updates.
- FLAG-105 is done after 103 and 104 so audit entries record their final shapes.
- FLAG-103, 104, 105 and 108 touch state-changing handlers in the same router. Keep validation, atomic toggle behavior, safe responses and complete audit records as separate acceptance checks.
- FLAG-109 is client-only and has no automated tests, so include a manual dashboard check.
- FLAG-110 is not actionable until the reporter supplies impact and measurements; do not assume Redis is the fix.