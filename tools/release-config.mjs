// Keep the real binding out of the public checkout and all Vite inputs.
import { readFileSync, writeFileSync } from 'node:fs'
import { revision } from './revision.ts'

const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8'))
if (!process.argv.includes('--check')) {
  const id = process.env.PLAYTEST_DATABASE_ID
  if (!id || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id) || id === config.d1_databases[0].database_id) {
    throw Error('Set PLAYTEST_DATABASE_ID to the provisioned D1 UUID.')
  }
  config.d1_databases[0].database_id = id
}

const build = revision()
if (!readFileSync('dist/index.html', 'utf8').includes(`name="reef-build" content="${build}"`)) {
  throw Error('Rebuild the game before preparing the release.')
}
config.vars = {
  ERROR_REPORTING_ENABLED: process.env.ERROR_REPORTING_ENABLED || 'true',
  PLAYTEST_BUILD: build,
  PLAYTEST_TELEMETRY_ENABLED: process.env.PLAYTEST_TELEMETRY_ENABLED || 'true',
}
writeFileSync('wrangler.release.json', JSON.stringify(config), { mode: 0o600 })
