import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { setImmediate } from 'node:timers/promises'
import { Expedition } from '../src/expedition.ts'
import { recorder } from '../src/recordPlay.ts'
import { remoteDelivery } from '../src/remoteDelivery.ts'
import { maxBytes, validBatch, type RemoteBatch } from '../src/remoteSchema.ts'
import { openers } from '../src/species.ts'
import worker, { enabled } from '../worker/index.ts'

const build = '0766aca.0123456789'
const origin = 'https://reefkeeper.space-monkeys.workers.dev'

function capture() {
  const batches: RemoteBatch[] = []
  const log = recorder((data, combatVersion) => {
    const batch = JSON.parse(JSON.stringify({ schema: 1, build, combatVersion, ...data }))
    assert.ok(validBatch(batch), JSON.stringify(batch.events))
    batches.push(batch)
  }, 'summary')
  return { batches, log }
}

function attempt() {
  const run = new Expedition({ seed: 106 })
  run.trackCombat()
  const { log, batches } = capture()
  log.begin(run, 'new', [], openers)
  assert.ok(run.game.plant({ x: -4, z: -1 }, 'coral'))
  log.action('plant', { kind: 'coral', id: run.game.turrets[0].id })
  assert.ok(run.start())
  log.start()
  return { log, batches, run }
}

test('summary records real decisions, counters and old combat independently of the page build', () => {
  const run = new Expedition({ seed: 822477, combatVersion: 2 })
  run.trackCombat()
  const { log, batches } = capture()
  log.begin(run, 'new', [], openers)
  assert.ok(run.game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(run.game.plant({ x: 8, z: 0 }, 'coral'))
  assert.ok(run.start())
  log.start()
  log.tick(run.update(1))
  log.action('flag')
  log.rejected('coral', undefined, 'private')
  log.tick(run.update(180))
  const gift = run.game.rewards[0].id
  assert.ok(run.chooseBlessing(0))
  log.blessing(gift)
  const id = run.game.turrets[0].id
  assert.ok(run.game.upgrade(id))
  log.action('upgrade', { id })
  assert.ok(run.start())
  log.start()
  log.tick(run.update(180))
  log.offers(run.evolution!.offers.map(c => c.id), false)
  assert.ok(run.choose('spore'))
  log.action('choose', { choice: 'spore' })
  log.begin(run, 'arrival')
  log.begin(run, 'shop')
  log.offers(run.shop!.offers.map(c => c.id), true)
  assert.ok(run.buy('stowaway'))
  log.action('buy', { choice: 'stowaway' })

  assert.ok(batches.every(b => b.combatVersion === 2 && b.build === build && b.run === run.id))
  const events = batches.flatMap(b => b.events)
  assert.equal(events.filter(e => e.type === 'offers').length, 2)
  assert.equal(events.filter(e => e.type === 'fire').length, 2)
  assert.equal(events.filter(e => e.combat).length, 2)
  assert.deepEqual(events.at(-1)?.mutations, ['stowaway'])
  assert.doesNotMatch(JSON.stringify(events), /frame|swimmers|routes|private|flag|spawn|"hit"|forecast|encounters/)

  const end = batches.find(b => b.events.some(e => e.type === 'end'))!
  const injected = structuredClone(end)
  const wave = injected.events.at(-1)!.combat as { plants: Record<string, unknown>[] }
  wave.plants[0].note = 'unapproved'
  assert.equal(validBatch(injected), false)
})

test('a resumed wave cannot send counters from a previous page or opted-out play', () => {
  const { run, log } = attempt()
  log.tick(run.update(1))
  log.stop()
  assert.equal(run.game.observe, undefined)
  const resumed = new Expedition({ saved: run.snapshot()! })
  resumed.trackCombat()
  const next = capture()
  next.log.begin(resumed, 'resume')
  next.log.tick(resumed.update(180))
  const records = next.batches.flatMap(b => b.events)
  assert.equal(records[0].phase, 'wave')
  assert.equal(records.at(-1)?.type, 'end')
  assert.equal(records.at(-1)?.combat, undefined)
  assert.ok(resumed.game.report!.waves.length)
})

test('losing wave retains escapes, observed mutation and turret performance', () => {
  const { run, log, batches } = attempt()
  run.game.health = 1
  run.game.observe?.('trigger', { ability: 'longArc', victim: 1 })
  run.game.observe?.('trigger', { ability: 'longArc', victim: 2 })
  run.game.turrets[0].disabledUntil = 100
  log.tick(run.update(180))
  const events = batches.flatMap(b => b.events)
  assert.equal(events.filter(e => e.type === 'trigger').length, 1)
  assert.equal(events.find(e => e.type === 'leak')?.lost, 1)
  assert.equal(events.at(-1)?.result, 'seed')
  assert.ok(events.at(-1)?.combat)
})

test('Worker gates stale clients before reading a body, bounds writes, deduplicates and expires while off', async t => {
  assert.ok(enabled() && enabled('true') && enabled('1') && enabled('ON'))
  assert.ok(!enabled('0') && !enabled('false') && !enabled('off') && !enabled('typo'))
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const env = {
    RELEASE: { id: 'release' }, PLAYTEST_BUILD: build, PLAYTEST_TELEMETRY_ENABLED: undefined,
    UPLOADS: { limit: async () => ({ success: true }) },
    HISTORY: { prepare(sql: string) {
      const statement = db.prepare(sql)
      return { bind: (...args: string[]) => ({ run: () => statement.run(...args) }), run: () => statement.run() }
    } },
    ASSETS: { fetch: async () => new Response('game') },
  } as unknown as Parameters<typeof worker.fetch>[1]
  const batch = attempt().batches[1]
  const post = async (data: unknown, headers = {}) => {
    const body = JSON.stringify(data)
    const request = new Request(origin + '/api/playtests', {
      method: 'POST', body, headers: {
        Origin: origin, 'Content-Length': String(Buffer.byteLength(body)),
        'Content-Type': 'application/json', 'X-Reefkeeper': 'release', ...headers,
      },
    })
    const response = await worker.fetch(request, env)
    if (response.status === 410) assert.equal(request.bodyUsed, false)
    assert.equal(await response.text(), '')
    return response.status
  }
  const get = (path: string) => worker.fetch(new Request(origin + path, { headers: { 'X-Reefkeeper': 'release' } }), env)
  assert.equal((await get('/')).headers.get('Server-Timing'), 'reef-remote;desc="release", reef-errors;desc="release"')
  for (const other of ['https://branch-reefkeeper.space-monkeys.workers.dev', 'https://game.invalid']) {
    const page = await worker.fetch(new Request(other), env)
    assert.equal(page.headers.get('Server-Timing'), 'reef-errors;desc="release"')
    for (const path of ['/api/playtests/status', '/api/playtests']) {
      const request = new Request(other + path, {
        method: path.endsWith('status') ? 'GET' : 'POST', headers: { 'X-Reefkeeper': 'release' },
      })
      assert.equal((await worker.fetch(request, env)).status, 410)
    }
  }
  for (const path of ['/?check', '/?practice=kelp', '/?history']) {
    assert.equal((await get(path)).headers.has('Server-Timing'), false)
  }
  assert.equal((await get('/api/playtests')).status, 405)
  assert.equal((await get('/api/playtests/status')).status, 204)
  assert.equal(await post(batch), 503)
  db.exec(readFileSync('migrations/0001_history.sql', 'utf8'))
  db.exec(readFileSync('migrations/0002_errors.sql', 'utf8'))
  assert.equal(await post(batch, { Origin: 'https://outside.invalid' }), 403)
  assert.equal(await post(batch, { 'X-Reefkeeper': 'stale' }), 403)
  assert.equal(await post(batch, { 'Content-Length': '10' }), 413)
  assert.equal(await post('a'.repeat(maxBytes)), 413)
  for (const extra of [{ mode: 'check' }, { build: 'abcdeff.1234567890' }, { run: 'name' },
    { combatVersion: 99 }, { save: {} }, { events: [] }, { events: Array(129).fill({ type: 'fire', kind: 'coral', reef: 'temple', wave: 1, t: 1 }) },
    { events: [{ ...batch.events[0], board: [{ comment: 'no' }] }] },
    { events: [{ ...batch.events[0], kind: 'unknown' }] }, { events: [{ ...batch.events[0], type: 'frame' }] }]) {
    assert.equal(await post({ ...batch, ...extra }), 400)
  }
  assert.equal(await post(batch), 204)
  assert.equal(await post(batch), 204)
  const rows = () => db.prepare('SELECT * FROM playtest_batches').all()
  assert.equal(rows().length, 1)
  env.UPLOADS.limit = async () => ({ success: false })
  assert.equal(await post(batch), 429)
  env.PLAYTEST_TELEMETRY_ENABLED = 'false'
  assert.equal((await get('/')).headers.get('Server-Timing'), 'reef-errors;desc="release"')
  assert.equal((await get('/api/playtests/status')).status, 410)
  assert.equal(await post({ ...batch, id: crypto.randomUUID() }), 410)
  await worker.scheduled({}, env)
  assert.equal(rows().length, 1)
  db.exec("UPDATE playtest_batches SET received = unixepoch('now', '-31 days')")
  await worker.scheduled({}, env)
  assert.equal(rows().length, 0)
})

test('retry checks the switch before every POST, reuses the delivery ID and clears on disable or opt-out', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const calls: string[] = []
  const bodies: unknown[] = []
  let allowed = true
  let stopped = false
  let status = 204
  t.mock.method(globalThis, 'fetch', async (path: string, init: RequestInit) => {
    calls.push(init.method ?? 'GET')
    assert.equal(init.credentials, 'omit')
    assert.equal(init.redirect, 'error')
    if (path.endsWith('/status')) {
      return new Response(null, { status })
    }
    bodies.push(init.body)
    return new Response(null, { status: bodies.length === 2 ? 204 : 503 })
  })
  const delivery = remoteDelivery(build, 'release', () => allowed, () => { stopped = true })
  const [batch] = attempt().batches
  delivery.write(batch, 21)
  await setImmediate()
  t.mock.timers.tick(2000)
  await setImmediate()
  assert.deepEqual(calls, ['GET', 'POST', 'GET', 'POST'])
  assert.equal(bodies[0], bodies[1])

  delivery.write(batch, 21)
  await setImmediate()
  allowed = false
  delivery.clear()
  delivery.write(batch, 21)
  t.mock.timers.tick(30000)
  await setImmediate()
  assert.equal(calls.length, 6)
  allowed = true
  delivery.write(batch, 21)
  await setImmediate()
  status = 410
  t.mock.timers.tick(2000)
  await setImmediate()
  assert.ok(stopped)
  status = 204
  delivery.write(batch, 21)
  await setImmediate()
  assert.deepEqual(calls.slice(6), ['GET', 'POST', 'GET'])
})

test('private reader authenticates, keeps mixed runs visible and isolates exact current evidence across pages', async t => {
  const module = '../tools/remoteHistory.mjs'
  const { readHistory } = await import(module)
  const { revision } = await import('../tools/revision.ts')
  const { currentCombatVersion } = await import('../src/expeditionTypes.ts')
  const db = new DatabaseSync(':memory:')
  const original = process.env
  t.after(() => {
    db.close()
    process.env = original
  })
  const account = 'a'.repeat(32)
  const database = '00000000-0000-0000-0000-000000000000'
  process.env = { ...original, CLOUDFLARE_ACCOUNT_ID: account, PLAYTEST_DATABASE_ID: database, PLAYTEST_READ_TOKEN: '' }
  db.exec(readFileSync('migrations/0001_history.sql', 'utf8'))
  const insert = db.prepare('INSERT INTO playtest_batches(delivery, run, build, combat, seed, events) VALUES (?, ?, ?, ?, 106, ?)')
  const run = '123-456-789-101'
  const current = revision()
  const events = JSON.stringify([{ type: 'start', reef: 'temple', wave: 1, t: 0 }])
  insert.run('previous', run, build, currentCombatVersion, events)
  insert.run('legacy', '321-654-987-100', current, 2, events)
  for (let i = 0; i < 101; i++) {
    insert.run(String(i), run, current, currentCombatVersion, events)
  }
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, `https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${database}/query`)
    assert.equal(init.redirect, 'error')
    if (new Headers(init.headers).get('Authorization') !== 'Bearer synthetic') {
      return new Response(null, { status: 403 })
    }
    const { sql } = JSON.parse(String(init.body))
    assert.match(sql, /^(WITH|SELECT)/)
    return Response.json({ success: true, result: [{ success: true, results: db.prepare(sql).all() }] })
  })

  await assert.rejects(readHistory({ remote: true }), /credentials/)
  process.env.PLAYTEST_READ_TOKEN = 'wrong'
  await assert.rejects(readHistory({ remote: true }))
  process.env.PLAYTEST_READ_TOKEN = 'synthetic'
  await assert.rejects(readHistory({ remote: true, run: "x' OR 1=1" }), /filters/)
  const all = await readHistory({ remote: true })
  assert.equal(all.versions.length, 2)
  assert.equal(all.versions[1].scope, 'other')
  const selected = await readHistory({ remote: true, current: true, run })
  assert.equal(selected.versions[0].scope, 'mixed')
  assert.equal(selected.versions[0].last, 'start')
  assert.equal(selected.events.length, 101)
  assert.equal(selected.events[0].build, current)
  assert.equal(selected.events[0].combatVersion, currentCombatVersion)
  assert.equal((await readHistory({ remote: true, current: true })).versions.length, 1)
})
