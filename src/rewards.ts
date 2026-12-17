import { keyedRandom } from './random.ts'
import type { CombatVersion, ReefId, ShopCurrency } from './expeditionTypes.ts'

export const waveBounty = 30
export const reefBounty = 100
export const kelpPearlsByShopCurrency = { pearls: 125, shells: 135 }
const shellBounties: Record<ReefId, number> = { temple: 3, kelp: 1, ember: 2, mirror: 2, crown: 0 }
const pearlBounties: Record<ReefId, number> = { temple: 85, kelp: 110, ember: 130, mirror: 155, crown: 100 }

export function shellReward(reef: ReefId, version: CombatVersion) {
  if (version < 3) {
    return reef === 'temple' ? 3 : reef === 'kelp' ? 2 : 0
  }
  return shellBounties[reef]
}

export function reefReward(reef: ReefId, version: CombatVersion, currency: ShopCurrency) {
  if (version < 3) {
    return reef === 'kelp' && version === 2 ? kelpPearlsByShopCurrency[currency] : reefBounty
  }
  if (reef === 'kelp' && version >= 22) {
    return pearlBounties.kelp + 20
  }
  if (reef === 'mirror' && version >= 14) {
    return pearlBounties.mirror + 30
  }
  return pearlBounties[reef]
}

function longFronds(amount: number) {
  return { id: 'reach', name: 'Long Fronds', description: `Every turret gains ${amount} range.`, amount } as const
}

export const emberFronds = longFronds(3)

export const gifts = {
  power: { id: 'power', name: 'Deep Current', description: 'All attacks deal 20% more damage.' },
  reach: longFronds(1.3),
  harvest: { id: 'harvest', name: 'Pearl Cache', description: 'Gain 30 pearls immediately.' },
  haste: { id: 'haste', name: 'Spring Tide', description: 'All turrets attack 20% faster.' },
  restore: { id: 'restore', name: 'New Bloom', description: 'Restore up to 4 seed health and gain 20 pearls.' },
} as const

export function blessingsBefore(wave: number, version: CombatVersion) {
  return version >= 6 ? Math.floor(wave / 2) : wave - 1
}

export function offersBlessingAfter(wave: number, version: CombatVersion) {
  return version < 6 || wave % 2 === 1
}

const blessingOffers = [
  [gifts.power, gifts.reach, gifts.harvest],
  [gifts.haste, gifts.power, gifts.restore],
  [gifts.reach, gifts.harvest, gifts.haste],
  [gifts.power, gifts.haste, gifts.restore],
  [gifts.reach, gifts.power, gifts.harvest],
  [gifts.power, gifts.haste, gifts.restore],
  [gifts.reach, gifts.haste, gifts.harvest],
  [gifts.power, gifts.reach, gifts.restore],
  [gifts.haste, gifts.power, gifts.harvest],
]

export type Reward = (typeof gifts)[keyof typeof gifts]

export function blessingChoices(seed: number, reef: ReefId, version: CombatVersion, pick: number) {
  if (version < 6) {
    return blessingOffers[pick]
  }

  // A separate draw per pick keeps saves and replays stable without storing
  // cards. Three distinct gifts always include at least one combat bonus.
  const random = keyedRandom(`blessing|${seed}|${reef}|${pick}`)
  const pool = Object.values(gifts)
  const choices: Reward[] = []
  while (choices.length < 3) {
    const index = Math.floor(random() * pool.length)
    choices.push(pool.splice(index, 1)[0])
  }
  return choices
}
