# Travel Desk

A small, private, date-aware travel dashboard and installable PWA. It brings trips, stays, booking sources, operational changes and reminders into a single compact mobile view. No third-party runtime library, database framework, or frontend build dependency.

**This repository contains application code and fictional demo material only.** It is not a backup of anyone's trip, tickets, messages or calendar. The live application and its itinerary remain separate.

## Screenshots

Fictional bookings only. Mobile layout, countdown, agenda, calendar and map.

| Next up | Agenda | Calendar | Map |
|---|---|---|---|
| <img src="mobile-next.jpg" width="210" alt="Next-up countdown and trip card"> | <img src="mobile-agenda.jpg" width="210" alt="Compact itinerary agenda"> | <img src="mobile-calendar.jpg" width="210" alt="Monday-first calendar and selected day"> | <img src="mobile-map.jpg" width="210" alt="Geographic route map"> |

## Use with your assistant

Start with [RECIPE.md](RECIPE.md): a copy/paste prompt and four deployment choices for any assistant, including artifact/widget-capable tools. [CLAUDE.md](CLAUDE.md) points to the same shared [AGENTS.md](AGENTS.md) instructions; the project is not tied to one agent.

## Run the example

Node 20+; no package installation needed.

```sh
npm run dev        # local-only demo at http://127.0.0.1:4173/
npm run check      # build and run dependency-free tests
npm run artifact   # standalone fictional HTML demo, dist/demo.html
```

The fictional itinerary is regenerated relative to today's date, so the example never expires. All identifiers and booking details in the demo are made up; the map uses Natural Earth public-domain geographic outlines and example airport/city points.

## Source

- `index.html` — mobile and desktop UI, cards, maps, live status, sharing, split-flap countdown.
- `sw.js` — offline HTML snapshot and incoming Web Push notifications.
- `worker.mjs` — Worker HTTP routes, exact-match operational status validation/storage.
- `push.mjs` — Web Push subscriptions, encryption, VAPID, reminder dispatch and dedupe.
- `assets.json` — app manifest and icons.
- `demo.mjs`, `demo-map.json` — fictional example input and public geography.
- `itinerary.schema.json`, `validate.mjs` — machine-readable input contract and validation.
- `build.mjs` — bundles into `dist/server/index.mjs`, with demo by default.
- `dev.mjs`, `test.mjs` — local-only example server and checks.

## Real deployments

```sh
node build.mjs --data /secure/location/itinerary.json
```

Only run this with authorized private data. The output embeds the itinerary to support the offline snapshot and is private; **never publish it to GitHub, Pages, artifact storage or a public origin**. The default demo can be run without private data. Real use requires a private HTTPS origin and an authentication/authorization gateway protecting *all* routes. The Worker implementation expects a trusted authentication gateway, an object-storage adapter and a scheduled service identity; choose any environment providing those capabilities. It is not a public multi-tenant application.

See [RECIPE.md](RECIPE.md) for the assistant prompt, [AGENTS.md](AGENTS.md) for shared instructions, and [OPERATIONS.md](OPERATIONS.md) for the data and deployment contract.
