import type { GameSnapshot, Species, Target } from './game.ts'
import type { WaveReport } from './combatStats.ts'

export const expeditionRoute = ['temple', 'kelp', 'ember'] as const
export type ReefId = (typeof expeditionRoute)[number]
export type ShopCurrency = 'shells' | 'pearls'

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
  chartVersion?: 2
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
