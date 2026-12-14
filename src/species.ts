export const species = {
  coral: { name: 'Arc Coral', cost: 30 },
  anemone: { name: 'Tide Anemone', cost: 20 },
  spore: { name: 'Spore Pod', cost: 35 },
}

export const speciesNotes: Record<Species, string> = {
  coral: 'Chains lightning. Repeated hits charge a stronger strike.',
  anemone: 'Pulses slow all swimmers in reach by 52% for one second.',
  spore: 'Spores burst after 0.35 seconds at the target’s original position.',
}

export type Species = keyof typeof species
export const speciesIds = Object.keys(species) as Species[]
