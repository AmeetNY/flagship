# FLAG-108 — Creating flags gives ugly errors and junk keys
**Priority:** P3 · **Reporter:** SDK team

- Creating a flag whose key already exists returns a 500 with a Mongo error string. Should be a clean conflict.
- Missing required fields also return 500.
- Keys like `Bad Key!` and 200-character keys are accepted and then break our SDK URL building. Keys should be lowercase kebab-case, starting with a letter or digit, max 64 chars.
- We'd like errors to never leak driver internals to clients.
