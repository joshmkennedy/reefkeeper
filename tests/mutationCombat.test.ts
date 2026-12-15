import assert from 'node:assert/strict'
import test from 'node:test'
import { CombatStats, readableReport } from '../src/combatStats.ts'
import { Expedition } from '../src/expedition.ts'
import { Game, type Enemy, type Species } from '../src/game.ts'
import { currentReef } from '../src/layout.ts'
import { mutations, type MutationId } from '../src/mutations.ts'
import { isEligibleEvolution } from '../src/offers.ts'
import { speciesIds } from '../src/species.ts'
import { plans } from '../tools/agent/climb/plans.ts'
import { alternative } from '../tools/agent/climb/match.ts'

const route = Array.from({ length: 401 }, (_, i) => ({ x: i / 10 - 20, z: 0 }))
const reef = { ...currentReef, routes: [route, route], lanes: [route], entries: [route[0], route[0]], seed: route.at(-1)!, reefs: [] }
const dt = 1 / 60

function lab(cards: MutationId[], ...positions: number[]) {
  const colony = new Expedition({ seed: 103 }).colony
  colony.mutations = cards
  colony.pearls = 500
  colony.roster = [...speciesIds]
  const game = new Game(reef, undefined, { colony, encounters: [1, 2] })
  game.phase = 'wave'
  const fish: Enemy[] = positions.map((x, i) => ({
    id: 100 + i, hp: 500, maxHp: 500, kind: 'dart', variant: 'standard', speed: 0, heading: 0,
    slow: 0, surge: 0, crossed: new Set(), x, z: 0, routeIndex: 0, distance: x + 20,
  }))
  game.enemies = [...fish]
  game.report = new CombatStats(reef.id, game)
  const events: string[] = []
  game.observe = (event, data) => {
    if (event === 'trigger') {
      events.push(String(data.ability))
    }
  }
  function plant(kind: Species, x: number, z = 2) {
    assert.ok(game.plant({ x, z }, kind))
    return game.turrets.at(-1)!
  }
  function move(i: number, x: number) {
    fish[i].x = x
    fish[i].distance = x + 20
  }
  function resume(seconds: number) {
    const saved = game.snapshot()
    const second = new Game(reef, undefined, { colony: structuredClone(colony), encounters: [1, 2] }, saved)
    game.update(seconds)
    second.update(seconds)
    assert.deepEqual(second.snapshot(), game.snapshot())
    assert.ok(readableReport(game.report!.waves))
  }
  return { game, plant, fish, move, events, resume }
}

test('all 48 mutation prerequisites and comparison cards agree with the planned rosters', () => {
  assert.equal(Object.keys(mutations).length, 48)
  for (const [id, card] of Object.entries(mutations)) {
    const ctx = { seed: 1, index: 1, wave: 10, mutations: [], roster: card.requires, coralPair: true }
    assert.ok(isEligibleEvolution(ctx, id), id)
    if ('since' in card) {
      assert.equal(isEligibleEvolution({ ...ctx, combatVersion: 10 }, id), false)
    }
    for (const missing of card.requires) {
      assert.ok(!isEligibleEvolution({ ...ctx, roster: card.requires.filter(k => k !== missing) }, id))
    }
  }
  for (const p of plans) {
    const roster = [p.opener, ...p.partners]
    assert.equal(p.cards.length, alternative[p.id - 1].length)
    for (const id of [...p.cards, ...alternative[p.id - 1]]) {
      assert.ok(mutations[id as MutationId].requires.every(k => roster.includes(k)), id)
    }
  }
})

test('Sunrise adds a flat bonus only on the first spend. Refraction earns one extra charge', () => {
  const { game, plant, fish, events } = lab(['sunrise', 'refraction', 'twinSuns'], 0)
  const needle = plant('urchin', 0, 8)
  fish[0].mark = { left: 1.1, bonus: 16 }
  game.update(dt)
  assert.ok(Math.abs(fish[0].hp - (500 - 27 * 1.4 - 16 - 12)) < 1e-6)
  assert.equal(needle.charge, 2)
  assert.ok(fish[0].mark.spentOnce)
  assert.deepEqual(events, ['refraction', 'sunrise'])
})

test('a passed mark gets one use, never Twin Suns or another transfer', () => {
  const { game, plant, fish, events } = lab(['twinSuns', 'afterglow'], 1, 0, -1)
  fish[0].hp = 1
  fish[0].mark = { left: 2.4, bonus: 8 }
  plant('anemone', 0)
  game.update(dt)
  assert.ok(fish[1].mark?.passed)
  plant('drum', 2)
  game.update(dt)
  assert.equal(fish[1].mark, undefined)
  assert.ok(events.includes('afterglow'))
})

test('a nonlethal slowed bite splinters a mark and a teammate can finish the held target', () => {
  const { game, plant, fish, events } = lab(['brittleShell', 'sharedFeast', 'riptide'], 1, 0)
  fish[0].hp = 72
  fish[0].mark = { left: 1, bonus: 16 }
  fish[0].slow = 1
  plant('maw', 0)
  game.update(dt)
  assert.ok(fish[0].control)
  assert.ok(fish[1].hp < 500)
  plant('drum', 2)
  game.update(dt)
  assert.deepEqual(events, ['brittleShell', 'riptide', 'sharedFeast'])
})

test('Ambush waits three seconds and resets after a distant bite', () => {
  const { game, plant, fish, events } = lab(['ambush'], 5)
  plant('maw', 0)
  game.update(2.9)
  assert.equal(fish[0].hp, 500)
  game.update(2)
  assert.deepEqual(events, ['ambush'])
})

test('counterpoint does not spend marks, and only a real break begins at beat three', () => {
  const { game, plant, fish, move, events } = lab(['counterpoint', 'downbeat'], 1, 0)
  fish[1].mark = { left: 2, bonus: 16 }
  const drum = plant('drum', 0)
  game.update(dt)
  assert.equal(drum.beats, 1)
  game.update(1.4)
  assert.ok(fish[1].mark)
  assert.equal(fish[1].hp, 497.5)
  move(0, 15)
  move(1, 14)
  game.update(1)
  move(0, 0)
  game.update(dt)
  assert.equal(drum.beats, 3)
  assert.deepEqual(events, ['counterpoint', 'downbeat'])
})

test('a Clam pin accelerates only one Drum', () => {
  const { game, plant, fish, events } = lab(['shellRhythm'], 1)
  fish[0].control = { kind: 'clam', left: 1, speed: 0 }
  const a = plant('drum', 0)
  const b = plant('drum', 2)
  game.update(dt)
  assert.deepEqual([a.beats, b.beats], [6, 1])
  assert.deepEqual(events, ['shellRhythm'])
})

test('Patient Aim survives a checkpoint, then a fresh fissure boosts the next direct hit', () => {
  const { game, plant, fish, events, move, resume } = lab(['patientAim', 'fracture'], 18)
  plant('urchin', 0, 8).charge = 2
  resume(2.6)
  move(0, 0)
  game.update(dt)
  assert.equal(fish[0].hp, 500 - 27 * 2.25)
  resume(1.6)
  assert.equal(fish[0].hp, 500 - 27 * 3.5)
  assert.deepEqual(events, ['patientAim', 'fracture'])
})

test('a pool catches a new swimmer without damaging it. Dashing puffers take one triple pulse', () => {
  const { game, plant, fish, move, events } = lab(['breakingWave', 'tidePool'], 0, -12)
  fish[0].kind = 'puffer'
  fish[0].surge = 0.2
  plant('anemone', 0)
  game.update(dt)
  move(1, -1)
  game.update(dt)
  assert.ok(fish[1].slow > 0)
  assert.equal(fish[1].hp, 500)
  assert.deepEqual(events, ['breakingWave', 'tidePool'])
})

test('Spore tracks a moving swimmer, then leaves just one seed for a different swimmer', () => {
  const { game, plant, fish, move, resume, events } = lab(['driftingSeed', 'seedBank'], 0, -15)
  fish[0].speed = 6
  plant('spore', 0)
  game.update(0.1)
  resume(0.35)
  move(1, 1.5)
  game.update(dt)
  assert.deepEqual(events, ['driftingSeed', 'seedBank'])
  assert.ok(fish[1].hp < 500)
})

test('a spare cutting keeps its original charge through a save and fires at a different arrival', () => {
  const { game, plant, fish, move, resume, events } = lab(['sparePearl', 'pearlFeast'], 1, -15)
  plant('clam', -1).food = 1
  game.update(0.5)
  move(1, 2)
  resume(0.6)
  assert.equal(fish[0].hp, fish[1].hp)
  assert.deepEqual(events, ['pearlFeast', 'pearlFeast', 'sparePearl'])
})

test('successful split pins and Amber Pearl share a one second cap', () => {
  for (const marked of [true, false]) {
    const { game, plant, fish, events } = lab(['splitShell', 'amberPearl'], 3, 2, 1)
    fish[2].routeIndex = 1
    if (marked) {
      fish[0].mark = { left: 2, bonus: 16, fromId: 99 }
    }
    const clam = plant('clam', -2)
    game.update(0.5)
    assert.ok(fish[2].control)
    assert.ok(!fish[1].control)
    assert.deepEqual(events, [marked ? 'amberPearl' : 'splitShell'])
    assert.ok(Math.abs(game.cuttingWait(clam) - (2.5 + dt)) < 1e-6)
  }
})

test('Orchid only shares a dose at a live meeting, then each swimmer has one follow-up', () => {
  const { game, plant, fish, events, resume } = lab(['crossPollination', 'reefPerfume'], 4, 3)
  fish[0].poison = { left: 3, next: 0.5, damage: 8 }
  plant('orchid', 0, 1.5)
  game.update(0.3)
  assert.equal(fish[1].poison, undefined)
  resume(0.4)
  assert.equal(Number(fish[1].poison?.['damage']), 4)
  assert.ok(fish.every(e => e.pollinated))
  plant('drum', 0, -2)
  game.update(0.3)
  assert.equal(events.filter(id => id === 'crossPollination').length, 1)
  assert.ok(events.includes('reefPerfume'))
})

test('Long Stem adds distance only to a solo pull', () => {
  const { game, plant, fish, events } = lab(['longStem'], 3)
  plant('orchid', 0)
  game.update(0.65)
  assert.ok(Math.abs(fish[0].x + 1.3) < 1e-6)
  assert.deepEqual(events, ['longStem'])
})

test('Veil refresh retains its clock, the slow tail and one extra Drum tick', () => {
  const { game, plant, fish, events, resume } = lab(['longDrift', 'deepSaturation', 'afterbeat'], 1)
  const veil = plant('veil', -1)
  game.update(1.8)
  assert.equal(fish[0].poison?.stacks, 1)
  veil.disabledUntil = 10
  plant('drum', 0, -2).beats = 6
  game.update(dt)
  assert.ok(fish[0].poison?.extended)
  resume(4.6)
  assert.equal(events.filter(id => id === 'longDrift').length, 2)
  assert.equal(events.filter(id => id === 'afterbeat').length, 1)
  assert.ok(events.includes('deepSaturation'))
})

test('a pinned target extends a returning crest with five unique contacts at most', () => {
  const { game, plant, fish, events, resume, move } = lab(['undertow', 'pearlGuide', 'needlepoint'], 8, 5, -8)
  fish[1].control = { kind: 'clam', left: 1.4, speed: 0 }
  fish[1].pinnedBy = 99
  plant('reed', 0, 0)
  game.update(0.3)
  move(0, 10)
  resume(0.6)
  move(2, 4)
  game.update(0.5)
  assert.deepEqual(events, ['pearlGuide', 'needlepoint', 'undertow'])
  assert.equal(fish[1].hp, 484)
  assert.equal(fish[2].hp, 492)
})

test('Wide Wake counts only a contact that would miss the normal crest', () => {
  const { game, plant, fish, events } = lab(['wideWake'], 5, 2)
  fish[0].control = { kind: 'orchid', left: 0.6, speed: 1 }
  // Aim down the slant from (0, 2.5) to (5, 0), putting the second
  // swimmer about 1.34 units off the crest axis.
  plant('reed', 0, 2.5)
  game.update(0.6)
  assert.equal(fish[0].hp, 484)
  assert.equal(fish[1].hp, 484)
  assert.deepEqual(events, ['wideWake'])
})
