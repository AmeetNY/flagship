# FLAG-105 — Audit trail has gaps (compliance)
**Priority:** P1 · **Reporter:** Compliance (Aisha) · **Due:** before the SOC 2 evidence pull

Auditors sampled our flag history and found:
- Toggling or deleting a flag leaves **no** record of who did it.
- The audit list for a flag is returned oldest-first; reviewers want the latest change at the top.
- For "update" entries we can't reconstruct what the flag looked like afterwards, only the fields that were sent.

Every state change must be attributable (who, what, before/after).
