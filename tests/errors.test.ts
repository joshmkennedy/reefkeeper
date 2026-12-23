import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { installErrorReporting, reportError } from '../src/errors.ts'
import worker from '../worker/index.ts'

const build = 'abcdef1.0123456789'
const origin = 'http://localhost:8787'
const asset = origin + '/assets/main-hA_34Xtt.js'
const report = { build, source: 'placement', code: 'TypeError', bundle: 'main', line: 12, col: 345 }

test('browser isolates thrown objects, sends only bounded signatures and suppresses duplicates and synthetic pages', () => {
  const calls: RequestInit[] = []
  const paths: string[] = []
  const handlers: Record<string, (event: unknown) => void> = {}
  const serverTiming = [{ name: 'reef-remote', description: 'release' }]
  const page = {
    navigator: { webdriver: false },
    location: { origin, search: '' },
    performance: { getEntriesByType: () => [{ serverTiming }] },
    document: { querySelector: () => ({ content: build }) },
    addEventListener: (name: string, handler: (event: unknown) => void) => { handlers[name] = handler },
    fetch(path: string, init: RequestInit) {
      paths.push(path)
      calls.push(init)
      if (calls.length === 1) {
        throw Error('sync failure')
      }
      return Promise.reject(Error('offline'))
    },
  }
  const install = () => installErrorReporting(page as unknown as Window)
  install()
  serverTiming.push({ name: 'reef-errors', description: 'release' })
  page.navigator.webdriver = true
  install()
  assert.deepEqual(handlers, {})
  page.navigator.webdriver = false
  install()

  for (const search of ['?check', '?history', '?practice=kelp']) {
    page.location.search = search
    reportError('startup', Error('test'))
  }
  page.location.search = ''
  const broken = new Proxy({}, { getPrototypeOf() { throw Error('unsafe') } })
  reportError('startup', broken)
  for (const filename of [asset + '?secret', asset + '#secret', asset.replace(origin, 'https://external.invalid'),
    origin + '/assets/private-hA_34Xtt.js']) {
    handlers.error({ error: Error(), filename, lineno: 1, colno: 2 })
  }
  assert.equal(calls.length, 0)

  const failure = new TypeError('secret name, URL and input')
  failure.name = 'private'
  failure.stack = 'private\n    at private (' + asset + ':12:345)'
  reportError('placement', failure)
  handlers.error({ error: failure, filename: asset, lineno: 12, colno: 345 })
  reportError('placement', Object.assign(new TypeError(), { stack: 'function@' + asset + ':12:345' }))
  assert.equal(calls.length, 1)
  assert.deepEqual(JSON.parse(String(calls[0].body)), report)
  assert.equal(calls[0].credentials, 'omit')
  assert.equal(calls[0].referrerPolicy, 'no-referrer')
  assert.equal(calls[0].mode, 'same-origin')
  assert.equal(calls[0].redirect, 'error')
  assert.deepEqual(calls[0].headers, { 'Content-Type': 'application/json', 'X-Reefkeeper': 'release' })

  handlers.unhandledrejection({ reason: 'no input should be sent' })
  reportError('startup', Error('hidden'))
  for (let lineno = 1; lineno <= 50; lineno++) {
    handlers.error({ error: new RangeError(), filename: asset, lineno, colno: 1 })
  }
  const bodies = calls.map(call => JSON.parse(String(call.body)))
  assert.ok(paths.every(path => path === '/api/errors'))
  assert.deepEqual(bodies.map(r => r.source), ['placement', 'rejection', 'startup', 'uncaught', 'uncaught'])
  assert.deepEqual(bodies[1], { build, source: 'rejection', code: 'Unknown', bundle: 'unknown', line: 0, col: 0 })
  assert.deepEqual(bodies[3], { ...report, source: 'uncaught', code: 'RangeError', line: 1, col: 1 })
})

test('Worker accepts only current error signatures independently of campaign uploads and expires UTC aggregates', async t => {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(readFileSync('migrations/0001_history.sql', 'utf8'))
  const keys: string[] = []
  const env = {
    PLAYTEST_BUILD: build, PLAYTEST_TELEMETRY_ENABLED: 'false', RELEASE: { id: 'release' },
    UPLOADS: { limit({ key }: { key: string }) {
      keys.push(key)
      return { success: true }
    } },
    HISTORY: { prepare(sql: string) {
      const statement = db.prepare(sql)
      return { bind: (...args: string[]) => ({ run: () => statement.run(...args) }), run: () => statement.run() }
    } },
    ASSETS: { fetch: async () => new Response('game') },
  } as unknown as Parameters<typeof worker.fetch>[1]
  const post = async (data: unknown, headers = {}) => {
    const body = JSON.stringify(data)
    const request = new Request(origin + '/api/errors', {
      method: 'POST', body, headers: {
        Origin: origin, 'X-Reefkeeper': 'release', 'Content-Type': 'application/json',
        'Content-Length': String(Buffer.byteLength(body)), ...headers,
      },
    })
    const response = await worker.fetch(request, env)
    assert.equal(await response.text(), '')
    if (response.status === 410) {
      assert.equal(request.bodyUsed, false)
    }
    return response.status
  }
  const get = (path: string) => worker.fetch(new Request(origin + path, { headers: { 'X-Reefkeeper': 'release' } }), env)
  assert.equal((await get('/')).headers.get('Server-Timing'), 'reef-errors;desc="release"')
  assert.equal((await get('/api/errors')).status, 405)
  assert.equal((await get('/api/errors/status')).status, 404)
  assert.equal(await post(report), 503)
  db.exec(readFileSync('migrations/0002_errors.sql', 'utf8'))
  assert.equal(await post(report, { Origin: 'https://outside.invalid' }), 403)
  assert.equal(await post(report, { 'X-Reefkeeper': 'old' }), 403)
  assert.equal(await post(report, { 'Content-Length': '240' }), 413)
  assert.equal(await post('x'.repeat(256)), 413)
  for (const extra of [{ build: 'abcdef2.0123456789' }, { run: 'x' }, { message: 'x' }, { stack: asset },
    { bundle: asset }, { bundle: 'unknown' }, { source: 'x' }, { line: -1 }, { col: 1.5 }, { col: 1_000_001 },
    { code: 'PlayerName' }, { code: ['Error'] }, { build: undefined }]) {
    assert.equal(await post({ ...report, ...extra }), 400)
  }
  assert.equal(await post(report), 204)
  assert.equal(await post(report), 204)
  assert.deepEqual(db.prepare('SELECT reports FROM software_errors').all().map(row => row.reports), [2])
  assert.equal(db.prepare('SELECT * FROM playtest_batches').all().length, 0)
  assert.ok(keys.length && keys.every(key => key === 'errors'))
  env.UPLOADS.limit = async () => ({ success: false })
  assert.equal(await post(report), 429)

  env.ERROR_REPORTING_ENABLED = 'false'
  assert.equal((await get('/')).headers.has('Server-Timing'), false)
  env.PLAYTEST_TELEMETRY_ENABLED = 'true'
  assert.equal((await get('/')).headers.get('Server-Timing'), 'reef-remote;desc="release"')
  assert.equal(await post(report), 410)
  db.exec("UPDATE software_errors SET day = date('now', '-29 days')")
  await worker.scheduled({}, env)
  assert.equal(db.prepare('SELECT reports FROM software_errors').get()?.reports, 2)
  db.exec("UPDATE software_errors SET day = date('now', '-30 days')")
  await worker.scheduled({}, env)
  assert.equal(db.prepare('SELECT * FROM software_errors').all().length, 0)
})

test('private error reader filters builds, counts retained days and issues only aggregate SELECTs', async t => {
  const module = '../tools/errors.mjs'
  const { readErrors } = await import(module)
  const db = new DatabaseSync(':memory:')
  const original = process.env
  t.after(() => {
    db.close()
    process.env = original
  })
  db.exec(readFileSync('migrations/0002_errors.sql', 'utf8'))
  const insert = db.prepare(`INSERT INTO software_errors VALUES (date('now', ?), ?, 'startup', 'Error', 'unknown', 0, 0, ?)`)
  insert.run('-30 days', build, 100)
  insert.run('-29 days', build, 3)
  insert.run('0 days', build, 2)
  insert.run('0 days', 'abcdef2.0123456789', 1)
  process.env = { ...original, CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32), PLAYTEST_DATABASE_ID: '0'.repeat(36), PLAYTEST_READ_TOKEN: 'fake' }
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    const { sql } = JSON.parse(String(init.body))
    assert.match(sql, /^SELECT/)
    assert.equal(new Headers(init.headers).get('Authorization'), 'Bearer fake')
    return Response.json({ success: true, result: [{ success: true, results: db.prepare(sql).all() }] })
  })
  await assert.rejects(readErrors({}), /filters/)
  await assert.rejects(readErrors({ remote: true, local: true }), /filters/)
  await assert.rejects(readErrors({ remote: true, build: "' OR 1=1" }), /filters/)
  await assert.rejects(readErrors({ remote: true, current: true, build }), /filters/)
  assert.equal((await readErrors({ remote: true })).length, 2)
  const rows = await readErrors({ remote: true, build })
  assert.equal(rows.length, 1)
  assert.equal(rows[0].reports, 5)
})
