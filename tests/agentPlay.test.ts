import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Scene } from 'three'
import { reefEncounters } from '../src/encounters.ts'
import { createGarden } from '../src/garden.ts'
import { onRoute } from '../src/game.ts'
import { practiceRun } from '../src/practice.ts'
import { banks, board } from '../tools/agent/board.ts'
import { playModel, type TurnLog } from '../tools/agent/codex.ts'
import { ember, guard, replay, report, schoolSeeds, sweep, waveSnapshot } from '../tools/agent/experiments.ts'
import { Trial } from '../tools/agent/play.ts'
import { rooted, speciesIds } from '../src/species.ts'
import { reviewSeed } from '../tools/ui-review.ts'

const setup = { seed: 106, catalysts: [] }
const review = { seed: reviewSeed, catalysts: [] }
const temple = ['plant coral -4 -1', 'plant coral 8 0', 'go', 'bless power', 'go']

test('browser practice can start the same isolated battle as the arena without touching a campaign', () => {
  for (const combatVersion of [1, 2] as const) {
    const options = new URLSearchParams('seed=106&pearls=155&health=7&roster=coral,reed,clam,orchid&mutations=longArc')
    options.set('combat', String(combatVersion))
    const practice = practiceRun('ember', () => false, options)
    const trial = new Trial({ ...setup, combatVersion, reef: 'ember', pearls: 155, health: 7,
      roster: ['coral', 'reed', 'clam', 'orchid'], mutations: ['longArc'] })
    assert.deepEqual(practice.colony, trial.run.colony)
    assert.deepEqual(practice.game.snapshot(), trial.run.game.snapshot())
    assert.equal(practice.shop, null)
  }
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
    const roster = kind === 'coral' ? [kind] : ['coral' as const, kind]
    const trial = new Trial({ ...start, roster })
    const game = trial.run.game
    assert.ok(game.openingBlessing)
    assert.throws(() => trial.act('plant coral -5 0'), /bless/)
    trial.act('bless harvest')
    const price = game.pearls
    const view = trial.view()
    assert.ok('cards' in view)
    const card = view.cards.find(c => c.kind === kind)!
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
      const upgrade = kind === 'coral' ? [30, 42][level - 1]
        : Math.round(classic.upgradeCost({ kind, level }) * (rooted(kind) ? 0.8 : 1))
      assert.equal(card.upgradeCosts[level - 1], upgrade)
      const before = game.pearls
      trial.act('upgrade 1')
      assert.equal(game.pearls, before - upgrade)
      assert.equal(game.restoreCost(game.turrets[0]), Math.ceil((price - game.pearls) / 2))
    }
    trial.act('sell 1')
    assert.equal(game.pearls, price)
  }
})

test('trial quotes reprice each upgrade tier independently and preserve pearl recordings', () => {
  for (const shopCurrency of ['shells', 'pearls'] as const) {
    const trial = new Trial({ ...setup, shopCurrency, reef: 'temple', pearls: 400 })
    for (const cmd of ['plant coral -4 -1', 'plant coral 8 0', 'plant coral -9 6', 'upgrade 1', 'upgrade 2']) {
      trial.act(cmd)
    }
    const view = trial.view()
    assert.ok('cards' in view && 'turrets' in view)
    const costs = shopCurrency === 'shells' ? [48, 42] : [24, 36]
    assert.deepEqual(view.cards[0].upgradeCosts, costs)
    assert.deepEqual(view.turrets.map(t => t.upgrade), [costs[1], costs[1], costs[0]])
    const balance = trial.run.colony.pearls
    trial.act('upgrade 3')
    assert.equal(trial.run.colony.pearls, balance - costs[0])
    trial.act('sell 3')
    assert.equal(trial.run.colony.pearls, balance + 30)
  }
})

test('the player sees an available response and the separate innate counter before starting Ember', () => {
  const trial = new Trial({ ...setup, reef: 'ember', pearls: 155, roster: ['coral', 'reed', 'clam', 'sponge'] })
  const view = trial.view()
  assert.ok('school' in view && view.school)
  const eel = view.school.find(s => s.kind === 'eel')
  assert.equal(eel?.counter, 'anemone')
  assert.deepEqual(eel?.rosterResponse, { kind: 'clam', effect: 'Pins up to 2' })
  const crab = view.school.find(s => s.kind === 'crab')
  assert.equal(crab?.counter, 'coral')
  assert.equal(crab?.rosterResponse, undefined)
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

test('paired seeds cover all eight forecasts on each variable reef', () => {
  for (const reef of ['kelp', 'ember'] as const) {
    const plans = schoolSeeds.map(seed => reefEncounters(reef, seed).join(','))
    assert.equal(schoolSeeds.length, 8)
    assert.equal(new Set(plans).size, 8)
  }
})

test('headless placement matches the live garden and hides the future wave queue', () => {
  const trial = new Trial(setup)
  const game = trial.run.game
  const garden = createGarden(new Scene())
  for (let z = -15; z <= 15; z++) {
    for (let x = -26; x <= 26; x++) {
      assert.equal(game.siteError({ x, z }) === 'Move off the rocks', garden.onRock({ x, z }) &&
        game.siteError({ x, z }) !== 'Keep the gate and seed clear')
    }
  }
  const sites = banks(game)
  assert.ok(sites.length > 10)
  assert.ok(sites.every(p => !game.placementError(p, 'coral') && !onRoute(p, game.map)))
  assert.throws(() => trial.act('plant coral -9.2 1.65'), /rocks/)
  assert.equal(game.pearls, 60)
  const state = board(trial)
  assert.ok(!('encounters' in state) && !('queue' in state))
})

test('a complete expedition uses real offers, shop locks and fresh boards, then replays exactly', () => {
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

test('new games expose separate spending limits and browser replays preserve old pearl shops', () => {
  const actions = [...temple, 'evolve spore']
  const trial = replay(review, actions)
  const view = trial.view()
  assert.ok('offers' in view && 'shellRewardAfterClear' in view)
  assert.equal(view.shopCurrency, 'shells')
  assert.equal(view.shells, 3)
  assert.equal(view.shellRewardAfterClear, 2)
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

test('isolated reefs enforce setup rules and stop at the selected reef', () => {
  assert.throws(() => new Trial({ ...setup, pearls: 400 }), /--reef/)
  assert.throws(() => new Trial({ ...setup, reef: 'ember', mutations: ['stowaway'] }), /incompatible/)
  assert.throws(() => new Trial({ ...setup, reef: 'kelp', roster: ['coral', 'coral'] }), /Duplicate/)
  assert.throws(() => new Trial({ ...setup, reef: 'kelp', pearls: 10 }), /afford/)
  const trial = replay({ ...setup, reef: 'temple' }, temple)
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

test('moving the final guard changes the result on opposite Ember forecasts at equal cost', () => {
  for (const seed of [963, 106]) {
    const north = new Trial({ ...ember, seed })
    const south = new Trial({ ...ember, seed })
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
