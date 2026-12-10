# Flagship Support Queue (MERN) — practice repo

Mock of the UKG "Flagship" assessment. Flagship is a feature-flag platform
(flags, percentage rollout, targeting rules, kill switch, audit trail).
10 tickets are in `tickets/`. **You are not expected to finish all of them in 90 minutes** —
choosing order and scope is part of the exercise.

> Do **not** open `SOLUTIONS.md` until your timer ends.

## Setup (≈2 min)

```bash
cd server && npm install
cd ../client && npm install
```

MongoDB: use a local `mongod` (`mongodb://127.0.0.1:27017/flagship`) or set `MONGO_URI`.

```bash
cd server
npm run seed          # 25 sample flags
npm start             # API on :4000   (npm run dev to watch)
cd ../client && npm run dev   # UI on :5173
```

## Tests

```bash
cd server
npm test                                   # whole suite
node --test tests/flag-104-toggle-race.test.js   # one ticket
MONGO_URI=mongodb://127.0.0.1:27017 npm test     # force a specific mongod
```

By default tests try an in-memory MongoDB (downloads a binary on first run) and fall back to
`mongodb://127.0.0.1:27017` if that fails. Tests use their own throwaway database.

- `tests/baseline.test.js` passes today. **It must still pass when you're done.**
- `tests/flag-1xx-*.test.js` fail today and map 1:1 to tickets (109 is UI, 110 is not code).
- The client has no automated tests; verify FLAG-109 by hand.

## How to run the mock (recommended)

| Mode | Setup |
|---|---|
| **Normal** | Keep the tests. Use them as acceptance checks. |
| **Hard** (closer to the real thing) | `mv server/tests /tmp/tests-hidden`, then **write your own failing tests** from the tickets. Restore the originals at the end and compare. |

Timeline: 10 min discovery (talk to yourself/a friend as the "panel") · 10 min triage and written plan ·
45 min build with your AI agent · 15 min walkthrough · 10 min discussion. Record yourself.

Rules for yourself: read **all** tickets first, say your priority order out loud with reasons, review every
agent diff before accepting it, one commit per ticket (`git init && git add -A && git commit` first so you have a baseline).

## Self-check rubric (score after your run)

- [ ] Read all tickets and justified a priority order (impact, blast radius, effort)
- [ ] Noticed tickets that share a root cause
- [ ] Reproduced each bug (test or curl) *before* fixing
- [ ] Fixed root causes, not symptoms; kept diffs small
- [ ] Reviewed agent output and caught at least one thing worth correcting
- [ ] Baseline tests still pass; no unrelated changes
- [ ] Handled FLAG-110 with questions/plan, not a speculative Redis layer
- [ ] Can explain tradeoffs and what you'd do next (observability, rollout, follow-ups)
- [ ] Mentioned audit/compliance and security implications unprompted
