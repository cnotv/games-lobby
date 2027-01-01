# Preview: Before and After

A pull request's preview has a page at `/__compare/` that lays the live site over the pull request, with a slider between them. Scrolling or opening a page in one does the same in the other. It is a trial; the code is in `src/compare/`.

## Why the live site is served from the preview

A page can only scroll or read an iframe from its own address. The live site has another one, so a plain iframe of it can be shown but never moved. Three ways around that:

| Option                                               | Why not, or why                                                    |
| ---------------------------------------------------- | ------------------------------------------------------------------ |
| A script in the app that listens for scroll messages | Every app has to ship it to its live site before the first use     |
| Serve the live site from a subfolder                 | The app asks for `/assets/...` and gets the pull request's files   |
| Serve it from a subfolder, through a service worker  | Chosen: needs nothing from the live site, and no change in the app |

The before page opens at `/__compare/before/<path>`, where the worker answers with the live page. A script at the top of that page puts the real address back before the router reads it. A browser decides which worker controls a page when the page opens, so the worker keeps answering for it afterwards, and the pull request's own pages never pass through it.

Caddy passes `/__compare/live/` on to the address in `COMPARE_WITH`, which only `preview.yml` sets. It passes on reads only, without cookies, so the before view cannot change anything through the live site's server.

## Traps

- **The app started twice and stayed blank.** A response from `fetch` remembers its address, and a script loads its imports from there. The same file then counted as two, one at each address. The worker answers with a new `Response`, which has no address of its own.
- **The app's own service worker answered for `/__compare/`** on the second visit, with the lobby. `navigateFallbackDenylist` in `vite.config.ts` leaves that folder out.
- **The shorter page pulled the longer one back up.** It stops at its end and reports that position. The link remembers where it put a page and ignores that report.

## Limits

- Both versions share the browser's storage for the preview's address, such as the player's name.
- Both are real visitors, so opening a room joins it twice.
- It needs a browser that allows service workers. Browsers built into other apps may refuse them; the page then shows the pull request alone, with a notice.
