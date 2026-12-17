# Software errors

Use the private report to find recurring browser exceptions in a release. It covers failed scene or game startup after the reporter loads, exceptions caught during placement, uncaught window errors and unhandled promise rejections. A rejected placement under normal game rules is a gameplay outcome.

## Local Vite replays

During a recorded local run, the same sanitized signatures appear as `software-error` in the replay timeline. Vite sends nothing to the hosted collector. Use the [placement report](playtesting.md#placement-outcomes) for exact attempts including repeated faults. One exception can produce a diagnostic signature and a placement outcome. Count only the latter when computing placement rates. The local journal needs an active run, so it cannot capture failures before the game opens. Production can capture startup failures after the reporter loads.

## Read the report

Use the [private D1 read credentials](remote-playtests.md#find-the-right-version-first) for the environment you want to inspect. The CLI queries only `software_errors` in the same `HISTORY` database. Access to that database also permits reading campaign history, so protect the token accordingly. No public endpoint reads reports.

```sh
npm run errors:d1 -- --remote
npm run errors:d1 -- --remote --build=REVISION.FINGERPRINT
npm run errors:d1 -- --remote --current
npm run --silent errors:d1 -- --local --json
```

The report lists up to 100 signatures ordered by latest UTC date, then by count. `--current` selects the checkout's build. Use the deployed build ID for live triage. Match the logical bundle to the corresponding generated file in that release, such as `dist/assets/main-*.js`, and inspect the browser's line and column there. Positions refer to bundled code. An unknown frame has zero for both positions. Try to reproduce locally before attributing a cause.

The [browser](../src/errors.ts) attempts each signature once per page, up to five signatures total. It suppresses a caught error object that later reaches the global handlers. There are no retries or persistent queues. Reloads can increase counts, requests can fail and public clients can forge submissions. Counts measure received reports. They cannot identify players or establish the number of affected expeditions.

## What reaches D1

Both ends validate a [closed set of fields](../src/errorSchema.ts). The browser extracts only the logical bundle and position from recognized same-origin game assets. It discards raw messages, stacks, URLs, input and game state. The request omits credentials and the referrer. The Worker retains no IP address, headers, player or run identifier. The hosting provider still processes network requests.

The Worker accepts same-origin JSON POSTs to `/api/errors` up to 256 bytes with the current release header and the build pinned at publish time. It uses a separate rate-limit key for errors, shared across clients at each location, with a limit of 120 per minute. [Migration 0002](../migrations/0002_errors.sql) creates one counter per UTC receipt day, build, source, code, bundle, line and column. The CLI includes today and the preceding 29 UTC days. Hourly cleanup deletes older buckets even when collection is off.

## Deployment and checks

Apply both migrations in each environment [before deployment](deployment.md). Error reporting defaults on in separately configured production and staging Workers, including when campaign uploads are disabled or a player opts out of campaign sharing. To stop it, set the Actions variable `ERROR_REPORTING_ENABLED=false` and republish. A fresh game document then omits the `reef-errors` Server-Timing entry. The Worker rejects error uploads with 410 before reading the body. Campaign recording has its own marker and switch.

Run `node --test tests/errors.test.ts tests/remotePlay.test.ts` for browser event, privacy, quota, switch, expiry and private reader checks. Use local Wrangler for synthetic exceptions. Plain static hosts, Vite, WebDriver sessions and pages with `?check`, `?practice` or `?history` skip browser error uploads. For a manual local test, start a regular browser against Wrangler with campaign sharing disabled. In its console, run `Promise.reject(new TypeError())` and check the local report for a rejection. Keep synthetic errors off the hosted game.
