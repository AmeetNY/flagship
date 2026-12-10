# FLAG-103 — Editing a flag behaves strangely
**Priority:** P2 · **Reporter:** Dana (Support)

Three things from the support queue about editing flags:

1. After saving an edit in the UI/API, the response shows the **old** values. Customers think the save failed and click again.
2. Someone typed 150 for rollout and it "worked". The dashboard then showed a 150% bar.
3. A customer renamed a flag's `key` via the API and now their SDK integrations are failing 404.
