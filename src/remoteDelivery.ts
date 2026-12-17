import type { CombatVersion } from './expeditionTypes.ts'
import type { Batch } from './recordPlay.ts'
import { maxBytes, validBatch } from './remoteSchema.ts'

// The queue lives only in this page. Never read the local journal, replay a
// prior session, or bypass the fresh switch check on unload.
export function remoteDelivery(build: string, release: string, allowed: () => boolean, stopped: () => void) {
  const queue: string[] = []
  let active: AbortController | undefined
  let retry: ReturnType<typeof setTimeout> | undefined
  let failures = 0
  let retired = false

  function clear() {
    queue.length = 0
    active?.abort()
    active = undefined
    clearTimeout(retry)
    retry = undefined
    failures = 0
  }

  function disable() {
    retired = true
    clear()
    stopped()
  }

  async function send() {
    if (active || retry || !queue.length) {
      return
    }
    if (!allowed()) {
      clear()
      return
    }
    const controller = new AbortController()
    active = controller
    const timeout = setTimeout(() => controller.abort(), 8000)
    const headers = { 'X-Reefkeeper': release }
    const options: RequestInit = {
      mode: 'same-origin', credentials: 'omit', cache: 'no-store', redirect: 'error',
      referrerPolicy: 'no-referrer', signal: controller.signal, headers,
    }
    try {
      const status = await fetch('/api/playtests/status', options)
      if (active !== controller || !allowed()) {
        return
      }
      if (status.status === 429 || status.status >= 500) {
        throw Error()
      }
      if (status.status !== 204) {
        disable()
        return
      }

      const response = await fetch('/api/playtests', {
        ...options, method: 'POST', keepalive: true, body: queue[0],
        headers: { ...headers, 'Content-Type': 'application/json' },
      })
      if (active !== controller) {
        return
      }
      if (response.status === 429 || response.status >= 500) {
        throw Error()
      }
      if (![204, 400, 413].includes(response.status)) {
        disable()
        return
      }
      queue.shift()
      failures = 0
    } catch {
      if (active !== controller) {
        return
      }
      if (++failures > 4) {
        clear()
        return
      }
      retry = setTimeout(() => {
        retry = undefined
        void send()
      }, 2000 * 2 ** (failures - 1))
    } finally {
      clearTimeout(timeout)
      if (active === controller) {
        active = undefined
        void send()
      }
    }
  }

  function write({ id, run, seed, events }: Batch, combatVersion: CombatVersion) {
    if (retired || queue.length >= 32 || !allowed()) {
      return
    }
    try {
      const body = JSON.stringify({ schema: 1, build, combatVersion, id, run, seed, events })
      // The validated vocabulary is ASCII only.
      if (body.length <= maxBytes && validBatch(JSON.parse(body))) {
        queue.push(body)
        void send()
      }
    } catch {
      // Corrupt optional evidence must never interrupt play or checkpoints.
    }
  }

  return { write, clear }
}
