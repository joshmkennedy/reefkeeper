// Run from the repo root with node --experimental-strip-types docs/research/probe.mjs.
// Uses the exact placements and purchase order from tests/reefBattles.test.ts.
import assert from 'node:assert/strict'
import { Game, segment, species, onRoute } from '../../src/game.ts'
import { reefMaps, terrainError } from '../../src/layout.ts'

const plans = {
  temple: [
    [-18, -4],
    [-18, -7],
    [-20, -3],
  ],
  kelp: [
    [-23, -20],
    [-23, -22],
    [-21, -22],
  ],
  ember: [
    [-29, -2],
    [-30, 0],
    [-34, -3],
  ],
  mirror: [
    [-1, 3],
    [-1, 1],
    [-1, 5],
  ],
  crown: [
    [3, 20],
    [-1, 18],
    [2, 22],
  ],
}

const unaffordable = new Error('Cannot follow scripted purchases')

function run(map, choices, pod) {
  const game = new Game(map)
  const crown = map.id === 'crown'
  const times = []
  let kills = 0
  let farthest = 0
  let beforeFinal = 0
  let harm = 0
  let ticks = 0
  let sporeShots = 0

  function plant(i, kind) {
    const [x, z] = kind === 'spore' && pod ? pod : plans[map.id][i]
    if (game.pearls < species[kind].cost) {
      throw unaffordable
    }
    assert.ok(game.plant({ x, z }, kind))
  }

  function upgrade(i) {
    const tower = game.turrets[i]
    if (game.pearls < game.upgradeCost(tower)) {
      throw unaffordable
    }
    assert.ok(game.upgrade(tower.id))
  }

  plant(0, 'coral')
  plant(1, crown ? 'coral' : 'anemone')
  for (let wave = 1; wave <= 5; wave++) {
    if (wave === 5) {
      beforeFinal = game.pearls
    }
    assert.ok(game.start())
    let first
    const start = ticks
    const hp = game.health
    while (game.phase === 'wave') {
      game.update(1 / 60)
      ticks++
      kills += game.kills.length
      if (game.fired.length) {
        first ??= ticks - start
        sporeShots += game.fired.filter((s) => s.kind === 'spore').length
      }
      for (const enemy of game.enemies) {
        const length = (map.routes[enemy.routeIndex].length - 1) * segment
        farthest = Math.max(farthest, enemy.distance / length)
      }
    }
    times.push(first ?? ticks - start)
    harm += hp - game.health
    if (game.phase !== 'reward') {
      break
    }

    assert.ok(game.choose(choices[wave - 1]))
    if (crown) {
      upgrade(wave <= 2 ? 0 : 1)
      if (wave === 3) {
        plant(2, 'anemone')
      }
      if (wave === 4) {
        upgrade(2)
      }
    } else if (wave === 1) {
      plant(2, 'spore')
    } else {
      upgrade(wave === 3 ? 2 : 0)
    }
  }

  return {
    won: game.phase === 'won',
    harm,
    kills,
    sporeShots,
    health: game.health,
    beforeFinal,
    firstShotSeconds: times.map((t) => +(t / 60).toFixed(1)),
    preShotShare: Math.round((100 * times.reduce((sum, t) => sum + t, 0)) / ticks),
    waveSeconds: +(ticks / 60).toFixed(1),
    farthestLivePercent: +(100 * farthest).toFixed(1),
  }
}

// Move just the pod. At each tenth of lane one, use the nearest safe
// integer point at least 15 units from the starting coral. Skip sites
// more than five units off the desired stop, including the gate cluster.
function probePod(map) {
  const [x0, z0] = plans[map.id][0]
  const lane = map.routes[0]
  const rows = []
  for (let stop = 1; stop <= 9; stop++) {
    const p = lane[Math.round(((lane.length - 1) * stop) / 10)]
    const sites = []
    for (let x = Math.ceil(p.x - 5); x <= p.x + 5; x++) {
      for (let z = Math.ceil(p.z - 5); z <= p.z + 5; z++) {
        const distance = Math.hypot(x - p.x, z - p.z)
        if (
          distance <= 5 &&
          Math.hypot(x - x0, z - z0) >= 15 &&
          !terrainError({ x, z }, map) &&
          !onRoute({ x, z }, map)
        ) {
          sites.push({ x, z, distance })
        }
      }
    }

    const best = sites.sort((a, b) => a.distance - b.distance)[0]
    if (best) {
      const { x, z } = best
      const r = run(map, [0, 0, 0, 0], [x, z])
      rows.push({
        percent: stop * 10,
        x,
        z,
        health: r.health,
        shots: r.sporeShots,
        seconds: r.waveSeconds,
        first5: r.firstShotSeconds.at(-1),
      })
    }
  }
  console.table(rows)
}

for (const map of reefMaps) {
  const reference = run(map, map.id === 'crown' ? [0, 0, 2, 2] : [0, 0, 0, 0])
  assert.ok(reference.won && reference.kills === 104)
  if (process.argv.includes('--move-pod')) {
    if (map.id !== 'crown') {
      console.log(map.name, reference)
      probePod(map)
    }
    continue
  }

  const outcomes = []
  for (let i = 0; i < 81; i++) {
    const picks = i.toString(3).padStart(4, '0').split('').map(Number)
    try {
      outcomes.push(run(map, picks))
    } catch (error) {
      if (error !== unaffordable) {
        throw error
      }
    }
  }
  console.log(map.name, reference, {
    wins: outcomes.filter((r) => r.won).length,
    cleanWins: outcomes.filter((r) => r.won && !r.harm).length,
    losses: outcomes.filter((r) => !r.won).length,
    unaffordable: 81 - outcomes.length,
  })
}
