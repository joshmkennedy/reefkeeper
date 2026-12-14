export const waveBounty = 30
export const reefBounty = 100

export const gifts = {
  power: { id: 'power', name: 'Deep Current', description: 'All attacks deal 20% more damage.' },
  reach: { id: 'reach', name: 'Long Fronds', description: 'Every turret gains 1.3 range.' },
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
