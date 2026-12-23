import { counters, type CombatVersion, type EnemyKind, type Species } from './game.ts'
import type { Reef } from './layout.ts'
import { isOpener, type Opener } from './species.ts'

// A fork shares a gate. Only number routes that have their own map pin.
export function routeLabel(map: Reef, index: number) {
  if (map.entries.length > 1) {
    if (map.id === 'crown' && map.alternate === 8) {
      return `${index + 1} · ${['North', 'Center', 'South'][index]}`
    }
    const { x } = map.entries[index]
    const direction = x < 0 ? 'West' : x > 0 ? 'East' : 'Center'
    return `${index + 1} · ${direction}`
  }
  if (map.routes.length === 1) {
    return 'Gate'
  }
  if (map.id === 'kelp') {
    if (map.alternate === 7 || map.alternate === 8) {
      return index === 0 ? 'South' : 'North'
    }
    return index === 0 ? 'Basin' : 'North cut'
  }
  return index === 0 ? 'North rim' : 'South rim'
}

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

const openingEffects: Record<Opener, string> = {
  coral: 'Hits up to 4',
  drum: 'Accelerating fire',
  urchin: 'Long-range critical hits',
}

export function rosterResponse(enemy: EnemyKind, roster: readonly Species[], version: CombatVersion) {
  const counter = counters[enemy]
  if (version === 1 || roster.includes(counter)) {
    return
  }

  // Prefer a way to stop fast swimmers or reach a cluster. Break ties
  // in the player's recruitment order, just like the cards in the deck.
  const opener = roster.find(isOpener)
  if (!opener || counter !== 'coral') {
    const effects = counter === 'anemone' ? control : groups
    for (const kind of roster) {
      const effect = effects[kind]
      if (effect) {
        return { kind, effect }
      }
    }
  }

  // Keep the chosen opener's direct attack against crabs and puffers.
  if (opener) {
    return { kind: opener, effect: openingEffects[opener] }
  }
}
