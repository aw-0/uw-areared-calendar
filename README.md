# UW AreaRED Card Calendar

A tiny Nitro service that publishes one subscribable calendar containing the UW–Madison home regular-season events covered by the AreaRED Card Sports Pass.

It merges the official UW Athletics feeds for:

- Softball
- Women's basketball
- Women's hockey
- Volleyball
- Wrestling

Away, neutral-site, exhibition, and recognizable postseason events are excluded. The feed automatically begins a new academic year each July 1, so stale schedules from the prior season do not appear while UW is still publishing new schedules.

## Calendar URLs

After deployment, subscribe to one of these URLs:

```text
https://YOUR-DOMAIN.vercel.app/calendar.ics
https://YOUR-DOMAIN.vercel.app/calendar.ics?reminders=1
```

The second version adds an all-day reminder on the Monday before every game with a link to claim the ticket. Ticket availability is not guaranteed.

Do not download and import the file if you want updates. Add the URL using your calendar application's **Subscribe from URL** feature.

## Local development

Requirements: Node.js 20+ and Bun.

```sh
bun install
bun run dev
```

The service runs at `http://localhost:3000`. Useful routes:

- `/` — feed information
- `/calendar.ics` — AreaRED events
- `/calendar.ics?reminders=1` — events plus claim reminders
- `/health` — health check

Run checks with:

```sh
bun test
bun run typecheck
```

Smoke-test a running local server or deployed URL with:

```sh
bun run test:smoke
bun run test:smoke https://YOUR-DOMAIN.vercel.app
```

## Deploy to Vercel

Vercel detects Nitro automatically and selects its Nitro deployment preset; no custom adapter is needed.

```sh
vercel
vercel --prod
```

Alternatively, push this directory to GitHub/GitLab/Bitbucket and import the repository in Vercel.

## Filtering notes

UW's individual sport feeds do not expose an AreaRED eligibility flag. This service applies the published pass rules by requiring:

1. A `vs` event at a Madison or known UW home venue.
2. An event in the current academic year (July 1 onward).
3. No exhibition, scrimmage, alumni, conference-tournament, or NCAA-tournament marker.

The implementation deliberately returns an error if any UW source feed is unavailable, rather than silently publishing an incomplete calendar. Vercel caches successful responses for two hours and may serve a stale successful response for up to one day during a temporary upstream outage.
