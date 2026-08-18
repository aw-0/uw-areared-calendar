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

Subscribe to one of these production URLs:

```text
https://areared.andreww.co/calendar.ics
https://areared.andreww.co/calendar.ics?reminders=1
```

The second version adds one all-day reminder per Monday with a link to claim tickets. When several games share a claim Monday, they are listed together in that single reminder. Ticket availability is not guaranteed.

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
bun run test:smoke https://areared.andreww.co
```

## Deploy to Cloudflare Workers

Log in to Cloudflare once, then deploy the Worker:

```sh
bunx wrangler login
bun run deploy
```

The production calendar is served from `areared.andreww.co`. A deployment also prints its underlying `workers.dev` URL.

To run the production Worker locally before deploying:

```sh
bun run preview
```

For Cloudflare Workers Builds, connect the repository and use `bun run deploy` as the deploy command.

## Filtering notes

UW's individual sport feeds do not expose an AreaRED eligibility flag. This service applies the published pass rules by requiring:

1. A `vs` event at a Madison or known UW home venue.
2. An event in the current academic year (July 1 onward).
3. No exhibition, scrimmage, alumni, conference-tournament, or NCAA-tournament marker.

The implementation deliberately returns an error if any UW source feed is unavailable, rather than silently publishing an incomplete calendar. Cloudflare Workers caching is enabled; successful calendar responses are cached for two hours and may be served stale for up to one day during a temporary upstream outage.
