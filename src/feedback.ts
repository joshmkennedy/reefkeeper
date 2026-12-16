import type { Expedition } from './expedition.ts'
import { species } from './species.ts'

// Keep this an explicit, human-readable allowlist. Never serialize a run,
// browser state, local journal, URLs or the underlying save.
export function feedbackText(run: Expedition, build: string, practice: boolean, comment = '') {
  const { game, seed, colony, result } = run
  const outcomes = { seed: 'Seed lost', stranded: 'Undefended', victory: practice ? 'Reef defended' : 'Victory' }
  const phases = {
    build: 'Preparing', reward: 'Choosing a blessing', wave: 'In combat',
    won: practice ? 'Reef defended' : 'Reef reclaimed', lost: 'Seed lost',
  }
  const state = result ? outcomes[result.reason] : phases[game.phase]
  const lines = [
    'Reefkeeper · ' + (practice ? 'Practice' : 'Expedition'),
    ...(game.discharge ? ['Experiment · Ember Crown discharge'] : []),
    'Build ' + build + ' · Combat ' + game.combatVersion + ' · Seed ' + seed,
    game.map.name + ' · Wave ' + game.wave + '/' + game.waveCount + ' · ' + state,
    'Seed health ' + game.health + '/' + game.maxHealth + ' · Pearls ' + game.pearls,
    'Roster · ' + colony.roster.map(kind => species[kind].name).join(', '),
  ]
  if (comment.trim()) {
    lines.push('', comment)
  }
  return lines.join('\n')
}
