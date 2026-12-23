import { type ChartVersion, expeditionRoute, type ReefId } from './expeditionTypes.ts'
import type { Game, Turret } from './game.ts'
import { mutationInfo, type MutationId } from './mutations.ts'
import { isSpecies, rooted, species, tallyNames, type Rooted, type Species } from './species.ts'

export const recruitMutation = {
  veil: 'mirrorFan', reed: 'risingCrest', sponge: 'twinSuns',
  maw: 'giantBite', orchid: 'soloBloom', clam: 'pearlFeast',
} as const satisfies Record<Rooted, MutationId>

export const effectNames: Record<Species, string> = {
  ...tallyNames, coral: 'Jumps', sponge: 'Boosted hits', maw: 'Holds',
}

// Count the outcome separately from the action. A missed blast, an unused
// mark and a successful killing bite can all produce zero primary effects.
export const outcomes = {
  coral: { key: 'charges', label: 'Charges' },
  drum: { key: 'fullSpeed', label: 'Top speed' },
  urchin: { key: 'criticals', label: 'Critical hits' },
  anemone: { key: 'renewals', label: 'Refreshes' },
  spore: { key: 'emptyBlasts', label: 'Misses' },
  sponge: { key: 'marks', label: 'Marks set' },
  maw: { key: 'quickBites', label: 'Fast resets' },
  veil: { key: 'redoses', label: 'Refreshes' },
  reed: { key: 'fullCrests', label: 'Full crests' },
  clam: { key: 'feedings', label: 'Feedings' },
  orchid: { key: 'pairs', label: 'Pairs' },
} as const satisfies Record<Species, { key: string; label: string }>

type Outcome = typeof outcomes[Species]['key']

export type Totals = {
  damage: number
  kills: number
  attacks: number
  effects: number
  charges: number
  discharges?: number
  triggers: Partial<Record<MutationId, number>>
} & Partial<Record<Outcome, number>>

type Plant = Totals & {
  id: number
  kind: Species
  level: number
  x: number
  z: number
  retired?: 'sold' | 'lost'
}

export type WaveReport = {
  reef: ReefId
  previous?: true
  forked?: true
  chartVersion?: ChartVersion
  wave: number
  plants: Plant[]
  partial?: true
}

function empty(): Totals {
  return { damage: 0, kills: 0, attacks: 0, effects: 0, charges: 0, triggers: {} }
}

function count(value: number) {
  return Number.isSafeInteger(value) && value >= 0
}

function readableOutcome(plant: Plant) {
  const value = plant[outcomes[plant.kind].key]
  return (value === undefined || count(value)) && (plant.discharges === undefined ||
    (plant.kind === 'coral' && count(plant.discharges) && plant.discharges <= plant.charges))
}

// A report is optional. A bad counter must never lock a player out of a valid save.
export function readableReport(waves: WaveReport[]) {
  return Array.isArray(waves) && waves.every(w => w && expeditionRoute.includes(w.reef) &&
    count(w.wave) && w.wave > 0 && Array.isArray(w.plants) && w.plants.every(p =>
      p && isSpecies(p.kind) && count(p.id) && p.id > 0 && [1, 2, 3].includes(p.level) &&
      Number.isFinite(p.x) && Number.isFinite(p.z) && readableOutcome(p) &&
      (!p.retired || p.retired === 'lost' || p.retired === 'sold') &&
      Number.isFinite(p.damage) && p.damage >= 0 && [p.kills, p.attacks, p.effects, p.charges].every(count) &&
      p.triggers && typeof p.triggers === 'object' && !Array.isArray(p.triggers) &&
      Object.entries(p.triggers).every(([id, n]) => mutationInfo(id)?.kind === p.kind && count(n))))
}

// One row per deployment in each wave. Retired rows keep accepting damage
// from projectiles and lingering effects until the wave is over.
export class CombatStats {
  readonly reef: ReefId
  readonly waves: WaveReport[]
  private readonly current = new Map<number, Plant>()

  constructor(reef: ReefId, game: Game, waves: WaveReport[] = []) {
    this.reef = reef
    this.waves = waves
    const last = waves.at(-1)
    if (last?.reef === reef && (last.wave === game.wave || game.phase === 'build')) {
      for (const plant of last.plants) {
        this.current.set(plant.id, plant)
      }
    } else if (game.phase === 'wave') {
      this.start(game, true)
    }
  }

  start(game: Game, partial = false) {
    this.current.clear()
    this.waves.push({
      reef: this.reef, wave: game.wave, plants: [],
      ...(game.map.previous && { previous: true }),
      ...((game.map.id === 'crown' || game.map.alternate) && {
        chartVersion: game.chartVersion,
      }),
      ...(game.map.id === 'kelp' && game.map.routes.length === 2 && { forked: true }),
      ...(partial && { partial: true }),
    })
    for (const turret of game.turrets) {
      this.add(turret, game)
    }
  }

  add({ id, kind, level, x, z }: Turret, game: Game) {
    const plant: Plant = { ...empty(), id, kind, level, x, z }
    if (kind === 'coral' && game.combatVersion >= 21) {
      plant.discharges = 0
    }
    plant[outcomes[kind].key] = 0
    // Show a zero for an owned ability that never found an opportunity.
    for (const key of game.colony?.mutations ?? []) {
      if (mutationInfo(key)?.kind === kind) {
        plant.triggers[key as MutationId] = 0
      }
    }
    this.current.set(id, plant)
    this.waves.at(-1)!.plants.push(plant)
  }

  upgrade(turret: Turret) {
    const plant = this.current.get(turret.id)
    if (plant) {
      plant.level = turret.level
    }
  }

  retire(id: number, reason: Plant['retired']) {
    const plant = this.current.get(id)
    if (plant) {
      plant.retired = reason
    }
  }

  // The inspector binds once per selection or wave. Keep the active row
  // live without grouping the expedition again on every frame.
  placement(id: number) {
    const active = this.current.get(id)
    if (!active) {
      return
    }
    let damage = 0
    let kills = 0
    for (const round of this.waves) {
      if (round.reef !== this.reef) {
        continue
      }
      const plant = round.plants.find(p => p.id === id)
      if (plant && plant !== active) {
        damage += plant.damage
        kills += plant.kills
      }
    }
    return {
      get damage() { return damage + active.damage },
      get kills() { return kills + active.kills },
    }
  }

  increment(id: number, key: 'attacks' | 'effects' | 'discharges' | Outcome, n = 1) {
    const plant = this.current.get(id)
    if (plant && plant[key] !== undefined) {
      plant[key] += n
    }
  }

  trigger(id: number, ability: MutationId, hits = 1) {
    const plant = this.current.get(id)
    if (plant) {
      plant.triggers[ability] = (plant.triggers[ability] ?? 0) + hits
    }
  }

  credit(id: number, count: number, boosted: number) {
    const plant = this.current.get(id)
    if (!plant) {
      return
    }
    // Maw attacks are bites. The separate effect is a surviving prey held.
    if (plant.kind !== 'maw') {
      plant.effects += count
    }
    if (boosted && rooted(plant.kind)) {
      this.trigger(id, recruitMutation[plant.kind], boosted)
    }
  }

  hit(source: number, damage: number, kills: number, sponge?: number, extra = 0) {
    const attacker = this.current.get(source)
    const support = sponge === undefined ? undefined : this.current.get(sponge)
    if (support) {
      support.damage += extra
    }
    if (attacker) {
      attacker.damage += support ? damage - extra : damage
      attacker.kills += kills
    }
  }
}

function sum(total: Totals, row: Plant) {
  total.damage += row.damage
  total.kills += row.kills
  total.attacks += row.attacks
  total.effects += row.effects
  if (row.discharges !== undefined) {
    total.discharges = (total.discharges ?? 0) + row.discharges
  }
  const outcome = outcomes[row.kind].key
  if (row[outcome] !== undefined) {
    total[outcome] = (total[outcome] ?? 0) + row[outcome]
  }
  for (const key of Object.keys(row.triggers) as MutationId[]) {
    total.triggers[key] = (total.triggers[key] ?? 0) + row.triggers[key]!
  }
}

export type PlantSummary = Plant & Pick<WaveReport, 'reef' | 'previous' | 'forked' | 'chartVersion'> & { number: number }
export type SpeciesSummary = Totals & { kind: Species; plants: PlantSummary[] }

// Only aggregate on demand. The same placement keeps its number when
// switching between a single wave and the whole expedition.
export function summarizeCombat(waves: WaveReport[], reef?: ReefId, wave?: number) {
  const groups = new Map<Species, SpeciesSummary>()
  const plants = new Map<string, PlantSummary>()
  const numbers = new Map<string, number>()
  const counts = new Map<string, number>()
  const totals = empty()
  let partial = false
  for (const entry of waves) {
    if (reef && entry.reef !== reef) {
      continue
    }
    for (const plant of entry.plants) {
      const key = entry.reef + '/' + plant.id
      const family = entry.reef + '/' + plant.kind
      if (!numbers.has(key)) {
        const next = (counts.get(family) ?? 0) + 1
        numbers.set(key, next)
        counts.set(family, next)
      }
      if (wave && entry.wave !== wave) {
        continue
      }

      partial ||= !!entry.partial || plant[outcomes[plant.kind].key] === undefined
      let group = groups.get(plant.kind)
      if (!group) {
        group = { ...empty(), kind: plant.kind, plants: [] }
        groups.set(plant.kind, group)
      }
      let individual = plants.get(key)
      if (!individual) {
        const { id, kind, level, x, z } = plant
        individual = { ...empty(), id, kind, level, x, z, reef: entry.reef, previous: entry.previous, forked: entry.forked,
          chartVersion: entry.chartVersion, number: numbers.get(key)! }
        plants.set(key, individual)
        group.plants.push(individual)
      }
      individual.level = plant.level
      individual.retired = plant.retired
      sum(individual, plant)
      sum(group, plant)
      sum(totals, plant)
    }
  }
  return { totals, partial, species: [...groups.values()].sort((a, b) => b.damage - a.damage) }
}

// Keep individual wave rows in the local export so upgrades and missed
// opportunities can be compared without double-counting summary rows.
export function combatCsv(waves: WaveReport[], reef?: ReefId, wave?: number) {
  const rounds = waves.filter(w => (!reef || w.reef === reef) && (!wave || w.wave === wave))
  const mutations = new Set<MutationId>()
  const kinds = new Set<Species>()
  for (const round of rounds) {
    for (const plant of round.plants) {
      kinds.add(plant.kind)
      for (const id of Object.keys(plant.triggers)) {
        mutations.add(id as MutationId)
      }
    }
  }

  const abilities = [...mutations]
  const columns = [...kinds].filter(kind => kind !== 'coral')
  const battery = rounds.some(round => round.plants.some(p => p.discharges !== undefined))
  const rows: (string | number)[][] = [[
    'Reef', 'Wave', 'Partial', 'Species', 'Turret', 'Level', 'X', 'Z', 'Retired',
    'Damage', 'Kills', 'Attacks', 'Effect', 'Count', 'Charges',
    ...(battery ? ['Living Battery'] : []),
    ...columns.map(kind => species[kind].name + ' ' + outcomes[kind].label),
    ...abilities.map(id => mutationInfo(id)!.name),
  ]]
  for (const round of rounds) {
    const summary = summarizeCombat(waves, round.reef, round.wave)
    for (const group of summary.species) {
      for (const plant of group.plants) {
        rows.push([
          plant.reef, round.wave, round.partial || plant[outcomes[plant.kind].key] === undefined ? 'yes' : 'no',
          species[plant.kind].name,
          plant.number, plant.level, plant.x, plant.z, plant.retired ?? '',
          Number(plant.damage.toFixed(4)), plant.kills, plant.attacks, effectNames[plant.kind],
          plant.effects, plant.kind === 'coral' ? plant.charges : '',
          ...(battery ? [plant.discharges ?? ''] : []),
          ...columns.map(kind => plant[outcomes[kind].key] ?? ''),
          ...abilities.map(id => plant.triggers[id] ?? ''),
        ])
      }
    }
  }
  return rows.map(row => row.map(value =>
    typeof value === 'number' ? value : '"' + value.replaceAll('"', '""') + '"').join(',')).join('\r\n') + '\r\n'
}
