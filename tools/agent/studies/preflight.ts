// Fixed picks throughout. Only branch on the purchases and their locations.
import { expeditionRoute, type ReefId } from '../../../src/expeditionTypes.ts'
import { openers, type Species } from '../../../src/species.ts'
import { measurePace } from '../pace.ts'

const budget = { temple: 60, kelp: 135, ember: 165, mirror: 196, crown: 223 }
const seeds = [106, 2147483754]

function sample(reef: ReefId) {
  const attempts = []
  for (const seed of seeds) {
    for (const opener of openers) {
      const roster: Species[] = reef === 'temple' ? [opener] : [opener, 'anemone', 'spore']
      for (const tie of ['compact', 'spread'] as const) {
        attempts.push(measurePace({ seed, roster, reef, pearls: budget[reef], catalysts: [], combatVersion: 21 }, tie, false))
      }
    }
  }
  return attempts
}

type Attempt = ReturnType<typeof sample>[number]
type Row = Attempt['rows'][number]
const clean = (r: Row) => r.wait && r.wait.hpBefore === r.wait.hpAfter
const different = (r: Row) => r.compact.purchases.join(';') !== r.spread.purchases.join(';')
const helps = (r: Row) => r.wait && Math.max(r.spread.hpAfter, r.compact.hpAfter) > r.wait.hpAfter

function summarize(rows: Row[]) {
  const waits = rows.filter(r => r.wait && r.compact.spend)
  const sites = rows.filter(different)
  const shots = rows.flatMap(r => r[r.selected]?.firstFire ?? []).sort((a, b) => a - b)
  return {
    waves: rows.length, fires: shots.length, median: shots[Math.floor(shots.length / 2)], max: shots.at(-1),
    waits: waits.length, clean: waits.filter(clean).length, savedHP: waits.filter(helps).length,
    savedRun: waits.filter(r => r.wait!.status === 'lost' && helps(r)).length,
    waitBetter: waits.filter(r => r.wait!.hpAfter > Math.max(r.compact.hpAfter, r.spread.hpAfter)).length,
    sites: sites.length, compact: sites.filter(r => r.compact.hpAfter > r.spread.hpAfter).length,
    spread: sites.filter(r => r.compact.hpAfter < r.spread.hpAfter).length,
    compactOnly: sites.filter(r => r.compact.status === 'cleared' && r.spread.status === 'lost').length,
    spreadOnly: sites.filter(r => r.spread.status === 'cleared' && r.compact.status === 'lost').length,
  }
}

function stretches(attempt: Attempt) {
  const groups: Row[][] = []
  let group: Row[] = []
  for (const r of attempt.rows) {
    if (!clean(r) || !r.compact.spend) {
      group = []
      continue
    }
    if (!group.length) {
      groups.push(group)
    }
    group.push(r)
  }
  return groups.filter(g => g.length >= 2).map(g => {
    const end = g.at(-1)!.wave
    const next = attempt.rows.find(r => r.wave > end && r.selected !== 'wait')
    return { start: g[0].wave, end, seconds: Math.round(g.reduce((n, r) => n + r.seconds, 0)),
      next: next?.wave, laterSpend: next?.compact.spend, banked: g[0].pearls,
      carried: !!next && next.compact.spend > next.pearls - g[0].pearls }
  })
}

for (const reef of expeditionRoute) {
  const attempts = sample(reef)
  if (process.argv.includes('--jsonl')) {
    for (const attempt of attempts) {
      console.log(JSON.stringify({ ...attempt, stretches: stretches(attempt) }))
    }
    continue
  }
  const rows = attempts.flatMap(a => a.rows)
  const groups = attempts.flatMap(stretches)
  console.log(reef, openers.map(o => attempts.filter(a => a.won && a.setup.roster![0] === o).length),
    groups.length, groups.filter(g => g.carried).length, groups.sort((a, b) => b.seconds - a.seconds)[0])
  console.table([summarize(rows), ...Array.from({ length: 10 }, (_, i) => summarize(rows.filter(r => r.wave === i + 1)))])
}
