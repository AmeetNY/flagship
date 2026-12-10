# FLAG-106 — Flag list: pagination and search are off
**Priority:** P2 · **Reporter:** Dana (Support)

- Page 1 of the flag list seems to start at the second page of results; I can never see the first few flags.
- The "total" in the response is always the same as the page size, so the UI shows "10 flags" when we have hundreds.
- Searching for `Beta` doesn't find `beta-checkout`.
- Searching for `(Checkout` gives an error page.
- Someone passed `limit=100000` and the page took forever to load.
