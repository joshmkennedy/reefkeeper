import type { D1Database, RateLimit } from '@cloudflare/workers-types'
import { validError } from '../src/errorSchema.ts'
import { maxBytes, stagingOrigin, validBatch } from '../src/remoteSchema.ts'

type Env = {
  ERROR_REPORTING_ENABLED?: string
  PLAYTEST_TELEMETRY_ENABLED?: string
  PLAYTEST_BUILD?: string
  HISTORY: D1Database
  UPLOADS: RateLimit
  RELEASE: { id: string }
  ASSETS: { fetch(request: Request): Promise<Response> }
}

export function enabled(value?: string) {
  return value === undefined || /^(true|1|on)$/i.test(value)
}

function empty(status: number, headers = {}) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store', ...headers } })
}

function campaignEnabled(env: Env, url: URL) {
  // Preview URLs can share the deployed Worker's database bindings.
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  return (url.origin === stagingOrigin || local) && enabled(env.PLAYTEST_TELEMETRY_ENABLED)
}

async function collect(request: Request, env: Env, url: URL) {
  const errors = url.pathname === '/api/errors'
  if (!(errors ? enabled(env.ERROR_REPORTING_ENABLED) : campaignEnabled(env, url))) {
    return empty(410)
  }
  if (url.search || request.headers.get('Sec-Fetch-Site') === 'cross-site' ||
      request.headers.get('X-Reefkeeper') !== env.RELEASE.id) {
    return empty(403)
  }
  if (url.pathname === '/api/playtests/status' && request.method === 'GET') {
    return empty(204)
  }
  if (url.pathname === '/api/playtests/status' || request.method !== 'POST') {
    return empty(405)
  }
  if (request.headers.get('Origin') !== url.origin || request.headers.get('Content-Type') !== 'application/json' ||
      request.headers.has('Content-Encoding')) {
    return empty(403)
  }

  // Require a fixed-length body. Browser fetch supplies this for a string.
  const size = Number(request.headers.get('Content-Length'))
  if (!Number.isInteger(size) || size < 1 || size > (errors ? 256 : maxBytes) || !request.body) {
    return empty(413)
  }
  // Separate buckets per location. No client address or persistent identity.
  if (!(await env.UPLOADS.limit({ key: errors ? 'errors' : 'campaign' })).success) {
    return empty(429)
  }

  const reader = request.body.getReader()
  const bytes = new Uint8Array(size)
  let offset = 0
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    if (offset + value.length > size) {
      void reader.cancel()
      return empty(413)
    }
    bytes.set(value, offset)
    offset += value.length
  }

  if (offset !== size) {
    return empty(413)
  }
  let batch: unknown
  try {
    batch = JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return empty(400)
  }
  if (errors) {
    if (!validError(batch) || (env.PLAYTEST_BUILD && batch.build !== env.PLAYTEST_BUILD)) {
      return empty(400)
    }
    await env.HISTORY.prepare(`INSERT INTO software_errors(build, source, code, bundle, line, col)
      VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET reports = reports + 1`)
      .bind(batch.build, batch.source, batch.code, batch.bundle, batch.line, batch.col).run()
    return empty(204)
  }

  if (!validBatch(batch) || (env.PLAYTEST_BUILD && batch.build !== env.PLAYTEST_BUILD)) {
    return empty(400)
  }

  await env.HISTORY.prepare(`INSERT INTO playtest_batches(delivery, run, build, combat, seed, events)
    VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(delivery) DO NOTHING`)
    .bind(batch.id, batch.run, batch.build, batch.combatVersion, batch.seed, JSON.stringify(batch.events)).run()
  return empty(204)
}

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url)
    if (url.pathname === '/' || url.pathname === '/index.html') {
      const page = await env.ASSETS.fetch(request)
      if (!page.ok || !env.RELEASE?.id ||
          url.searchParams.has('check') || url.searchParams.has('practice') || url.searchParams.has('history')) {
        return page
      }
      // Each collector advertises its own marker only on game documents.
      const markers = []
      if (campaignEnabled(env, url)) {
        markers.push(`reef-remote;desc="${env.RELEASE.id}"`)
      }
      if (enabled(env.ERROR_REPORTING_ENABLED)) {
        markers.push(`reef-errors;desc="${env.RELEASE.id}"`)
      }
      const response = new Response(page.body, page)
      if (markers.length) {
        response.headers.set('Server-Timing', markers.join(', '))
      }
      response.headers.set('Cache-Control', 'no-store')
      return response
    }
    if (url.pathname !== '/api/errors' && url.pathname !== '/api/playtests' && url.pathname !== '/api/playtests/status') {
      return empty(404)
    }

    try {
      return await collect(request, env, url)
    } catch {
      return empty(503)
    }
  },

  async scheduled(_event: unknown, env: Env) {
    await env.HISTORY.prepare("DELETE FROM playtest_batches WHERE received < unixepoch('now', '-30 days')").run()
    await env.HISTORY.prepare("DELETE FROM software_errors WHERE day < date('now', '-29 days')").run()
  },
}
