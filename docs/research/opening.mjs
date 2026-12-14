// Run once per reef in its own Node process because garden geometry uses the active layout.
// node --experimental-strip-types docs/research/opening.mjs crown
import assert from 'node:assert/strict'
import { Scene } from 'three'

const id = process.argv[2]
assert.ok(['mirror', 'crown'].includes(id), 'Use mirror or crown')
globalThis.location = { search: '?level=' + id }
globalThis.history = { state: { defended: 4 } }
const { currentReef, terrainError } = await import('../../src/layout.ts')
const { Game, onRoute } = await import('../../src/game.ts')
const { createGarden } = await import('../../src/garden.ts')
assert.equal(currentReef.id, id)
const { onRock } = createGarden(new Scene())

const crown = id === 'crown'
const base = crown
  ? [
      [3, 20],
      [-1, 18],
      [2, 22],
    ]
  : [
      [-1, 3],
      [-1, 1],
      [-1, 5],
    ]
const xy = ([x, z]) => ({ x, z })
const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)

// Search near the reference group or 6 units into each approach. Favor
// coverage at the base range, breaking ties in integer scan order.
function sites(kind, spread, count) {
  const used = base.map(xy)
  const range = new Game(currentReef).range(kind, 1)
  const additions = []
  for (let i = 0; i < count; i++) {
    const route = currentReef.routes[i]
    const center = spread ? route[60] : used[0]
    const lanes = spread ? [route] : currentReef.routes
    let best
    let high = -1
    for (let x = Math.ceil(center.x - 5); x <= center.x + 5; x++) {
      for (let z = Math.ceil(center.z - 5); z <= center.z + 5; z++) {
        const point = { x, z }
        if (
          distance(point, center) > 5 ||
          used.some((p) => distance(p, point) < 1.35) ||
          terrainError(point, currentReef, onRock) ||
          onRoute(point, currentReef)
        ) {
          continue
        }

        const score = lanes.reduce(
          (sum, lane) => sum + lane.filter((p) => distance(p, point) <= range).length,
          0,
        )
        if (score > high) {
          best = point
          high = score
        }
      }
    }
    assert.ok(best)
    used.push(best)
    additions.push(best)
  }
  return additions
}

function play(points, kind, when, choices, recordTiming = true) {
  const g = new Game(currentReef, onRock)
  const plan = []
  function plant(index, kind) {
    assert.ok(g.plant(xy(base[index]), kind))
    plan.push(g.turrets.at(-1))
  }
  function add() {
    for (const point of points) {
      g.pearls += kind === 'anemone' ? 20 : 30
      assert.ok(g.plant(point, kind))
    }
  }
  plant(0, 'coral')
  plant(1, crown ? 'coral' : 'anemone')
  if (when === 1) {
    add()
  }
  let ticks = 0
  let wait = 0
  let first5
  let harm = 0
  for (let wave = 1; wave <= 5; wave++) {
    const start = ticks
    const hp = g.health
    let first
    assert.ok(g.start())
    while (g.phase === 'wave') {
      g.update(recordTiming ? 1 / 60 : 180)
      ticks++
      if (g.fired.length) {
        first ??= ticks - start
      }
    }
    wait += first ?? ticks - start
    harm += hp - g.health
    if (wave === 5) {
      first5 = first
    }
    if (g.phase !== 'reward') {
      break
    }
    assert.ok(g.choose(choices[wave - 1]))
    if (when === 2 && wave === 1 && !harm) {
      add()
    }

    const buys = crown ? [[0], [0], [1, 'anemone'], [1, 2]] : [['spore'], [0], [2], [0]]
    for (const item of buys[wave - 1]) {
      if (typeof item === 'string') {
        if (g.pearls < (item === 'spore' ? 35 : 20)) {
          return { stopped: true }
        }
        plant(2, item)
      } else if (!g.upgrade(plan[item].id)) {
        return { stopped: true }
      }
    }
  }
  return {
    health: g.health,
    harm,
    seconds: +(ticks / 60).toFixed(1),
    wait: +(wait / 60).toFixed(1),
    first5: +(first5 / 60).toFixed(1),
  }
}

const rows = []
for (const [grant, when] of [
  [0, 1],
  [20, 1],
  [30, 1],
  [30, 2],
  [60, 1],
  [90, 1],
]) {
  const kind = grant === 20 ? 'anemone' : 'coral'
  const count = grant === 20 ? 1 : grant / 30
  if (count > currentReef.entries.length) {
    continue
  }
  for (const spread of grant ? [false, true] : [false]) {
    const points = sites(kind, spread, count)
    const result = play(points, kind, when, crown ? [0, 0, 2, 2] : [0, 0, 0, 0])
    if (!grant) {
      assert.ok(!result.stopped)
    }
    const row = { grant, when, spread, sites: points.map((p) => [p.x, p.z].join(',')).join(' '), ...result }
    if (process.argv.includes('--sweep')) {
      const runs = Array.from({ length: 81 }, (_, i) =>
        play(points, kind, when, i.toString(3).padStart(4, '0').split('').map(Number), false),
      )
      row.wins = runs.filter((r) => r.health > 0).length
      row.unhurt = runs.filter((r) => !r.stopped && !r.harm).length
      row.shortfalls = runs.filter((r) => r.stopped).length
    }
    rows.push(row)
  }
}
console.table(rows)
