import assert from 'node:assert/strict'
import { test } from 'node:test'
import { currentCombatVersion, Game, speedBoosted, type Enemy, type EnemyKind, type Species } from '../src/game.ts'
import { battleMap, reefMaps, route } from '../src/layout.ts'
import { Expedition } from '../src/expedition.ts'
import { lateWaves, wavePlans } from '../src/schools.ts'
import { rosterResponse, routeLabel } from '../src/waveGuide.ts'
import { howToPlay } from '../src/ui.ts'
import { openers, species } from '../src/species.ts'

test('route labels distinguish forks and match the numbered gate pins', () => {
  const labels = reefMaps.map(map => map.routes.map((_, i) => routeLabel(map, i)))
  assert.deepEqual(labels, [
    ['Gate'],
    ['Basin', 'North cut'],
    ['North rim', 'South rim'],
    ['1 · West', '2 · East'],
    ['1 · West', '2 · Center', '3 · East'],
  ])
  assert.equal(routeLabel(battleMap('kelp', 2), 0), 'Gate')
  for (const version of [7, 8] as const) {
    const map = battleMap('kelp', version)
    assert.deepEqual(map.routes.map((_, i) => routeLabel(map, i)), ['South', 'North'])
  }
  const terraces = battleMap('crown', 8)
  assert.deepEqual(terraces.routes.map((_, i) => routeLabel(terraces, i)), ['1 · North', '2 · Center', '3 · South'])
})

test('each forecast lists its swimmers in first-release order and counts every arrival', () => {
  const { colony } = new Expedition({ seed: 0 })
  for (const map of reefMaps) {
    for (const id of [...wavePlans[map.id].flat(), ...lateWaves[map.id]]) {
      const game = new Game(map, undefined, { colony, encounters: [id] })
      const forecast = game.routePreview
      assert.ok(game.start())
      const queue = game.snapshot().queue
      for (const [index, row] of forecast.entries()) {
        const arrivals = queue.filter(spawn => spawn.routeIndex === index).sort((a, b) => a.at - b.at)
        const groups = Map.groupBy(arrivals, spawn => spawn.kind)
        assert.deepEqual([...row], [...groups].map(([kind, pack]) => [kind, pack.length]))
      }
    }
  }
})

test('the wave guide keeps real bonuses distinct from ordinary abilities on the roster', () => {
  assert.equal(rosterResponse('eel', ['coral', 'clam', 'anemone'], 2), undefined)
  assert.equal(rosterResponse('manta', ['coral', 'reed', 'spore'], 2), undefined)
  assert.equal(rosterResponse('puffer', ['coral', 'orchid'], 2), undefined)
  assert.equal(rosterResponse('eel', ['coral', 'clam'], 1), undefined)

  assert.deepEqual(rosterResponse('eel', ['coral', 'reed', 'clam'], 2), { kind: 'clam', effect: 'Pins up to 2' })
  assert.deepEqual(rosterResponse('manta', ['coral', 'reed', 'clam'], 2), { kind: 'reed', effect: 'Pierces up to 5' })
  assert.equal(rosterResponse('dart', ['coral', 'maw', 'orchid'], 2)?.kind, 'maw')
  assert.equal(rosterResponse('dart', ['coral', 'orchid', 'maw'], 2)?.kind, 'orchid')
  assert.equal(rosterResponse('jelly', ['coral', 'veil'], 2)?.kind, 'veil')
  assert.equal(rosterResponse('manta', ['coral', 'sponge'], 2)?.kind, 'sponge')
  assert.equal(rosterResponse('dart', ['coral'], 2)?.kind, 'coral')
})

test('the guide keeps the chosen opener for direct hits and shows recruits for groups and control', () => {
  for (const opener of ['drum', 'urchin'] as const) {
    const roster = [opener, 'veil', 'maw'] as const
    assert.equal(rosterResponse('puffer', roster, currentCombatVersion)?.kind, opener)
    assert.equal(rosterResponse('crab', roster, currentCombatVersion)?.kind, opener)
    assert.equal(rosterResponse('eel', roster, currentCombatVersion)?.kind, 'maw')
    assert.equal(rosterResponse('jelly', roster, currentCombatVersion)?.kind, 'veil')
    assert.equal(rosterResponse('jelly', [opener], currentCombatVersion)?.kind, opener)
    assert.equal(rosterResponse('jelly', [opener, 'spore'], currentCombatVersion), undefined)
  }
})

test('the manual illustrates the active opener and matches shortcuts to the roster', t => {
  Object.assign(globalThis, { matchMedia: () => ({ matches: false }) })
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'matchMedia')
  })
  const photos = Object.fromEntries(openers.map(kind => [kind, kind + '.png']))
  for (const opener of openers) {
    const manual = howToPlay(photos, { roster: [opener, 'clam'] })
    assert.ok(manual.includes(`href="${photos[opener]}"`))
    assert.ok(manual.includes(species[opener].name))
    assert.ok(manual.includes('1–2'))
    if (opener !== 'coral') {
      assert.doesNotMatch(manual, /Arc Coral|coral\.png/)
    }
  }
})

// Hold a mixed group together at the gate so each attack hits the same targets.
function group(turret: Species, ...kinds: EnemyKind[]) {
  const game = new Game()
  game.start()
  game.update(1 / 60)
  const seed = game.enemies[0]
  const swimmers = kinds.map((kind, index) => ({
    ...seed,
    kind,
    id: 100 + index,
    hp: 100,
    maxHp: 100,
    speed: 0,
    crossed: new Set<number>(),
  }))
  game.enemies = [...swimmers]
  assert.ok(game.plant(route[30], turret))
  game.update(1 / 60)
  return { game, swimmers }
}

function checkDamage(enemy: Enemy, expected: number) {
  const damage = enemy.maxHp - enemy.hp
  assert.ok(Math.abs(damage - expected) < 1e-8, `${enemy.kind} took ${damage}, expected ${expected}`)
}

test('Arc Coral resolves each jump against its own target', () => {
  const {
    swimmers: [crab, jelly, puffer],
  } = group('coral', 'crab', 'jelly', 'puffer')
  checkDamage(crab, 8 * 1.2)
  checkDamage(jelly, 8 * 0.7)
  checkDamage(puffer, 8 * 0.7 ** 2 * 1.2)
})

test('Tide Anemone holds darts and eels longer without extra direct damage', () => {
  const {
    swimmers: [dart, eel, crab, puffer],
  } = group('anemone', 'dart', 'eel', 'crab', 'puffer')
  assert.deepEqual([dart.slow, eel.slow, crab.slow, puffer.slow], [1.2, 1.2, 1, 1])
  checkDamage(eel, 4)
  checkDamage(dart, 4)
  checkDamage(puffer, 4 * 0.6)
  assert.equal(speedBoosted(puffer), false)
})

test('a blast checks puffer resistance and dash vulnerability separately at impact', () => {
  const {
    game,
    swimmers: [puffer, dashing, jelly, dart],
  } = group('spore', 'puffer', 'puffer', 'jelly', 'dart')
  assert.equal(speedBoosted(dashing), false)
  checkDamage(dashing, 0)
  // A previously wounded puffer finishes swelling while the pod's shot is in flight.
  dashing.hp = 99
  dashing.surge = 1.4
  game.update(0.4)
  assert.equal(speedBoosted(dashing), true)
  checkDamage(dashing, 1 + 23 * 1.4)
  checkDamage(puffer, 23 * 0.6)
  checkDamage(jelly, 23 * 1.2)
  checkDamage(dart, 23)
})

test('canopy redirects resolved damage once per sheltered swimmer without replacing resistance', () => {
  for (const kind of ['spore', 'anemone'] as const) {
    const {
      game,
      swimmers: [manta, puffer, jelly],
    } = group(kind, 'manta', 'puffer', 'jelly')
    game.update(0.4)
    assert.equal(speedBoosted(manta), false)
    const base = kind === 'spore' ? 23 : 4
    const ordinary = kind === 'spore' ? base * 1.2 : base
    checkDamage(manta, ordinary + (ordinary + base * 0.6) * 0.25)
    checkDamage(puffer, base * 0.6 * 0.75)
    checkDamage(jelly, ordinary * 0.75)
  }
})
