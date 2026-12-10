# FLAG-102 — Kill switch doesn't kill
**Priority:** P0 · **Reporter:** On-call SRE (Marcus) · **Source:** Incident INC-4471

During last night's incident we **disabled** `bulk-export` to stop a runaway job. Enterprise-plan users were still getting the feature for ~40 minutes afterwards. Everyone else was correctly turned off.

The flag has a targeting rule `plan equals enterprise`. Marcus's note: "Disabled should mean disabled. Full stop."
