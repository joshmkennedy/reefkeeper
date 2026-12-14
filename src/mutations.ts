import type { Species } from './game.ts'

export type Ability = {
  name: string
  description: string
  kind?: Species
  requires: readonly Species[]
}

// A mutation applies to all current and future turrets of its species.
export const mutations = {
  patientHunter: {
    name: 'Patient Hunter',
    description: 'Every third Coral strike on the same swimmer deals double damage to its primary target.',
    kind: 'coral',
    requires: ['coral'],
  },
  forkedDischarge: {
    name: 'Forked Discharge',
    description: 'A charged Coral strike can reach a fifth swimmer for 10% of its charged damage.',
    kind: 'coral',
    requires: ['coral'],
  },
  longArc: {
    name: 'Long Arc',
    description: 'Lightning jumps reach 1 unit farther, bridging gaps between schools.',
    kind: 'coral',
    requires: ['coral'],
  },
  stormRelay: {
    name: 'Storm Relay',
    description: 'Your first Coral sends a spark on each charged strike. Your second gets +50% base damage on its next direct hit within 6 seconds.',
    kind: 'coral',
    requires: ['coral'],
  },
  deepHold: {
    name: 'Deep Hold',
    description: 'Tide Anemones slow large swimmers for an extra half second.',
    kind: 'anemone',
    requires: ['anemone'],
  },
  conductiveTide: {
    name: 'Conductive Tide',
    description: 'A charged Coral strike deals 25% more damage to a slowed primary target.',
    kind: 'coral',
    requires: ['coral', 'anemone'],
  },
  giantBloom: {
    name: 'Giant Bloom',
    description: 'Spore Pods aimed at large swimmers gain 1 unit of blast radius.',
    kind: 'spore',
    requires: ['spore'],
  },
  pressureBloom: {
    name: 'Pressure Bloom',
    description: 'Spore blasts deal 25% more damage to swimmers slowed by Tide Anemones.',
    kind: 'spore',
    requires: ['spore', 'anemone'],
  },
  stowaway: {
    name: 'Stowaway',
    description: 'A survivor of each Pod blast carries a bud. A direct Coral hit bursts it for half the Pod’s damage in a small area.',
    kind: 'spore',
    requires: ['coral', 'spore'],
  },
} as const satisfies Record<string, Ability>

export const supports = {
  power: {
    name: 'Deep Current',
    description: 'All turrets deal 15% more damage next wave.',
    requires: [],
  },
  reach: {
    name: 'Long Fronds',
    description: 'All turrets gain 1 unit of range next wave.',
    requires: [],
  },
  haste: {
    name: 'Spring Tide',
    description: 'All turrets attack 15% faster next wave.',
    requires: [],
  },
  borrowedTide: {
    name: 'Borrowed Tide',
    description: 'Once this reef, divert one Anemone pulse to a chosen spot on the route. The Anemone skips its home pulse.',
    kind: 'anemone',
    requires: ['anemone'],
  },
} as const satisfies Record<string, Ability>

export type MutationId = keyof typeof mutations
export type SupportId = keyof typeof supports

export function mutationInfo(id: string): Ability | undefined {
  return Object.hasOwn(mutations, id) ? mutations[id as MutationId] : undefined
}

export function supportInfo(id: string): Ability | undefined {
  return Object.hasOwn(supports, id) ? supports[id as SupportId] : undefined
}
