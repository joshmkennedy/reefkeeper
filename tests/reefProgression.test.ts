import assert from 'node:assert/strict'
import { test } from 'node:test'
import { encounter, planWave, reefEncounters } from '../src/encounters.ts'
import { Expedition } from '../src/expedition.ts'
import { Game, killPearls } from '../src/game.ts'
import { battleMap, reefMaps } from '../src/layout.ts'
import { lateWaves, wavePlans } from '../src/schools.ts'

test('five-wave alternatives preserve the crowd and earnings while varying who arrives when', () => {
  for (const map of reefMaps) {
    const waves = wavePlans[map.id]
    assert.equal(waves.length, 5)
    let lastSize = 0
    for (const options of waves) {
      const schedules = options.map(id => planWave(id, map.routes.length))
      const first = schedules[0]
      assert.ok(first.length > lastSize)
      lastSize = first.length
      const bounty = (queue: typeof first) => queue.reduce((sum, spawn) => sum + killPearls[spawn.variant], 0)
      for (const queue of schedules) {
        assert.equal(queue.length, first.length)
        assert.equal(bounty(queue), bounty(first))
        assert.equal(new Set(queue.map(s => s.routeIndex)).size, map.routes.length)
        assert.equal(queue[0].at, 0)
        assert.ok(queue.every((s, i) => !i || s.at >= queue[i - 1].at))
      }
      if (map.id !== 'temple') {
        assert.equal(schedules.length, 2)
        assert.notDeepEqual(schedules[0], schedules[1])
      }
    }
  }
})

test('ten-wave reefs preserve the opening draws and extend the fixed route', () => {
  const run = new Expedition()
  assert.deepEqual(run.route, ['temple', 'kelp', 'ember', 'mirror', 'crown'])
  assert.equal(run.game.waveCount, 10)

  for (const map of reefMaps) {
    const plan = reefEncounters(map.id, run.seed)
    const opening = wavePlans[map.id]
    assert.ok(opening.every((options, i) => options.includes(plan[i])))
    assert.deepEqual(reefEncounters(map.id, run.seed, 4).slice(0, 5), reefEncounters(map.id, run.seed, 3))
    assert.deepEqual(plan.slice(5), lateWaves[map.id])
    assert.equal(new Set(plan).size, 10)
    for (const [index, id] of plan.slice(5).entries()) {
      const spawns = planWave(id, map.routes.length)
      const previous = encounter(plan[index + 4])
      assert.ok(spawns.length > previous.size)
      assert.ok(encounter(id).hpScale > previous.hpScale)
      assert.equal(spawns[0].at, 0)
      assert.equal(new Set(spawns.map(s => s.routeIndex)).size, map.routes.length)
    }
  }
})

test('Kelp introduces the cut gradually before the main school uses it on wave five', () => {
  const [basin, cut] = battleMap('kelp').routes
  assert.ok(cut.length < basin.length)
  const cutCounts = wavePlans.kelp.map(options =>
    options.map(id => planWave(id, 2).filter(spawn => spawn.routeIndex === 1).length),
  )
  assert.deepEqual(cutCounts, [[2, 2], [3, 3], [5, 5], [7, 8], [14, 19]])
})

test('Kelp swaps only the final two schools and keeps the schedule, routes and pearl budget', () => {
  const current = reefEncounters('kelp', 106)
  const prior = reefEncounters('kelp', 106, 15)
  assert.deepEqual(current.slice(0, 8), prior.slice(0, 8))
  assert.deepEqual(current.slice(-2), [98, 99])
  assert.deepEqual(reefEncounters('kelp', 106, 4).slice(-2), [68, 69])

  for (const version of [5, 7, 14, 15] as const) {
    assert.deepEqual(reefEncounters('kelp', 106, version).slice(-2), [93, 94])
  }
  for (const wave of [8, 9]) {
    const original = planWave(prior[wave], 2)
    const expected = original.map(spawn => ({
      ...spawn, kind: spawn.kind === 'dart' ? 'manta' : spawn.kind === 'jelly' ? 'crab' : spawn.kind,
    }))
    assert.equal(encounter(current[wave]).hpScale, encounter(prior[wave]).hpScale)
    assert.deepEqual(planWave(current[wave], 2), expected)
  }
})

test('Crown wave seven reroutes three crabs without changing their size, strength or release time', () => {
  const previous = reefEncounters('crown', 106, 14)
  const current = reefEncounters('crown', 106, 15)
  assert.equal(previous[6], 81)
  assert.equal(current[6], 97)
  assert.deepEqual(previous.filter(id => id !== 81), current.filter(id => id !== 97))
  assert.equal(encounter(previous[6]).hpScale, encounter(current[6]).hpScale)

  const old = planWave(previous[6], 3)
  const next = planWave(current[6], 3)
  assert.equal(next.length, old.length)
  const moved = []
  for (const [i, spawn] of next.entries()) {
    if (spawn.routeIndex !== old[i].routeIndex) {
      assert.equal(old[i].routeIndex, 2)
      assert.equal(spawn.routeIndex, 1)
      moved.push([spawn.kind, spawn.variant, spawn.at])
    }
    assert.deepEqual(spawn, { ...old[i], routeIndex: spawn.routeIndex })
  }
  assert.deepEqual(moved, [['crab', 'standard', 4], ['crab', 'standard', 5], ['crab', 'large', 9]])
})

test('revised waves keep the same budgets and leave older ten-wave expeditions intact', () => {
  for (const map of reefMaps) {
    for (const seed of [106, 2147483754]) {
      const previous = reefEncounters(map.id, seed, 4)
      const current = reefEncounters(map.id, seed, 5)
      const changed = current.flatMap((id, i) => id === previous[i] ? [] : [i + 1])
      assert.deepEqual(changed, map.id === 'temple' ? [7, 8, 9] : map.id === 'kelp' ? [5, 6, 7, 8, 9, 10] : [])
      for (const wave of changed) {
        const counts = (id: number) => {
          const arrivals = planWave(id, map.routes.length)
          return [arrivals.length, arrivals.reduce((sum, enemy) => sum + killPearls[enemy.variant], 0)]
        }
        assert.deepEqual(counts(current[wave - 1]), counts(previous[wave - 1]))
      }
    }
  }
})

test('version 7 retimes wave eight on Ember and Mirror with the same swimmers on each route', () => {
  for (const map of reefMaps) {
    const previous = reefEncounters(map.id, 106, 6)
    const current = reefEncounters(map.id, 106, 7)
    if (map.id !== 'ember' && map.id !== 'mirror') {
      assert.deepEqual(current, previous)
      continue
    }

    const ember = map.id === 'ember'
    assert.equal(previous[7], ember ? 72 : 77)
    assert.deepEqual(current, previous.with(7, ember ? 95 : 96))
    assert.equal(encounter(current[7]).hpScale, encounter(previous[7]).hpScale)

    const before = planWave(previous[7], map.routes.length)
    const after = planWave(current[7], map.routes.length)
    const roster = (queue: typeof before) => queue.map(s => [s.routeIndex, s.kind, s.variant].join('/')).sort()
    assert.deepEqual(roster(after), roster(before))
    assert.equal(after.find(s => s.kind === 'dart')?.at, ember ? 8 : 30)
    assert.equal(after.find(s => s.kind === 'eel')?.at, ember ? 13 : 24)
    assert.equal(after.find(s => s.routeIndex === 1)?.at, 0)
  }
})

test('short-route authored alternatives vary the threat without rerolling the pearl budget', () => {
  const plans = { kelp: new Set<string>(), ember: new Set<string>() }
  for (let seed = 0; seed < 4096; seed++) {
    for (const reef of ['kelp', 'ember'] as const) {
      plans[reef].add(reefEncounters(reef, seed, 2).join(','))
    }
  }
  for (const reef of ['kelp', 'ember'] as const) {
    assert.equal(plans[reef].size, 8)
    for (const plan of plans[reef]) {
      const sizes = plan.split(',').map(id => encounter(Number(id)).size)
      assert.deepEqual(sizes, reef === 'kelp' ? [17, 17, 27] : [21, 31, 37])
    }
  }
})

test('the north and south portraits match the actual swimmers after a mid-wave reload', () => {
  const map = battleMap('ember')
  for (const id of [9, 10, 11, 12, 13, 14]) {
    const colony = new Expedition({ seed: 0 }).colony
    const battle = { colony, encounters: [id] }
    const game = new Game(map, undefined, battle)
    const expected = game.routePreview
    assert.ok(game.start())
    assert.deepEqual(game.snapshot().queue, planWave(id, 2))
    game.update(1)
    const loaded = new Game(map, undefined, battle, game.snapshot())
    const seen = new Set<number>()
    const actual = [new Map<string, number>(), new Map<string, number>()]
    for (let frame = 0; frame < 240 && seen.size < encounter(id).size; frame++) {
      for (const enemy of loaded.enemies) {
        if (!seen.has(enemy.id)) {
          const counts = actual[enemy.routeIndex]
          counts.set(enemy.kind, (counts.get(enemy.kind) ?? 0) + 1)
          seen.add(enemy.id)
        }
      }
      loaded.update(0.25)
    }
    assert.deepEqual(actual, expected)
  }
})

function clear(run: Expedition) {
  assert.ok(run.start())
  assert.ok(run.update(180))
  if (run.game.phase === 'reward') {
    assert.ok(run.chooseBlessing(run.game.wave === 1 ? 0 : 1))
  }
}

function upgrade(run: Expedition, index: number) {
  assert.ok(run.game.upgrade(run.game.turrets[index].id))
}

function reachAtoll(seed: number) {
  const run = new Expedition({ seed, combatVersion: 2 })
  assert.ok(run.game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(run.game.plant({ x: 8, z: 0 }, 'coral'))
  clear(run)
  clear(run)
  assert.ok(run.choose('spore'))
  run.enterReef()
  assert.ok(run.game.plant({ x: -8, z: -5 }, 'spore'))
  upgrade(run, 0)
  clear(run)
  upgrade(run, 0)
  clear(run)
  clear(run)
  return run
}

test('moving one Coral changes which final school the defense handles better', () => {
  for (const seed of [963, 198]) {
    const run = reachAtoll(seed)
    assert.ok(run.choose('anemone'))
    run.enterReef()
    assert.ok(run.chooseBlessing(0))
    assert.ok(run.game.plant({ x: 29, z: -1 }, 'spore'))
    upgrade(run, 0)
    upgrade(run, 0)
    assert.ok(run.game.plant({ x: 31, z: -1 }, 'anemone'))
    upgrade(run, 1)
    clear(run)
    assert.ok(run.game.plant({ x: -23, z: 16 }, 'coral'))
    clear(run)
    upgrade(run, 2)

    const north = new Expedition({ saved: run.snapshot() })
    assert.ok(north.game.sell(north.game.turrets[2].id))
    assert.ok(north.game.plant({ x: -17, z: -12 }, 'coral'))
    upgrade(north, 2)
    assert.equal(run.colony.pearls, north.colony.pearls)
    const northHeavy = run.game.routePreview[0].has('crab')
    assert.equal(northHeavy, seed === 963)
    clear(run)
    clear(north)
    const [favored, other] = northHeavy ? [north, run] : [run, north]
    assert.equal(favored.result?.outcome, 'won')
    assert.ok(favored.colony.health > other.colony.health)
  }
})

test('a second Pod can take the place of a third species', () => {
  const run = reachAtoll(963)
  assert.ok(run.choose('stowaway'))
  run.enterReef()
  assert.ok(run.chooseBlessing(0))
  assert.ok(run.game.plant({ x: 28, z: -2 }, 'spore'))
  upgrade(run, 0)
  upgrade(run, 0)
  assert.ok(run.game.plant({ x: 29, z: -1 }, 'coral'))
  clear(run)
  assert.ok(run.game.plant({ x: 31, z: -1 }, 'spore'))
  upgrade(run, 2)
  clear(run)
  upgrade(run, 2)
  clear(run)
  assert.equal(run.result?.outcome, 'won')
})

test('a two-species colony can pay for every reef and win without Pods, sales or catalysts', () => {
  const run = new Expedition({ seed: 121, combatVersion: 2 })
  assert.ok(run.game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(run.game.plant({ x: 8, z: 0 }, 'coral'))
  clear(run)
  clear(run)
  assert.ok(run.choose('anemone'))
  run.enterReef()

  assert.ok(run.game.plant({ x: -8, z: -5 }, 'coral'))
  assert.ok(run.game.plant({ x: -9, z: -6 }, 'anemone'))
  upgrade(run, 0)
  clear(run)
  upgrade(run, 0)
  clear(run)
  clear(run)
  assert.ok(run.choose('conductiveTide'))
  run.enterReef()
  assert.ok(run.chooseBlessing(0))

  for (const [index, point] of [{ x: 28, z: -2 }, { x: 29, z: -1 }].entries()) {
    assert.ok(run.game.plant(point, 'anemone'))
    upgrade(run, index)
    upgrade(run, index)
  }
  assert.ok(run.game.plant({ x: 31, z: -1 }, 'coral'))
  clear(run)
  upgrade(run, 2)
  clear(run)
  assert.ok(run.game.plant({ x: 30, z: -3 }, 'anemone'))
  upgrade(run, 3)
  upgrade(run, 3)
  clear(run)
  assert.equal(run.result?.outcome, 'won')
})
