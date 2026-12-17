# Releasing Reefkeeper

[Deploy Reefkeeper](https://github.com/joshmkennedy/reefkeeper/actions/workflows/deploy.yml) publishes the `reefkeeper` Worker and Vite assets together on pushes to `main`. Other branches and tags do not trigger deployment. There is one live site. Production collects [software error counts](errors.md) only. Campaign uploads are off. Keep them off until a separate staging environment exists.

The job installs locked dependencies on Node 24, runs tests, builds the game and checks the package with Wrangler. It checks the current tip of `main` before publishing so a superseded build or an old rerun skips release. Only the publish step receives Cloudflare credentials and the real D1 ID. There are no CI history reads, schema writes or data artifacts.

## Check locally

```sh
npm ci
npm test
npm run deploy:check
npx wrangler d1 migrations apply HISTORY --local
npm run preview:static
```

Open http://127.0.0.1:8787/ in a WebGL 2 browser on an unused profile. Use synthetic campaigns only. Check the title, opt-out with reload, Reef Map, planting, a wave, then resume on the same origin. Saves and Lineage stay separate across ports and domains. Stop the server before rebuilding or starting another instance on the same local D1 state.

- Inspect local rows with `npm run playtests:d1 -- --local` and `npm run playtests:d1 -- --local --run=RUN_ID`. No live credentials are needed. Wrangler uses ignored worktree state under `.wrangler/`. Avoid `--remote` for all local checks.
- Restart with `npm run preview:static -- --var PLAYTEST_TELEMETRY_ENABLED:false`. Confirm that the game still launches, sharing controls disappear, no gameplay requests leave the page and row counts stay unchanged. A stale POST must return 410. The focused tests in `node --test tests/remotePlay.test.ts` also cover retries, validation, old rules, disabled storage and expiry.
- The [Wrangler config](../wrangler.jsonc) uses a zero UUID for local development and dry runs. [Release configuration](../tools/release-config.mjs) generates ignored `wrangler.release.json` and verifies the HTML build ID. A dry run overwrites that file with local settings. Never publish the placeholder. Only `dist/` is a static asset directory. [Asset headers](../public/_headers) keep fingerprinted files cacheable. The Worker handles the entry document and campaign API. Vite history, reports, migrations and developer tools stay outside the assets.

## Provisioning and migrations

Provision once in the existing site's account, using an authorized operator with D1 write access. Keep provisioning separate from the GitHub publish token. Check for an existing database first and confirm the Worker [rate-limit namespace](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) `41721` is unused in that account. Choose another unused integer if needed.

1. From a private terminal with locked dependencies, run `npx wrangler d1 create reefkeeper-playtests --update-config=false` if needed. Save the returned UUID privately as `PLAYTEST_DATABASE_ID`. Do not edit the tracked placeholder.
2. With that variable exported, run the following against the verified database. Review each pending [migration](../migrations/) before applying it. Use the same process for future backward-compatible migrations before merging dependent code. Generate the release config again after a dry run.

   ```sh
   npm run build
   node tools/release-config.mjs
   npx wrangler d1 migrations list HISTORY --remote --config wrangler.release.json
   npx wrangler d1 migrations apply HISTORY --remote --config wrangler.release.json
   npx wrangler d1 migrations list HISTORY --remote --config wrangler.release.json
   ```

3. In [Actions secrets](https://github.com/joshmkennedy/reefkeeper/settings/secrets/actions), add `PLAYTEST_DATABASE_ID`. Keep the existing `CLOUDFLARE_ACCOUNT_ID` and account-scoped `CLOUDFLARE_API_TOKEN` for Workers Scripts edit. Verify binding and trigger permissions during the first authorized publish. No database admin or analysis token belongs in Actions. Keep all values out of Vite, source and artifacts. A missing or placeholder ID fails the publish step before deployment.
4. Follow [private analysis](remote-playtests.md) to configure the separate developer read token locally. Run a check-only workflow on the integrated revision when needed. After publication, verify the live build, Worker bindings, hourly trigger, static assets and private read access. Use `/?check` and a disposable profile for a gameplay smoke test without recording. Check receipt of an authorized playtest separately.

[Cloudflare configuration](https://developers.cloudflare.com/workers/wrangler/configuration/) and [D1 commands](https://developers.cloudflare.com/workers/wrangler/commands/d1/) describe the bindings and provisioning commands.

## Change recording or retry a release

Use the GitHub Actions **variable** `PLAYTEST_TELEMETRY_ENABLED`. The production workflow defaults to off even if this variable is removed. Local Wrangler defaults to on for isolated testing. Use `true` or `false`. Unrecognized nonempty values fail closed. The Worker owns the setting, and the browser follows its marker and fresh status checks. There is no independent client build flag.

Changes take effect on deployment. Open **Actions → Deploy Reefkeeper → Run workflow** on `main`. Leave **Publish the tested build to Cloudflare** unchecked for tests and a dry run. Check it to deploy the current commit with the updated setting. Verify **Publish to Cloudflare** succeeded and check the URL in its log. With recording off, confirm there is no sharing control on a new campaign page and `GET /api/playtests/status` returns 410. Turning it back on requires another deployment and a fresh page. Existing rows remain private and expiry continues.

## Roll back or move recording later

- To stop collection, set the variable to `false` and republish. If gameplay breaks, check save compatibility, roll back to a working deployment in Cloudflare if available, then revert the change on `main`. A rollback restores that version's settings too. Verify the switch again. A pre-collector rollback can also stop the cleanup trigger. Arrange manual expiry or remove the dedicated database after the agreed retention period.
- To undo provisioning before release, remove the new secret and delete only the verified, unused database. After release, retire the binding and cron through a code change before removing the dedicated database and revoking its credentials. Deleting the database destroys history. No campaign saves depend on it.
- Keep production explicitly **off** for campaign sharing and verify the two independent switches after each release. Give staging a different origin, Worker, D1 database, rate-limit namespace and environment-scoped configuration. Apply migrations there and enable recording **only on staging**. Verify isolation with synthetic sessions and separate read targets. Do not copy live data. If cutover fails, disable staging and keep production off unless explicitly authorized to restore it. The current workflow creates no staging site and retains the main-only release policy.
