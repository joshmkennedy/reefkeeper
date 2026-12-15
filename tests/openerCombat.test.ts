import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CombatStats, readableReport } from '../src/combatStats.ts'
import { Expedition } from '../src/expedition.ts'
import { Game, type CombatVersion, currentCombatVersion, type Enemy } from '../src/game.ts'
import { currentReef } from '../src/layout.ts'
import type { MutationId } from '../src/mutations.ts'
import { openers, type Opener } from '../src/species.ts'

const dt = 1 / 60
const route = Array.from({ length: 301 }, (_, i) => ({ x: i / 10 - 15, z: 0 }))
const reef = { ...currentReef, routes: [route], lanes: [route], entries: [route[0]], seed: route.at(-1)!, reefs: [] }

function swimmer(x: number, id = 100, hp = 500): Enemy {
  return {
    id, kind: 'dart', variant: 'standard', routeIndex: 0, x, z: 0, distance: x + 15,
    hp, maxHp: hp, speed: 0, heading: 0, crossed: new Set(), slow: 0, surge: 0,
  }
}

function battle(kind: Opener, z: number, ...mutations: MutationId[]) {
  return battleAt(currentCombatVersion, kind, z, ...mutations)
}

function battleAt(combatVersion: CombatVersion, kind: Opener, z: number, ...mutations: MutationId[]) {
  const colony = new Expedition({ seed: 1 }).colony
  colony.roster = [kind]
  colony.mutations = mutations
  const game = new Game(reef, undefined, { colony, encounters: [1, 2], combatVersion })
  assert.ok(game.plant({ x: 0, z }, kind))
  game.phase = 'wave'
  game.enemies = [swimmer(0)]
  game.report = new CombatStats(reef.id, game)
  return { game, plant: game.turrets[0], enemy: game.enemies[0], row: game.report.waves[0].plants[0] }
}

test('all openers cost the same to buy and upgrade and use the same target priorities', () => {
  for (const kind of openers) {
    const { game, plant, enemy } = battle(kind, 2)
    assert.equal(game.pearls, 30)
    assert.equal(game.upgradeCost(plant), 24)
    assert.ok(game.upgrade(plant.id))
    assert.equal(game.upgradeCost(plant), 42)

    const last = swimmer(-1, 101, 400)
    const first = swimmer(1, 102, 100)
    game.enemies.push(first, last)
    game.update(dt)
    assert.equal(game.fired[0].toId, first.id)
    assert.equal(game.openerTarget(plant), first)
    assert.ok(game.setTarget(plant.id, 'last'))
    assert.equal(game.openerTarget(plant), last)
    assert.ok(game.setTarget(plant.id, 'strong'))
    assert.equal(game.openerTarget(plant), enemy)
  }
})

test('Drum Kelp tightens the interval after three and six hits, even when changing targets', () => {
  const { game, plant, row, enemy } = battle('drum', 4)
  const lead = swimmer(1, 101, 15)
  game.enemies.push(lead)
  assert.equal(game.range('drum', 1), 5.3)
  const starts: number[] = []
  const charged: boolean[] = []
  for (let tick = 0; tick < 78; tick++) {
    game.update(dt)
    if (game.fired.length) {
      starts.push(tick)
      charged.push(!!game.fired[0].charged)
    }
  }
  assert.deepEqual(starts, [0, 15, 30, 42, 54, 66, 75])
  assert.deepEqual(charged, [false, false, false, false, false, false, true])
  assert.equal(lead.hp, 0)
  assert.equal(enemy.hp, 480)
  assert.equal(plant.beats, 6)
  assert.equal(plant.effectCount, 4)
  assert.equal(row.effects, 4)
  assert.equal(row.fullSpeed, 1)
  assert.equal(row.attacks, 7)
  assert.equal(row.damage, 35)
  assert.ok(readableReport(game.report!.waves))
})

test('a gap breaks the rhythm only above the limit and Echo Beat earns credit for a saved beat', () => {
  for (const echo of [false, true]) {
    const { game, plant, row, enemy } = battle('drum', 4, ...(echo ? ['echoBeat' as const] : []))
    game.update(0.5 + dt)
    assert.equal(plant.beats, 3)
    enemy.distance = 2
    game.update(0.8)
    assert.equal(plant.beats, 3)
    enemy.distance = 15
    game.update(dt)
    assert.equal(plant.beats, echo ? 4 : 1)
    assert.equal(row.triggers.echoBeat, echo ? 1 : undefined)

    enemy.distance = 2
    game.update(game.drumGap)
    assert.ok(plant.beats)
    game.update(dt)
    assert.equal(plant.beats, undefined)
    assert.equal(plant.lastBeat, undefined)
    enemy.distance = 15
    game.update(dt)
    assert.equal(plant.beats, 1)
    assert.equal(row.triggers.echoBeat, echo ? 1 : undefined)
  }
})

test('Glass Urchin charges on the 7-unit boundary and a close hit neither spends nor earns charge', () => {
  const { game, plant, row, enemy } = battle('urchin', 7)
  assert.equal(game.range('urchin', 1), 10.2)
  assert.equal(battleAt(13, 'urchin', 7).game.range('urchin', 1), 9.6)
  game.update(dt)
  assert.equal(plant.charge, 1)
  game.update(95 * dt)
  assert.equal(plant.charge, 2)

  const close = swimmer(0, 101)
  plant.z = 6.99
  enemy.distance = 16
  game.enemies.push(close)
  game.setTarget(plant.id, 'last')
  game.update(95 * dt)
  assert.equal(close.hp, 473)
  assert.equal(plant.charge, 2)
  assert.equal(game.fired[0].charged, false)

  game.setTarget(plant.id, 'first')
  game.update(95 * dt)
  assert.equal(plant.charge, 0)
  assert.equal(game.fired[0].charged, true)
  assert.equal(enemy.hp, 500 - 27 - 27 - 54)
  assert.equal(row.effects, 3)
  assert.equal(row.criticals, 1)
  assert.equal(plant.effectCount, 3)
})

for (const version of [13, 14] as const) {
  test('Prism Strike multiplies only the third distant hit before a Sunwell mark in v' + version, () => {
    const { game, enemy, row } = battleAt(version, 'urchin', 7, 'prismStrike')
    const other = swimmer(-1, 101)
    game.enemies.push(other)
    game.update(96 * dt)
    assert.equal(enemy.hp, 446)
    assert.equal(row.triggers.prismStrike, 0)
    enemy.mark = { bonus: 16, left: 2.4 }
    // In v14 the Sponge already broke the shield when applying this mark.
    enemy.arcShield = version === 13
    game.update(95 * dt)
    assert.equal(enemy.hp, 446 - (27 * 2.5 * 1.4 + 16))
    assert.equal(enemy.mark, undefined)
    assert.equal(enemy.arcShield, false)
    assert.equal(other.hp, 500)
    assert.equal(row.triggers.prismStrike, 1)
    assert.equal(row.criticals, 1)
    assert.ok(readableReport(game.report!.waves))
  })
}

test('a mid-wave checkpoint preserves both opener clocks and each wave ends with a fresh start', () => {
  for (const kind of ['drum', 'urchin'] as const) {
    const { game } = battle(kind, kind === 'drum' ? 3 : 7)
    game.update(1.7)
    const saved = game.snapshot()
    const resumed = new Game(reef, undefined, { colony: structuredClone(game.colony!), encounters: game.encounters }, saved)
    game.update(1.6)
    resumed.update(1.6)
    assert.deepEqual(resumed.snapshot(), game.snapshot())

    resumed.enemies[0].hp = 1
    resumed.update(2)
    assert.equal(resumed.phase, 'reward')
    const plant = resumed.turrets[0]
    assert.equal(plant.charge ?? 0, 0)
    assert.equal(plant.beats, undefined)
    assert.equal(plant.lastBeat, undefined)
    assert.ok(plant.effectCount)
  }
})

test('Overdrive counts only full-speed hits on one target, surviving a checkpoint', () => {
  const { game, row, plant, enemy } = battle('drum', 4, 'overdrive')
  while (row.attacks < 11) {
    game.update(dt)
  }
  assert.equal(row.triggers.overdrive, 0)
  assert.equal(plant.streak?.count, 5)
  const saved = game.snapshot()
  const resumed = new Game(reef, undefined, { colony: game.colony!, encounters: [1, 2] }, saved)
  game.update(9 * dt)
  resumed.update(9 * dt)
  assert.deepEqual(resumed.snapshot(), game.snapshot())
  assert.equal(row.triggers.overdrive, 1)
  assert.equal(enemy.hp, 500 - 55 - 5.75)
  game.enemies.push(swimmer(1, 101))
  game.update(9 * dt)
  assert.equal(plant.streak?.count, 1)
  assert.equal(plant.beats, 6)
  game.enemies.length = 0
  game.update(dt)
  assert.equal(plant.streak, undefined)
})

test('Splinter hits one other swimmer at the boundary without consuming a mark or multiplying Prism Strike', () => {
  const { game, row, plant } = battle('urchin', 7, 'splinter', 'prismStrike')
  const near = swimmer(-2.5, 101)
  near.mark = { bonus: 16, left: 2 }
  const far = swimmer(-2.6, 102)
  game.enemies.push(near, far)
  plant.charge = 2
  game.update(dt)
  assert.equal(row.triggers.splinter, 1)
  assert.equal(row.attacks, 1)
  assert.equal(near.hp, 500 - 0.4 * 27)
  assert.ok(near.mark)
  assert.equal(far.hp, 500)
  assert.equal(plant.charge, 0)
})
