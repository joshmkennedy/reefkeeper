import type { Opener, Recruit } from '../../../src/species.ts'
import type { Formation } from '../pace.ts'

export type Plan = {
  id: number
  opener: Opener
  partners: Recruit[]
  cards: string[]
  layout: Formation
  third?: Recruit
}

// Numbers match docs/research/mutation-playtests.md. Missing cards stay
// missing on earlier game versions, so the control never gets a free upgrade.
const rows: [Opener, Recruit[], string[], Formation, Recruit?][] = [
  ['coral', ['anemone', 'spore'], ['pressureBloom', 'forkedDischarge'], 'compact'],
  ['coral', ['anemone', 'spore'], ['stowaway', 'driftingSeed'], 'pairs'],
  ['drum', ['clam', 'reed'], ['overdrive', 'shellRhythm'], 'compact'],
  ['drum', ['clam', 'reed'], ['undertow', 'pearlGuide'], 'pairs'],
  ['urchin', ['sponge', 'maw'], ['refraction', 'sunrise'], 'spread'],
  ['urchin', ['sponge', 'maw'], ['ambush', 'brittleShell'], 'pairs'],
  ['coral', ['orchid', 'veil'], ['reefPerfume', 'mirrorFan'], 'compact'],
  ['drum', ['orchid', 'veil'], ['afterbeat', 'deepSaturation'], 'pairs'],
  ['urchin', ['orchid', 'veil'], ['longStem', 'patientAim'], 'spread'],
  ['coral', ['maw', 'anemone'], ['riptide', 'sharedFeast'], 'pairs'],
  ['drum', ['sponge', 'clam'], ['amberPearl', 'twinSuns'], 'compact'],
  ['urchin', ['reed', 'orchid'], ['wideWake', 'splinter'], 'spread'],
  ['coral', ['anemone'], ['conductiveTide', 'deepHold', 'patientHunter'], 'compact', 'spore'],
  ['coral', ['spore'], ['stowaway', 'driftingSeed', 'longArc'], 'pairs', 'anemone'],
  ['drum', ['clam'], ['shellRhythm', 'overdrive', 'echoBeat'], 'compact', 'reed'],
  ['drum', ['veil'], ['afterbeat', 'deepSaturation', 'counterpoint'], 'pairs', 'orchid'],
  ['urchin', ['sponge'], ['refraction', 'prismStrike', 'splinter'], 'spread', 'maw'],
  ['urchin', ['reed'], ['patientAim', 'risingCrest', 'undertow'], 'spread', 'orchid'],
]

export const plans: Plan[] = rows.map(([opener, partners, cards, layout, third], i) => ({
  id: i + 1, opener, partners, cards, layout, third,
}))
