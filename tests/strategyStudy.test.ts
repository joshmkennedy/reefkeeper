import assert from 'node:assert/strict'
import { test } from 'node:test'
import { battleMap } from '../src/layout.ts'
import { species } from '../src/species.ts'
import { Trial } from '../tools/agent/play.ts'
import { studyReef, studyTrial } from '../tools/agent/studies/studyReef.ts'
import { plans, simulate } from '../tools/agent/studies/strategyStudy.ts'
import { lineups } from '../tools/agent/studies/slotStudy.ts'

const setup = { seed: 106, catalysts: [], reef: 'ember', combatVersion: 1, pearls: 200, roster: ['coral', 'anemone'] } as const
const fresh = () => ({ ...setup, catalysts: [], roster: [...setup.roster] })

test('the study resamples separated rims without moving the normal map, gates or seed', () => {
  const map = battleMap('ember')
  const before = JSON.stringify(map)
  assert.equal(studyReef(0), map)
  for (const [offset, ends] of [[1.25, 0], [2.5, 0], [2.5, 3], [5, 0]]) {
    const variant = studyReef(offset, ends)
    for (const route of variant.routes) {
      assert.deepEqual(route[0], map.entries[0])
      assert.deepEqual(route.at(-1), map.seed)
      for (let i = 1; i < route.length; i++) {
        const step = Math.hypot(route[i].x - route[i-1].x, route[i].z - route[i-1].z)
        assert.ok(step > 0 && step < 0.2)
      }
    }
    const saddle = variant.routes.map(route => route.find(p => Math.abs(p.x + 5) < 0.1)!)
    assert.ok(Math.abs(saddle[1].z - saddle[0].z - 4.4 - offset * 2) < 0.1)
  }
  assert.equal(JSON.stringify(map), before)
})

test('spacing and attack treatments apply to an isolated trial only', () => {
  const t = studyTrial(fresh(), { offset: 0, spacing: 6, damage: { coral: 0.9 }, rate: { anemone: 0.9 } })
  const standard = new Trial(fresh())
  const a = t.run.game
  const b = standard.run.game
  t.act('plant coral -5 0')
  assert.throws(() => t.act('plant coral -3 0'), /Keep 6/)
  t.act('plant anemone -3 0')
  assert.equal(a.stats('coral', 3).damage, 0.9 * b.stats('coral', 3).damage)
  assert.equal(a.stats('anemone', 1).cooldown, b.stats('anemone', 1).cooldown / 0.9)
  standard.act('plant coral -5 0')
  standard.act('plant coral -3 0')
  assert.equal(standard.run.game.pearls, 140)
})

test('default study combat reproduces the live rules and muted partners keep their cost', () => {
  const plan = plans.find(p => p.name === 'markedLine')!
  const treatment = { offset: 0, spacing: 1.35 }
  const active = simulate(plan, 106, 200, treatment)
  const replay = new Trial(active.setup)
  for (const action of active.result.actions) {
    replay.act(action)
  }
  assert.deepEqual(replay.summary(), active.result)
  const muted = simulate(plan, 106, 200, treatment, 'sponge')
  assert.deepEqual(muted.result.waves[0].board, active.result.waves[0].board)
  assert.equal(muted.result.waves[0].pearlsBefore, active.result.waves[0].pearlsBefore)
  assert.ok(active.hits['marked-reed'] > 0)
  assert.equal(muted.hits['marked-reed'], undefined)
})

test('each lineup changes species without changing slot prices or coordinates', () => {
  const combos = [...lineups()]
  assert.equal(new Set(combos.map(p => p.name)).size, 12)
  const terms = (p: typeof combos[number]) => p.plants.map(([kind, ...rest]) => [species[kind].cost, ...rest])
  for (const p of combos) {
    assert.deepEqual(terms(p), terms(combos[0]))
    assert.ok(new Set(['coral', ...p.plants.map(([kind]) => kind)]).size <= 4)
  }
})

test('only a completed playthrough can be sent for a tactical rating', async () => {
  const { ratingPrompt } = await import('../tools/agent/rating.ts')
  const trial = new Trial(fresh())
  assert.throws(() => ratingPrompt(trial.summary()), /finished/)
  trial.act('plant coral -5 0')
  trial.act('start')
  trial.act('sell 1')
  trial.act('go')
  const prompt = ratingPrompt(trial.summary())
  assert.match(prompt, /"status":"lost"/)
  assert.match(prompt, /"plant coral -5 0"/)
  assert.doesNotMatch(prompt, /"seed":106/)
  assert.match(prompt, /nextPlan/)
  assert.doesNotMatch(prompt, /\bfun\b/i)
})

test('the same-species gap leaves the live control untouched and permits pairs at the boundary', () => {
  const t = studyTrial(fresh(), { offset: 0, spacing: 6 })
  t.act('plant coral -9 0')
  t.act('plant coral -3 0')
  const all = studyTrial(fresh(), { offset: 0, spacing: 6, all: true })
  all.act('plant coral -9 0')
  assert.throws(() => all.act('plant anemone -5 0'), /Keep 6/)
})

test('layout search holds out four complete schedules and balances earlier encounters', async () => {
  const { training, holdout } = await import('../tools/agent/studies/buildSearch.ts')
  const { reefEncounters } = await import('../src/encounters.ts')
  const courses = [...training, ...holdout].map(seed => reefEncounters('ember', seed, 1))
  assert.equal(new Set(courses.map(c => c.join())).size, 8)
  for (const selection of [training, holdout]) {
    const forecasts = selection.map(seed => reefEncounters('ember', seed, 1))
    for (const i of [0, 1, 2]) {
      const counts = Map.groupBy(forecasts, f => f[i])
      assert.deepEqual([...counts.values()].map(a => a.length), [2, 2])
    }
  }
})

test('a mid-wave decision records ordinary start and wait actions that replay offline', async () => {
  const { playModel } = await import('../tools/agent/codex.ts')
  const { replay } = await import('../tools/agent/experiments.ts')
  const trial = new Trial({ seed: 106, catalysts: [] })
  const decide = async (prompt: string) => {
    if (!trial.actions.length) {
      assert.match(prompt, /advance 1 seconds/)
      return { intent: 'Cover the first bank', commands: ['plant coral -4 -1', 'go'] }
    }
    assert.equal(trial.phase, 'wave')
    assert.match(prompt, /"enemies":\[\{/)
    return { intent: 'Add downstream coverage', commands: ['plant coral 8 0', 'go'] }
  }
  await assert.rejects(playModel(trial, decide, 2, '', [], undefined, 1), /limit/)
  assert.deepEqual(trial.actions, ['plant coral -4 -1', 'start', 'wait 1', 'plant coral 8 0', 'go'])
  assert.deepEqual(replay(trial.setup, trial.actions).summary(), trial.summary())
})

test('report separates checkpoints and averages ratings only from completed, rated games', async () => {
  const { report, replay } = await import('../tools/agent/experiments.ts')
  const start = { seed: 106, catalysts: [] }
  const lost = replay(start, ['plant coral -4 -1', 'start', 'sell 1', 'go'])
  const row = { setup: start, player: 'test', strategy: '', build: 'test', turns: [], result: lost.summary() }
  const rating = { variety: 4, replay: 7, turningPoint: '', frustration: '', change: '', nextPlan: '' }
  const { summaries } = report([row, { ...row, rating }, { ...row, rating: { ...rating, variety: 7 } },
    { ...row, rating, result: new Trial(start).summary() }, { ...row, rating, checkpoint: 26 }])
  assert.equal(summaries.length, 2)
  assert.equal(summaries[0].rated, 2)
  assert.equal(summaries[0].variety, 5.5)
  assert.equal(summaries[1].variety, 4)
  assert.equal(summaries[1].replay, 7)
})

test('timing, opening health and discounts preserve the school and refund only pearls paid', () => {
  const trial = studyTrial(fresh(), { offset: 0, spacing: 1.35, interval: 1.2,
    upgrade: { coral: 0.8 }, openingHealth: 0.9 })
  const normal = new Trial(fresh())
  trial.act('plant coral -5 0')
  trial.act('upgrade 1')
  assert.equal(trial.run.game.pearls, 151)
  trial.act('sell 1')
  assert.equal(trial.run.game.pearls, 200)
  for (const t of [trial, normal]) {
    t.act('plant coral -5 0')
    t.act('start')
  }
  assert.deepEqual(trial.run.game.snapshot().queue,
    normal.run.game.snapshot().queue.map(s => ({ ...s, at: s.at * 1.2 })))
  assert.equal(trial.run.game.enemyStats('eel', 'large').hp, Math.round(normal.run.game.enemyStats('eel', 'large').hp * 0.9))
})

test('a studied campaign changes only Ember and preserves the real shop and wallet', async () => {
  const { kelpPair, templeMoves } = await import('../tools/agent/studies/kelpStudy.ts')
  const { observeCombat } = await import('../tools/agent/studies/strategySignals.ts')
  const live = new Trial({ seed: 106, catalysts: [], combatVersion: 1 })
  const studied = studyTrial(live.setup, { offset: 2.5, spacing: 1.35, rate: { reed: 1.2 }, feedingRadius: 6 })
  const signals = observeCombat(studied)
  for (const t of [live, studied]) {
    for (const a of [...templeMoves, 'evolve reed', 'enter']) {
      t.act(a)
    }
    kelpPair(t, 'coral', 'middle', false)
    t.act('evolve ' + t.run.evolution!.offers[0].id)
  }

  assert.deepEqual(live.view(), studied.view())
  assert.deepEqual(live.summary(), studied.summary())
  assert.equal(studied.run.colony.pearls, 238)
  assert.equal(studied.run.game.map, studyReef(2.5))
  assert.equal(live.run.game.map, battleMap('ember'))
  assert.equal(studied.run.game.stats('reed', 1).cooldown, live.run.game.stats('reed', 1).cooldown / 1.2)
  studied.act('enter')
  studied.act('plant coral -27 2')
  studied.act('go')
  assert.ok(signals[5].damage.coral > 0)
})

test('counterfactual replay finishes each wave from its own history and does not alter the tape', async () => {
  const { decisions } = await import('../tools/agent/studies/tacticalReplay.ts')
  const t = new Trial({ seed: 106, catalysts: [] })
  for (const a of ['plant coral -4 -1', 'plant coral 8 0', 'start', 'wait 1', 'sell 1', 'sell 2', 'go']) {
    t.act(a)
  }
  const result = structuredClone(t.summary())
  const [wave] = decisions({ name: 'exit', setup: t.setup, result })
  assert.equal(wave.handsOff, 10)
  assert.equal(wave.beforeSale, 10)
  assert.equal(wave.sales, 2)
  assert.equal(wave.actual, 0)
  assert.deepEqual(t.summary(), result)
})

test('a combat refund changes only a sale during a wave and Clam starts fed only in the experiment', () => {
  const t = studyTrial({ ...fresh(), roster: ['coral', 'clam'] }, {
    offset: 0, spacing: 1.35, primeClam: true, combatRefund: 0.4,
  })
  t.act('plant clam -5 0')
  const tower = t.run.game.turrets[0]
  assert.equal(t.run.game.sellValue(tower), 25)
  assert.equal(tower.food, undefined)
  t.act('start')
  assert.equal(tower.food, 2)
  t.act('sell 1')
  assert.equal(t.run.game.pearls, 185)
})

test('paying the first wave bounty early changes purchase timing and preserves total income', () => {
  const early = studyTrial(fresh(), { offset: 0, spacing: 1.35, advance: 30 })
  const live = new Trial(fresh())
  assert.equal(early.run.game.pearls, live.run.game.pearls + 30)
  for (const t of [early, live]) {
    for (const command of ['plant coral 29 -1', 'upgrade 1', 'upgrade 1', 'plant anemone 31 -1',
      'plant coral 27 -1', 'upgrade 3', 'upgrade 3', 'go']) {
      t.act(command)
    }
    assert.equal(t.phase, 'reward')
  }
  assert.equal(early.run.game.pearls, live.run.game.pearls)
  assert.throws(() => studyTrial(fresh(), { offset: 0, spacing: 1.35, advance: 31 }), /bounty/)
})

test('an opening blessing moves the first choice without stacking or awarding it twice', () => {
  for (const gift of ['power', 'reach', 'harvest'] as const) {
    const early = studyTrial(fresh(), { offset: 0, spacing: 1.35, earlyBlessing: gift })
    const ordinary = new Trial(fresh())
    const game = early.run.game
    const before = ordinary.run.game.stats('coral', 1)
    assert.equal(game.stats('coral', 1).damage, before.damage * (gift === 'power' ? 1.2 : 1))
    assert.equal(game.range('coral', 1), before.range + (gift === 'reach' ? 1.3 : 0))
    assert.equal(game.pearls, gift === 'harvest' ? 230 : 200)
    for (const t of [early, ordinary]) {
      for (const command of ['plant coral 29 -1', 'upgrade 1', 'upgrade 1', 'plant anemone 31 -1',
        'plant coral 27 -1', 'upgrade 3', 'upgrade 3', 'go']) {
        t.act(command)
      }
      assert.equal(t.phase, 'reward')
      if (t === early) {
        assert.throws(() => t.act(gift === 'power' ? 'bless reach' : 'bless power'), /Cannot/)
      }
      t.act('bless ' + gift)
    }
    assert.deepEqual(game.blessings, ordinary.run.game.blessings)
    assert.deepEqual(game.stats('coral', 1), ordinary.run.game.stats('coral', 1))
    assert.equal(game.pearls, ordinary.run.game.pearls)
  }
})

test('shelter replay keeps the original tape and reports wave-start contact separately', async () => {
  const { exposure } = await import('../tools/agent/studies/tacticalReplay.ts')
  const t = new Trial(fresh())
  for (const a of ['plant coral -30 2', 'plant anemone -28 2', 'go']) {
    t.act(a)
  }
  const result = structuredClone(t.summary())
  const [wave] = exposure({ name: 'contact', setup: t.setup, result })
  assert.equal(wave.exposed, 2)
  assert.equal(wave.moved.length, 2)
  assert.equal(wave.original.lost, result.waves[0].destroyed)
  assert.equal(wave.alternative.lost, 0)
  assert.deepEqual(t.summary(), result)
})

test('replay can separate mutation activations from swimmers actually stopped, without a refund', async () => {
  const { mutationEffects } = await import('../tools/agent/studies/tacticalReplay.ts')
  const t = new Trial({
    ...fresh(), combatVersion: 2, pearls: 155, roster: ['coral', 'reed', 'maw', 'sponge'],
    mutations: ['risingCrest'],
  })
  for (const action of ['bless power', 'plant sponge -25 0', 'plant reed -27 2', 'plant maw -28 0',
    'plant coral -26 1', 'upgrade 2', 'go']) {
    t.act(action)
  }

  const result = structuredClone(t.summary())
  const [wave] = mutationEffects({ name: 'crest', setup: t.setup, result })
  assert.equal(wave.control.replay, 6)
  assert.equal(wave.control.kills, 19)
  assert.equal(wave.disabled[0].muted, 'risingCrest')
  assert.equal(wave.disabled[0].activations, 13)
  assert.equal(wave.disabled[0].replay, 2)
  assert.equal(wave.disabled[0].kills, 17)
  assert.deepEqual(wave.disabled[0].skipped, [])
  assert.deepEqual(t.summary(), result)
  assert.deepEqual(t.run.colony.mutations, ['risingCrest'])
})

test('partner replay preserves paid board positions and evaluates one wave at a time', async () => {
  const { partners } = await import('../tools/agent/studies/tacticalReplay.ts')
  const t = new Trial(fresh())
  for (const action of ['plant coral 29 -1', 'upgrade 1', 'upgrade 1', 'plant anemone 31 -1',
    'start', 'wait 10', 'plant coral 27 -1']) {
    t.act(action)
  }
  const id = t.run.game.turrets.at(-1)!.id
  for (const action of ['upgrade ' + id, 'upgrade ' + id, 'go', 'bless power', 'go']) {
    t.act(action)
  }
  const result = structuredClone(t.summary())
  const waves = partners({ name: 'support', setup: t.setup, result })
  assert.equal(waves.length, 2)
  for (const [i, w] of waves.entries()) {
    assert.equal(w.control.replay, result.waves[i].hpAfter)
    assert.deepEqual(w.control.skipped, [])
    assert.deepEqual(w.disabled.map(x => x.muted), ['coral', 'anemone'])
    assert.equal(w.disabled[0].replay, 0)
  }
  assert.deepEqual(t.summary(), result)
})

test('a species first planted in combat is included in the partner controls', async () => {
  const { partners } = await import('../tools/agent/studies/tacticalReplay.ts')
  const t = new Trial(fresh())
  for (const action of ['plant coral 29 -1', 'upgrade 1', 'upgrade 1', 'start', 'wait 2', 'plant anemone 31 -1', 'go']) {
    t.act(action)
  }
  const [wave] = partners({ name: 'late plant', setup: t.setup, result: t.summary() })
  assert.deepEqual(wave.disabled.map(x => x.muted), ['coral', 'anemone'])
  assert.equal(wave.disabled[1].handsOff, wave.control.handsOff)
})
