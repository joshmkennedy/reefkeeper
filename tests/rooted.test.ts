import { crestSpeed, pierce, rootedAttacks } from '../src/rooted.ts'
import { summarize, type Evidence } from '../src/playtestReport.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, type Enemy, type Species, type CombatVersion } from '../src/game.ts'
import { battleMap, currentReef } from '../src/layout.ts'
import { laneMarkers } from '../src/actors.ts'
import { speciesIds, rooted } from '../src/species.ts'
import { Expedition } from '../src/expedition.ts'
import { createTurret } from '../src/creatures.ts'
import { turretMotion } from '../src/turretMotion.ts'
import { practiceRun } from '../src/practice.ts'
import { CombatStats, combatCsv, readableReport, summarizeCombat } from '../src/combatStats.ts'
import type { Mesh } from 'three'

const dt = 1 / 60
const route = Array.from({ length: 301 }, (_, index) => ({ x: index / 10 - 15, z: 0 }))
const map = { ...currentReef, routes: [route], lanes: [route], entries: [route[0]], seed: route.at(-1)!, reefs: [] }

function swim(x: number, hp = 100, speed = 0): Enemy {
  return { kind: 'dart', variant: 'standard', routeIndex: 0, x, z: 0, distance: x + 15,
    hp, maxHp: hp, speed, heading: 0, id: 0, crossed: new Set(), slow: 0, surge: 0, boosted: false }
}

function battle(...swimmers: Enemy[]) {
  return field(2, ...swimmers)
}

function field(combatVersion: CombatVersion, ...swimmers: Enemy[]) {
  const colony = new Expedition({ seed: 1 }).colony
  colony.pearls = 500
  colony.roster = [...speciesIds]
  const game = new Game(map, undefined, { colony, encounters: [1], combatVersion })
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

function mutationBattle(id: string, ...swimmers: Enemy[]) {
  const game = battle(...swimmers)
  game.colony!.mutations = [id]
  const triggers: number[] = []
  game.observe = (type, fields) => {
    if (type === 'trigger' && fields.ability === id) {
      triggers.push(Number(fields.victim))
    }
  }
  return { game, triggers }
}

test('Stormcoils resist primary and chained lightning until another species connects', () => {
  const first: Enemy = { ...swim(1), kind: 'eel', arcShield: true }
  const next: Enemy = { ...swim(-1), kind: 'eel', arcShield: true }
  const game = field(8, first, next)
  plant(game, 'coral', 0, 2)
  game.update(dt)
  close(first.hp, 99.2)
  close(next.hp, 99.8)
  assert.equal(first.arcShield, true)
  assert.equal(next.arcShield, true)

  plant(game, 'anemone', 5, 2)
  game.update(dt)
  assert.equal(first.arcShield, false)
  assert.equal(next.arcShield, true)
  game.update(0.56)
  close(first.hp, 99.2 - 4 - 8)
  close(next.hp, 99.6)
})

test('Stormcoil shields withstand either new opener until a recruit lands a hit, preserving older expeditions', () => {
  for (const kind of ['drum', 'urchin'] as const) {
    for (const version of [13, 14] as const) {
      const eel: Enemy = { ...swim(1), kind: 'eel', arcShield: true }
      const game = field(version, eel)
      const plantId = plant(game, kind, 0, 2).id
      const hit = kind === 'drum' ? 5 : 27
      game.update(dt)
      close(eel.hp, 100 - hit * (version === 14 ? 0.2 : 1))
      assert.equal(eel.arcShield, version === 14)
      assert.ok(game.sell(plantId))
      plant(game, 'anemone', 0, 2)
      game.update(dt)
      assert.equal(eel.arcShield, false)
    }
  }
})

test('marks and doses break the shield on contact before any damage is dealt', () => {
  for (const kind of ['sponge', 'veil'] as const) {
    const eel: Enemy = { ...swim(1), kind: 'eel', arcShield: true }
    const game = field(8, eel)
    plant(game, kind, 0, 2)
    game.update(0.1)
    assert.equal(eel.arcShield, true)
    game.update(0.15)
    assert.equal(eel.arcShield, false)
    assert.equal(eel.hp, 100)
  }
})

test('Twin Suns spends a mark twice without resetting its lifetime, even across a checkpoint', () => {
  const prey = swim(1, 250)
  const { game, triggers } = mutationBattle('twinSuns', prey)
  game.report = new CombatStats('kelp', game)
  const sponge = plant(game, 'sponge', 0, 2)
  game.update(0.2 + dt)
  const time = prey.mark!.left
  plant(game, 'coral', -2, 2)
  game.update(dt)
  close(prey.hp, 250 - 27.2)
  close(prey.mark!.left, time - dt)
  assert.equal(game.spentMarks[0].use, 1)
  assert.equal(triggers.length, 0)
  assert.equal(sponge.mutationHits, undefined)

  const saved = game.snapshot()
  const resumed = new Game(map, undefined, { colony: structuredClone(game.colony!), encounters: [1] }, saved)
  game.update(0.6)
  resumed.update(0.6)
  close(prey.hp, 250 - 2 * 27.2)
  assert.equal(prey.mark, undefined)
  assert.equal(sponge.effectCount, 2)
  assert.equal(sponge.mutationHits, 1)
  const credit = summarizeCombat(game.report.waves).species.find(s => s.kind === 'sponge')!
  assert.deepEqual([credit.marks, credit.effects, credit.triggers.twinSuns], [1, 2, 1])
  assert.equal(game.spentMarks[0].use, 2)
  assert.deepEqual(resumed.spentMarks, game.spentMarks)
  assert.deepEqual(triggers, [prey.id])
  assert.deepEqual(game.snapshot(), resumed.snapshot())
})

test('Rising Crest adds a quarter of base damage per earlier contact, ending at five swimmers', () => {
  const prey = [1, 2, 3, 4, 5, 6].map(x => swim(x))
  const { game, triggers } = mutationBattle('risingCrest', ...prey)
  game.report = new CombatStats('kelp', game)
  const reed = plant(game, 'reed', 0)
  game.update(0.5)
  assert.equal(reed.effectCount, 5)
  assert.equal(reed.mutationHits, 4)
  assert.equal(summarizeCombat(game.report.waves).totals.fullCrests, 1)
  assert.deepEqual(prey.map(e => e.hp), [84, 80, 76, 72, 68, 100])
  assert.deepEqual(triggers, prey.slice(1, 5).map(e => e.id))
})

test('Giant Bite rewards aiming the Maw at large swimmers only', () => {
  for (const variant of ['standard', 'large'] as const) {
    const prey = swim(1)
    prey.variant = variant
    const { game, triggers } = mutationBattle('giantBite', prey)
    const maw = plant(game, 'maw', 0, 2)
    game.update(dt)
    assert.equal(prey.hp, variant === 'large' ? 43 : 62)
    assert.equal(triggers.length, variant === 'large' ? 1 : 0)
    assert.equal(maw.mutationHits ?? 0, triggers.length)
  }
})

test('Pearl Feast carries the fed volley through flight and pays out only on contact', () => {
  const prey = [2, 3].map(x => swim(x))
  const { game, triggers } = mutationBattle('pearlFeast', ...prey)
  const clam = plant(game, 'clam', 0, 1.5)
  clam.food = 1
  game.update(dt)
  assert.equal(clam.food, 0)
  assert.equal(triggers.length, 0)
  const resumed = new Game(map, undefined, { colony: structuredClone(game.colony!), encounters: [1] }, game.snapshot())
  game.update(0.5)
  resumed.update(0.5)
  assert.deepEqual(prey.map(e => e.hp), [68, 68])
  assert.deepEqual(triggers, [prey[1].id, prey[0].id])
  assert.equal(clam.mutationHits, 2)
  assert.deepEqual(game.snapshot(), resumed.snapshot())
})

test('Solo Bloom strengthens a solitary pull while a gathered pair takes ordinary damage', () => {
  for (const count of [1, 2]) {
    const prey = [2, 3].slice(0, count).map(x => swim(x))
    const { game, triggers } = mutationBattle('soloBloom', ...prey)
    const orchid = plant(game, 'orchid', 0, 2)
    game.update(dt)
    assert.deepEqual(prey.map(e => e.hp), count === 1 ? [60] : [84, 84])
    assert.equal(triggers.length, count === 1 ? 1 : 0)
    assert.equal(orchid.mutationHits ?? 0, triggers.length)
    assert.ok(prey.every(e => e.control?.kind === 'orchid'))
  }
})

test('a killing strike can earn the mutation hit without claiming a pull or pin', () => {
  for (const kind of ['clam', 'orchid'] as const) {
    const game = battle(swim(2, 5))
    game.colony!.mutations = [kind === 'clam' ? 'pearlFeast' : 'soloBloom']
    const turret = plant(game, kind, 0, 2)
    if (kind === 'clam') {
      turret.food = 1
    }
    game.update(0.5)
    assert.equal(turret.effectCount, undefined)
    assert.equal(turret.mutationHits, 1)
  }
})

test('a Maw beside the lane can stop passing prey without taking crossing damage', () => {
  const swimmer = swim(-5, 100, 4)
  const game = battle(swimmer)
  const maw = plant(game, 'maw', 0, 2.67)
  assert.equal(maw.exposed, false)
  game.update(0.4)
  assert.equal(swimmer.hp, 100)
  game.update(0.25)
  assert.equal(swimmer.hp, 62)
  assert.equal(swimmer.control?.kind, 'maw')
  assert.equal(maw.effectCount, 1)
  const caught = swimmer.distance
  game.update(0.4)
  close(swimmer.distance, caught)
  game.update(1)
  assert.ok(swimmer.distance > caught)
  assert.equal(maw.hp, maw.maxHp)
})

test('the combat report splits actual HP lost between attacker and mark, counting each canopy death once', () => {
  const prey = swim(2, 5)
  const guard = swim(1, 4)
  guard.kind = 'manta'
  const game = battle(prey, guard)
  game.report = new CombatStats('temple', game)
  plant(game, 'sponge', 0, 2)
  game.update(0.25)
  plant(game, 'coral', -2, 2)
  game.update(dt)
  const { totals, species } = summarizeCombat(game.report.waves)
  // A plain hit would take 5 HP from the Dart and 2 from its guard.
  assert.equal(totals.damage, 9)
  assert.equal(totals.kills, 2)
  assert.deepEqual(species.map(s => [s.kind, s.damage, s.kills, s.attacks, s.effects]), [
    ['coral', 7, 2, 1, 0], ['sponge', 2, 0, 1, 1],
  ])
})

test('a Veil keeps its ticks after sale and a new dose switches credit only when it lands', () => {
  const game = battle(swim(1, 20))
  game.report = new CombatStats('kelp', game)
  const first = plant(game, 'veil', 0, 2)
  game.update(0.25)
  assert.ok(game.sell(first.id))
  game.update(0.63)
  const second = plant(game, 'veil', 0, 2)
  game.update(0.3)
  assert.ok(game.sell(second.id))
  game.update(3)
  const [veils] = summarizeCombat(game.report.waves).species
  assert.deepEqual(veils.plants.map(p => [p.number, p.damage, p.kills, p.effects, p.retired]), [
    [1, 4, 0, 1, 'sold'], [2, 16, 1, 1, 'sold'],
  ])
})

test('Pod splash and the carried bud still belong to a sold Pod when Coral sets it off', () => {
  const game = battle(swim(1), swim(2))
  game.colony!.mutations = ['stowaway']
  game.report = new CombatStats('kelp', game)
  const pod = plant(game, 'spore', 0, 2)
  game.update(dt)
  assert.ok(game.sell(pod.id))
  game.update(0.4)
  plant(game, 'coral', 0, 2)
  game.update(dt)
  const { totals, species: [spore, coral] } = summarizeCombat(game.report.waves)
  assert.equal(spore.damage, 2 * 23 + 2 * 11.5)
  assert.equal(spore.triggers.stowaway, 1)
  assert.equal(spore.effects, 2)
  assert.equal(coral.damage, 10)
  assert.equal(coral.effects, 1)
  assert.equal(totals.attacks, 2)
  assert.equal(totals.damage, 200 - game.enemies.reduce((hp, enemy) => hp + enemy.hp, 0))
})

test('a paired volley, a pulse and a piercing wave each count once per activation', () => {
  for (const kind of ['clam', 'anemone', 'reed', 'orchid'] as const) {
    const game = battle(swim(2), swim(3))
    game.colony!.mutations = ['risingCrest', 'soloBloom', 'pearlFeast']
    game.report = new CombatStats('ember', game)
    const plant1 = plant(game, kind, 0, kind === 'reed' ? 0 : 1.5)
    if (kind === 'clam') {
      plant1.food = 1
    }
    game.update(0.55)
    const [result] = summarizeCombat(game.report.waves).species
    assert.equal(result.attacks, 1)
    assert.equal(result.effects, 2, kind)
    assert.equal(result.damage, 200 - game.enemies.reduce((hp, enemy) => hp + enemy.hp, 0))
    if (kind === 'clam') {
      assert.equal(result.triggers.pearlFeast, 2)
    } else if (kind === 'reed') {
      assert.equal(result.triggers.risingCrest, 1)
    } else if (kind === 'orchid') {
      assert.equal(result.pairs, 1)
      assert.equal(result.triggers.soloBloom, 0)
    }
  }
})

test('missed blasts, unused marks and repeated doses remain distinct from an idle turret', () => {
  const game = battle(swim(1, 300), swim(3, 300))
  game.report = new CombatStats('kelp', game)
  plant(game, 'sponge', 0, 2)
  plant(game, 'veil', -1, 0)
  game.update(1.75)
  const { species } = summarizeCombat(game.report.waves)
  const sponge = species.find(s => s.kind === 'sponge')!
  const veil = species.find(s => s.kind === 'veil')!
  assert.deepEqual([sponge.attacks, sponge.marks, sponge.effects, sponge.damage], [2, 4, 0, 0])
  assert.deepEqual([veil.effects, veil.redoses], [4, 2])
  assert.equal(veil.plants[0].redoses, 2)

  const fast = battle(swim(1, 100, 15))
  fast.report = new CombatStats('temple', fast)
  plant(fast, 'spore', 0, 2)
  fast.update(0.4)
  const burst = summarizeCombat(fast.report.waves).totals
  assert.deepEqual([burst.attacks, burst.emptyBlasts, burst.effects], [1, 1, 0])
})

test('the report counts overlapping Tide pulses and keeps old reports distinct from measured zeroes', () => {
  const game = battle(swim(1))
  game.report = new CombatStats('ember', game)
  plant(game, 'anemone', 0, 2)
  plant(game, 'anemone', 0, -2)
  game.update(dt)
  const waves = game.report.waves
  const { species: [tide] } = summarizeCombat(waves)
  assert.equal(tide.effects, 2)
  assert.equal(tide.renewals, 1)
  assert.deepEqual(tide.plants.map(p => p.renewals), [0, 1])
  assert.match(combatCsv(waves), /"Tide Anemone Refreshes"/)
  const first = waves[0].plants[0]
  first.renewals = -1
  assert.equal(readableReport(waves), false)
  delete first.renewals
  assert.ok(readableReport(waves))
  assert.equal(summarizeCombat(waves).partial, true)
  assert.equal(summarizeCombat(waves).species[0].plants[0].renewals, undefined)
})

test('a killing bite frees the jaws for a half-interval follow-up, including after resume', () => {
  const first = swim(1, 38), next = swim(-1)
  const game = battle(first, next)
  game.report = new CombatStats('kelp', game)
  const maw = plant(game, 'maw', 0, 2)
  game.update(dt)
  assert.equal(first.hp, 0)
  assert.equal(first.control, undefined)
  assert.equal(maw.effectCount, 1)
  const result = summarizeCombat(game.report.waves).totals
  assert.equal(result.effects, 0)
  assert.equal(result.quickBites, 1)
  assert.ok(game.fired[0].duration <= 0.2)

  const interval = game.stats('maw', 1).cooldown
  const replay = new Game(map, undefined, { colony: structuredClone(game.colony!), encounters: [1] }, game.snapshot())
  for (const run of [game, replay]) {
    run.update(interval / 2 - dt)
    assert.equal(run.enemies[0].hp, 100)
    run.update(2 * dt)
    assert.equal(run.enemies[0].hp, 62)
    assert.equal(run.enemies[0].control?.kind, 'maw')
    assert.equal(run.turrets[0].effectCount, 2)
  }
  assert.deepEqual(replay.snapshot(), game.snapshot())
})

test('only a killing bite shortens recovery and legacy Maws keep their original interval', () => {
  for (const version of [1, 2] as const) {
    const first = swim(1, version === 1 ? 38 : 39), next = swim(-1)
    const game = field(version, first, next)
    plant(game, 'maw', 0, 2)
    game.update(dt)
    game.update(game.stats('maw', 1).cooldown * 0.75)
    assert.equal(next.hp, 100)
    assert.equal(first.hp, version === 1 ? 0 : 1)
    game.update(game.stats('maw', 1).cooldown * 0.3)
    assert.equal(next.hp, 62)
  }
})

test('Maw combs reopen after a short strike and remain closed through a long grip', () => {
  for (const duration of [0.2, 0.85]) {
    const model = createTurret('maw', 3)
    const motion = turretMotion('maw', model.root)
    const mesh = model.root.children[0].children[0] as Mesh
    motion.fire(0, { x: 2, z: 1 }, false, duration)
    motion.update(0.12)
    close(mesh.morphTargetInfluences![2], 1)
    motion.update(0.8)
    close(mesh.morphTargetInfluences![2], duration < 0.8 ? 0 : 1)
    motion.update(1.2)
    close(mesh.morphTargetInfluences![2], 0)
  }
})

test('Sunwell marks at release. One bite spends one mark and grips a survivor', () => {
  const first = swim(1), next = swim(-1)
  const game = battle(first, next)
  const events: Evidence[] = []
  game.observe = (type, fields) => events.push({ type, ...fields, run: 'test', seed: 1, reef: 'lab',
    wave: 1, t: game.waveSeconds, mode: 'check', build: 'test', at: 0 })
  const sponge = plant(game, 'sponge', 0, 2)
  game.update(0.2)
  assert.equal(first.mark, undefined)
  game.update(dt)
  assert.equal(next.mark?.bonus, 16)
  assert.equal(sponge.effectCount, undefined)
  plant(game, 'maw', 0)
  game.update(dt)
  close(first.hp, 30.8)
  assert.equal(sponge.effectCount, 1)
  assert.deepEqual(game.spentMarks, [{ victim: first.id, x: first.x, z: first.z }])
  assert.equal(summarize(events).pairs.find(row => row.pair.includes('Maw'))?.contacts, 1)
  assert.equal(first.mark, undefined)
  assert.equal(first.control?.kind, 'maw')
  assert.ok(next.mark)
  game.update(0.65)
  assert.ok(first.immune)
  assert.equal(first.control, undefined)
  assert.equal(sponge.effectCount, 1)
  assert.equal(game.spentMarks.length, 0)
})

test('Coral jumps, Tide and poison leave marks for later direct hits', () => {
  const a = swim(0), b = swim(-2)
  const game = battle(a, b)
  plant(game, 'sponge', 0, 2)
  game.update(0.25)
  plant(game, 'coral', 2)
  game.update(dt)
  close(a.hp, 72.8)
  close(b.hp, 98)
  assert.ok(b.mark)
  plant(game, 'anemone', -1, 1)
  plant(game, 'veil', -4)
  game.update(0.75)
  assert.ok(b.mark && b.poison && b.slow)
})

test('Mirror Fan sweeps opposite water on the same beat, once per swimmer', () => {
  for (const mirrored of [false, true]) {
    const [rear, side, front, outside] = [-4, 0, 4, -6].map(x => swim(x))
    const { game, triggers } = mutationBattle('mirrorFan', rear, side, front, outside)
    if (!mirrored) {
      game.colony!.mutations = []
    }
    const veil = plant(game, 'veil', 0, 1.1)
    game.update(0.2)
    assert.equal(veil.effectCount ?? 0, 0)
    game.update(dt)
    assert.equal(veil.effectCount, mirrored ? 2 : 1)
    assert.equal(veil.mutationHits ?? 0, mirrored ? 1 : 0)
    assert.deepEqual(triggers, mirrored ? [rear.id] : [])
    assert.deepEqual([front.hp, rear.hp], [100, 100])
    assert.ok(game.sell(veil.id))
    game.update(3.1)
    assert.deepEqual([front.hp, rear.hp, side.hp, outside.hp], [76, mirrored ? 76 : 100, 100, 100])
  }
})

test('Mirror Fan ignores a stronger existing dose and both lobes cancel together', () => {
  const [rear, front] = [-4, 4].map(x => swim(x))
  rear.poison = { left: 2, damage: 8, next: 0.45 }
  const { game, triggers } = mutationBattle('mirrorFan', rear, front)
  const veil = plant(game, 'veil', 0, 1.1)
  game.update(0.25)
  assert.equal(veil.effectCount, 1)
  assert.equal(veil.mutationHits, undefined)
  assert.deepEqual(triggers, [])
  close(rear.poison.left, 1.75)
  close(rear.poison.next, 0.2)

  const swimmers = [-4, 4].map(x => swim(x))
  const interrupted = mutationBattle('mirrorFan', ...swimmers)
  const source = plant(interrupted.game, 'veil', 0, 1.1)
  interrupted.game.update(0.1)
  assert.ok(interrupted.game.sell(source.id))
  interrupted.game.update(0.2)
  assert.ok(swimmers.every(enemy => !enemy.poison))
  assert.deepEqual(interrupted.triggers, [])
})

test('a single Veil dose delivers six ticks and a pull supplies enough travel time for the last one', () => {
  function trial(pull: boolean, shifted: boolean) {
    const target = swim(shifted ? 4.08 : 1.28, 38, 5.6)
    const game = battle(target)
    const veil = plant(game, 'veil', target.x - 1)
    game.update(0.25)
    assert.ok(target.poison)
    game.sell(veil.id)
    if (pull) {
      plant(game, 'orchid', target.x + 1.8, 1.5)
    }
    game.update(5)
    return [target.hp, game.health]
  }
  assert.deepEqual(trial(false, false), [22, 9])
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

test('a legacy Clam still needs two nearby deaths and pins just one survivor', () => {
  const prey = swim(4), a = swim(0, 2), b = swim(-1, 2)
  const game = field(1, prey, a, b)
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

test('an old replay still pins the lead crab and aims the second Snapreed shot upstream', () => {
  function volley(fed: boolean) {
    const crabs = [3, 5.464, 7.928].map(x => Object.assign(swim(-x - 1.12, 343, 2.8), { kind: 'crab' as const }))
    const game = field(1, ...crabs)
    const clam = plant(game, 'clam', -7.5, 1.5)
    if (fed) {
      clam.food = 2
    }
    game.update(0.4)
    plant(game, 'reed', 0)
    game.update(2.1)
    return crabs.reduce((sum, c) => sum + 343 - c.hp, 0)
  }
  assert.equal(volley(false), 64)
  assert.equal(volley(true), 106)
})

test('a Clam opens with two downstream cuttings and regrows without kills, including after reload', () => {
  const pack = [-0.5, 0.5, 2, 3].map(x => swim(x))
  const game = battle(...pack)
  const clam = plant(game, 'clam', 0, 1.5)
  assert.equal(game.cuttingWait(clam), 0)
  game.update(dt)
  assert.deepEqual(game.shots.map(s => s.toId), [pack[3].id, pack[2].id])
  close(game.cuttingWait(clam), 4)
  const resumed = new Game(map, undefined, { colony: structuredClone(game.colony!), encounters: [1] }, game.snapshot())
  game.update(0.5)
  assert.deepEqual(pack.map(e => e.hp), [100, 100, 84, 84])
  assert.deepEqual(pack.map(e => e.control?.kind), [undefined, undefined, 'clam', 'clam'])
  assert.equal(clam.effectCount, 2)
  game.update(3.4)
  assert.equal(game.fired.length, 0)
  game.update(0.6)
  assert.equal(game.fired.length, 2)
  for (const seconds of [0.5, 3.4, 0.6]) {
    resumed.update(seconds)
  }
  assert.deepEqual(resumed.snapshot(), game.snapshot())
  assert.equal(clam.effectCount, 4)
})

test('one kill inside the Clam harvest ring speeds regrowth and the normal cooldown limits the next volley', () => {
  for (const x of [-5, -6.2]) {
    const game = battle(swim(1), swim(x, 2))
    const clam = plant(game, 'clam', 0, 1.5)
    game.update(1)
    plant(game, 'coral', x - 3, 1)
    game.update(dt)
    assert.equal(game.kills.length, 1)
    assert.deepEqual(game.feedings.map(f => f.clam), x === -5 ? [clam.id] : [])
    close(game.cuttingWait(clam), x === -5 ? 1 : 3)
    game.update(1.1)
    assert.deepEqual(game.feedings, [])
    assert.equal(game.cuttingWait(clam) === 0, x === -5)
    // The only survivor is immune for one second after the first pin.
    assert.ok(!game.fired.some(s => s.kind === 'clam'))
    game.update(0.9)
    assert.equal(game.fired.some(s => s.kind === 'clam'), x === -5)
  }
})

test('only a useful meal returns to the Clam, even when two kills land on the same tick', () => {
  for (const feast of [false, true]) {
    const game = battle(swim(-2, 1), swim(-3, 1), swim(14))
    if (feast) {
      game.colony!.mutations = ['pearlFeast']
    }
    game.report = new CombatStats('kelp', game)
    // Both swimmers die upstream of a fully grown shell.
    const clam = plant(game, 'clam', 0, 1.5)
    plant(game, 'anemone', -2, 1.5)
    game.update(dt)
    assert.equal(game.kills.length, 2)
    assert.deepEqual(game.feedings, feast ? [{ x: -2, z: 0, clam: clam.id, empowered: true }] : [])
    assert.equal(summarizeCombat(game.report.waves).totals.feedings, feast ? 1 : 0)
    assert.equal(clam.food, 2)
    assert.equal(game.cuttingWait(clam), 0)
  }
})

test('each cutting closes at its moving target or disappears when another turret gets the kill', () => {
  const moving = swim(1, 100, 3)
  const fragile = swim(6, 1)
  const game = battle(moving, fragile)
  plant(game, 'clam', 0, 2)
  game.update(dt)
  const [miss, hit] = game.fired
  const origin = hit.to.x
  plant(game, 'coral', 8, 1.5)
  game.update(0.4)
  assert.equal(miss.cancelled, true)
  assert.ok(!hit.cancelled)
  assert.ok(hit.to.x > origin + 1)
  close(hit.to.x, moving.x)
  assert.equal(moving.control?.kind, 'clam')

  const last = battle(swim(2, 1))
  plant(last, 'clam', 0, 2)
  plant(last, 'coral', 3, 2)
  last.update(dt)
  assert.equal(last.fired.find(s => s.kind === 'clam')?.cancelled, true)
  assert.equal(last.remaining, 0)
})

test('Orchid pulls two swimmers to one place, never forward or across rims, even on Last', () => {
  const trailing = swim(1.4), lead = swim(3.4), other = swim(1.6)
  other.routeIndex = 1
  const colony = battle().colony!
  const game = new Game({ ...map, routes: [route, route] }, undefined, { colony, encounters: [1] })
  game.phase = 'wave'
  game.enemies = [trailing, lead, other].map((e, i) => Object.assign(e, { id: 100 + i }))
  const orchid = plant(game, 'orchid', 0, 2)
  orchid.target = 'last'
  game.update(dt)
  assert.deepEqual(game.fired.map(s => s.toId), [trailing.id, lead.id])
  assert.equal(other.hp, 100)
  assert.equal(lead.hp, 84)
  assert.equal(trailing.hp, 84)
  assert.equal(orchid.effectCount, 2)
  assert.ok(trailing.control!.speed > 0 && trailing.control!.speed < lead.control!.speed)
  const replay = new Game(game.map, undefined, { colony: structuredClone(colony), encounters: [1] }, game.snapshot())
  game.update(0.6)
  close(lead.distance, trailing.distance)
  close(lead.distance, 15.6)
  game.update(3)
  replay.update(0.6)
  replay.update(3)
  assert.deepEqual(game.snapshot(), replay.snapshot())
  assert.equal(lead.hp, 84)
  assert.equal(trailing.hp, 84)
})

test('a fork shows one set of range dots with distances for both shared stretches', () => {
  const reef = battleMap('ember')
  const markers = laneMarkers(reef)
  const shared = markers.filter(p => p.distances.filter(Number.isFinite).length === 2)
  assert.ok(shared.length > 2)
  assert.ok(shared.some(p => p.distances[0] !== p.distances[1]))
  for (const side of [0, 1]) {
    assert.ok(markers.some(p => Number.isFinite(p.distances[side]) && p.distances[1 - side] === undefined))
  }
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
    pierce(shot, [swimmer], dt, 16, () => { hits++ }, 2)
  }
  assert.equal(hits, 1)
})

test('Snapreed clips the edges of its visible crest on both sides and keeps the original width on old saves', () => {
  const enemies = [-1.16, -1.15, -0.8, 0.8, 1.15, 1.16].map((z, id) => ({ ...swim(1), id, z }))
  const travel = 1 / crestSpeed
  for (const version of [1, 2] as const) {
    const shot = {
      id: 1, kind: 'reed' as const, contacts: [], age: rootedAttacks.reed.duration + travel, radius: 9,
      from: { x: 0, z: 0 }, to: { x: 1, z: 0 }, fromId: 3, toId: 0, fromTower: true, duration: 1,
    }
    const hits: number[] = []
    pierce(shot, enemies, travel, 16, e => hits.push(e.id), version)
    assert.deepEqual(hits, version === 1 ? [2, 3] : [1, 2, 3, 4])
  }
})
