# FLAG-101 — Users see features flicker on and off
**Priority:** P1 · **Reporter:** Priya (Customer Success) · **Customer:** Northwind Payroll (Enterprise)

Northwind rolled `payroll-v2` out to 50% of their users. Their admins report that the **same employee** sees the new payroll screen on one page load and the old one on the next. Support has three screenshots of one user flipping within a minute.

Separately, a QA engineer set another flag to **0%** to "pause" a rollout and says "a handful of people still got it". We assumed that was a coincidence.

Expected: a user's experience for a given flag should be stable, and 0% / 100% should mean nobody / everybody.
