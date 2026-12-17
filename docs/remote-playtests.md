# Private campaign history

Production keeps [error counts](errors.md) only. These instructions apply to environments where campaign sharing is enabled. The [local Vite journal](playtesting.md) remains the richer source for replay. Neither system reads the other's records. The Worker exposes no history reader. The commands below print private data to your terminal. Keep transcripts, exports, tokens and identifiers out of issues, chat, CI and the repository.

## Find the right version first

Use a private shell on Node 24 with locked dependencies installed. For the live database, supply `CLOUDFLARE_ACCOUNT_ID`, `PLAYTEST_DATABASE_ID` and `PLAYTEST_READ_TOKEN` from private credential storage. Use an account-scoped token with **D1 Read** for [Cloudflare's D1 query API](https://developers.cloudflare.com/api/d1/methods/query/). That permission can cover other databases in the account. Keep it with the authorized developer. The CLI sends it only to the Cloudflare API. It needs no browser session, public report URL or publish token. Use `--local` instead of `--remote` for the isolated Wrangler database, without credentials.

```sh
npm run playtests:d1 -- --remote
npm run playtests:d1 -- --remote --current
npm run playtests:d1 -- --remote --build=REVISION.FINGERPRINT --combat=21
npm run playtests:d1 -- --remote --run=RUN_ID
npm run playtests:d1 -- --remote --run=RUN_ID --current
npm run --silent playtests:d1 -- --remote --run=RUN_ID --json
```

1. List the 20 most recently active matching expeditions. Copy the full random run ID. The seed may repeat. Last activity is server receipt time in UTC. The last event can be a start, an observation, an action or a result.
2. Compare **both** the page build and combat version. The build combines the short Git revision and a digest of JS, TS and CSS under `src/`. GitHub's publish config pins the accepted build to the tested HTML. Old saves can run older rules on that page. Every batch carries both values.
3. `--current` means the exact build and current combat rules of **your checkout**. It does not look up what is live. On a feature branch or after a docs commit, use the deployed ID from the release or the game's Feedback preview and an explicit combat filter. Supplying only the build includes older saves.
4. A filter finds matching runs. The index always shows **all retained versions and the latest activity of each matching run**, including a `mixed` warning. Open the unfiltered run to see where it changed versions. The detail tables separate each build and combat combination. Filters narrow the detail events themselves. JSON includes both the version index and ordered events. Treat an expedition spanning versions or starting with a resume as partial evidence, even when the visible ending matches today's build.

## Read a run

The report reuses [reef accounting](../tools/reefReport.ts), [wave and offer analysis](../src/playtestReport.ts) and [combat totals](../src/combatStats.ts). Inspect JSON for board state, targeting, wallets, Catalysts, reserves, encounter IDs, offers and costs, purchases, blessings, placements, upgrades, sales, destroyed plants, leaks by route, mutation observations and each settled wave's individual counters. Simulation seconds are relative to the wave. Receipt order can differ from action order across pages or tabs.

- An offer means the panel was shown. A recruited species can remain unplanted. The recorder keeps the first observed firing by species and activation by mutation per wave segment. Use the settled plant counters for totals. No hit stream or pair-contact counts are available remotely.
- A started wave with no observed end is unfinished in that selection. Only explicit seed loss or stranding counts as defeat. A restart, browser close, disabled uploads, missing batch or build change can also explain a gap. Reef reclamation and expedition victory are separate. The outcome of an unfinished run can change on resume.
- A mid-wave resume records the current state and subsequent events. Its end omits the combined turret counters because the earlier part could belong to another build or precede sharing. A resumed board can include previously acquired plants and abilities. Earlier events are never reconstructed.
- Treat records as observations from an untrusted public client. A caller can forge plausible play. Do not use these results for rewards, identity, unique player counts, precise timing or proof of causation.

## What leaves the browser

The title and Settings show a checked sharing control on an enabled campaign page. Uncheck it before launching or continuing to opt out for this browser origin. The preference persists locally. It stops the recorder and cancels queued work across open tabs. It cannot recall requests already received. Re-enabling starts on the next campaign entry. No account, player name, address, browser fingerprint, free text, raw controls, full save, local replay, swimmer frames or voluntary Feedback draft is part of the protocol. Board coordinates are game positions. [Placement outcomes](playtesting.md#placement-outcomes) distinguish clicks and drags. A failed attempt contains only its species, method, capture recovery flag and an allowlisted reason alongside the normal event context. The game uses its random per-expedition ID across saves, never a cross-run player ID.

Plain static hosts, local Vite, practice and `?check` pages do not upload remote history. Browsers without the navigation timing marker, a secure UUID generator or readable preference storage skip it too. Local checks use a separate D1 database and browser origin. Keep automated sessions off the live URL.

The Worker advertises its release on the game document. Before **each** upload or retry the browser checks the same-origin status endpoint with that release and no gameplay body. A disabled or replaced Worker retires the queue and rejects stale POSTs independently, before reading the body. A switch can race a request already in flight. Refresh after redeploying to start a new recording segment. The game never waits for acknowledgement. Only the active page can retry, with bounded backoff, a 32-batch memory limit and no durable outbox. An abrupt exit can lose the tail. Three-dimensional replay, exact input timing and manual flags remain local.

[The shared schema](../src/remoteSchema.ts) checks nested keys, catalogs, numeric ranges, sizes and version IDs before transmission and again on receipt. The Worker accepts fixed-size JSON up to 32 KiB and 128 events, requires the same origin and release header, and uses a shared [rate limit](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) of 120 uploads per minute per location. It uses no address as a key. This is approximate abuse control. A burst can affect other players. Unique delivery IDs suppress retries. The application stores no request headers or IPs, enables no Worker observability logs and logs no bodies. Cloudflare still handles network requests and platform-level processing. Do not enable body logging or copy the database into build outputs.

## Retention and deletion

Reports exclude batches older than 30 days by **server receipt**. An hourly Worker trigger removes expired rows, including while recording is disabled. Check scheduled invocation status and D1 usage after rollout. Verify cleanup with a count of expired rows if triggers fail. A long run can lose its earliest batches. Database recovery copies are subject to [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) separately.

For early deletion, an authorized operator can use the private D1 console on the verified database. Use the exact four-part numeric run ID from a private report. Check the row count, then delete the matching batches and repeat the count. Use a fresh ID in place of the placeholder. Do not paste player records into logs or command histories. Stop sharing first to avoid new activity for that run. Without a run ID there is no player lookup.

```sql
SELECT count(*) FROM playtest_batches WHERE run = 'RUN_ID';
DELETE FROM playtest_batches WHERE run = 'RUN_ID';
```

See [deployment](deployment.md) for provisioning, the environment switch, rollback and future staging.
