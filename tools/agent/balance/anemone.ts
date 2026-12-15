// Run as a separate Node process so a study can never alter the regular
// balance reference, the browser build or another treatment's module cache.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { parseArgs } from 'node:util'

const { values } = parseArgs({ options: {
  slow: { type: 'string', default: 'current' },
  case: { type: 'string' },
  all: { type: 'boolean' },
  json: { type: 'boolean' },
} })

const main = ['control', 'budget-243', 'spread', 'reed-for-spore', 'kelp-veil']
const screen = [...main, 'ember-original', 'mirror-original', 'ember-veil']
const pilot = [106, 963, 2147483754, 2147484611]
const ids = values.case ? [values.case] : values.all ? main : screen
assert(ids.every(id => screen.includes(id)), 'Choose one of ' + screen.join(', '))

// Intercept only game.ts, only during its first import. Fail if the rule
// has changed since this study, instead of silently testing the wrong game.
async function loadTreatment(slow: string) {
  const game = new URL('../../../src/game.ts', import.meta.url)
  if (slow === 'current') {
    return import('../../../src/game.ts')
  }

  const expiry = slow === 'expiry'
  assert(expiry || /^(0|[1-9][0-9]?)$/.test(slow), 'Use --slow=current, --slow=expiry or a percentage from 0 to 99.')
  const source = readFileSync(game, 'utf8')
  const [before, after] = expiry
    ? ['enemy.slow = Math.max(enemy.slow, duration + bonus)', 'enemy.slow = enemy.slow > 0 ? enemy.slow : duration + bonus']
    : ['export const slowFraction = 0.52', 'export const slowFraction = ' + Number(slow) / 100]
  assert.equal(source.split(before).length, 2, 'Review the current Anemone rule before rerunning this experiment.')

  let intercepted = false
  const hook = registerHooks({ load(url, context, next) {
    if (url !== game.href) {
      return next(url, context)
    }
    intercepted = true
    return { format: 'module-typescript', shortCircuit: true, source: source.replace(before, after) }
  } })
  try {
    const result = await import('../../../src/game.ts')
    assert(intercepted, 'The game was already loaded before applying the treatment.')
    assert.equal(result.slowFraction, expiry ? 0.52 : Number(slow) / 100)
    return result
  } finally {
    hook.deregister()
  }
}

const { slowFraction } = await loadTreatment(values.slow)
const { reefEncounters } = await import('../../../src/encounters.ts')
const { seedsForSchools } = await import('../experiments.ts')
const { scenarios } = await import('./cases.ts')
const { reefOutcome } = await import('./simulate.ts')
const { clusterCase } = await import('./cluster.ts')

const results = ids.map(id => {
  const scenario = scenarios.find(s => s.id === id)
  const reef = scenario?.reef ?? 'crown'
  assert(reef !== 'expedition')
  const seeds = values.all ? seedsForSchools(undefined, reef) : pilot
  const schedules = seeds.map(seed => reefEncounters(reef, seed))
  assert.equal(new Set(schedules.map(s => s.join(','))).size, seeds.length, 'Duplicate schedules.')

  const outcomes = seeds.map((seed, i) => ({
    schedule: schedules[i],
    ...(scenario ? reefOutcome({ ...scenario, seed }) : clusterCase(id, seed)),
  }))
  const wins = outcomes.filter(r => r.won).length
  const clean = outcomes.filter(r => r.won && r.firstLeak === null).length
  const meanHealth = outcomes.reduce((sum, r) => sum + r.health, 0) / seeds.length
  return { id, attempts: seeds.length, wins, clean, meanHealth, outcomes }
})

const treatment = { slowFraction, refresh: values.slow !== 'expiry' }
if (values.json) {
  console.log(JSON.stringify({ treatment, results }))
} else {
  console.log(treatment)
  console.table(results.map(({ outcomes, ...summary }) => summary))
}
