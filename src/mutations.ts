import type { Species } from './game.ts'
import type { ShopCurrency } from './expeditionTypes.ts'

export type Ability = {
  since?: number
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
  twinSuns: {
    name: 'Twin Suns',
    description: 'Each Sunwell Sponge mark empowers two direct hits within its original 2.4 seconds.',
    kind: 'sponge',
    requires: ['sponge'],
  },
  giantBite: {
    name: 'Giant Bite',
    description: 'Reef Maw bites deal 50% more damage to large swimmers.',
    kind: 'maw',
    requires: ['maw'],
  },
  risingCrest: {
    name: 'Rising Crest',
    description: 'Snapreed waves gain 25% of their starting damage per swimmer hit, up to double damage on the fifth.',
    kind: 'reed',
    requires: ['reed'],
  },
  pearlFeast: {
    name: 'Pearl Feast',
    description: 'A kill within 6 units of Cradle Clam doubles the damage of its next volley.',
    kind: 'clam',
    requires: ['clam'],
  },
  soloBloom: {
    name: 'Solo Bloom',
    description: 'When Mirage Orchid draws in just one swimmer, its strike deals 2.5× damage.',
    kind: 'orchid',
    requires: ['orchid'],
  },
  mirrorFan: {
    name: 'Mirror Fan',
    description: 'Venom Veil sweeps two 100° fans at once, one ahead and one behind.',
    kind: 'veil',
    requires: ['veil'],
  },
  echoBeat: {
    name: 'Echo Beat',
    description: 'Drum Kelp keeps its rhythm for 1.6 seconds between hits, up from 0.8.',
    kind: 'drum',
    requires: ['drum'],
  },
  prismStrike: {
    name: 'Prism Strike',
    description: 'Every third long-range Glass Urchin hit deals 2.5× damage instead of double.',
    kind: 'urchin',
    requires: ['urchin'],
  },
  overdrive: {
    since: 11, name: 'Overdrive', kind: 'drum', requires: ['drum'],
    description: 'At top speed, the sixth hit on the same swimmer and each hit after it deal 15% more damage.',
  },
  splinter: {
    since: 11, name: 'Splinter', kind: 'urchin', requires: ['urchin'],
    description: 'Critical hits send a shard into the nearest other swimmer within 2.5 units for 40% of a normal needle.',
  },
} as const satisfies Record<string, Ability>

export const supports = {
  power: {
    name: 'Deep Current',
    description: 'All turrets deal 15% more damage this reef.',
    requires: [],
  },
  reach: {
    name: 'Long Fronds',
    description: 'All turrets gain 1 unit of range this reef.',
    requires: [],
  },
  haste: {
    name: 'Spring Tide',
    description: 'All turrets attack 15% faster this reef.',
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

// Pearl shops save the original one-wave text alongside the quoted price.
const waveSupport: Partial<Record<SupportId, string>> = {
  power: 'All turrets deal 15% more damage next wave.',
  reach: 'All turrets gain 1 unit of range next wave.',
  haste: 'All turrets attack 15% faster next wave.',
}

export function supportInfo(id: string, currency: ShopCurrency = 'shells'): Ability | undefined {
  if (!Object.hasOwn(supports, id)) {
    return undefined
  }
  const ability = supports[id as SupportId]
  const description = currency === 'pearls' && waveSupport[id as SupportId]
  return description ? { ...ability, description } : ability
}
