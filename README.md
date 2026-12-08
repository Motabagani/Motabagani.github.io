# Hashim Motabagani — Portfolio

A bilingual personal portfolio built with React and Vite. The site uses hash
routing, so it works on GitHub Pages without server-side route rewrites.

## Life dashboard (life.motabagani.com)

Private, login-gated dashboard rendered server-side by the Cloudflare Worker
(`worker/index.js`, `handleLife`). Live prayer times (Aladhan), a sleep engine,
real course/exam/assignment data, and a **live MTA commute planner**.

### MTA subway bullets

Route bullets come from the [`mta-subway-bullets`](https://github.com/louh/mta-subway-bullets)
package — **author Lou Huang, version 1.1.0, license CC0**. It is **unofficial and
unaffiliated with the MTA**. The optimized SVGs are bundled locally into
`public/images/mta/` at build time (never hotlinked); the version is pinned in
`package.json` / the lockfile. Do not update the route artwork without visually
reviewing the change.

### MTA transit data

The commute planner uses the official **MTA GTFS-Realtime** subway feeds
(no API key required), fetched server-side by the Worker and decoded in-process
(a small hand-written protobuf reader — no runtime deps). Route IDs and times
come from the feed; stop IDs are from the MTA GTFS **static** dataset. Route
colors/artwork are never guessed, and no route is hardcoded — the B bullet only
appears when the journey data names the B. When a feed is unavailable the card
falls back to the scheduled trip and says so.


