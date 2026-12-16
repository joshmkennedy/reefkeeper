# Releasing Reefkeeper

[Deploy Reefkeeper](https://github.com/joshmkennedy/reefkeeper/actions/workflows/deploy.yml) runs manually on `main`. Pushes never publish. Leave **Publish the tested build to Cloudflare** unchecked to run the full check without a deployment. The job installs locked dependencies on Node 24, runs the tests, builds the game and checks the static package with Wrangler. Only the final publish step receives Cloudflare credentials.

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

## Publish an approved build

1. Verify the commit at the tip of `main` and the release decision. Open **Actions → Deploy Reefkeeper → Run workflow**.
2. Select `main`, check **Publish the tested build to Cloudflare** and run. The final step deploys the same files the job checked to the Worker named `reefkeeper`.
3. Record the commit and URL from the run. Smoke test a new expedition, the map, combat and resume on that URL.
4. If the release fails after publication, roll back to the previous working deployment in the Cloudflare dashboard if available. Check save compatibility before rolling back. Revert the faulty change on `main` before the next release.
