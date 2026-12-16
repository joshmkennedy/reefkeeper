// Recreate the final reef after a natural run. A paired stress test can then
// change a late encounter without resimulating the four unchanged reefs.
import { readFileSync } from 'node:fs'
import { isDeepStrictEqual, parseArgs } from 'node:util'
import { supportInfo } from '../../../src/mutations.ts'
import { lateWaves, schools } from '../../../src/schools.ts'
import { check } from '../play.ts'
import { plans } from './plans.ts'
import { changesFormation, play, type Run, type CrownEntry } from './play.ts'
import { interval } from './run.ts'

export function replayCrown(row: Run, change?: Partial<CrownEntry>) {
  check(row.reef === 'crown' && row.arrivals.length === 5 && row.entryHealth?.length === 5, 'Missing Crown entry')
  // Pre-entrySupports records only retained the shop receipts after a clear.
  const receipts = row.decisions.filter(d => d.startsWith('crown/buy ')).map(d => d.slice(10)).filter(id => supportInfo(id))
  const entry = {
    roster: row.roster, mutations: row.mutations, supports: row.entrySupports ?? receipts,
    health: row.entryHealth[4], pearls: row.arrivals[4], ...change,
  }
  // Let adaptive pilots switch on Crown unless the study forced a layout.
  const formation = row.formationOverride ?? (changesFormation(row.style) ? undefined : row.layout)
  return play(plans[row.plan - 1], row.seed, {
    // Older records predate the species upgrade discount.
    combatVersion: row.combatVersion ?? 19, all: row.all, style: row.style, coverage: row.coverage, formation,
    routeSites: row.routeSites, spending: row.spending,
  }, entry)
}

export function assertReplay(row: Run, run: Run) {
  check(run.won === row.won && run.health === row.health && run.wave === row.wave &&
    row.spend.crown === run.spend.crown && isDeepStrictEqual(row.planted.crown, run.planted.crown) &&
    isDeepStrictEqual(row.leaks.filter(l => l.reef === 'crown'), run.leaks),
  'Crown replay diverged on seed ' + row.seed)
}

if (import.meta.main) {
  const { values: v, positionals } = parseArgs({ allowPositionals: true, options: {
    delay: { type: 'string', default: '0' }, limit: { type: 'string' },
    part: { type: 'string', default: '0' }, parts: { type: 'string', default: '1' },
  } })
  const [header, ...lines] = readFileSync(positionals[0], 'utf8').trimEnd().split('\n')
  const { options } = JSON.parse(header)
  check(!options.strength && !options.tune && options.style === 'experiment', 'Use natural experimental runs')
  const rows: Run[] = lines.map(line => JSON.parse(line))
  const delay = Number(v.delay)
  check(Number.isFinite(delay) && Math.abs(delay) <= 5, 'Choose a shift within five seconds')
  const rowsAtCrown = rows.filter(row => row.reef === 'crown').sort((a, b) => a.seed - b.seed)
  const parts = Number(v.parts)
  const part = Number(v.part)
  check(Number.isSafeInteger(parts) && Number.isSafeInteger(part) && part >= 0 && part < parts, 'Invalid partition')
  const sample = rowsAtCrown.slice(0, v.limit ? Number(v.limit) : undefined).filter((_, i) => i % parts === part)
  const pack = schools[lateWaves.crown[1]].packs.find(([kind]) => kind === 'puffer')
  check(pack && pack[5] === 6, 'Wrong school version')
  let gained = 0
  let lost = 0
  let wins = 0
  for (const row of sample) {
    const base = replayCrown(row)
    assertReplay(row, base)
    // The rules stay unchanged outside this process and this intervention.
    pack[5] = 6 + delay
    const test = delay ? replayCrown(row) : base
    pack[5] = 6
    gained += Number(!base.won && test.won)
    lost += Number(base.won && !test.won)
    wins += Number(test.won)
    console.log(JSON.stringify({ seed: row.seed, opener: row.opener, before: base.won, after: test.won,
      beforeWave: base.wave, afterWave: test.wave, beforeHealth: base.health, afterHealth: test.health }))
  }
  console.error(JSON.stringify({ gained, lost, overall: interval(wins, sample.length) }))
}
