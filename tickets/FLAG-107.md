# FLAG-107 — Security review finding on list endpoint
**Priority:** P1 · **Reporter:** AppSec (Lin) · **Severity:** Medium

Pen-test note: `GET /api/flags?environment[$ne]=prod` returns data we did not expect the caller to be able to shape. Query-string objects appear to be passed straight through to the database query.

Please remediate across the list endpoint's filters. Rejecting bad input is preferred to silently ignoring it.
