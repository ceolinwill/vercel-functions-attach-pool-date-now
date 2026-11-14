# attachDatabasePool reads Date.now() on every pg checkout (@vercel/functions 3.11.3)

`@vercel/functions` 3.11.3 wraps a `pg` pool's `connect` in `attachDatabasePool`. The wrapper calls `captureRequest()` on every checkout, and that computes `getDeadline()?.getTime() ?? Date.now() + fallbackDuration`. With Next.js Cache Components, a database read during a prerender then fails with "Next.js encountered the unstable value `Date.now()` while prerendering", although the app never reads the clock. 3.11.2 doesn't wrap `connect` and builds fine.

## Reproduction

```sh
npm install
npm run build        # @vercel/functions 3.11.3: fails
npm run build:3.11.2 # same app on 3.11.2: builds
```

No database is needed: `Date.now()` runs before the connection is attempted (the pool points at a closed port).

Output with 3.11.3:

```
Error: Route "/": Next.js encountered the unstable value `Date.now()` while prerendering.
...
Learn more: https://nextjs.org/docs/messages/blocking-prerender-current-time
    at h (app/page.js:5:29)
> 5 |   const client = await pool.connect().catch(() => null);
Error occurred prerendering page "/".
```

Output with 3.11.2:

```
Route (app)
┌ ◐ /
└ ○ /_not-found
```

## Expected

Checking out a pooled connection doesn't read the clock, as in 3.11.2, or reads it only where it's needed (on Vercel, in the release path that schedules `waitUntil`).

## Actual

`db-connections/index.js` in 3.11.3: `trackPgRequests` replaces `pgPool.connect` with `connectWithContext`, which calls `captureRequest()` first. `captureRequest()` evaluates `Date.now() + fallbackDuration` whenever there's no request deadline, which is always the case outside Vercel and during a prerender. It runs before the `VERCEL_URL`/`VERCEL_REGION` check in `waitUntilIdleTimeout`, so it also runs in local builds, `next start` and CI.

In a larger app, `next start` logged the same error at request time for every route whose prerender reads the database (138 times in one end-to-end test run).

## Environment

- @vercel/functions 3.11.3 (3.11.2 works)
- next 16.4.6 with `cacheComponents: true`, react 19.3.1, pg 8.23.1
- Node.js 26.13.0, macOS
