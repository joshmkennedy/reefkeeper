import assert from 'node:assert/strict'
import { JellyDischarge } from '../../../src/jellyDischarge.ts'
import { openers } from '../../../src/species.ts'
import { invest } from '../pace.ts'
import { Trial } from '../play.ts'

function fight(start: Trial, candidate: boolean) {
  const t = start.forkDecision()
  const { game } = t.run
  if (candidate) {
    game.discharge = new JellyDischarge()
  }

  const warnings: number[] = []
  const stops: { time: number, id: number }[] = []
  let fires = 0
  t.onEvent = (event, fields) => {
    if (event === 'dischargeWarning') {
      warnings.push(game.waveSeconds)
    } else if (event === 'discharge') {
      stops.push({ time: game.waveSeconds, id: Number(fields.turret) })
    } else if (event === 'fire') {
      fires++
    }
  }
  t.act('go')
  const { hpAfter, seconds, kills, leaks } = t.waves[0]
  return { hpAfter, seconds, kills, leaks, fires, warnings, stops }
}

for (const seed of [106, 2147483754]) {
  for (const opener of openers) {
    for (const isolated of [false, true]) {
      const start = new Trial({ seed, reef: 'ember', roster: [opener, 'anemone', 'spore'],
        pearls: process.argv.includes('--lean') ? 120 : 165, catalysts: [], combatVersion: 21 })
      const { game } = start.run
      invest(start, isolated ? 'spread' : 'compact', game.colony!.roster, 'mixed',
        p => !isolated || game.turrets.every(t => Math.hypot(p.x - t.x, p.z - t.z) > 6.4))
      const distances = game.turrets.flatMap((t, i) => game.turrets.slice(i + 1).map(u => Math.hypot(t.x - u.x, t.z - u.z)))
      assert.equal(Math.min(...distances) > 6.4, isolated)
      const base = fight(start, false)
      const test = fight(start, true)
      console.log(JSON.stringify({ seed, opener, isolated, actions: start.actions, base, test }))
    }
  }
}
