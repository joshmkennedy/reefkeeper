# Releasing Reefkeeper

[Deploy Reefkeeper](https://github.com/joshmkennedy/reefkeeper/actions/workflows/deploy.yml) publishes the game to the Cloudflare Worker named `reefkeeper` on pushes to `main`. Other branches and tags do not trigger deployment. There is one live site.

The job installs locked dependencies on Node 24, runs the tests, builds the game and checks the static package with Wrangler. It checks the current tip of `main` before publishing so a superseded build or an old rerun skips release. Only the publish step receives Cloudflare credentials.

## Check locally

```sh
npm ci
npm test
npm run deploy:check
npm run preview:static
```

Open http://reefkeeper.localhost:8787/ in a WebGL 2 browser. Check the title, Reef Map, first reef and a resumed save. Use that same address to resume. Saves and Lineage belong to a browser origin and stay separate across ports and domains.

Wrangler serves only `dist/` using [wrangler.jsonc](../wrangler.jsonc). [Asset headers](../public/_headers) keep the entry page fresh and cache fingerprinted files. The Vite playtest collector and internal documents stay local. A public URL remains accessible to anyone who has it, even with indexing disabled.

## Configure GitHub once

Follow [Cloudflare’s GitHub Actions instructions](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/) and store these two values in [Actions secrets](https://github.com/joshmkennedy/reefkeeper/settings/secrets/actions).

- `CLOUDFLARE_ACCOUNT_ID` identifies the personal account that owns Reefkeeper.
- `CLOUDFLARE_API_TOKEN` needs Workers Scripts edit access scoped to that account. Keep the token in GitHub secrets, out of source, chat and Vite variables.

## Check or retry a release

Open **Actions → Deploy Reefkeeper → Run workflow** and select `main`. Leave **Publish the tested build to Cloudflare** unchecked for a test and dry run. Check it to redeploy the current commit, for example after fixing a missing secret.

Verify that **Publish to Cloudflare** succeeded and check the URL in its log. Smoke test a new expedition, the map, combat and resume on that URL.

If the release breaks play, check save compatibility and roll back to a working deployment in the Cloudflare dashboard if available. Revert the faulty change on `main` before releasing anything else. The revert itself triggers a new deployment.
