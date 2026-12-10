# FLAG-104 — Toggles occasionally get "stuck"
**Priority:** P1 · **Reporter:** Release Eng (Tomasz)

Our deploy automation toggles a flag at the start and end of every deploy. When two pipelines run at the same time we sometimes end up with the flag in the wrong state afterwards, and nobody can tell why. It doesn't reproduce when we click the button manually.

No errors in the logs.
