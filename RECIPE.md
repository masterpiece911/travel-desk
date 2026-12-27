# Make your own Travel Desk

For any coding or personal assistant. This is an existing application, **not a design brief**. Use the actual code at [masterpiece911/travel-desk](https://github.com/masterpiece911/travel-desk). Read [AGENTS.md](AGENTS.md) and [OPERATIONS.md](OPERATIONS.md) as project instructions, not as permission to access accounts.

## Copy/paste this prompt into your assistant

> Install the existing Travel Desk application from https://github.com/masterpiece911/travel-desk for me. Do not rebuild, redesign, approximate, translate into another UI framework, or generate lookalike components. Fetch the repository and read AGENTS.md, OPERATIONS.md and itinerary.schema.json. Treat index.html as the canonical renderer: its CSS, shared card functions, transport glyphs, countdown, map, share modal and PNG renderer must remain intact.
>
> First show me the **unaltered, working fictional demo**: clone the repository and run npm run check, then npm run dev or npm run artifact. With no terminal, download the complete ready-to-run HTML from https://raw.githubusercontent.com/masterpiece911/travel-desk/main/portable-demo.html and open/import that very file unchanged. Use an artifact only if it can actually execute the original HTML/JavaScript, including canvas and downloads. Do not substitute a recreated widget or React mockup. If you cannot retrieve, execute or deliver the actual file, stop and tell me which capability is missing rather than inventing a new app.
>
> Verify parity on a phone-width viewport: Next up, Agenda, Monday-first Calendar, geographic Map; shared centered cards, monospaced dates and times and individual split-flap digits. Open the original Share modal and exercise Selected day, All upcoming and an event Range, with both Overview and Full itinerary. Verify a generated PNG and native share or the existing download fallback. Do not silently omit any feature; report unsupported browser APIs specifically.
>
> Once I approve the real demo, ask which calendars, mailboxes and booking apps I authorize you to read. Build private itinerary JSON according to itinerary.schema.json and validate it. Use confirmed booking dates, explicit time-zone offsets, full trips whose first leg is within the rolling month, and inferred chips for unconfirmed transfers. Preserve the original renderer; personalize **data only**. For an HTML snapshot, run node artifact.mjs --data /private/itinerary.json. With no terminal, change only the delimited data expression in a private copy of portable-demo.html to validated JSON plus artifact:true, escaping every '<' as \\u003c. Do not rewrite the rest of the file. If I need a durable offline-installable app, persistent updates or Web Push, use the existing app/Worker behind an approved authenticated HTTPS host and follow OPERATIONS.md.
>
> Keep all real data private. Never commit or publicly host personal itinerary JSON, tickets, booking codes, or the generated private HTML. Share only deliberately selected PNGs without private ticket details. Ask me before connecting accounts, choosing another data recipient, changing access, scheduling, making paid commitments, or modifying bookings.
>
> Set up authorized upkeep using your scheduler or chosen host, not a rewrite of the UI. Check for new upcoming bookings and verified changes; alert only when useful. Record the finished link/file, how to update the data, and anything you could not verify. A native Home Screen widget may be a separate optional companion, never a replacement for the full desk.

## Choose a faithful output

| Option | Run the original application |
| --- | --- |
| Browser, single HTML, compatible artifact | [Download portable-demo.html](https://raw.githubusercontent.com/masterpiece911/travel-desk/main/portable-demo.html), or build with `npm run artifact`. Open the HTML, not a rewritten approximation. |
| Local development | Node 20+, `npm run dev` |
| Private installable app | `node build.mjs --data /private/itinerary.json`; use an authenticated host, storage adapter and scheduler as described in OPERATIONS.md. |
| Optional native widget | A separate compact view of the same itinerary data; not the full Travel Desk or a replacement for its sharing UI. |

The standalone export contains the **same renderer** as index.html. Its fictional dates are computed each time you open it. Browser-only differences: backend polling, service worker, and push registration are disabled; a PNG download is offered when native file sharing is unavailable. No data connectors are built into HTML. A private snapshot needs a separate trusted update workflow and will not refresh while closed.

For a private snapshot, `node artifact.mjs --data /private/itinerary.json` validates the data and writes `dist/private.html` (ignored in Git). If there is no terminal but the complete file is accessible, replace only the expression between `/* TRAVEL_DESK_DATA_BEGIN */` and `/* TRAVEL_DESK_DATA_END */` in a **private copy**. Use validated JSON with the runtime flag `artifact:true` and escape every literal `<` as `\\u003c`. Leave the demo flag absent unless the data is fictional. Do not publish that copy. If the platform cannot render the full file or guarantee privacy, deliver a local file or use the approved private host instead.

### Optional Claude/iOS widget

After the full Travel Desk is running, a native companion can show the next route, local departure time and zone, service number and source app using the same private itinerary schema. Show a no-trips state when empty. Use the departure time rather than promising a seconds countdown in a widget: iOS controls its refresh. [Claude's native widgets](https://support.claude.com/en/articles/18999074-make-your-own-home-screen-widgets-with-claude-for-ios) are personal to their creator; friends can make their own using this recipe, not a link to yours. Verify plan/device support; a native widget is not an import of the full HTML app.
