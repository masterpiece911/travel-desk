# Operations contract

## Itinerary data

Supply JSON directly to the private build. Keep one stable ID per booking across updates, ordered chronologically, and separate date strings for the travel-local day.

```json
{
  "checked": "2030-01-01T08:00:00Z",
  "items": [
    {
      "id": "example-rail",
      "type": "rail",
      "date": "2030-01-06",
      "tripStart": "2030-01-06",
      "title": "Demo Rail · DR 123",
      "from": "Origin", "to": "Destination", "location": "Destination",
      "start": "2030-01-06T10:00:00+01:00",
      "end": "2030-01-06T12:00:00+01:00",
      "depart": "10:00 CET", "arrive": "12:00 CET",
      "source": "Booking app",
      "coach": "2", "seat": "4A"
    }
  ],
  "mapGeometry": {
    "overview": {"label":"Overview","land":[],"points":{}}
  },
  "mapLegs": []
}
```

Example only. Supported item types rail, flight, car, ferry, bus, transfer, stay, rental. Untimed transfers omit timestamps, mark `inferred:true`. Stays use check-in/out bounds, not guessed arrival. `launch` is optional and must be a confirmed safe navigation scheme/link; `shortTitle` for compact route labels. `checkinOpens` is the official confirmed instant. Use timestamp offsets, not a single timezone for all legs. `tripStart` is shared across the full multi-leg trip so a return beyond the 1-month horizon is kept. Map keys are flexible, `land` are trusted SVG path strings, `points` are city → [x,y] in an 800×530 map, and `mapLegs` are [item id, origin city, target city, curve factor]. Use reliable geodata; no addresses or personally identifying locations in the repository.

## Hosting and artifact options

The canonical data contract above is host- and agent-neutral. For an interactive artifact or widget use a private snapshot in the platform’s supported format, with a separate scheduled job/agent-to-artifact update. No artifact should contain real data unless the owner explicitly authorizes its audience. For a standalone fictional preview use `npm run artifact`.

For a full installable private app, run the bundled Worker behind any compatible authenticated HTTPS gateway and object-storage adapter, plus a scheduler (e.g. cron or your agent’s scheduler). The gateway must inject trusted visitor identity, authenticate service requests, strip spoofable headers, restrict audience, and reject unauthenticated reads/writes. The Worker’s storage binding provides get/put/list/delete for status and subscription records. The scheduler is provider-agnostic: acquire verified calendar/booking data, build private JSON, publish through the host, check exact travel status and dispatch opted-in notifications. Do not send personal data to a provider until the owner approves it.

### Existing Sites adapter (optional example, not required)

One supported deployment pattern is a Worker ESM behind an authenticated, private Sites gateway with explicit viewer access. Other Worker-compatible platforms may be used with an equivalent security boundary. Build output is a single module. On a Sites deployment, place it at `dist/server/index.js` and generate the host-required `.openai/hosting.json` from the existing authorized project configuration (including `r2: "TICKETS"`). Use the host's supported save/publish workflow; do not invent another project ID or use a public host. No GitHub Pages deployment. An operator with permission must provision its own private host; the exported source does not auto-connect to a prior instance.

Any compatible host must consume authenticated service tokens at its boundary and verify a signed-in user's approved audience, reject unauthenticated direct traffic, and strip caller-controlled identity headers. The code relies on that trusted boundary for private reads and the scheduled service-only writes. If porting to another platform, implement an equivalent gateway first and test unauthorized requests; never expose this Worker as-is. The localhost dev server is demo-only and disables writes.

Bindings: `TICKETS` (R2 compatible get/put/list/delete), `PUSH_VAPID_PUBLIC`, `PUSH_VAPID_PRIVATE` (JWK), `PUSH_VAPID_SUBJECT` (https URI or mailto, configured privately). No values in source or logs. Retain keys and storage across deploys, including `live-status/v1/` and subscription/sent markers. Do not rotate them casually. Old ticket import storage endpoints are intentionally omitted from this sanitized code export; no tickets should be embedded.

### Migrating an existing private instance

This repository is a clean source export, not yet a GitHub-triggered live build. To migrate a privately hosted older bundled Worker, independently retrieve its current itinerary, map configuration, and existing hosting manifest within authorized access; extract map route points into the private data when absent. The older implementation had fixed route geometry, person-specific note text, and embedded data. Keep the current real data and app launch mappings intact, converting seat notes into structured `coach`/`seat`/`seats` when necessary. Configure the VAPID subject as an existing valid HTTPS origin, privately. Build against the private input, compare with the existing production HTML/data at the same time and viewport, test routes and access, and then deploy only with the owner's authorization. Do not move the data into GitHub or send it to another agent unless that agent is authorized to access the private host. For routine upkeep of any existing private instance, keep its authorized update mechanism running until migration is verified.

## Live data and push

- GET `/itinerary.json` (private), GET `/live-status` (private). The served HTML contains itinerary plus observations for offline use.
- Scheduled POST `/live-status`: service-only auth at the gateway, `x-travel-desk-live: scheduled`, JSON, no browser Origin or authenticated visitor identity. Fields: exact `id,date,scheduledStart,service,from,to`, `source` (OAG, DB Info, DB OpenBoards, TCDD), `state` (unknown, scheduled, on_time, delayed, cancelled, boarding, departed, landed, diverted). Optional fields: provider `reportedAt`, `estimatedDeparture,actualDeparture,estimatedArrival,actualArrival` (ISO timestamps with offset), `gate,terminal,platform` (short text). Reject mismatches, malformed/oversized data, old snapshots; schedule-only result must not erase operational data. Keep unknown hidden, never infer a gate/platform/delay from another service/day. Data becomes stale after 90 minutes. Browser refreshes visible status every 2 minutes, provider polling is external, not continuous streaming.
- OAG: exact flight number, local departure date and origin/destination. Use actual/estimated fields only; leave null when not published. DB Info official station board can show platform, departure forecast and cancellations when exact service appears; DB OpenBoards developer API requires authorized credentials. TCDD official carrier data only when accessible; schedule-based trackers are not GPS or live evidence. Verify current provider availability and terms.
- Scheduled agent checks roughly half-hourly around travel dates (not indefinitely). Compare previous confirmed observation and only notify separately for useful changes: cancellation/diversion, significant delay (e.g. ≥15 min flight / ≥5 min train), new/changed gate or platform close to departure. Never assert live status for a future unreported leg. No unauthorized provider account creation, scraping circumvention or notification recipient changes.
- Web Push uses PWA opt-in per device; enable/test/disable is explicit. The existing `/push/dispatch` service trigger checks due departure/check-in reminders, deduplicates and prunes expired subscriptions. Call with service authorization, never via an unauthenticated endpoint. Test notification delivery on the actual device; a 200 or zero subscribed devices is not proof of delivery. Native iOS Live Activities are not offered by this web app.
- Offline: service worker caches only successful private HTML snapshot, network-first fallback (~3.5 s), clears on authorization denial/redirect; requires a successful online visit. It is a local cache, not live data while disconnected. Never cache ticket documents. Clear app/site storage on a shared or lost device; revocation cannot remotely erase an already offline cache.

## Test checklist

Run `npm run check` using demo only. For deployment smoke tests verify unauthorized accesses are blocked, current audience intact, actual itinerary/rendered dates correct, no real data in GitHub, current version matches approved source, and state/resources retained. Test 320–430px portrait, landscape and desktop; countdown, calendar preview, scroll strip, sharing and offline reload; test real device launch and Web Push explicitly when available.
