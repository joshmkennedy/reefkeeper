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
  drum: { name: 'Drum Kelp', cost: 30 },
  urchin: { name: 'Glass Urchin', cost: 30 },
}

// Recruit descriptions are part of saved shop and evolution offers.
export const originalNotes: Record<Species, string> = {
  coral: 'Chains lightning. Repeated hits charge a stronger strike.',
  drum: 'Fires faster after 3 and 6 hits. A gap over 0.8s breaks the rhythm.',
  urchin: 'Every third hit from 7 units or farther deals double damage. Close hits keep the charge.',
  anemone: 'Pulses slow all swimmers in reach by 52% for one second.',
  spore: 'Spores burst after 0.35 seconds at the target’s original position.',
  sponge: 'Marks nearby swimmers for 2.4s. Their next direct hit gains 8 damage plus 40% of the hit.',
  maw: 'Plant beside the route. Bites one swimmer and holds a survivor for 0.65s.',
  veil: 'Sweeps a 100° fan. Poison ticks every 0.5s for 3s. Another dose refreshes it.',
  reed: 'Fires a straight pressure wave through up to five swimmers.',
  clam: 'Two kills within 4 units feed a cutting. It pins one downstream survivor for 1.4s.',
  orchid: 'Strikes a passing swimmer and pulls it back 2.8 units. Once per swimmer.',
}

export const speciesNotes: Record<Species, string> = {
  ...originalNotes,
  spore: 'Bursts after 0.35s at the original spot. Damage falls to 40% at the edge.',
  sponge: 'Marks nearby swimmers for 2.4s. Their next direct hit gains 16 damage plus 40% of the hit.',
  maw: 'Bites from beside the route. Holds survivors for 0.65s. A kill halves the wait for its next bite.',
  reed: 'Fires a straight wave 2.3 units wide through up to 5 swimmers.',
  clam: 'Pins up to 2 downstream swimmers for 1.4s. Regrows in 4s, faster with nearby kills.',
  orchid: 'Pulls up to 2 nearby swimmers together along their route. Once per swimmer.',
}

// Each tally describes one plant since it was placed. Coral instead shows
// its live charge and relay state.
export const tallyNames = {
  drum: 'Fast hits', urchin: 'Far hits',
  anemone: 'Slows', spore: 'Blast hits', sponge: 'Marks used', maw: 'Bites',
  veil: 'Doses', reed: 'Crest hits', clam: 'Pins', orchid: 'Pulls',
}

export type Species = keyof typeof species
export const speciesIds = Object.keys(species) as Species[]
export const openers = ['coral', 'drum', 'urchin'] as const
export type Opener = typeof openers[number]
export type Recruit = Exclude<Species, Opener>

export function isOpener(kind: Species): kind is Opener {
  return openers.includes(kind as Opener)
}

export const recruits: Species[] = speciesIds.filter(kind => !isOpener(kind))

// Distinct species per expedition, including the chosen opener.
export const rosterLimit = 4
export const repeatUpgradeFee = 18

export function isSpecies(id: string): id is Species {
  return Object.hasOwn(species, id)
}

// Hovering a route dot changes the attack preview for these turrets.
export function supportsAttackPreview(kind: string | undefined) {
  return kind === 'veil' || kind === 'reed' || kind === 'spore' || kind === 'coral'
}

export type Rooted = Exclude<Species, Opener | 'anemone' | 'spore'>
export function rooted(kind: Species): kind is Rooted {
  return !isOpener(kind) && kind !== 'anemone' && kind !== 'spore'
}
