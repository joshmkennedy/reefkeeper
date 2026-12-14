import type { ReefId } from './expeditionTypes.ts'

export const waveBounty = 30
export const reefBounty = 100
export const kelpPearlsByShopCurrency = { pearls: 125, shells: 135 }
export const shellBounties: Record<ReefId, number> = { temple: 3, kelp: 2, ember: 0 }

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
export const blessingOffers = [
  [gifts.power, gifts.reach, gifts.harvest],
  [gifts.haste, gifts.power, gifts.restore],
  [gifts.reach, gifts.harvest, gifts.haste],
  [gifts.power, gifts.haste, gifts.restore],
]

export type Reward = (typeof gifts)[keyof typeof gifts]
