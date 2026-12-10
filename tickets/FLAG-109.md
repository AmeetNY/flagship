# FLAG-109 — Dashboard: toggle button feels broken
**Priority:** P2 · **Reporter:** Design QA (Rhea) · **Area:** `client/`

- Clicking **Toggle** does nothing visible until I refresh the page.
- If the request fails (stop the API to try), the UI still looks like it succeeded and there's no message.
- Typing quickly in the search box sometimes leaves the list showing results for an *earlier* query (e.g. I typed "dark" but see results for "da").

To run: `cd server && npm run seed && npm start`, then `cd client && npm run dev`.
