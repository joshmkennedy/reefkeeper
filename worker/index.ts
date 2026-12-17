import type { D1Database, RateLimit } from '@cloudflare/workers-types'
import { maxBytes, validBatch } from '../src/remoteSchema.ts'

type Env = {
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

async function collect(request: Request, env: Env, url: URL) {
  if (!enabled(env.PLAYTEST_TELEMETRY_ENABLED)) {
    return empty(410)
  }
  if (url.search || request.headers.get('Sec-Fetch-Site') === 'cross-site' ||
      request.headers.get('X-Reefkeeper') !== env.RELEASE.id) {
    return empty(403)
  }
  if (url.pathname === '/api/playtests/status' && request.method === 'GET') {
    return empty(204)
  }
  if (url.pathname !== '/api/playtests' || request.method !== 'POST') {
    return empty(405)
  }
  if (request.headers.get('Origin') !== url.origin || request.headers.get('Content-Type') !== 'application/json' ||
      request.headers.has('Content-Encoding')) {
    return empty(403)
  }

  // Require a fixed-length body. Browser fetch supplies this for a string.
  const size = Number(request.headers.get('Content-Length'))
  if (!Number.isInteger(size) || size < 1 || size > maxBytes || !request.body) {
    return empty(413)
  }
  // One shared bucket per location. No client address or persistent identity.
  if (!(await env.UPLOADS.limit({ key: 'campaign' })).success) {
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

  let batch: unknown
  try {
    batch = JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return empty(400)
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
      if (!enabled(env.PLAYTEST_TELEMETRY_ENABLED) || !page.ok || !env.RELEASE?.id ||
          url.searchParams.has('check') || url.searchParams.has('practice') || url.searchParams.has('history')) {
        return page
      }
      // Advertise this deployment only on the game document. Plain static
      // hosts, Vite and disabled Workers never opt the browser into uploads.
      const response = new Response(page.body, page)
      response.headers.set('Server-Timing', `reef-remote;desc="${env.RELEASE.id}"`)
      response.headers.set('Cache-Control', 'no-store')
      return response
    }
    if (url.pathname !== '/api/playtests' && url.pathname !== '/api/playtests/status') {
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
  },
}
