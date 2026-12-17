import { readableReport, type WaveReport } from './combatStats.ts'
import type { CombatVersion } from './expeditionTypes.ts'
import { mutations } from './mutations.ts'
import { isOpener, species, speciesIds, type Species } from './species.ts'

export type Evidence = {
  type: string
  run: string
  seed: number
  mode: string
  build: string
  reef: string
  wave: number
  at: number
  t: number
  encounter?: number
  combatVersion?: CombatVersion
  board?: { kind: Species; id: number; x: number; z: number; hp: number; level: number; target: string }[]
  roster?: Species[]
  openingChoices?: Species[]
  reserve?: Species[]
  health?: number
  pearls?: number
  shells?: number
  freeRefresh?: boolean
  kind?: Species
  choice?: string
  blessingOffers?: string[]
  mutations?: string[]
  ability?: string
  shared?: number
  cards?: { id: string; cost: number; plant: number }[]
  shop?: boolean
  freshBoard?: boolean
  result?: string
  combat?: WaveReport
  method?: 'click' | 'drag'
  recovered?: boolean
  code?: string
  source?: string
  bundle?: string
  line?: number
  col?: number
  reason?: string
  enemy?: string
  route?: number
  victim?: number
  damage?: number
  marked?: boolean
  control?: string
  poison?: boolean
  slow?: boolean
  swimmers?: [number, string, number, number, number, number][]
  routes?: [number, number][][]
}

// Work from the selected run. Old journals do not contain the placements
// needed to attribute each hit. Leave them out instead of guessing.
export function recordedWaves(events: Evidence[]) {
  const waves = new Map<string, WaveReport>()
  for (const { type, combat, reef, wave } of events) {
    if (type === 'end' && combat && combat.reef === reef && combat.wave === wave && readableReport([combat])) {
      waves.set(reef + '/' + wave, combat)
    }
  }
  return [...waves.values()]
}

function groupBy(events: Evidence[], key: (event: Evidence) => string) {
  const groups = new Map<string, Evidence[]>()
  for (const event of events) {
    const id = key(event)
    if (!groups.has(id)) groups.set(id, [])
    groups.get(id)!.push(event)
  }
  return groups
}

// Internal evidence only. A contact proves a rule fired, not that the second
// species was necessary to clear the wave or that the player noticed it.
const interactions: [Species, Species, (event: Evidence) => boolean][] = [
  ['sponge', 'maw', h => h.type === 'hit' && h.kind === 'maw' && !!h.marked],
  ['veil', 'orchid', h => (h.type === 'control' && h.kind === 'orchid' && !!h.poison) || (h.type === 'hit' && h.kind === 'veil' && h.control === 'orchid')],
  ['clam', 'reed', h => h.type === 'hit' && h.kind === 'reed' && h.control === 'clam'],
  ['anemone', 'spore', h => h.type === 'hit' && h.kind === 'spore' && !!h.slow],
]

export function summarize(events: Evidence[]) {
  const runs = groupBy(events, e => e.run)
  const waves = groupBy(events, e => e.run + '/' + e.reef + '/' + e.wave)
  const coverage = new Map<string, number>()
  const outcomes = new Map<string, { starts: number; cleared: number; lost: number; unfinished: number; flags: number; leaks: number }>()
  for (const wave of waves.values()) {
    const start = wave.find(e => e.type === 'start')
    if (!start) continue
    const fired = [...new Set(wave.flatMap(e => e.type === 'fire' && e.kind ? [e.kind] : []))].sort()
    for (const [i, a] of fired.entries()) {
      for (const b of fired.slice(i + 1)) {
        const pair = a + '/' + b
        coverage.set(pair, (coverage.get(pair) ?? 0) + 1)
      }
    }
    const key = start.reef + ' ' + start.wave
    const row = outcomes.get(key) ?? { starts: 0, cleared: 0, lost: 0, unfinished: 0, flags: 0, leaks: 0 }
    const end = wave.find(e => e.result === 'stranded') ?? wave.find(e => e.type === 'end')
    row.starts++
    if (!end) row.unfinished++
    else if (end.result === 'seed' || end.result === 'stranded') row.lost++
    else row.cleared++
    row.flags += wave.filter(e => e.type === 'flag').length
    row.leaks += wave.filter(e => e.type === 'leak').length
    outcomes.set(key, row)
  }

  const attempts = [...runs.values()]
  // Index distinct runs for offer/selection counts and actual effect activations.
  const decisions = attempts.map(run => run.filter(e => e.type !== 'frame' && !!e.roster))
  const effects = Object.entries(mutations).map(([id, mutation]) => ({
    mutation: mutation.name,
    offered: decisions.filter(run => run.some(e => e.cards?.some(c => c.id === id))).length,
    owned: decisions.filter(run => run.some(e => e.mutations?.includes(id))).length,
    triggered: attempts.filter(run => run.some(e => e.type === 'trigger' && e.ability === id)).length,
    activations: events.filter(e => e.type === 'trigger' && e.ability === id).length,
  }))

  const combinations = speciesIds.flatMap((a, index) => speciesIds.slice(index + 1)
    .filter(b => !isOpener(a) || !isOpener(b))
    .map(b => ({
      pair: species[a].name + ' + ' + species[b].name,
      wavesBothFired: coverage.get([a, b].sort().join('/')) ?? 0,
    })))

  const arsenal = speciesIds.map(id => ({
    species: species[id].name,
    offered: attempts.filter(run => run.some(e => e.openingChoices?.includes(id) || e.cards?.some(c => c.id === id))).length,
    recruited: attempts.filter(run => run.some(e => e.roster?.includes(id))).length,
    planted: attempts.filter(run => run.some(e => e.board?.some(t => t.kind === id))).length,
    fired: attempts.filter(run => run.some(e => e.type === 'fire' && e.kind === id)).length,
  }))

  const pairs = interactions.map(([a, b, matches]) => {
    let offered = 0, affordable = 0, owned = 0, together = 0, triggered = 0, contacts = 0
    for (const [index, run] of decisions.entries()) {
      const opportunities = run.filter(e => e.type === 'offers' && e.cards?.some(c =>
        (c.id === a && e.roster?.includes(b)) || (c.id === b && e.roster?.includes(a))))
      if (opportunities.length) offered++
      if (opportunities.some(e => {
        const missing = e.roster!.includes(a) ? b : a
        const partner = missing === a ? b : a
        const card = e.cards!.find(c => c.id === missing)!
        // Older expeditions could reuse surviving partners at no cost.
        const placed = !e.freshBoard && (e.reserve?.includes(partner) || e.board?.some(t => t.kind === partner))
        const planting = card.plant + (placed ? 0 : species[partner].cost)
        if (e.pearls === undefined) {
          return false
        }
        if (e.shop && e.shells !== undefined) {
          return e.shells >= card.cost && e.pearls >= planting
        }
        return e.pearls >= card.cost + planting
      })) affordable++
      if (run.some(e => e.roster?.includes(a) && e.roster.includes(b))) owned++
      if (run.some(e => e.board?.some(t => t.kind === a) && e.board.some(t => t.kind === b))) together++
      const count = attempts[index].filter(matches).length
      if (count) triggered++
      contacts += count
    }
    return { pair: species[a].name + ' + ' + species[b].name, offered, affordable, owned, together, triggered, contacts }
  })

  const reefs = [...groupBy(events, e => e.reef)].map(([reef, log]) => {
    const visits = [...groupBy(log, e => e.run).values()]
    return {
      reef,
      reached: visits.length,
      started: visits.filter(run => run.some(e => e.type === 'start')).length,
      reclaimed: visits.filter(run => run.some(e => e.result === 'reclaimed' || e.result === 'victory')).length,
      lost: visits.filter(run => run.some(e => e.result === 'seed' || e.result === 'stranded')).length,
    }
  })

  return { runs: runs.size, reefs, combinations, effects, wins: attempts.filter(run => run.some(e => e.result === 'victory')).length,
    waves: [...outcomes].map(([wave, counts]) => ({ wave, ...counts })), arsenal, pairs }
}

// Earlier journals cannot tell a drag from a click. Never infer the gesture
// from the board, or count an ordinary card selection as a placement.
export function placementReport(events: Pick<Evidence, 'type' | 'method' | 'recovered' | 'code'>[]) {
  const totals = (['drag', 'click'] as const).map(method => ({
    method, attempts: 0, placed: 0, rejected: 0, cancelled: 0, faults: 0, recovered: 0,
  }))
  const reasons = new Map<string, { method: string; outcome: string; code: string; count: number }>()
  for (const { type, method, recovered, code } of events) {
    if (!method) continue
    const row = totals.find(r => r.method === method)
    const outcome = type === 'plant' || type === 'deploy' ? 'placed' : type === 'rejected' ? 'rejected' :
      type === 'drop-cancelled' ? 'cancelled' : type === 'placement-error' ? 'faults' : undefined
    if (!row || !outcome) continue
    row.attempts++
    row[outcome]++
    if (recovered && outcome === 'placed') row.recovered++
    if (code) {
      const key = [method, outcome, code].join('/')
      const reason = reasons.get(key) ?? { method, outcome, code, count: 0 }
      reason.count++
      reasons.set(key, reason)
    }
  }
  return { totals: totals.filter(row => row.attempts), reasons: [...reasons.values()] }
}
