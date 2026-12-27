# Travel Desk — agent handover

## Purpose and non-negotiables

Travel Desk is a private shared itinerary for the owner and specifically approved viewers. It answers **what's next, when, where, how to find the booking**. It is not live GPS, a ticket wallet, or a public travel blog.

- GitHub is **code only**. Never commit, paste in an issue/PR, upload to CI, or log personal calendar events, real itinerary JSON, booking numbers, tickets, passenger/seat data, personal emails, exact travel dates, private origin or project identifiers, access tokens, Web Push subscriptions or secrets. Do not copy the live application's Git history. The demo is fictional and safe to commit.
- Each owner's live instance is separate. Use whatever authorized calendar/mail/data connectors and scheduler your environment supports. Read production data/access/version only through the owner's approved access; do not use the demo to replace production data. Preserve the current approved audience. No publishing personal data to a public site or public repository.
- Keep the app dependency-free and small. Shared card layouts/vehicle glyphs; changes should be local and consistent rather than a collection of similar one-off designs.
- Preserve offline behavior, installable app icon, native sharing, correct date/time zones, accessibility, and current mobile navigation. A real device is the final authority for iOS app-link and push delivery.

## Work

**Implementation fidelity is mandatory.** This repository is the application, not a brief. Run or export its actual `index.html` renderer. Personalization is a data-only operation unless the owner explicitly requests a UI change. Do not generate lookalike screens, rewrite HTML/CSS/JS or replace the card, icon, countdown, map, or PNG-sharing implementation. A native widget is a distinct optional companion. If the complete renderer cannot execute on the requested platform, report the limitation and offer an unchanged local HTML or approved private host; do not silently substitute another UI.


1. Read RECIPE, README and OPERATIONS; run `npm run check`, then `npm run dev` for the fictional scenario.
2. Check the entry point the owner uses: narrow phone, landscape and desktop. Next up, Agenda, Monday-start Calendar, Map; date previews should not show a real-time countdown. Check day/range/all share and overview/full modes, a rendered PNG and native share or download fallback; no private details in exported images.
3. Prefer data changes to UI/code changes for itinerary updates. Use itinerary.schema.json as the authoritative contract and validate input before building. Keep travel sources accurate. If a requested feature needs another provider, verify the provider actually supports it first.
4. Validate all source changes and inspect the diff for data leakage. Default builds/tests must use fictional data only. Do not commit dist, .openai, local fixtures, secrets, generated attachments, or private logs.
5. Push source commits to the code repo. Production publication is separate: choose an approved private artifact/view or an authenticated host with storage, and preserve its real data and resources. Use the exact artifact export or the existing authenticated host; never adapt or recreate the renderer without an explicit UI request. Verify deployment and audience; do not claim completion on an unverified push.

## UI rules

- Remaining events only; keep a full trip when it starts within the rolling one-month horizon, through its final return. Empty state when no upcoming trips.
- Next up: current/planned location, horizontally scrolling full-width route with matching right-facing transport glyphs and stays; large four-pair countdown `DD : HH : MM : SS` with stationary colons, light grey flaps, monospaced labels; actual seconds from the device clock, only changed digits animate. Known departure times only; no fake countdown to untimed transfers.
- Unified compact centred cards: type/date/number pills, monospaced times; real service number and coach/seat if useful, not booking class, family-area or calendar name. No duplicate dates and no “not recorded” filler; uncertainty gets an INFERRED chip. Clickable cards only for confirmed app links, with a narrow solid green chevron rail and symmetric content centring. Never assume an app deep link works without testing.
- Share is an unbranded iOS-widget-like image, with selected day/all upcoming/contiguous event range and overview/full mode. Use only public-safe route information, dates, local times and public service numbers. Do not include booking codes, names, seat numbers, ticket documents, personal notes or operational status that was not intentionally selected. Individual mode glyphs face right, equal visual weight, no enclosing squircles; consistent spacing.
- Map uses geographic data, not decorative invented routes. Keep land shapes, route points and curves in the itinerary config; show unavailable if no usable geographical data.

## Calendar/email upkeep (agent-neutral workflow, not a browser integration)

- On an authorized regular check, inspect only the relevant calendar and booking messages for travel starting within the next calendar month, plus full itinerary through the end of each included trip. Corroborate bookings against carrier/hotel confirmations; preserve explicit time zones ISO offsets, no guessing.
- Use confirmed travel app as source if the owner confirms the booking is available there (carrier, rail, rental); otherwise name the original mail/message or app. Never embed ticket PDFs/QR codes. Ask once per new booking if adding it to its carrier app is useful. Do not forward mail, perform check-in, make purchases or contact other parties without separate authorization.
- For missing route/transfers, mark inferred and leave time/mode unknown. If calendar disagrees with ticket, flag specific discrepancy privately; do not silently edit calendar.
- Update live data in its private workspace, not GitHub. Re-read existing data before writing; preserve unaffected items, map points, status storage and notification dedupe. Unchanged checks should be silent.
- Around actual travel dates, check operational status where a trustworthy source exists (see OPERATIONS). No routine “nothing changed” notifications. Alert only useful new operational changes, check-in opening or upcoming departure; deduplicate. Stop finite trip-specific checks after the final leg and retain only the regular rolling-month upkeep if requested. If provider is unavailable, say so rather than inventing.

## Verification and reporting

`npm run check` must pass. Verify mobile visible result and the actual published version on the private host. For hosting work confirm access mode and exact audience before/after. Report what changed and what was not verified. Local demo, synthetic status and production are distinct; do not present test fixtures as real observations. Keep reports concise.
