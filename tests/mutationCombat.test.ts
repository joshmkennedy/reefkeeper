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
  return battle(0, cards, ...positions)
}

function battle(seed: number, cards: MutationId[], ...positions: number[]) {
  const colony = new Expedition({ seed: 103 }).colony
  colony.mutations = cards
  colony.pearls = 500
  colony.roster = [...speciesIds]
  const game = new Game(reef, undefined, { seed, colony, encounters: [1, 2] })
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
    const second = new Game(reef, undefined, { seed, colony: structuredClone(colony), encounters: [1, 2] }, saved)
    game.update(seconds)
    second.update(seconds)
    assert.deepEqual(second.snapshot(), game.snapshot())
    assert.ok(readableReport(game.report!.waves))
  }
  return { game, plant, fish, move, events, resume }
}

test('all 51 mutation prerequisites and comparison cards agree with the planned rosters', () => {
  assert.equal(Object.keys(mutations).length, 51)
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
  assert.ok(Math.abs(fish[0].hp - (500 - (27 * 1.4 + 16 + 12) * 1.08)) < 1e-6)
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
  assert.equal(fish[1].hp, 500 - 2.5 * 1.1)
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
  assert.equal(fish[0].hp, 500 - 27 * 2.25 * 1.1)
  resume(1.6)
  assert.equal(fish[0].hp, 500 - 27 * 3.5 * 1.1)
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
  resume(5.1)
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
  assert.equal(fish[1].hp, 500 - 16 * 1.15)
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

test('Overcharge accelerates the next interval, survives resume and cannot refresh itself', () => {
  const { game, plant, events, resume } = lab(['overcharge'], 0)
  const coral = plant('coral', 0)
  const ordinary = game.stats('coral', 1).cooldown
  assert.equal(game.stats('spore', 1).cooldown, 1.6 / 1.05)
  game.update(1.1)
  assert.ok(game.overcharged(coral))
  assert.ok(game.cooldownLeft(coral) < ordinary)
  assert.equal(game.stats('coral', 1, 0, coral).cooldown, ordinary * 1.05 / 1.55)
  resume(2.2)
  assert.equal(game.overcharged(coral), false)
  assert.deepEqual(events, ['overcharge'])
  resume(5.6)
  assert.deepEqual(events, ['overcharge', 'overcharge'])
})

test('a fresh dose can spread outside the fan, never via a copy or a refresh', () => {
  for (const seed of [0, 3]) {
    const { game, plant, fish, events, resume } = battle(seed, ['feverTide'], 1, -1, -1.4)
    plant('veil', 0, 0)
    game.update(0.1)
    resume(0.2)
    assert.ok(fish[0].poison)
    assert.equal(!!fish[1].poison?.copied, seed === 3)
    assert.equal(fish[2].poison, undefined)
    resume(2)
    assert.deepEqual(events, seed === 3 ? ['feverTide'] : [])
  }
})

test('Burning Spore rolls once per impact and deals four small area ticks, separate from poison', () => {
  for (const seed of [0, 2]) {
    const { game, plant, fish, events, move, resume } = battle(seed, ['burningSpore'], 0, -1, -5)
    const pod = plant('spore', 0)
    game.update(0.1)
    pod.disabledUntil = 20
    resume(0.3)
    assert.equal(game.burns.length, seed === 0 ? 1 : 0)
    const hp = fish.map(e => e.hp)
    move(1, -3)
    move(2, -1)
    resume(2.1)
    assert.equal(game.burns.length, 0)
    assert.equal(fish[1].hp, hp[1])
    const damage = seed === 0 ? 0.4 * game.stats('spore', 1).damage : 0
    for (const i of [0, 2]) {
      assert.ok(Math.abs(hp[i] - fish[i].hp - damage) < 1e-8)
      assert.equal(fish[i].poison, undefined)
    }
    assert.deepEqual(events, seed === 0 ? ['burningSpore'] : [])
  }
})

test('Deep Saturation caps two extensions and affects another species only during poison', () => {
  const { game, plant, fish, resume } = lab(['deepSaturation'], 0)
  const veil = plant('veil', 0)
  const durations: number[] = []
  for (let frame = 0; frame < 360 && durations.length < 4; frame++) {
    const left = fish[0].poison?.left ?? 0
    game.update(dt)
    if (fish[0].poison && fish[0].poison.left > left) {
      durations.push(fish[0].poison.left)
    }
  }
  assert.equal(fish[0].poison?.stacks, 2)
  assert.deepEqual(durations, [3, 3.5, 4, 4])
  veil.disabledUntil = 20
  const hp = fish[0].hp
  const coral = plant('coral', 2)
  game.update(dt)
  assert.equal(fish[0].hp, hp - game.stats('coral', 1).damage * 1.1)
  coral.disabledUntil = 20
  resume(4)
  assert.equal(fish[0].poison, undefined)
})

test('upgrade discounts stack across species and sales use pearls actually paid', () => {
  const { game, plant } = lab([], 0)
  game.phase = 'build'
  const coral = plant('coral', 0)
  assert.equal(game.upgradeCost(coral), 24)
  game.colony!.mutations.push('sparePearl')
  assert.equal(game.upgradeCost(coral), 22)
  game.colony!.mutations.push('forkedDischarge')
  assert.equal(game.upgradeCost(coral), 14)
  assert.ok(game.upgrade(coral.id))
  assert.equal(coral.paid, 44)
  assert.equal(game.upgradeCost(coral), 32)
  assert.equal(game.sellValue(coral), 42)
  assert.ok(game.sell(coral.id))
  assert.equal(game.pearls, 498)
})

test('only the first mutation covering a species lowers both of its upgrade prices', () => {
  const { game, plant } = lab([], 0)
  game.phase = 'build'
  const pod = plant('spore', 0)
  assert.deepEqual(game.newUpgradeSavings('pressureBloom'), { kinds: ['spore', 'anemone'], pearlsPerUpgrade: 6 })
  game.colony!.mutations.push('giantBloom')
  assert.deepEqual(game.newUpgradeSavings('pressureBloom'), { kinds: ['anemone'], pearlsPerUpgrade: 6 })
  game.colony!.mutations.push('pressureBloom')
  assert.equal(game.newUpgradeSavings('deepHold'), undefined)
  assert.equal(game.upgradeCost(pod), 22)
  assert.equal(game.upgradeCost({ ...pod, level: 2 }), 36)
  assert.equal(game.upgradeCost({ kind: 'anemone', level: 1 }), 10)
  assert.equal(game.upgradeCost({ kind: 'coral', level: 1 }), 24)
  assert.equal(game.restoreCost({ ...pod, level: 3 }), 47)
  assert.equal(pod.paid, 35)
  const other = plant('spore', 3)
  const third = plant('spore', 6)
  assert.ok(game.upgrade(pod.id) && game.upgrade(other.id))
  assert.equal(game.upgradeCost(third), 40)
  assert.equal(game.restoreCost(pod), 38)
})

test('saved expeditions keep their version of mutation pricing', () => {
  for (const version of [19, 20] as const) {
    const run = new Expedition({ seed: 42, combatVersion: version })
    run.chooseOpener('coral')
    run.colony.mutations.push('forkedDischarge')
    const { game } = new Expedition({ saved: run.snapshot()! })
    assert.equal(game.upgradeCost({ kind: 'coral', level: 1 }), version === 19 ? 22 : 16)
    assert.equal(game.upgradeCost({ kind: 'coral', level: 2 }), version === 19 ? 40 : 34)
    assert.equal(game.newUpgradeSavings('longArc'), undefined)
  }
})
