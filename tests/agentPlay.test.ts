import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Scene } from 'three'
import { reefEncounters } from '../src/encounters.ts'
import { combatVersions, expeditionRoute, routeFor } from '../src/expeditionTypes.ts'
import { createGarden } from '../src/garden.ts'
import { onRoute } from '../src/game.ts'
import { battleMap } from '../src/layout.ts'
import { catalystIds } from '../src/lineage.ts'
import { practiceRun } from '../src/practice.ts'
import { banks, board } from '../tools/agent/board.ts'
import { decisionLimit, playModel, type TurnLog } from '../tools/agent/codex.ts'
import { ember, guard, replay, report, seedsForSchools, sweep, waveSnapshot } from '../tools/agent/experiments.ts'
import { Trial } from '../tools/agent/play.ts'
import { isOpener, openers, recruits, rooted, speciesIds } from '../src/species.ts'

const setup = { seed: 106, catalysts: [] }
// The review recording predates the five-reef voyage.
const review = { seed: 822477, catalysts: [], combatVersion: 2 as const }
const temple = ['plant coral -4 -1', 'plant coral 8 0', 'go', 'bless power', 'go']

test('Catalysts are opt-in for each fresh arena trial and persist on replay', () => {
  const unlocked = new Trial({ seed: 106, catalysts: catalystIds })
  assert.deepEqual(unlocked.setup.catalysts, catalystIds)
  assert.equal(unlocked.run.game.pearls, 70)
  assert.equal(unlocked.run.game.health, 11)
  assert.deepEqual(replay(unlocked.setup, []).view(), unlocked.view())

  for (const trial of [new Trial(), new Trial({ seed: 106, reef: 'ember' })]) {
    assert.deepEqual(trial.setup.catalysts, [])
    assert.equal(trial.run.game.pearls, 60)
    assert.equal(trial.run.game.maxHealth, 10)
    assert.deepEqual(trial.forkDecision().setup.catalysts, [])
  }
})

test('an opener survives forks and replay, and a second opener cannot enter a trial roster', () => {
  for (const opener of openers) {
    const trial = new Trial({ ...setup, opener })
    trial.act('plant ' + opener + ' -4 -1')
    assert.deepEqual(trial.forkDecision().run.colony.roster, [opener])
    assert.deepEqual(replay(trial.setup, trial.actions).view(), trial.view())
    const practice = practiceRun('kelp', () => false, new URLSearchParams({ roster: opener + ',clam', seed: '106', pearls: '60' }))
    const controlled = new Trial({ ...setup, reef: 'kelp', roster: [opener, 'clam'] })
    assert.deepEqual(controlled.run.colony, practice.colony)
    assert.throws(() => new Trial({ ...setup, reef: 'kelp', opener, roster: [opener, opener === 'coral' ? 'drum' : 'coral'] }), /one opener/)
  }
  assert.throws(() => new Trial({ ...setup, reef: 'temple', opener: 'drum', roster: ['urchin'] }), /one opener/)
  assert.throws(() => new Trial({ ...setup, reef: 'temple', roster: ['clam'] }), /one opener/)
})

test('the arena starts every reef on the same chart and schools as browser practice', () => {
  for (const combatVersion of combatVersions) {
    const options = new URLSearchParams('seed=106&pearls=155&health=7&roster=coral,reed,clam,orchid&mutations=longArc')
    options.set('combat', String(combatVersion))
    for (const reef of routeFor(combatVersion)) {
      const practice = practiceRun(reef, () => false, options)
      const trial = new Trial({ ...setup, combatVersion, reef, pearls: 155, health: 7,
        roster: ['coral', 'reed', 'clam', 'orchid'], mutations: ['longArc'] })
      assert.equal(practice.game.map, trial.run.game.map)
      assert.deepEqual(practice.colony, trial.run.colony)
      assert.deepEqual(practice.game.snapshot(), trial.run.game.snapshot())
      assert.equal(practice.shop, null)
      assert.equal(trial.phase, combatVersion === 2 && reef === 'ember' ? 'reward' : 'build')
    }
  }
})

test('Crown practice and isolated trials can reproduce the same final shop supports', () => {
  const options = new URLSearchParams('seed=106&pearls=380&roster=coral,clam,reed&supports=reach,power')
  const practice = practiceRun('crown', () => false, options)
  const trial = new Trial({ ...setup, reef: 'crown', pearls: 380, roster: ['coral', 'clam', 'reed'], supports: ['reach', 'power'] })
  assert.deepEqual(trial.run.colony, practice.colony)
  assert.deepEqual(trial.run.game.stats('reed', 1), practice.game.stats('reed', 1))
  assert.match(trial.view().stormcoilForecast!, /90%/)
  assert.throws(() => new Trial({ ...setup, supports: ['power'] }), /Custom loadouts/)
  assert.throws(() => new Trial({ ...setup, reef: 'crown', supports: ['borrowedTide'] }), /incompatible support/)
})

test('opening experiments cost real pearls and stay in Temple practice', () => {
  for (const opening of [...openers, 'spore', 'reed', 'coral,reed', 'coral,maw', 'coral,spore']) {
    const options = new URLSearchParams({ opening, seed: '106' })
    const run = practiceRun('temple', () => false, options)
    assert.deepEqual(run.colony.roster, opening.split(','))
    assert.equal(run.game.pearls, 60)
    assert.equal(run.game.turrets.length, 0)
    assert.equal(run.game.waveCount, 10)
    assert.deepEqual(run.colony.mutations, [])
    assert.deepEqual(practiceRun('kelp', () => false, options).colony.roster, ['coral', ...recruits])
  }

  const pair = practiceRun('temple', () => false, new URLSearchParams('opening=coral,reed&pearls=65'))
  assert.ok(pair.game.plant({ x: -4, z: -1 }, 'reed'))
  assert.equal(pair.game.pearls, 30)
  assert.ok(pair.game.plant({ x: 8, z: 0 }, 'coral'))
  assert.equal(pair.game.pearls, 0)
  assert.deepEqual(new Trial(setup).run.colony.roster, ['coral'])
})

test('invalid practice links fall back to the sandbox defaults', () => {
  const options = new URLSearchParams('seed=-1&pearls=0&health=Infinity&roster=coral,clam,clam&mutations=madeUp')
  const practice = practiceRun('kelp', () => false, options)
  const standard = practiceRun('kelp', () => false)
  assert.deepEqual(practice.colony, standard.colony)
  assert.equal(practice.seed, standard.seed)
})

test('Ember cards match combat, including recruit rates and prices for upgrades, sale and restore', () => {
  const start = { ...setup, reef: 'ember' as const, pearls: 155 }
  const classic = new Trial({ ...start, combatVersion: 1 }).run.game
  for (const kind of speciesIds) {
    const roster = isOpener(kind) ? [kind] : ['coral' as const, kind]
    const trial = new Trial({ ...start, roster })
    const game = trial.run.game
    assert.equal(game.openingBlessing, false)
    assert.throws(() => trial.act('bless harvest'))
    const price = game.pearls
    const view = trial.view()
    assert.ok('cards' in view)
    const card = view.cards.find(c => c.kind === kind)!
    assert.ok(card.upgradeCosts[0] < card.cost, kind)
    assert.notEqual(card.upgradeCosts[1], card.cost, kind)
    assert.equal(card.effect, game.speciesNotes[kind])
    assert.equal(card.damage, game.stats(kind, 1).damage)
    assert.equal(card.range, game.range(kind, 1))
    trial.act('plant ' + kind + ' -5 0')
    assert.equal(game.pearls, price - card.cost)
    for (const level of [1, 2]) {
      const stats = classic.stats(kind, level)
      const rate = kind === 'maw' ? 1.5 : rooted(kind) ? 1.2 : 1
      const interval = kind === 'spore' ? 1.6 : stats.cooldown / rate
      assert.ok(Math.abs(game.stats(kind, level).cooldown - interval) < 1e-9)
      const upgrade = isOpener(kind) ? [24, 42][level - 1]
        : Math.round(classic.upgradeCost({ kind, level }) * (rooted(kind) ? 0.8 : 1))
      assert.equal(card.upgradeCosts[level - 1], upgrade)
      const before = game.pearls
      trial.act('upgrade 1')
      assert.equal(game.pearls, before - upgrade)
      assert.equal(game.restoreCost(game.turrets[0]), Math.ceil((price - game.pearls) / 2))
    }
    const spent = price - game.pearls
    const sale = trial.view()
    assert.ok('turrets' in sale)
    const refund = sale.turrets[0].sell
    assert.equal(refund, Math.round(spent * 0.95))
    trial.act('sell 1')
    assert.equal(game.pearls, price - spent + refund)
  }
})

test('trial quotes reprice each upgrade tier independently and preserve both earlier economies', () => {
  for (const [shopCurrency, combatVersion, costs, refund] of [
    ['shells', 3, [42, 42], 68], ['shells', 2, [48, 42], 78], ['pearls', 2, [24, 36], 54],
  ] as const) {
    const trial = new Trial({ ...setup, shopCurrency, combatVersion, reef: 'temple', pearls: 400 })
    for (const cmd of ['plant coral -4 -1', 'plant coral 8 0', 'plant coral -9 6', 'upgrade 1', 'upgrade 2']) {
      trial.act(cmd)
    }
    const view = trial.view()
    assert.ok('cards' in view && 'turrets' in view)
    assert.deepEqual(view.cards[0].upgradeCosts, costs)
    assert.deepEqual(view.turrets.map(t => t.upgrade), [costs[1], costs[1], costs[0]])
    const balance = trial.run.colony.pearls
    trial.act('upgrade 3')
    assert.equal(trial.run.colony.pearls, balance - costs[0])
    trial.act('sell 3')
    assert.equal(trial.run.colony.pearls, balance - costs[0] + refund)
  }
})

test('the player sees an available response and the separate innate counter before starting Ember', () => {
  const trial = new Trial({ ...setup, reef: 'ember', pearls: 155, roster: ['coral', 'reed', 'clam', 'sponge'] })
  const view = trial.view()
  assert.ok('school' in view && view.school)
  const eel = view.school.find(s => s.kind === 'eel')
  assert.equal(eel?.counter, 'anemone')
  assert.deepEqual(eel?.rosterResponse, { kind: 'clam', effect: 'Pins up to 2' })
  const puffer = view.school.find(s => s.kind === 'puffer')
  assert.equal(puffer?.counter, 'coral')
  assert.equal(puffer?.rosterResponse, undefined)
})

test('each live attempt uses the game draw once, keeps it private and records it for replay', t => {
  const draws = [0, 0xffffffff]
  const fill = crypto.getRandomValues.bind(crypto)
  t.mock.method(crypto, 'getRandomValues', (buffer: Uint32Array) => {
    if (buffer.length === 1) {
      buffer[0] = draws.shift()!
      return buffer
    }
    return fill(buffer)
  })

  const options = { catalysts: [] }
  const first = new Trial(options)
  assert.equal(first.setup.seed, 0)
  assert.equal(first.run.seed, 0)
  assert.ok(!('seed' in board(first)))
  for (const action of temple) {
    first.act(action)
  }
  const repeated = replay(first.setup, first.actions)
  assert.deepEqual(repeated.view(), first.view())
  assert.deepEqual(draws, [0xffffffff])

  const next = new Trial({ ...options, reef: 'ember' })
  assert.equal(next.setup.seed, 0xffffffff)
  assert.equal(next.run.seed, next.setup.seed)
  assert.deepEqual(next.run.game.encounters, reefEncounters('ember', next.setup.seed))
  assert.ok(!('seed' in options))
})

test('paired seeds cover each schedule on each variable reef once, including the archived draws', () => {
  for (const version of combatVersions) {
    for (const reef of routeFor(version)) {
      const seeds = seedsForSchools(version, reef)
      const plans = seeds.map(seed => reefEncounters(reef, seed, version).join(','))
      assert.equal(seeds.length, reef === 'temple' ? 1 : version >= 3 ? 32 : 8)
      assert.equal(new Set(plans).size, seeds.length)
    }
  }
})

test('route forecasts, paths and legal banks align across the Kelp fork and multiple gates', () => {
  for (const [index, reef] of expeditionRoute.entries()) {
    const trial = new Trial({ ...setup, reef })
    const state = board(trial)
    assert.ok('paths' in state && 'routes' in state && state.routes && state.routeLabels)
    assert.equal(state.waveCount, 10)
    assert.equal(state.paths.length, [1, 2, 2, 2, 3][index])
    assert.equal(state.paths.length, state.routeLabels.length)
    assert.deepEqual(state.routes.map(route => Object.values(route).reduce((a, b) => a + b, 0)),
      trial.run.game.routeCounts)
    assert.ok(state.safeBanks.every(([x, z]) => !trial.run.game.placementError({ x, z }, 'coral')))
  }
  // Keep a previous Kelp map and its different collision mesh in the same process.
  const old = new Trial({ ...review, reef: 'kelp' })
  const fork = new Trial({ ...setup, reef: 'kelp' })
  assert.equal(old.run.game.map, battleMap('kelp', 2))
  assert.equal(old.run.game.map.routes.length, 1)
  assert.equal(fork.run.game.map, battleMap('kelp', fork.run.game.chartVersion))
  assert.equal(fork.run.game.map.routes.length, 2)
  assert.throws(() => new Trial({ ...review, reef: 'crown' }), /reef/)
})

test('headless placement matches the live garden and hides the future wave queue', () => {
  const trial = new Trial(setup)
  const game = trial.run.game
  const garden = createGarden(new Scene(), game.map)
  for (let z = -15; z <= 15; z++) {
    for (let x = -26; x <= 26; x++) {
      assert.equal(game.siteError({ x, z }) === 'Move off the rocks', garden.onRock({ x, z }) &&
        game.siteError({ x, z }) !== 'Keep the gate and seed clear')
    }
  }
  const sites = banks(game)
  assert.ok(sites.length > 10)
  assert.ok(sites.every(p => !game.placementError(p, 'coral') && !onRoute(p, game.map)))
  const rock = game.map.reefs[0]
  assert.throws(() => trial.act(`plant coral ${rock.x} ${rock.z}`), /rocks/)
  assert.equal(game.pearls, 60)
  const state = board(trial)
  assert.ok(!('encounters' in state) && !('queue' in state))
})

test('a recorded version 2 expedition keeps its two shops, opening blessing and exact replay', () => {
  const trial = replay(review, temple)
  assert.equal(trial.phase, 'evolution')
  assert.throws(() => trial.act('evolve anemone'))
  trial.act('evolve spore')
  assert.equal(trial.phase, 'shop')
  assert.throws(() => trial.act('plant coral -4 -1'))
  trial.act('buy stowaway')
  trial.act('enter')
  assert.equal(trial.run.game.turrets.length, 0)
  assert.throws(() => trial.act('buy stowaway'))
  for (const action of [
    'plant spore -8 -5', 'upgrade 1', 'go', 'bless power', 'upgrade 1', 'go', 'bless power', 'go',
    'evolve anemone', 'enter', 'bless power', 'plant spore 28 -2', 'upgrade 1', 'upgrade 1', 'plant anemone 29 -1',
    'go', 'upgrade 2', 'upgrade 2', 'go', 'bless power', 'plant coral -23 16', 'go',
  ]) {
    trial.act(action)
  }
  assert.equal(trial.phase, 'won')
  assert.equal(trial.waves.length, 8)
  // Recruiting compatible species does not guarantee a single activation.
  assert.ok(trial.run.colony.mutations.includes('stowaway'))
  assert.ok(trial.waves.every(w => !w.triggers.stowaway))
  assert.deepEqual(replay(review, trial.actions).summary(), trial.summary())
})

test('version 2 shell and pearl recordings both replay the original spending limits', () => {
  const actions = [...temple, 'evolve spore']
  const trial = replay(review, actions)
  const view = trial.view()
  assert.ok('offers' in view && 'shellRewardAfterClear' in view)
  assert.equal(view.shopCurrency, 'shells')
  assert.equal(view.shells, 3)
  assert.equal(view.shellRewardAfterClear, 2)
  assert.deepEqual(view.nextShop, { before: 'ember', shellsToEarn: 2 })
  assert.equal(view.finalShop, false)
  assert.equal(view.offers.find(o => o.id === 'stowaway')?.price, 2)

  const moves = [...actions, 'buy stowaway', 'enter', 'plant spore -8 -5', 'go']
  const record = { player: 'test', strategy: '', build: 'test', turns: [] }
  const old = replay({ ...review, shopCurrency: 'pearls' }, moves)
  const current = replay(review, moves)
  assert.ok(!('shells' in old.summary()))
  assert.equal(current.summary().shells, 1)
  const legacy = waveSnapshot({ ...record, setup: { ...review, combatVersion: 2 }, result: old.summary() }, 2)
  const fresh = waveSnapshot({ ...record, setup: current.setup, result: current.summary() }, 2)
  assert.equal(legacy.colony.shells, undefined)
  assert.equal(fresh.colony.shells, 1)
  assert.equal(fresh.colony.pearls - legacy.colony.pearls, 30)
})

test('a model sees the full voyage and can play ten Temple waves without seeing future schools', async () => {
  const trial = new Trial({ ...setup, combatVersion: 22 })
  const turns: TurnLog[] = []
  const decisions = 50 + 25 + 4 + 3
  assert.ok(decisionLimit(setup) > decisions)
  assert.ok(decisionLimit(setup, 26) > decisions + 50)
  assert.equal(decisionLimit(review), 24)
  assert.equal(decisionLimit({ ...setup, reef: 'crown' }, 26), 36)

  const decide = async (prompt: string) => {
    const { game } = trial.run
    assert.doesNotMatch(prompt, /"queue"|"encounters"|"seed":/)
    if (trial.phase === 'reward') {
      const gift = ['power', 'haste', 'reach'].find(id => game.rewards.some(r => r.id === id))
      return { commands: ['bless ' + gift], intent: 'Strengthen this reef.' }
    }
    if (trial.phase === 'evolution') {
      assert.doesNotMatch(prompt, /"school"|"routes"/)
      assert.match(prompt, /"shopBeforeNextReef":true/)
      const offer = trial.run.evolution!.offers[0]
      return { commands: ['evolve ' + offer.id], intent: 'Choose a free evolution.' }
    }
    if (game.wave === 1) {
      assert.match(prompt, /temple \(10 waves\).*crown \(10 waves\)/)
      assert.match(prompt, /Shops open before kelp, mirror, crown/)
      assert.match(prompt, /95% before a wave and 70% in combat/)
      return { commands: ['plant coral -9 4', 'upgrade 1', 'go'], intent: 'Hold the first turn.' }
    }
    if (game.wave === 3) {
      const id = game.snapshot().nextId
      return { commands: ['plant coral 10 1', 'upgrade ' + id, 'go'], intent: 'Cover the second turn.' }
    }
    if (game.wave === 5 || game.wave === 8) {
      const spot = game.wave === 5 ? '-4 -1' : '8 0'
      return { commands: ['plant coral ' + spot, 'go'], intent: 'Extend the defense.' }
    }
    const commands = game.turrets.at(-1)!.level === 3 ? ['go'] : ['upgrade ' + game.turrets.at(-1)!.id, 'go']
    return { commands, intent: 'Hold the line.' }
  }

  await assert.rejects(playModel(trial, decide, 16, '', turns), /limit/)
  assert.equal(turns.flatMap(t => t.errors).length, 0)
  assert.equal(trial.waves.length, 10)
  const state = trial.view()
  assert.ok('offers' in state)
  assert.equal(state.reef, 'kelp')
  assert.equal(state.shells, 3)
  assert.equal(state.shellRewardAfterClear, 1)
  assert.deepEqual(state.nextShop, { before: 'mirror', shellsToEarn: 3 })
  assert.equal(state.finalShop, false)
  assert.deepEqual(replay(trial.setup, trial.actions).view(), state)
})

test('isolated reefs enforce setup rules and stop at the selected reef', () => {
  assert.throws(() => new Trial({ ...setup, pearls: 400 }), /--reef/)
  assert.throws(() => new Trial({ ...setup, reef: 'ember', mutations: ['stowaway'] }), /incompatible/)
  assert.throws(() => new Trial({ ...setup, reef: 'kelp', roster: ['coral', 'coral'] }), /Duplicate/)
  assert.throws(() => new Trial({ ...setup, reef: 'kelp', pearls: 10 }), /afford/)
  const trial = replay({ ...review, reef: 'temple' }, temple)
  assert.equal(trial.phase, 'won')
  assert.throws(() => trial.act('evolve spore'))
})

test('timed combat, invalid commands and rejected placements cannot advance the wrong phase', () => {
  const trial = replay(setup, ['plant coral -4 -1', 'start', 'wait 1'])
  assert.ok(trial.run.game.enemies.length)
  assert.throws(() => trial.act('wait Infinity'))
  assert.throws(() => trial.act('buy power'))
  assert.throws(() => trial.act('plant coral -4 -1'))
  assert.equal(trial.run.game.pearls, 30)
  trial.act('plant coral 8 0')
  trial.act('go')
  assert.equal(trial.phase, 'reward')
  assert.equal(trial.waves[0].kills, 10)
})

test('a model can recover from a rejected action. A decision limit is separate from defeat', async () => {
  const trial = new Trial(setup)
  const turns: TurnLog[] = []
  const decide = async (prompt: string) => {
    if (!turns.length) {
      return { commands: ['plant coral -4 -1', 'plant coral -4 -1', 'go'], intent: 'Place a pair.' }
    }
    assert.match(prompt, /Too close/)
    return { commands: ['plant coral 8 0', 'go'], intent: 'Separate the two.' }
  }
  await assert.rejects(playModel(trial, decide, 2, 'No preference.', turns), /limit/)
  assert.equal(trial.phase, 'reward')
  assert.equal(turns[0].errors.length, 1)
  assert.deepEqual(trial.actions, temple.slice(0, 3))

  const loss = replay(setup, ['plant coral -4 -1', 'start', 'sell 1', 'go'])
  const rows = [trial, loss].map(t => ({ setup, player: 'test', strategy: '', build: 'test', turns: [], result: t.summary() }))
  const { summaries, waves } = report(rows)
  assert.equal(summaries[0].losses, 1)
  assert.equal(summaries[0].unfinished, 1)
  assert.equal(waves[0].clears, 1)
  assert.equal(waves[0].losses, 1)
})

test('the five-wave Ember comparison moves only the final guard at equal cost', () => {
  for (const seed of [963, 106]) {
    const north = new Trial({ ...ember, seed })
    const south = new Trial({ ...ember, seed })
    guard(north, true)
    guard(south, false)
    assert.equal(north.waves.length, 5)
    assert.deepEqual(north.waves.slice(0, 4), south.waves.slice(0, 4))
    assert.equal(north.waves[4].pearlsBefore, south.waves[4].pearlsBefore)
    assert.deepEqual(north.waves[4].board.slice(0, -1), south.waves[4].board.slice(0, -1))
    assert.equal(north.waves[4].board.at(-1), 'coral L2 @-17,-12')
    assert.equal(south.waves[4].board.at(-1), 'coral L2 @-23,16')
    assert.notEqual(north.summary().status, 'unfinished')
    assert.notEqual(south.summary().status, 'unfinished')
  }
})

test('moving the final guard still reproduces the older three-wave Ember comparison', () => {
  for (const seed of [963, 106]) {
    const config = { ...ember, seed, combatVersion: 2 as const }
    const north = new Trial(config)
    const south = new Trial(config)
    guard(north, true)
    guard(south, false)
    assert.equal(north.waves[2].pearlsBefore, south.waves[2].pearlsBefore)
    assert.equal(north.waves[2].hpAfter > south.waves[2].hpAfter, seed === 963)
  }
})

test('the Ember defense can be watched at wave start and replayed on new schools with different actor IDs', () => {
  const config = { ...ember, seed: 106, pearls: 261, mutations: ['stowaway'], combatVersion: 1 as const }
  const trial = replay(config, [
    'plant coral -5 0', 'upgrade 1', 'upgrade 1', 'plant spore -3 0', 'upgrade 2', 'upgrade 2',
    'plant anemone -9 0', 'plant anemone -6.5 0.5', 'plant anemone -1 0.5', 'go', 'bless power',
    'plant coral 0.5 0.5',
  ])
  const id = trial.run.game.turrets.at(-1)!.id
  for (const move of ['upgrade ' + id, 'go', 'bless haste', 'upgrade ' + id, 'plant spore -8 1.2', 'go']) {
    trial.act(move)
  }
  const record = { setup: { ...config, combatVersion: undefined }, player: 'test', strategy: '', build: 'test', turns: [], result: trial.summary() }
  const saved = waveSnapshot(record, 2)
  assert.equal(saved.game.wave, 3)
  assert.equal(saved.game.phase, 'build')
  assert.equal(saved.game.towers.length, 7)
  assert.equal(saved.colony.pearls, trial.waves[2].pearlsBefore)
  assert.ok(trial.waves.some(w => w.triggers.stowaway > 0))
  const results = sweep(record)
  assert.equal(results.length, 8)
  assert.ok(results.every(r => !r.error && r.result.status !== 'unfinished'))
  assert.ok(results.some(r => !r.result.actions.includes('upgrade ' + id)))
  assert.deepEqual(results[0].result, record.result)
})

test('final wave locks sales in the agent commands and hides the refund', () => {
  const trial = new Trial({ ...setup, pearls: 160, reef: 'temple' })
  trial.run.game.wave = trial.run.game.waveCount
  trial.act('plant coral -4 -1')
  assert.ok(trial.view().commands.includes('sell ID'))
  trial.act('start')
  const state = trial.view()
  assert.ok('turrets' in state)
  assert.equal(state.turrets[0].sell, null)
  assert.equal(state.commands.includes('sell ID'), false)
  assert.throws(() => trial.act('sell 1'), /In wave use/)
  trial.act('upgrade 1')
  trial.act('target 1 last')
  trial.act('plant coral 8 0')
  assert.equal(trial.run.game.turrets.length, 2)
  assert.equal(trial.run.sell(2), false)
})
