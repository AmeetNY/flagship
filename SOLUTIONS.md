# SOLUTIONS — spoilers

## Suggested triage order
1. **102** (P0 kill switch; tiny fix, huge risk reduction)
2. **107** (security; small, but touches the same list route as 106 so do together)
3. **101** (customer-visible, correctness of the core feature)
4. **104** (data integrity, silent failures)
5. **105** (compliance deadline) — and fix **108**'s error handler first, since 103 depends on it
6. **103**, **106**, **108**, then **109**
7. **110**: reply with questions (below); do not build.

## Shared root causes (the "Staff" insight)
- **No central error mapping** (108) → `ValidationError`, `CastError`, duplicate-key (`11000`) all become 500.
  FLAG-103's "reject rollout 150 with 400" can't pass until the error handler maps `ValidationError → 400`.
- **Unvalidated query/body passed to Mongo** (107, 103 mass-assignment, 106 regex) → one input-sanitising helper.
- **Audit is opt-in per route** (105) → wrap state changes in one helper so a new route can't forget it.

## 101 Rollout (`lib/evaluate.js`)
Causes: `Math.random()` per call (not sticky) and `bucket <= rollout` (off-by-one, 0% lets bucket 0 through).
Fix: deterministic bucket from **flag key + user id** (not user id alone, or buckets correlate across flags):
```js
const crypto = require('crypto');
const bucketFor = (key, userId) =>
  crypto.createHash('md5').update(`${key}:${userId}`).digest().readUInt32BE(0) % 100;
// ...
if (bucketFor(flag.key, user.id) < flag.rollout) ...
```
Talking points: why hashing (stateless, sticky, no DB), md5 is fine here (not security), what happens when `user.id` is missing
(decide: 400 or fall back to false; document it), rollout ramps are monotonic (10%→20% only adds users).

## 102 Kill switch
Rules were evaluated before `enabled`. Move the `!flag.enabled` check first. One-line fix; add the unit test; mention
you'd also want an alert/metric on evaluations of disabled flags during incidents.

## 103 PATCH
`findOneAndUpdate(filter, body)` returns the **pre-update** doc by default, skips validators, and accepts any field.
Fix: whitelist (`name`, `description`, `enabled`, `rollout`, `rules`, `tags`, `environment`), then
`findOneAndUpdate(..., { new: true, runValidators: true })` or load + `set` + `save()`. Ignore/400 on `key`.
Needs the `ValidationError → 400` mapping (see 108). Cast errors (`rollout: "abc"`) → 400 too.

## 104 Toggle race
Read-modify-write: two requests read `enabled=false`, both write `true`. Options:
- **Compare-and-set loop** (works on any Mongoose version):
  ```js
  for (let i = 0; i < 5; i++) {
    const cur = await Flag.findOne({ key });
    if (!cur) return null;
    const updated = await Flag.findOneAndUpdate({ key, enabled: cur.enabled }, { enabled: !cur.enabled }, { new: true });
    if (updated) return updated;
  }
  throw new Error('toggle contention');
  ```
- **Single atomic pipeline update** (`[{ $set: { enabled: { $not: '$enabled' } } }]`, `{ new: true }`) — check your
  Mongoose version's docs for pipeline-update support/options before relying on it.
Better product answer: deploy automation should call an idempotent **set** (`PATCH enabled: true/false`) rather than `toggle`.
That's a good API-design point to raise with the panel.

## 105 Audit
Add `record()` to toggle and delete (capture `before`/`after`); store the **full resulting doc** as `after` on update;
sort `{ createdAt: -1, _id: -1 }`. Keep the audit write and the state change as close to atomic as you can (discuss
transactions vs. outbox; Mongo transactions need a replica set). Mention PII/retention and that audit rows are append-only.

## 106 List
- `skip((page - 1) * limit)`; `total = await Flag.countDocuments(filter)` (run in parallel with the find).
- Escape regex: `s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')`, add `$options: 'i'`.
- Clamp: `page = Math.max(1, parseInt(...) || 1)`, `limit = Math.min(100, Math.max(1, parseInt(...) || 20))`.
Talking points: regex scans don't use indexes; at scale use a text index or prefix search; offset pagination vs. cursor.

## 107 Injection
Express's `qs` parser turns `a[$ne]=x` into objects. Reject anything that isn't a string:
```js
const asString = (v, name) => {
  if (v === undefined) return undefined;
  if (typeof v !== 'string') { const e = new Error(`${name} must be a string`); e.status = 400; throw e; }
  return v;
};
```
Apply to `search`, `tag`, `environment`, and validate `environment` against the enum. Alternatives: `express-mongo-sanitize`
(silently strips — ticket asked for rejection), or a schema validator (zod/joi) for all inputs.

## 108 Create / errors
Central error handler: `ValidationError`/`CastError → 400` (with field messages), `err.code === 11000 → 409`,
anything else → 500 with a generic message (log the real one). Key rule in the schema:
`match: /^[a-z0-9][a-z0-9-]{0,63}$/`. Consider a request-id in error bodies for support.

## 109 Client
- `flag.enabled = !flag.enabled` mutates state, so React never re-renders. Use `setFlags(prev => prev.map(...))`.
- Make it optimistic with **rollback on failure** plus a visible error.
- Search race: out-of-order responses. Debounce (~250ms) and ignore stale responses (`AbortController` or a request counter).
- Better: render from the server's returned toggle response to avoid drift.

## 110 "Add Redis caching"
Don't build it. Ask: which endpoint, what p50/p95/p99, since when, which customers, is it server time or SDK/network,
what's the read:write ratio and flag-change frequency, what staleness is acceptable (it's a kill-switch product!).
Propose: measure first (OpenTelemetry/latency histogram on `/evaluate`), check indexes, consider an in-process cache with short TTL +
invalidate-on-write, and note the correctness risk: a stale cache can break FLAG-102-style kill-switch guarantees.
