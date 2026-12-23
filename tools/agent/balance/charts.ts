// Compare geometry in isolation. Keep the same school, opener, wallet and
// buying policy across the three charts, letting the pilot pick legal banks.
import { currentCharts, currentCombatVersion, expeditionRoute, type ReefId } from '../../../src/expeditionTypes.ts'
import { Game } from '../../../src/game.ts'
import { gardenCollision } from '../../../src/garden.ts'
import { battleMap } from '../../../src/layout.ts'
import { openers, type Species } from '../../../src/species.ts'
import { invest } from '../pace.ts'
import { Trial } from '../play.ts'

function compareCharts(reef: ReefId) {
  const index = expeditionRoute.indexOf(reef)
  const charts = currentCharts(reef).map(version => {
    const map = battleMap(reef, version)
    return { map, onRock: gardenCollision(map) }
  })

  for (let i = 0; i < 8; i++) {
    const seed = 106 + i * 239
    const layout = i % 2 ? 'spread' : 'compact'
    const pearls = [60, 180, 255, 300, 345][index]
    for (const opener of openers) {
      const partners: Species[] = i % 4 < 2 ? ['anemone', 'spore'] : ['clam', 'reed']
      const roster = [opener, ...partners.slice(0, index)]
      const outcomes = charts.map(({ map, onRock }) => {
        const trial = new Trial({ reef, seed, pearls, roster, catalysts: [], combatVersion: currentCombatVersion })
        const { colony, game } = trial.run
        trial.run.game = new Game(map, onRock, { seed, colony, encounters: game.encounters, combatVersion: currentCombatVersion })

        while (trial.phase === 'build' || trial.phase === 'reward') {
          const current = trial.run.game
          if (trial.phase === 'reward') {
            const gift = ['haste', 'power', 'reach'].find(id => current.rewards.some(r => r.id === id))
            trial.act('bless ' + gift)
          }
          invest(trial, layout)
          trial.act('go')
        }

        return {
          won: trial.phase === 'won', health: colony.health, wave: trial.waves.length,
          opening: trial.waves[0].board, firstLeak: trial.waves.find(w => w.hpAfter < w.hpBefore)?.wave,
        }
      })
      console.log(JSON.stringify({ reef, seed, layout, pearls, roster, outcomes }))
    }
  }
}

for (const reef of expeditionRoute) {
  if (process.argv.length === 2 || process.argv.includes(reef)) {
    compareCharts(reef)
  }
}
