import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, appendFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { Expedition } from '../src/expedition.ts'
import { combatVersions, expeditionRoute, routeFor } from '../src/expeditionTypes.ts'
import { replayRoutes } from '../src/historyReplay.ts'
import { practiceRun } from '../src/practice.ts'
import { recorder, type Batch } from '../src/recordPlay.ts'
import { recordedWaves, summarize, type Evidence } from '../src/playtestReport.ts'
import { combatCsv, summarizeCombat } from '../src/combatStats.ts'
import { reefReport } from '../tools/reefReport.ts'
import { reviewSeed } from '../tools/ui-review.ts'

function event(type: string, fields: Partial<Evidence> = {}): Evidence {
  return { type, run: 'one', at: 1, t: 0, seed: 4, reef: 'fifth', wave: 3, mode: 'check', build: 'test', ...fields }
}

test('the balance report separates saved pearls, spending, opening gifts and actual firing across a reload', () => {
  const tower = { kind: 'coral' as const, id: 1, x: 1, z: 2, hp: 100, level: 1, target: 'first' }
  const ember = (type: string, fields: Partial<Evidence> = {}) => event(type, { reef: 'ember', wave: 1, ...fields })
  const [, opening] = reefReport([
    event('start', { reef: 'kelp', board: [tower, { ...tower, id: 2 }] }),
    event('end', { reef: 'kelp', board: [tower], result: 'reclaimed' }),
    ember('arrival', { pearls: 144 }),
    ember('buy', { pearls: 114, choice: 'patientHunter' }),
    ember('resume', { pearls: 114 }),
    ember('blessing', { choice: 'harvest', pearls: 144 }),
    ember('plant', { pearls: 114, board: [tower] }),
    ember('start', { pearls: 114 }),
    ember('fire', { kind: 'coral' }),
    ember('sell', { pearls: 135 }),
    ember('leak'),
    ember('end', { result: 'cleared' }),
    ember('resume', { build: 'next', wave: 2 }),
    ember('fire', { kind: 'coral', wave: 2 }),
    ember('end', { wave: 2, result: 'seed' }),
  ])
  assert.deepEqual(opening, {
    run: 'one', seed: 4, builds: ['test', 'next'], reef: 'ember', previousPeak: 2,
    arrival: 144, afterShop: 114, blessing: 'harvest', opening: 144,
    peak: 1, fired: ['coral'], sales: 1, leaks: 1, wave: 2, outcome: 'seed',
  })
})

test('partial logs and later wave rewards never invent a starting budget or a victory', () => {
  const [first, other, incomplete] = reefReport([
    event('resume', { wave: 1, pearls: 8 }),
    event('start', { wave: 1, pearls: 8 }),
    event('end', { wave: 1, result: 'cleared' }),
    event('blessing', { wave: 1, choice: 'harvest', pearls: 87 }),
    event('start', { wave: 1, run: 'two' }),
    event('restart', { run: 'two' }),
    event('arrival', { wave: 1, run: 'three', pearls: 109 }),
    event('resume', { wave: 1, run: 'three', t: 14, pearls: 7 }),
    event('end', { wave: 1, run: 'three', result: 'cleared' }),
    event('blessing', { wave: 1, run: 'three', choice: 'harvest', pearls: 89 }),
  ])
  assert.equal(first.blessing, undefined)
  assert.equal(first.opening, undefined)
  assert.equal(first.afterShop, undefined)
  assert.equal(first.outcome, 'unfinished')
  assert.equal(other.outcome, 'restart')
  assert.equal(other.previousPeak, undefined)
  assert.equal(incomplete.arrival, 109)
  assert.equal(incomplete.blessing, undefined)
  assert.equal(incomplete.opening, undefined)
  assert.equal(incomplete.afterShop, undefined)
})

test('a shell shop reports saving, spending and a free refresh separately from planting income', () => {
  const ember = (type: string, shells: number, pearls = 145) => event(type, { reef: 'ember', wave: 1, shells, pearls })
  const [opening] = reefReport([
    ember('arrival', 4), ember('shop', 4), { ...ember('refresh', 4), freeRefresh: true }, ember('buy', 2),
    ember('repair', 1), ember('resume', 1), ember('blessing', 1, 175), ember('plant', 1, 145),
  ])
  assert.equal(opening.arrival, 145)
  assert.equal(opening.afterShop, 145)
  assert.equal(opening.opening, 175)
  assert.equal(opening.shellsIn, 4)
  assert.equal(opening.shellsLeft, 1)
  assert.equal(opening.visited, true)
  assert.equal(opening.purchases, 1)
  assert.equal(opening.repairs, 1)
  assert.equal(opening.refreshes, 1)
  assert.equal(opening.freeRefreshes, 1)

  const [skipped] = reefReport([ember('arrival', 5), ember('resume', 5), ember('start', 5)])
  assert.equal(skipped.visited, false)
  assert.equal(skipped.shellsLeft, 5)
  const [entered] = reefReport([ember('arrival', 3), ember('buy', 1), ember('resume', 1)])
  assert.equal(entered.shellsLeft, 1)
  assert.equal(entered.afterShop, 145)
  assert.equal(entered.opening, undefined)
  const [partial] = reefReport([ember('arrival', 3), ember('buy', 1)])
  assert.equal(partial.shellsLeft, undefined)
  assert.equal(partial.visited, true)
  assert.equal(reefReport([ember('arrival', 3)])[0].visited, undefined)
  assert.equal(reefReport([ember('arrival', 3), ember('refresh', 2)])[0].freeRefreshes, undefined)
  const temple = event('new', { reef: 'temple', wave: 1, shells: 0 })
  assert.equal(reefReport([temple, { ...temple, type: 'plant' }])[0].shellsIn, undefined)
})

test('banking a shell through Ember counts only the three real shop stops in a five-reef journal', () => {
  const log = expeditionRoute.flatMap((reef, index) => {
    const fields = { reef, combatVersion: 3 as const, wave: 1, pearls: 145, shells: [0, 3, 4, 6, 8][index] }
    return [
      event(index === 0 ? 'new' : 'arrival', fields),
      ...(reef === 'mirror' ? [event('shop', fields)] : []),
      event('resume', fields),
      event('start', fields),
    ]
  })
  const rows = reefReport(log)
  const stops = rows.filter(row => row.shellsIn !== undefined)
  assert.deepEqual(stops.map(row => [row.reef, row.visited, row.shellsLeft]),
    [['kelp', false, 3], ['mirror', true, 6], ['crown', false, 8]])
  const ember = rows.find(row => row.reef === 'ember')!
  assert.equal(ember.arrival, 145)
  assert.equal(ember.opening, 145)
  assert.equal(ember.afterShop, undefined)
  assert.equal(ember.visited, undefined)

  const old = log.filter(e => e.reef === 'ember').map(e => ({ ...e, combatVersion: 2 as const }))
  const [visit] = reefReport([old[0], { ...old[0], type: 'shop' }, ...old.slice(1)])
  assert.equal(visit.visited, true)
  assert.equal(visit.afterShop, 145)
})

test('recorded paths, route labels and turret positions retain the chart played on each version', () => {
  const labels = {
    temple: ['Gate'],
    kelp: ['Basin', 'North cut'],
    ember: ['North rim', 'South rim'],
    mirror: ['Gate 1 · West', 'Gate 2 · East'],
    crown: ['Gate 1 · West', 'Gate 2 · Center', 'Gate 3 · East'],
  }
  for (const version of combatVersions) {
    for (const reef of routeFor(version)) {
      const options = new URLSearchParams('health=1&combat=' + version)
      const run = practiceRun(reef, () => false, options)
      run.trackCombat()
      const records: Evidence[] = []
      const log = recorder(batch => {
        for (const entry of batch.events) {
          records.push(event(String(entry.type), { ...entry, run: batch.run, seed: batch.seed }))
        }
      })
      log.begin(run, 'new')
      if (run.game.openingBlessing) {
        assert.ok(run.chooseBlessing(0))
        log.blessing('power')
      }
      const point = run.game.map.routes[0][50]
      assert.ok(run.game.plant(point, 'sponge'))
      assert.ok(run.start())
      log.start()
      log.tick(run.update(180))
      const chart = replayRoutes(records).get(reef)!
      assert.equal(chart.paths, records[0].routes)
      const expected = version >= 24 && reef === 'kelp' ? ['South', 'North'] : labels[reef]
      assert.deepEqual(chart.labels, reef === 'kelp' && version < 3 ? ['Gate'] : expected)
      assert.equal(reefReport(records)[0].visited, undefined, 'Practice never offers a shop')
      const waves = recordedWaves(records)
      assert.deepEqual(waves, run.game.report!.waves)
      const [plant] = summarizeCombat(waves).species[0].plants
      assert.equal(!!plant.forked, reef === 'kelp' && version >= 3)
      assert.equal(plant.reef, reef)
      assert.equal(plant.x, point.x)
      assert.equal(plant.z, point.z)
    }
  }
})

test('paid recruits link to later visible, affordable and activated mutations in that expedition only', () => {
  const cards = (id: string, cost: number) => [{ id, cost, plant: 0 }]
  const [kelp, ember] = reefReport([
    event('offers', { reef: 'kelp', cards: cards('conductiveTide', 0) }),
    event('buy', { reef: 'kelp', choice: 'anemone', shells: 1 }),
    event('offers', { reef: 'kelp', cards: cards('pressureBloom', 0), shells: 0 }),
    event('choose', { reef: 'kelp', choice: 'pressureBloom' }),
    event('arrival', { reef: 'ember', shells: 2 }),
    event('refresh', { reef: 'ember', shells: 1 }),
    event('offers', { reef: 'ember', shop: true, cards: cards('deepHold', 2), shells: 1, pearls: 200 }),
    event('buy', { reef: 'ember', choice: 'reach', shells: 0 }),
    event('resume', { reef: 'ember' }),
    event('fire', { reef: 'ember', kind: 'anemone' }),
    event('trigger', { reef: 'ember', ability: 'pressureBloom' }),
    event('offers', { run: 'two', reef: 'kelp', cards: cards('deepHold', 0) }),
  ])
  assert.deepEqual(kelp.recruits, [{
    kind: 'anemone', fired: true, offered: ['pressureBloom', 'deepHold'],
    affordable: ['pressureBloom'], acquired: ['pressureBloom'], triggered: ['pressureBloom'],
  }])
  assert.equal(ember.recruits, undefined)
  // Older logs don't tell us the minimum pearls reserved for planting.
  const legacy = event('buy', { reef: 'kelp', choice: 'anemone', pearls: 30 })
  assert.equal(reefReport([legacy])[0].recruits, undefined)
})

test('two losses on the same seed, a resume and a restart are three attempts, not four defeats', () => {
  const report = summarize([
    event('start'), event('flag'), event('resume'), event('leak'), event('end', { result: 'seed' }),
    event('start', { run: 'two' }), event('end', { run: 'two', result: 'stranded' }),
    event('start', { run: 'three' }), event('restart', { run: 'three' }),
  ])
  assert.deepEqual(report.reefs, [{ reef: 'fifth', reached: 3, started: 3, reclaimed: 0, lost: 2 }])
  assert.deepEqual(report.waves, [{ wave: 'fifth 3', starts: 3, cleared: 0, lost: 2, unfinished: 1, leaks: 1, flags: 1 }])
})

test('the journal distinguishes opening options from the one selected without inferring legacy offers', () => {
  const report = summarize([
    event('new', { openingChoices: ['coral', 'drum', 'urchin'], roster: ['drum'] }),
    event('resume', { roster: ['drum'] }),
    event('new', { run: 'legacy', roster: ['coral'] }),
  ])
  const row = (name: string) => report.arsenal.find(item => item.species === name)!
  assert.equal(row('Arc Coral').offered, 1)
  assert.equal(row('Glass Urchin').offered, 1)
  assert.equal(row('Glass Urchin').recruited, 0)
  assert.equal(row('Drum Kelp').recruited, 1)
})

test('offer access, planting budget, same-wave fire and actual contacts are distinct', () => {
  const cards = [{ id: 'maw', cost: 15, plant: 30 }]
  const report = summarize([
    event('offers', { cards, roster: ['sponge'], pearls: 64 }),
    event('offers', { run: 'two', cards, roster: ['sponge'], reserve: ['sponge'], pearls: 45 }),
    event('start', { run: 'two', roster: ['sponge','maw'], board: (['sponge','maw'] as const).map((kind, id) =>
      ({ kind, id, x: id, z: 0, level: 1, hp: 90, target: 'first' })) }),
    event('fire', { run: 'two', kind: 'sponge' }), event('fire', { run: 'two', kind: 'maw' }),
    event('hit', { run: 'two', kind: 'maw', marked: false }),
    event('hit', { run: 'two', kind: 'coral', marked: true }),
  ])
  assert.deepEqual(report.pairs.find(row => row.pair.includes('Maw')), {
    pair: 'Sunwell Sponge + Reef Maw', offered: 2, affordable: 1, owned: 1, together: 1, triggered: 0, contacts: 0,
  })
  assert.equal(report.combinations.find(row => row.pair === 'Sunwell Sponge + Reef Maw')?.wavesBothFired, 1)
  assert.equal(report.combinations.filter(row => row.wavesBothFired).length, 1)
  assert.ok(!report.combinations.some(row => row.pair === 'Drum Kelp + Glass Urchin'))
  assert.equal(report.combinations.length, 52)
})

test('a pair offered after victory needs a fresh planting budget for both partners', () => {
  const offer = event('offers', {
    cards: [{ id: 'maw', cost: 0, plant: 30 }], roster: ['sponge'], pearls: 40,
    board: [{ kind: 'sponge', id: 1, level: 1, hp: 90, target: 'first', x: 1, z: 1 }],
  })
  const report = summarize([offer, { ...offer, run: 'two', freshBoard: true }])
  const pair = report.pairs.find(row => row.pair.includes('Maw'))
  assert.equal(pair?.offered, 2)
  assert.equal(pair?.affordable, 1)
})

test('a recruit needs enough shells and the pair needs enough pearls, even on a full pearl wallet', () => {
  const offers = (run: string, shells: number, pearls: number) => event('offers', {
    run, shells, pearls, shop: true, roster: ['sponge'], cards: [{ id: 'maw', cost: 2, plant: 30 }],
  })
  const report = summarize([offers('spent', 0, 500), offers('short', 5, 49), offers('exact', 2, 50)])
  const pair = report.pairs.find(p => p.pair === 'Sunwell Sponge + Reef Maw')
  assert.equal(pair?.offered, 3)
  assert.equal(pair?.affordable, 1)
})

test('a live Temple expedition captures the correct wave across reload, evolution, and shop', () => {
  const events: Evidence[] = []
  function write(batch: Batch) {
    for (const record of batch.events) events.push(event(String(record.type), { ...record, run: batch.run, seed: batch.seed }))
  }
  let run = new Expedition({ seed: reviewSeed, combatVersion: 2 })
  run.trackCombat()
  let log = recorder(write)
  log.begin(run, 'new')
  assert.ok(run.game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(run.game.plant({ x: 8, z: 0 }, 'coral'))
  log.action('plant')
  assert.ok(run.start())
  log.start()
  log.tick(run.update(1))
  log.action('flag')
  run = new Expedition({ saved: run.snapshot()! })
  log = recorder(write)
  log.begin(run, 'resume')
  log.tick(run.update(180))
  assert.deepEqual(events.find(e => e.type === 'end')?.blessingOffers, run.game.rewards.map(card => card.id))
  assert.ok(run.chooseBlessing(0))
  log.blessing('power')
  assert.ok(run.game.upgrade(run.game.turrets[0].id))
  assert.ok(run.start())
  log.start()
  log.tick(run.update(180))
  const choices = run.evolution!.offers.map(o => o.id)
  log.offers(choices, false)
  log.offers(choices, false)
  assert.ok(run.choose('spore'))
  log.action('choose', { choice: 'spore' })
  log.begin(run, 'arrival')
  log.begin(run, 'shop')
  log.offers(run.shop!.offers.map(o => o.id), true)
  assert.ok(run.buy('stowaway'))
  log.action('buy', { choice: 'stowaway' })

  const savedWaves = recordedWaves(events)
  assert.deepEqual(savedWaves.map(wave => wave.wave), [1, 2])
  assert.equal(summarizeCombat(savedWaves).totals.kills, 27)
  assert.equal(combatCsv(savedWaves), combatCsv(run.game.report!.waves))
  assert.equal(events.filter(e => e.combat).length, 2)

  const report = summarize(events)
  assert.equal(report.runs, 1)
  assert.equal(events.filter(e => e.type === 'spawn').length, 27)
  assert.equal(events.find(e => e.type === 'blessing')?.choice, 'power')
  assert.equal(events.filter(e => e.type === 'offers').length, 2)
  assert.deepEqual(events.filter(e => e.type === 'offers').map(e => e.freshBoard), [true, false])
  assert.equal(events.find(e => e.type === 'shop')?.shells, 3)
  assert.equal(events.find(e => e.type === 'buy')?.shells, 1)
  assert.equal(events.find(e => e.type === 'shop')?.pearls, events.find(e => e.type === 'buy')?.pearls)
  assert.ok(events.find(e => e.type === 'flag')?.swimmers?.length)
  assert.deepEqual(report.waves.map(w => [w.wave, w.cleared]), [['temple 1', 1], ['temple 2', 1]])
  assert.deepEqual(report.effects.find(row => row.mutation === 'Stowaway'),
    { mutation: 'Stowaway', owned: 1, offered: 1, triggered: 0, activations: 0 })
  assert.equal(report.reefs[1].started, 0)
})

test('a losing wave retains unused marks after leaving and never estimates totals from old logs', () => {
  const events: Evidence[] = []
  const run = new Expedition({ seed: 106 })
  run.trackCombat()
  run.colony.roster.push('sponge')
  run.colony.health = 1
  const log = recorder(batch => {
    for (const record of batch.events) {
      events.push(event(String(record.type), record))
    }
  })
  log.begin(run, 'new')
  assert.ok(run.game.plant({ x: -4, z: -1 }, 'sponge'))
  assert.ok(run.start())
  log.start()
  log.tick(run.update(180))
  assert.equal(run.result?.outcome, 'lost')

  const end = events.find(e => e.type === 'end')!
  const combat = end.combat!
  const archived = recordedWaves([...events, end])
  assert.equal(archived.length, 1)
  assert.deepEqual(archived, run.game.report!.waves)
  assert.notEqual(archived[0].plants, run.game.report!.waves[0].plants)
  const { totals } = summarizeCombat(archived)
  assert.equal(totals.marks, events.filter(e => e.type === 'mark').length)
  assert.ok(totals.marks! > 0)
  assert.equal(totals.effects, 0)
  assert.equal(totals.damage, 0)
  assert.deepEqual(recordedWaves([
    { ...end, combat: undefined },
    { ...end, reef: 'kelp' },
    { ...end, wave: 2 },
    { ...end, type: 'start' },
    { ...end, combat: { ...combat, plants: [{ ...combat.plants[0], kills: -1 }] } },
  ]), [])
})

test('the local store deduplicates retries, skips broken lines and rejects malformed batches', async t => {
  const storage = '../tools/playtestStore.mjs'
  const { readEvents, appendBatch } = await import(storage)
  const dir = await mkdtemp(join(tmpdir(), 'reef-check-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const batch = { schema: 1, id: crypto.randomUUID(), run: crypto.randomUUID(), mode: 'check',
    seed: 12, build: 'test', events: [event('start')] }
  await appendBatch(batch, dir)
  await appendBatch(batch, dir)
  const [file] = await readdir(dir)
  await appendFile(join(dir, file), '{broken\n')
  await appendBatch({ ...batch, id: crypto.randomUUID(), events: [event('flag')] }, dir)
  await assert.rejects(appendBatch({ ...batch, mode: 'other' }, dir))
  const recorded: Evidence[] = await readEvents(dir)
  assert.deepEqual(recorded.map(e => [e.run, e.type]), [[batch.run, 'start'], [batch.run, 'flag']])
})

test('a recorded mutation fires only when the combat rule resolves', () => {
  const events: Evidence[] = []
  const run = new Expedition({ seed: 106 })
  run.colony.mutations.push('stormRelay', 'patientHunter')
  const log = recorder(batch => {
    for (const entry of batch.events) events.push(event(String(entry.type), entry))
  })
  log.begin(run, 'new')
  assert.ok(run.game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(run.start())
  log.start()
  log.tick(run.update(180))

  const { effects } = summarize(events)
  assert.ok(effects.find(row => row.mutation === 'Patient Hunter')!.activations > 0)
  assert.deepEqual(effects.find(row => row.mutation === 'Storm Relay'),
    { mutation: 'Storm Relay', owned: 1, offered: 0, triggered: 0, activations: 0 })
})

test('the browser overview isolates sources and builds and keeps repeated fire out of the index', async t => {
  const storage = '../tools/playtestStore.mjs'
  const { readEvents, appendBatch } = await import(storage)
  const dir = await mkdtemp(join(tmpdir(), 'reef-index-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const batch = { schema: 1, id: crypto.randomUUID(), run: crypto.randomUUID(), mode: 'campaign',
    seed: 15, build: 'next', events: [event('start'), event('frame'), event('fire', { kind: 'reed' }),
      event('fire', { kind: 'reed' }), event('end', {
        result: 'victory', reef: 'ember', combat: { reef: 'ember', wave: 3, plants: [] },
      })] }
  await appendBatch(batch, dir)
  await appendBatch({ ...batch, id: crypto.randomUUID(), mode: 'check' }, dir)
  await appendBatch({ ...batch, id: crypto.randomUUID(), build: 'previous' }, dir)
  const filters = { mode: 'campaign', build: 'next' }
  const overview: Evidence[] = await readEvents(dir, { ...filters, overview: true })
  assert.deepEqual(overview.map(e => e.type), ['start', 'fire', 'end'])
  assert.equal(summarize(overview).wins, 1)
  assert.equal(recordedWaves(overview).length, 0)
  const full = await readEvents(dir, { ...filters, run: batch.run })
  assert.equal(full.length, 5)
  assert.equal(recordedWaves(full).length, 1)
})
