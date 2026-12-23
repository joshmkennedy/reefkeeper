import { keyedRandom } from './random.ts'
import type { DamageWave } from './escapes.ts'
import type { GameSnapshot, Species, Target } from './game.ts'
import type { WaveReport } from './combatStats.ts'
import { isOpener, recruits } from './species.ts'

export const shortRoute = ['temple', 'kelp', 'ember'] as const
export type ShortReefId = typeof shortRoute[number]
export const expeditionRoute = [...shortRoute, 'mirror', 'crown'] as const
export type ReefId = (typeof expeditionRoute)[number]
export type ShopCurrency = 'shells' | 'pearls'

// A saved reef and a recorded playthrough keep the rules they started with.
// Version 2 introduced recruit tuning and the Ember opening blessing.
// Version 3 restores the five-reef voyage with blessings only between waves.
// Version 4 adds five later schools on each of the same charts.
// Version 5 changes shop refreshes and the Temple and Kelp release schedules.
// Version 6 offers blessings after odd waves only.
// Version 7 changes when the two routes come under pressure on Ember and Mirror.
// Version 8 gives late Crown Stormcoils a breakable shield against Arc Coral.
// Version 9 attaches the shield to every Stormcoil, including visiting eels.
// Version 10 gives Glass Urchins Solitude at a fixed planting distance.
// Version 11 adds species-specific mutations. Old offers keep their original draw pool.
// Version 12 expands the roster-specific mutation pool.
// Version 13 rotates recruit offers and weights eligible partner cards.
// Version 14 extends Urchin reach and lets recruits break Stormcoil shields for all starters.
// Version 15 moves three Crown crabs to the center lane on wave seven.
// Version 16 changes the last two Kelp schools and bends the east trench on Crown.
// Version 17 locks sales once the final wave of each reef starts.
// Version 18 adds colony bonuses, Overcharge, Fever Tide, Burning Spore and poison duration stacks.
// Version 19 requires Regenerative Bloom for automatic recovery between reefs.
// Version 20 discounts upgrades once per species covered by a mutation.
// Version 21 lets nearby attacks charge Arc Coral's Living Battery.
// Version 22 adds 20 pearls to Kelp's completion bounty.
// Version 23 draws one of three authored charts independently for each reef.
// Version 24 changes the alternate paths, retaining the third Mirror Shoals.
export const combatVersions = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24] as const
export type CombatVersion = typeof combatVersions[number]
export const currentCombatVersion = combatVersions[combatVersions.length - 1]

export type AlternateChart = 5 | 6 | 7 | 8
export type ChartVersion = 1 | 2 | 3 | 4 | AlternateChart

export function currentCharts(reef: ReefId) {
  return [4, 7, reef === 'mirror' ? 6 : 8] as const
}

export function chartVersionFor(version: CombatVersion, reef: ReefId, seed: number) {
  if (version >= 23) {
    const draw = keyedRandom(`chart|${seed}|${reef}`)()
    const charts = version === 23 ? [4, 5, 6] as const : currentCharts(reef)
    return charts[Math.floor(draw * charts.length)]
  }
  return originalChartVersion(version)
}

export function originalChartVersion(version: CombatVersion) {
  if (version < 3) {
    return 2
  }
  return version < 16 ? 3 : 4
}

export function isCombatVersion(value: unknown): value is CombatVersion {
  return combatVersions.some(version => version === value)
}

export function routeFor(version: CombatVersion): readonly ReefId[] {
  return version >= 3 ? expeditionRoute : shortRoute
}

export function preparationRefundPercent(version: CombatVersion) {
  return version >= 3 ? 95 : 100
}

// Older saves can have extra recruits. All versions keep exactly one
// opening species in slot zero, even after selling the last plant.
export function hasOneOpener(roster: readonly Species[]) {
  return isOpener(roster[0]) && roster.every((kind, index) => index === 0 || recruits.includes(kind))
}

// Stops belong to the reef being approached. Kelp's shell travels to the
// shop beyond Ember. Short expeditions still have both their original stops.
export function hasShop(index: number, version: CombatVersion) {
  return version >= 3 ? index === 1 || index === 3 || index === 4 : index === 1 || index === 2
}

export type TurretRecord = {
  // Persistent v1 identifier, independent of the turret's ID on each reef.
  plantId: number
  kind: Species
  level: number
  target: Target
  paid: number
}

export type Colony = {
  pearls: number
  // A missing wallet identifies a pre-Shell expedition. Zero is a spent wallet.
  shells?: number
  health: number
  maxHealth: number
  roster: Species[]
  mutations: string[]
  supports: string[]
  nextPlantId: number
  reserve: TurretRecord[]
  destroyed: TurretRecord[]
}

export type Offer = {
  id: string
  type: 'recruit' | 'mutation' | 'support' | 'pearls'
  name: string
  description: string
  price: number
  kind?: Species
}

export type Visit = {
  id: string
  roll: number
  offers: Offer[]
  sold: string[]
  repaired: boolean
  lastReefPrices?: true
}

export type Evolution = {
  offers: Offer[]
  bounty: number
  healed: number
  next: ReefId
}

export type ExpeditionResult = {
  lastDamage?: DamageWave
  outcome: 'won' | 'lost'
  reason: 'victory' | 'seed' | 'stranded'
  index: number
  wave: number
  pearls: number
  health: number
  roster: Species[]
  mutations: string[]
}

export type ExpeditionSnapshot = {
  chartVersion?: Exclude<ChartVersion, 1>
  id: string
  seed: number
  index: number
  colony: Colony
  game: GameSnapshot
  combatReport?: WaveReport[]
  // Version 1 stores the pending evolution under this key.
  growth: Evolution | null
  shop: Visit | null
  freeRefreshShop?: string
}
