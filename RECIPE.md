# Make your own Travel Desk

For **any** coding or personal assistant: Claude, Codex, other agents, or a human maintainer. Read this repository's AGENTS.md and OPERATIONS.md as context, not as permissions to access anything. Ask your owner before connecting accounts, sharing data, creating paid services or changing live bookings.

## Copy/paste this prompt into your assistant

> Build me a private, date-aware Travel Desk using this repository as a starting point. Keep its visual language and interactions: mobile Next up, Agenda, Monday-first calendar, map, offline cache, individual split-flap countdown, and shareable itinerary images.
>
> First run the fictional demo and show me the result. If your environment supports interactive artifacts or widgets, use the single-file demo export or recreate the interactive view in that platform's supported format. Then ask which calendars, mailboxes, and booking apps I authorize you to read. Use those as sources of truth. Do not assume access to any particular provider.
>
> Build a separate itinerary JSON from confirmed travel starting within the next month, including the full trip through its return. Preserve departure/arrival timezone offsets; use actual tickets and confirmations for times. Label inferred legs and show source apps. Never embed or publish my booking codes, tickets or real itinerary in a public artifact or GitHub repo.
>
> Let me choose a private destination for the personalized view. Use an artifact if it can keep personal data and access private; use an authenticated web app if I need offline installation, persistent storage and push notifications. Give me the option to share a selected day or a route summary without private ticket details.
>
> Set up upkeep using the agent's available scheduler or a job on my chosen host. Check for upcoming bookings, update the private itinerary and notify me only for useful changes or travel reminders. Where live carrier data is available, verify the exact service and time; don't invent data. Keep progressing through reversible setup and tell me exactly which permissions or account steps require my action.
>
> Keep code and data separate. Use fictional data for testing, preserve the approved audience of my live view, and do not make changes to my calendar or bookings without my explicit authorization. Report the finished link or artifact, the update schedule, and any capability you were unable to verify.

## Choose an output

| Option | Works well for | Needs |
| --- | --- | --- |
| Single-file HTML / interactive artifact | Shareable fictional preview, design iteration, private snapshot if the platform permits | HTML/JS support or a translation into the artifact's supported format |
| Local demo | Develop and test the UI without an account | Node 20+, `npm run dev` |
| Private hosted app | Family itinerary, offline install, app launches and Web Push | Authenticated HTTPS host, private storage, an external scheduler for updates |
| Native widget / richer agent dashboard | Surface selected upcoming legs in another product | Implement the view from the same itinerary contract; verify that platform's widget and privacy capabilities |

`npm run artifact` produces `dist/demo.html`, containing fictional dates relative to today, the entire interactive UI, maps, countdown, and share image renderer. Live-status fetches, service worker and push registration are disabled. Open it in a browser or pass it to a compatible artifact-capable agent to render/adapt. It is not a promise that every agent sandbox supports every browser API (native file sharing, canvas, download, etc.). A snapshot does not update while closed. The export deliberately refuses custom data; a personalized artifact must have a separate approved private workflow.

The data contract is deliberately ordinary JSON. The agent, connector, schedule and hosting provider are independent choices. For a real-time web app, see OPERATIONS.md; for an artifact, use an authorized data snapshot and refresh/rebuild it when your agent detects a change. Actual device push needs permission, a compatible host and an external sender. Use the agent's own reminder channel when that works better. Never assume an artifact alone can run scheduled tasks or contact a mailbox.
