import { crestSpeed, pierce, rootedAttacks } from '../src/rooted.ts'
import { summarize, type Evidence } from '../src/playtestReport.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, type Enemy, type Species } from '../src/game.ts'
import { currentReef } from '../src/layout.ts'
import { speciesIds, rooted } from '../src/species.ts'
import { Expedition } from '../src/expedition.ts'
import { createTurret } from '../src/creatures.ts'
import { turretMotion } from '../src/turretMotion.ts'
import { practiceRun } from '../src/practice.ts'
import type { Mesh } from 'three'

const dt = 1 / 60
const route = Array.from({ length: 301 }, (_, index) => ({ x: index / 10 - 15, z: 0 }))
const map = { ...currentReef, routes: [route], lanes: [route], entries: [route[0]], seed: route.at(-1)!, reefs: [] }

function swim(x: number, hp = 100, speed = 0): Enemy {
  return { kind: 'dart', variant: 'standard', routeIndex: 0, x, z: 0, distance: x + 15,
    hp, maxHp: hp, speed, heading: 0, id: 0, crossed: new Set(), slow: 0, surge: 0, boosted: false }
}

function battle(...swimmers: Enemy[]) {
  const colony = new Expedition({ seed: 1 }).colony
  colony.pearls = 500
  colony.roster = [...speciesIds]
  const game = new Game(map, undefined, { colony, encounters: [1] })
  game.phase = 'wave'
  game.enemies = swimmers.map((enemy, i) => Object.assign(enemy, { id: 100 + i }))
  return game
}

function plant(game: Game, kind: Species, x: number, z = 0) {
  assert.equal(game.placementError({ x, z }, kind), null)
  assert.ok(game.plant({ x, z }, kind))
  return game.turrets.at(-1)!
}

function close(a: number, b: number) {
  assert.ok(Math.abs(a - b) < 1e-6, a + ' vs ' + b)
}

test('a Maw beside the lane can stop passing prey without taking crossing damage', () => {
  const swimmer = swim(-5, 100, 4)
  const game = battle(swimmer)
  const maw = plant(game, 'maw', 0, 2.67)
  assert.equal(maw.exposed, false)
  game.update(0.5)
  assert.equal(swimmer.hp, 100)
  game.update(0.25)
  assert.equal(swimmer.hp, 62)
  assert.equal(swimmer.control?.kind, 'maw')
  const caught = swimmer.distance
  game.update(0.4)
  close(swimmer.distance, caught)
  game.update(1)
  assert.ok(swimmer.distance > caught)
  assert.equal(maw.hp, maw.maxHp)
})

test('Sunwell marks at release. One bite spends one mark and grips a survivor', () => {
  const first = swim(1), next = swim(-1)
  const game = battle(first, next)
  const events: Evidence[] = []
  game.observe = (type, fields) => events.push({ type, ...fields, run: 'test', seed: 1, reef: 'lab',
    wave: 1, t: game.waveSeconds, mode: 'check', build: 'test', at: 0 })
  plant(game, 'sponge', 0, 2)
  game.update(0.2)
  assert.equal(first.mark, undefined)
  game.update(dt)
  assert.equal(next.mark?.bonus, 8)
  plant(game, 'maw', 0)
  game.update(dt)
  close(first.hp, 38.8)
  assert.equal(summarize(events).pairs.find(row => row.pair.includes('Maw'))?.contacts, 1)
  assert.equal(first.mark, undefined)
  assert.equal(first.control?.kind, 'maw')
  assert.ok(next.mark)
  game.update(0.65)
  assert.ok(first.immune)
  assert.equal(first.control, undefined)
})

test('Coral jumps, Tide and poison leave marks for later direct hits', () => {
  const a = swim(0), b = swim(-2)
  const game = battle(a, b)
  plant(game, 'sponge', 0, 2)
  game.update(0.25)
  plant(game, 'coral', 2)
  game.update(dt)
  close(a.hp, 80.8)
  close(b.hp, 98)
  assert.ok(b.mark)
  plant(game, 'anemone', -1, 1)
  plant(game, 'veil', -4)
  game.update(0.75)
  assert.ok(b.mark && b.poison && b.slow)
})

test('a single Veil dose delivers six ticks and a pull supplies enough travel time for the last one', () => {
  function trial(pull: boolean, shifted: boolean) {
    const target = swim(shifted ? 4.08 : 1.28, 34, 5.6)
    const game = battle(target)
    const veil = plant(game, 'veil', target.x - 1)
    game.update(0.25)
    assert.ok(target.poison)
    game.sell(veil.id)
    if (pull) plant(game, 'orchid', target.x + 1.8, 1.5)
    game.update(5)
    return [target.hp, game.health]
  }
  assert.deepEqual(trial(false, false), [18, 9])
  assert.deepEqual(trial(true, false), [-2, 10])
  assert.deepEqual(trial(true, true), [2, 9])
})

test('overlapping poison refreshes the stronger dose without delaying the next tick', () => {
  const prey = swim(1)
  const game = battle(prey)
  plant(game, 'veil', -1)
  game.update(0.4)
  const second = plant(game, 'veil', -3)
  game.upgrade(second.id)
  game.update(0.34)
  close(prey.hp, 92.6)
  assert.ok(prey.poison!.left > 2.8)
  game.update(1.5)
  close(prey.hp, 70.4)
})

test('a reed locks its line, hits five distinct swimmers, and keeps traveling after sale and reload', () => {
  const pack = [1, 2, 3, 4, 5, 6].map(x => swim(x))
  const game = battle(...pack)
  const reed = plant(game, 'reed', 0)
  game.update(0.32)
  assert.equal(pack[0].hp, 84)
  game.sell(reed.id)
  const resumed = new Game(map, undefined, { colony: structuredClone(game.colony!), encounters: [1] }, game.snapshot())
  game.update(1)
  resumed.update(1)
  assert.deepEqual(game.snapshot(), resumed.snapshot())
  assert.deepEqual(pack.map(e => e.hp), [84, 84, 84, 84, 84, 100])
})

test('an eel crossing during windup interrupts the fan, mark and crest', () => {
  for (const kind of ['sponge', 'veil', 'reed'] as const) {
    const eel = swim(-1.15, 100, 5)
    eel.kind = 'eel'
    const game = battle(eel)
    plant(game, kind, 0)
    game.update(0.8)
    assert.equal(eel.hp, 100)
    assert.ok(!eel.mark && !eel.poison)
    assert.ok(game.disabled(game.turrets[0]))
  }
})

test('a Clam harvests two nearby deaths, spends one cutting and pins a downstream survivor', () => {
  const prey = swim(4), a = swim(0, 2), b = swim(-1, 2)
  const game = battle(prey, a, b)
  const clam = plant(game, 'clam', 0, 1.5)
  game.update(0.5)
  assert.equal(game.shots.length, 0)
  plant(game, 'anemone', -3)
  game.update(2 * dt)
  assert.equal(clam.food, 0)
  assert.ok(game.shots.some(s => s.kind === 'clam'))
  game.sell(clam.id)
  game.update(0.4)
  assert.equal(prey.control?.kind, 'clam')
  assert.equal(prey.hp, 90)
})

test('pinning the lead crab keeps the second Snapreed shot facing upstream', () => {
  function volley(fed: boolean) {
    const crabs = [3, 5.464, 7.928].map(x => Object.assign(swim(-x - 1.12, 343, 2.8), { kind: 'crab' as const }))
    const game = battle(...crabs)
    const clam = plant(game, 'clam', -7.5, 1.5)
    if (fed) clam.food = 2
    game.update(0.4)
    plant(game, 'reed', 0)
    game.update(2.1)
    return crabs.reduce((sum, c) => sum + 343 - c.hp, 0)
  }
  assert.equal(volley(false), 64)
  assert.equal(volley(true), 106)
})

test('all six models animate independent poses at each growth stage in one mesh', () => {
  for (const kind of speciesIds.filter(rooted)) {
    const shapes = new Set()
    for (const level of [1, 2, 3]) {
      const model = createTurret(kind, level)
      const twin = createTurret(kind, level)
      const mesh = model.root.children[0].children[0] as Mesh
      shapes.add(mesh.geometry)
      assert.equal(model.root.children[0].children.length, 1)
      assert.equal(mesh.geometry, (twin.root.children[0].children[0] as Mesh).geometry)
      const motion = turretMotion(kind, model.root)
      motion.fire(0, { x: 1, z: 1 })
      model.animate(0.17)
      motion.update(0.17)
      assert.ok(mesh.morphTargetInfluences!.slice(1).some(weight => weight > 0))
      assert.ok(mesh.geometry.morphAttributes.position!.every(attr => attr.array.every(Number.isFinite)))
    }
    assert.equal(shapes.size, 3)
  }
})

test('a practice retry restores the budget, all nine species and the same school', () => {
  const run = practiceRun('kelp', () => false)
  run.colony.pearls = 0
  const retry = practiceRun('kelp', () => false)
  assert.equal(retry.colony.pearls, 210)
  assert.equal(retry.colony.roster.length, 9)
  assert.deepEqual(retry.game.encounters, run.game.encounters)
})

test('overlapping mantas share a single hit once, then release the remaining damage on death', () => {
  const dart = swim(1), guard = swim(-1, 4), far = swim(-2)
  guard.kind = far.kind = 'manta'
  const game = battle(dart, guard, far)
  plant(game, 'maw', 2, 1)
  game.update(dt)
  assert.equal(guard.hp, 0)
  assert.equal(far.hp, 100)
  assert.equal(dart.hp, 66)
  assert.equal(dart.shelteredBy, far.id)
  assert.equal(game.kills.length, 1)
})

test('a swimmer moving with the Snapreed crest takes one hit at contact', () => {
  const swimmer = swim(1)
  swimmer.previousX = 0
  const dt = 1 / crestSpeed
  const shot = {
    id: 1, kind: 'reed' as const, contacts: [], age: rootedAttacks.reed.duration + dt, radius: 9,
    from: { x: 0, z: 0 }, to: { x: 1, z: 0 }, fromId: 3, toId: 0, fromTower: true, duration: 1,
  }
  let hits = 0
  for (let i = 0; i < 2; i++) {
    pierce(shot, [swimmer], dt, 16, () => { hits++ })
  }
  assert.equal(hits, 1)
})
