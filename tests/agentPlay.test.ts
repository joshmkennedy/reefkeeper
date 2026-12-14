import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Scene } from 'three'
import { reefEncounters } from '../src/encounters.ts'
import { createGarden } from '../src/garden.ts'
import { onRoute } from '../src/game.ts'
import { banks, board } from '../tools/agent/board.ts'
import { playModel, type TurnLog } from '../tools/agent/codex.ts'
import { ember, guard, replay, report, schoolSeeds, sweep, waveSnapshot } from '../tools/agent/experiments.ts'
import { Trial } from '../tools/agent/play.ts'

const setup = { seed: 106, catalysts: [] }
const temple = ['plant coral -4 -1', 'plant coral 8 0', 'go', 'bless power', 'go']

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
  const trial = replay(setup, temple)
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
    'evolve anemone', 'enter', 'plant spore 28 -2', 'upgrade 1', 'upgrade 1', 'plant anemone 29 -1',
    'go', 'bless power', 'upgrade 2', 'upgrade 2', 'go', 'bless power', 'plant coral -23 16', 'go',
  ]) {
    trial.act(action)
  }
  assert.equal(trial.phase, 'won')
  assert.equal(trial.waves.length, 8)
  // Recruiting compatible species does not guarantee a single activation.
  assert.ok(trial.run.colony.mutations.includes('stowaway'))
  assert.ok(trial.waves.every(w => !w.triggers.stowaway))
  assert.deepEqual(replay(setup, trial.actions).summary(), trial.summary())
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
  const config = { ...ember, seed: 106, pearls: 261, mutations: ['stowaway'] }
  const trial = replay(config, [
    'plant coral -5 0', 'upgrade 1', 'upgrade 1', 'plant spore -3 0', 'upgrade 2', 'upgrade 2',
    'plant anemone -9 0', 'plant anemone -6.5 0.5', 'plant anemone -1 0.5', 'go', 'bless power',
    'plant coral 0.5 0.5',
  ])
  const id = trial.run.game.turrets.at(-1)!.id
  for (const move of ['upgrade ' + id, 'go', 'bless haste', 'upgrade ' + id, 'plant spore -8 1.2', 'go']) {
    trial.act(move)
  }
  const record = { setup: config, player: 'test', strategy: '', build: 'test', turns: [], result: trial.summary() }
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
