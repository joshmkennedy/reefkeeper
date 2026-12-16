import { mutations, type MutationId } from './mutations.ts'
import { currentCombatVersion } from './expeditionTypes.ts'
import { speciesIds, type Species } from './species.ts'

export type EntryId = Species | MutationId
export const entryIds: readonly EntryId[] = [...speciesIds, ...Object.keys(mutations) as MutationId[]]
export const milestones = ['discovered', 'integrated', 'flourished'] as const
export type Milestone = typeof milestones[number]
export const milestoneRewards = { discovered: 1, integrated: 2, flourished: 3 }

export const catalysts = {
  tidalShift: {
    name: 'Tidal Shift', cost: 10,
    description: 'Your first shop refresh each expedition is free.',
  },
  nutrientUpwelling: {
    name: 'Nutrient Upwelling', cost: 12,
    description: 'Start each expedition with 10 extra pearls.',
  },
  resilience: {
    name: 'Resilience', cost: 14,
    description: 'Start with 11 seed health and raise the maximum to 11.',
  },
  regenerativeBloom: {
    name: 'Regenerative Bloom', cost: 16,
    description: 'Recover up to 3 seed health between reefs.',
  },
  adaptiveRadiation: {
    name: 'Adaptive Radiation', cost: 20,
    description: 'Choose from up to four free evolution offers between reefs.',
  },
}

export type CatalystId = keyof typeof catalysts
export const catalystIds = Object.keys(catalysts) as CatalystId[]

export function catalystEffects(ids: readonly CatalystId[], version = currentCombatVersion) {
  return {
    freeRefresh: ids.includes('tidalShift'),
    startingPearls: ids.includes('nutrientUpwelling') ? 70 : 60,
    maxHealth: ids.includes('resilience') ? 11 : 10,
    recovery: ids.includes('regenerativeBloom') ? 3 : version < 19 ? 2 : 0,
    evolutionChoices: ids.includes('adaptiveRadiation') ? 4 : 3,
  }
}

// Milestones are cumulative. An entry only needs its highest milestone.
export type Lineage = {
  entries: Partial<Record<EntryId, Milestone>>
  catalysts: CatalystId[]
}

export function emptyLineage(): Lineage {
  return { entries: {}, catalysts: [] }
}

function rank(milestone?: Milestone) {
  return milestone ? milestones.indexOf(milestone) + 1 : 0
}

function record(lineage: Lineage, ids: readonly string[], milestone: Milestone) {
  const advanced = entryIds.filter(id => ids.includes(id) && rank(lineage.entries[id]) < rank(milestone))
  if (!advanced.length) {
    return lineage
  }

  const entries = { ...lineage.entries }
  for (const id of advanced) {
    entries[id] = milestone
  }
  return { ...lineage, entries }
}

export function discover(lineage: Lineage, ids: readonly string[]) {
  return record(lineage, ids, 'discovered')
}

// Looking at a card pays for discovery separately. Only show the extra
// Essence the player can still earn by taking it.
export function integrationReward(lineage: Lineage, id: string) {
  const entry = entryIds.find(key => key === id)
  if (!entry || rank(lineage.entries[entry]) >= rank('integrated')) {
    return 0
  }
  return milestoneRewards.integrated
}

type Owned = { roster: readonly string[], mutations: readonly string[] }

export function advanceLineage(lineage: Lineage, owned: Owned, victory = false) {
  return record(lineage, [...owned.roster, ...owned.mutations], victory ? 'flourished' : 'integrated')
}

export function includesProgress(next: Lineage, previous: Lineage) {
  return entryIds.every(id => rank(next.entries[id]) >= rank(previous.entries[id]))
}

export function milestoneCount(lineage: Lineage) {
  return entryIds.reduce((sum, id) => sum + rank(lineage.entries[id]), 0)
}

export function earnedEssence(lineage: Lineage) {
  let total = 0
  for (const milestone of Object.values(lineage.entries)) {
    for (const step of milestones) {
      total += milestoneRewards[step]
      if (step === milestone) {
        break
      }
    }
  }
  return total
}

export function availableEssence(lineage: Lineage) {
  return lineage.catalysts.reduce((balance, id) => balance - catalysts[id].cost, earnedEssence(lineage))
}

export function canUnlock(lineage: Lineage, id: string): id is CatalystId {
  return catalystIds.some(key => key === id && !lineage.catalysts.includes(key)
    && availableEssence(lineage) >= catalysts[key].cost)
}

export function unlockCatalyst(lineage: Lineage, id: string): Lineage {
  if (!canUnlock(lineage, id)) {
    return lineage
  }
  return { ...lineage, catalysts: [...lineage.catalysts, id] }
}

export function validLineage(value: unknown): value is Lineage {
  if (!value || typeof value !== 'object') {
    return false
  }
  const { entries, catalysts: ids } = value as Lineage
  if (!entries || typeof entries !== 'object' || Array.isArray(entries)
    || !Array.isArray(ids) || ids.some(id => !catalystIds.includes(id)) || new Set(ids).size !== ids.length) {
    return false
  }

  return Object.entries(entries).every(([id, step]) => entryIds.includes(id as EntryId) && milestones.includes(step))
    && availableEssence({ entries, catalysts: ids }) >= 0
}
