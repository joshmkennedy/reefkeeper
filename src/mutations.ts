import type { Species } from './game.ts'
import { currentCombatVersion, type ShopCurrency } from './expeditionTypes.ts'

export type Ability = {
  since?: number
  name: string
  description: string
  colonyBonus?: string
  kind?: Species
  requires: readonly Species[]
}

// A mutation applies to all current and future turrets of its species.
export const mutations = {
  overcharge: {
    since: 18, name: 'Overcharge', kind: 'coral', requires: ['coral'],
    description: 'Charged strikes give that Coral +50% attack speed for 2s. Once per 6s.',
  },
  burningSpore: {
    since: 18, name: 'Burning Spore', kind: 'spore', requires: ['spore'],
    description: 'Blasts have a 33% chance to scorch a 2-unit radius for 2s. Swimmers inside take 10% blast damage every 0.5s.',
  },
  feverTide: {
    since: 18, name: 'Fever Tide', kind: 'veil', requires: ['veil'],
    description: 'Each fresh Veil dose has a 25% chance to poison the nearest healthy swimmer within 2.5 units. No chains.',
  },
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
  sunrise: {
    since: 12, name: 'Sunrise', kind: 'sponge', requires: ['sponge'],
    description: 'An unused mark that ages for 1.2s adds 12 extra damage to the first direct hit.',
  },
  afterglow: {
    since: 12, name: 'Afterglow', kind: 'sponge', requires: ['sponge'],
    description: 'On death an unused mark passes one remaining use to the nearest unmarked swimmer within 3 units.',
  },
  sharedFeast: {
    since: 12, name: 'Shared Feast', kind: 'maw', requires: ['maw'],
    description: 'When an ally kills held prey, the jaw recovers as if it landed the killing bite.',
  },
  ambush: {
    since: 12, name: 'Ambush', kind: 'maw', requires: ['maw'],
    description: 'After 3s without biting, gain 1.6 reach for the next bite.',
  },
  brittleShell: {
    since: 12, name: 'Brittle Shell', kind: 'maw', requires: ['maw', 'sponge'],
    description: 'A bite that spends a mark sends a fragment behind the target up to 2.5 units for 40% bite damage.',
  },
  riptide: {
    since: 12, name: 'Riptide', kind: 'anemone', requires: ['anemone', 'maw'],
    description: 'A nonlethal bite on slowed prey reduces the wait until the next bite by 25%.',
  },
  counterpoint: {
    since: 12, name: 'Counterpoint', kind: 'drum', requires: ['drum'],
    description: 'Every sixth uninterrupted hit sends a half-strength tap to the nearest other swimmer in range.',
  },
  downbeat: {
    since: 12, name: 'Downbeat', kind: 'drum', requires: ['drum'],
    description: 'After rhythm expires, restart on beat three. The opening shot still starts on beat one.',
  },
  shellRhythm: {
    since: 12, name: 'Shell Rhythm', kind: 'drum', requires: ['drum', 'clam'],
    description: 'A hit on a Clam-pinned swimmer brings Drum to top speed. Once per pin.',
  },
  patientAim: {
    since: 12, name: 'Patient Aim', kind: 'urchin', requires: ['urchin'],
    description: 'After 2.5 seconds without prey in reach, the next needle gains 25% of normal damage.',
  },
  fracture: {
    since: 12, name: 'Fracture', kind: 'urchin', requires: ['urchin'],
    description: 'Critical hits leave a fissure for 2 seconds. The next direct hit adds 25% of a normal needle.',
  },
  refraction: {
    since: 12, name: 'Refraction', kind: 'urchin', requires: ['urchin', 'sponge'],
    description: 'If a distant needle spends a Sponge mark at zero charge, gain two charges instead of one.',
  },
  tidePool: {
    since: 12, name: 'Tide Pool', kind: 'anemone', requires: ['anemone'],
    description: 'Slowing fresh prey leaves a pool for 3s. The next different swimmer passing through is slowed for 0.75s.',
  },
  breakingWave: {
    since: 12, name: 'Breaking Wave', kind: 'anemone', requires: ['anemone'],
    description: 'The first pulse to catch a dashing puffer deals triple damage to it.',
  },
  driftingSeed: {
    since: 12, name: 'Drifting Seed', kind: 'spore', requires: ['spore'],
    description: 'The blast follows its original target up to 1.5 units along the route while in flight.',
  },
  seedBank: {
    since: 12, name: 'Seed Bank', kind: 'spore', requires: ['spore'],
    description: 'Blasts hitting at most one swimmer leave a seed for 3s. The next different swimmer triggers 40% damage.',
  },
  amberPearl: {
    since: 12, name: 'Amber Pearl', kind: 'sponge', requires: ['sponge', 'clam'],
    description: 'Pinning a marked swimmer shortens Clam regrowth by up to 1s per volley.',
  },
  splitShell: {
    since: 12, name: 'Split Shell', kind: 'clam', requires: ['clam'],
    description: 'Aim the second cutting at another route when possible. Pinning both routes shortens regrowth by up to 1s.',
  },
  sparePearl: {
    since: 12, name: 'Spare Pearl', kind: 'clam', requires: ['clam'],
    description: 'When only one swimmer is in reach, keep a second cutting ready for a different target for 2s.',
  },
  longStem: {
    since: 12, name: 'Long Stem', kind: 'orchid', requires: ['orchid'],
    description: 'Pull a lone swimmer an extra 1.5 units without taking more time.',
  },
  crossPollination: {
    since: 12, name: 'Cross Pollination', kind: 'orchid', requires: ['orchid'],
    description: 'When a pulled pair meets, the next direct hit on each within 1.5s gains 12 damage.',
  },
  reefPerfume: {
    since: 12, name: 'Reef Perfume', kind: 'orchid', requires: ['orchid', 'veil'],
    description: 'If one swimmer in a pulled pair is poisoned, share half the remaining dose with its partner.',
  },
  longDrift: {
    since: 12, name: 'Long Drift', kind: 'veil', requires: ['veil'],
    description: 'Poison lasts 1s longer. The two extra ticks deal 40% of normal tick damage.',
  },
  deepSaturation: {
    since: 12, name: 'Deep Saturation', kind: 'veil', requires: ['veil'],
    description: 'Renewing poison with the same Veil adds 0.5s per stack, up to 1s.',
  },
  afterbeat: {
    since: 12, name: 'Afterbeat', kind: 'veil', requires: ['veil', 'drum'],
    description: 'A top-speed Drum hit extends poison by one full tick. Once per swimmer.',
  },
  pearlGuide: {
    since: 12, name: 'Pearl Guide', kind: 'clam', requires: ['clam', 'reed'],
    description: 'A Snapreed crest crossing pinned prey travels 3 units farther. Still hits at most five.',
  },
  undertow: {
    since: 12, name: 'Undertow', kind: 'reed', requires: ['reed'],
    description: 'A crest with fewer than five hits returns for half damage against new targets.',
  },
  needlepoint: {
    since: 12, name: 'Needlepoint', kind: 'reed', requires: ['reed'],
    description: 'The first outbound hit at least 7 units along the crest gains 60% base damage.',
  },
  wideWake: {
    since: 12, name: 'Wide Wake', kind: 'reed', requires: ['reed', 'orchid'],
    description: 'Aim at prey being pulled by Orchid to widen that crest by 0.6 on each side.',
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

export const mutationSavings = 6

// Bonuses add within a category. The same definitions drive
// combat, the draft, the shop, Lineage and the agent's view of a card.
const bonusText = {
  discount: 'pearls off every upgrade',
  haste: 'attack speed',
  range: 'range',
  large: 'damage to large swimmers',
  slow: 'damage to slowed swimmers',
  held: 'damage to held or pulled swimmers',
  marked: 'damage to marked swimmers',
  poison: 'damage to poisoned swimmers',
  close: 'damage within 4 units',
  far: 'damage from 7+ units away',
}
type Bonus = keyof typeof bonusText
export const colonyBonuses: Partial<Record<MutationId, readonly [Bonus, number]>> = {
  forkedDischarge: ['discount', 2],
  sparePearl: ['discount', 2],
  overcharge: ['haste', 5],
  longArc: ['range', 4],
  downbeat: ['close', 10],
  shellRhythm: ['held', 15],
  patientAim: ['far', 10],
  refraction: ['far', 8],
  deepHold: ['slow', 6],
  breakingWave: ['large', 8],
  driftingSeed: ['range', 4],
  twinSuns: ['haste', 5],
  sunrise: ['large', 8],
  afterglow: ['marked', 12],
  sharedFeast: ['held', 15],
  splitShell: ['range', 4],
  longStem: ['close', 10],
  deepSaturation: ['poison', 10],
  pearlGuide: ['held', 15],
  wideWake: ['range', 4],
}

export function colonyStats(ids: readonly string[]) {
  const stats = { discount: 0, haste: 0, range: 0, large: 0, slow: 0, held: 0, marked: 0, poison: 0, close: 0, far: 0 }
  for (const id of ids) {
    const bonus = colonyBonuses[id as MutationId]
    if (bonus) {
      stats[bonus[0]] += bonus[1]
    }
  }
  return stats
}

function withBonus(card: Ability, [key, value]: readonly [Bonus, number]): Ability {
  const amount = key === 'discount' ? String(value) : '+' + value + '%'
  const colonyBonus = 'Colony · ' + amount + ' ' + bonusText[key] + '.'
  return { ...card, colonyBonus, description: card.description + ' ' + colonyBonus }
}

const hybrids = new Map(Object.entries(colonyBonuses).map(([id, bonus]) =>
  [id, withBonus(mutations[id as MutationId], bonus)]))

export function mutationInfo(id: string, version = currentCombatVersion): Ability | undefined {
  if (!Object.hasOwn(mutations, id)) {
    return undefined
  }
  const card = mutations[id as MutationId]
  if (version < 18) {
    if (id === 'deepSaturation') {
      return { ...card, description: 'Renewing poison from the same Veil adds 15% tick damage, up to twice.' }
    }
    return card
  }
  return hybrids.get(id) ?? card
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
