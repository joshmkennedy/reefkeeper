import { execFileSync } from 'node:child_process'
import { parseArgs } from 'node:util'
import { buildPattern, runPattern } from '../src/remoteSchema.ts'
import { currentCombatVersion, isCombatVersion } from '../src/expeditionTypes.ts'
import { recordedWaves, summarize } from '../src/playtestReport.ts'
import { summarizeCombat } from '../src/combatStats.ts'
import { reefReport } from './reefReport.ts'
import { revision } from './revision.ts'

async function query(args, sql) {
  if (args.local) {
    const output = execFileSync('node_modules/.bin/wrangler',
      ['d1', 'execute', 'HISTORY', '--local', '--json', '--command', sql], {
        encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_WRITE_LOGS: 'false' },
      })
    return JSON.parse(output)[0].results
  }

  const { CLOUDFLARE_ACCOUNT_ID: account, PLAYTEST_DATABASE_ID: db, PLAYTEST_READ_TOKEN: token } = process.env
  if (!token || !/^[a-f0-9]{32}$/i.test(account ?? '') || !/^[a-f0-9-]{36}$/i.test(db ?? '')) {
    throw Error('Missing credentials')
  }
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${db}/query`, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(30000),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ sql }),
  })
  if (!response.ok) {
    throw Error()
  }
  const { success, result } = await response.json()
  if (!success || !result[0].success) {
    throw Error()
  }
  return result[0].results
}

function report(events) {
  const { waves, arsenal, effects } = summarize(events)
  console.table(reefReport(events).map(({ reef, seed, arrival, opening, peak, leaks, wave, outcome }) =>
    ({ reef, seed, arrival, opening, peak, leaks, wave, outcome })))
  if (waves.length) console.table(waves)
  console.table(arsenal.filter(row => row.recruited || row.offered))
  const mutations = effects.filter(row => row.owned || row.offered || row.triggered)
    .map(({ mutation, offered, owned, triggered }) => ({ mutation, offered, owned, triggered }))
  if (mutations.length) console.table(mutations)
  const combat = summarizeCombat(recordedWaves(events))
  if (combat.species.length) {
    console.log('Settled waves with counters only' + (combat.partial ? ' (partial)' : ''))
    console.table(combat.species.flatMap(s => s.plants.map(p => ({
      reef: p.reef, kind: p.kind, id: p.id, level: p.level, attacks: p.attacks, damage: Math.round(p.damage),
      kills: p.kills, effects: p.effects, triggers: JSON.stringify(p.triggers),
    }))))
  }
  console.table(events.map(e => {
    const plant = e.board?.find(p => p.id === e.id)
    return {
      reef: e.reef, wave: e.wave, t: e.t, event: e.type, pearls: e.pearls, shells: e.shells, health: e.health,
      detail: e.result ?? e.choice ?? e.ability ?? e.kind ?? e.enemy ?? e.phase ?? plant?.kind,
      offers: (e.openingChoices ?? e.blessingOffers ?? e.cards?.map(c => c.id + '(' + c.cost + ')'))?.join(' '),
      id: e.id, level: plant?.level, x: plant?.x, z: plant?.z, lost: e.lost,
    }
  }))
}

export async function readHistory(args) {
  const current = revision()
  const { run } = args
  const build = args.current ? current : args.build
  const combat = args.current ? currentCombatVersion : args.combat
  // Only canonical IDs and integers enter these fixed SELECTs, including
  // Wrangler's local --command path which has no parameter binding.
  if (!!args.local === !!args.remote || (args.current && (args.build || args.combat)) ||
      (build !== undefined && !buildPattern.test(build)) ||
      (run !== undefined && !runPattern.test(run)) || (combat !== undefined && !isCombatVersion(Number(combat)))) {
    throw Error('Invalid filters')
  }
  const filters = ["received >= unixepoch('now', '-30 days')"]
  if (build) filters.push(`build = '${build}'`)
  if (combat) filters.push(`combat = ${Number(combat)}`)
  if (run) filters.push(`run = '${run}'`)
  const where = filters.join(' AND ')
  const versions = await query(args, `WITH recent AS (
    SELECT run, group_concat(DISTINCT build) AS builds, group_concat(DISTINCT combat) AS combat, max(seq) AS seq
    FROM playtest_batches WHERE received >= unixepoch('now', '-30 days') AND run IN (
      SELECT run FROM playtest_batches WHERE ${where} GROUP BY run ORDER BY max(seq) DESC LIMIT 20
    ) GROUP BY run
  )
  SELECT recent.run, builds, recent.combat, datetime(received, 'unixepoch') AS lastUTC,
    json_extract(events, '$[#-1].reef') AS reef, json_extract(events, '$[#-1].wave') AS wave,
    coalesce(json_extract(events, '$[#-1].result'), json_extract(events, '$[#-1].type')) AS last
  FROM recent JOIN playtest_batches USING(seq) ORDER BY seq DESC`)
  for (const row of versions) {
    row.scope = row.builds.includes(',') || row.combat.includes(',') ? 'mixed' :
      row.builds === current && Number(row.combat) === currentCombatVersion ? 'matches checkout' : 'other'
  }
  if (!run || !versions.length) {
    return { versions, current, events: [] }
  }

  const events = []
  let seq = 0
  while (true) {
    const rows = await query(args, `SELECT seq, build, combat, seed, received, events FROM playtest_batches
      WHERE ${where} AND seq > ${seq} ORDER BY seq LIMIT 100`)
    for (const row of rows) {
      seq = row.seq
      for (const event of JSON.parse(row.events)) {
        events.push({ ...event, at: row.received * 1000, run, seed: row.seed,
          build: row.build, combatVersion: row.combat, mode: 'campaign' })
      }
    }
    if (rows.length < 100) break
    if (events.length > 20000) {
      throw Error('Report too large')
    }
  }
  return { versions, current, events }
}

async function main() {
  const { values: args } = parseArgs({ options: {
    local: { type: 'boolean' }, remote: { type: 'boolean' }, json: { type: 'boolean' },
    current: { type: 'boolean' },
    build: { type: 'string' }, combat: { type: 'string' }, run: { type: 'string' },
  } })
  const { versions, current, events } = await readHistory(args)
  if (args.json) {
    console.log(JSON.stringify(args.run ? { versions, events } : versions))
    return
  }
  console.log(args.local ? 'Local D1' : 'Remote D1', '· checkout', current, '· combat', currentCombatVersion)
  console.table(versions)
  for (const [key, records] of Map.groupBy(events, e => e.build + ' · combat ' + e.combatVersion)) {
    console.log(key, '· version segment only. Missing ends may have been recorded on another build.')
    report(records)
  }
}

if (import.meta.main) {
  main().catch(() => {
    console.error('History query failed. Choose --local or --remote, check D1 access and use --current or exact --build and --combat filters.')
    process.exitCode = 1
  })
}
