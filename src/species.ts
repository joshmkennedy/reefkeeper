export const species = {
  coral: { name: 'Arc Coral', cost: 30 },
  anemone: { name: 'Tide Anemone', cost: 20 },
  spore: { name: 'Spore Pod', cost: 35 },
  sponge: { name: 'Sunwell Sponge', cost: 20 },
  maw: { name: 'Reef Maw', cost: 30 },
  veil: { name: 'Venom Veil', cost: 30 },
  reed: { name: 'Snapreed', cost: 35 },
  clam: { name: 'Cradle Clam', cost: 25 },
  orchid: { name: 'Mirage Orchid', cost: 25 },
}

export const speciesNotes: Record<Species, string> = {
  coral: 'Chains lightning. Repeated hits charge a stronger strike.',
  anemone: 'Pulses slow all swimmers in reach by 52% for one second.',
  spore: 'Spores burst after 0.35 seconds at the target’s original position.',
  sponge: 'Marks nearby swimmers for 2.4s. Their next direct hit gains 8 damage plus 40% of the hit.',
  maw: 'Plant beside the route. Bites one swimmer and holds a survivor for 0.65s.',
  veil: 'Sweeps a 100° fan. Poison ticks every 0.5s for 3s. Another dose refreshes it.',
  reed: 'Fires a straight pressure wave through up to five swimmers.',
  clam: 'Two kills within 4 units feed a cutting. It pins one downstream survivor for 1.4s.',
  orchid: 'Strikes a passing swimmer and pulls it back 2.8 units. Once per swimmer.',
}

export type Species = keyof typeof species
export const speciesIds = Object.keys(species) as Species[]
// Distinct species per expedition, including the starting Arc Coral.
export const rosterLimit = 4

export function isSpecies(id: string): id is Species {
  return Object.hasOwn(species, id)
}

export type Rooted = Exclude<Species, 'coral' | 'anemone' | 'spore'>
export function rooted(kind: Species): kind is Rooted {
  return kind !== 'coral' && kind !== 'anemone' && kind !== 'spore'
}
