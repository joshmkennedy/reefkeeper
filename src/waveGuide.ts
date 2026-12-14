import { counters, type CombatVersion, type EnemyKind, type Species } from './game.ts'

// If the special counter is missing, show one ability the player can
// actually use. These describe the ordinary attack and grant no bonus.
const control: Partial<Record<Species, string>> = {
  clam: 'Pins up to 2',
  orchid: 'Pulls back',
  maw: 'Bites and holds',
}

const groups: Partial<Record<Species, string>> = {
  reed: 'Pierces up to 5',
  veil: 'Sweeps a 100° fan',
  sponge: 'Marks a group',
  anemone: 'Slows a group',
  clam: 'Pins up to 2',
  orchid: 'Pulls up to 2',
}

export function rosterResponse(enemy: EnemyKind, roster: readonly Species[], version: CombatVersion) {
  const counter = counters[enemy]
  if (version === 1 || roster.includes(counter)) {
    return
  }

  // Prefer a way to stop fast swimmers or reach a cluster. Break ties
  // in the player's recruitment order, just like the cards in the deck.
  const effects = counter === 'anemone' ? control : groups
  for (const kind of roster) {
    const effect = effects[kind]
    if (effect) {
      return { kind, effect }
    }
  }
  if (roster.includes('coral')) {
    return { kind: 'coral' as const, effect: 'Hits up to 4' }
  }
}
