import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, appendFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { Expedition } from '../src/expedition.ts'
import { recorder, type Batch } from '../src/recordPlay.ts'
import { summarize, type Evidence } from '../src/playtestReport.ts'

function event(type: string, fields: Partial<Evidence> = {}): Evidence {
  return { type, run: 'one', at: 1, t: 0, seed: 4, reef: 'fifth', wave: 3, mode: 'check', build: 'test', ...fields }
}

test('two losses on the same seed, a resume and a restart are three attempts, not four defeats', () => {
  const report = summarize([
    event('start'), event('flag'), event('resume'), event('leak'), event('end', { result: 'seed' }),
    event('start', { run: 'two' }), event('end', { run: 'two', result: 'stranded' }),
    event('start', { run: 'three' }), event('restart', { run: 'three' }),
  ])
  assert.deepEqual(report.reefs, [{ reef: 'fifth', reached: 3, started: 3, reclaimed: 0, lost: 2 }])
  assert.deepEqual(report.waves, [{ wave: 'fifth 3', starts: 3, cleared: 0, lost: 2, unfinished: 1, leaks: 1, flags: 1 }])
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

test('a live Temple expedition captures the correct wave across reload, evolution, and shop', () => {
  const events: Evidence[] = []
  function write(batch: Batch) {
    for (const record of batch.events) events.push(event(String(record.type), { ...record, run: batch.run, seed: batch.seed }))
  }
  let run = new Expedition({ seed: 106 })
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

  const report = summarize(events)
  assert.equal(report.runs, 1)
  assert.equal(events.filter(e => e.type === 'spawn').length, 27)
  assert.equal(events.find(e => e.type === 'blessing')?.choice, 'power')
  assert.equal(events.filter(e => e.type === 'offers').length, 2)
  assert.deepEqual(events.filter(e => e.type === 'offers').map(e => e.freshBoard), [true, false])
  assert.ok(events.find(e => e.type === 'flag')?.swimmers?.length)
  assert.deepEqual(report.waves.map(w => [w.wave, w.cleared]), [['temple 1', 1], ['temple 2', 1]])
  assert.deepEqual(report.effects.find(row => row.mutation === 'Stowaway'),
    { mutation: 'Stowaway', owned: 1, offered: 1, triggered: 0, activations: 0 })
  assert.equal(report.reefs[1].started, 0)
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
      event('fire', { kind: 'reed' }), event('end', { result: 'victory' })] }
  await appendBatch(batch, dir)
  await appendBatch({ ...batch, id: crypto.randomUUID(), mode: 'check' }, dir)
  await appendBatch({ ...batch, id: crypto.randomUUID(), build: 'previous' }, dir)
  const filters = { mode: 'campaign', build: 'next' }
  const overview: Evidence[] = await readEvents(dir, { ...filters, overview: true })
  assert.deepEqual(overview.map(e => e.type), ['start', 'fire', 'end'])
  assert.equal(summarize(overview).wins, 1)
  assert.equal((await readEvents(dir, { ...filters, run: batch.run })).length, 5)
})
