import { recorder } from './recordPlay.ts'
import { practice } from './session.ts'

export const build = document.querySelector<HTMLMetaElement>('meta[name=reef-build]')?.content ?? 'local'
// Static files can also be served on loopback. Only the development and
// preview servers provide a journal. Never probe for it with a player's data.
const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
const journalAvailable = import.meta.env.DEV || navigation?.serverTiming?.some(entry => entry.name === 'reef-journal')
export const local = !!journalAvailable && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
const query = new URLSearchParams(location.search)
const headers = { 'Content-Type': 'application/json', 'X-Reefkeeper': '1' }
const prefix = 'reefkeeper.pending.'
const pending = new Map<string, string>()
let sending = false
let retrying = false

function warn() {
  if (document.querySelector('#log-warning')) {
    return
  }
  console.warn('Reefkeeper could not save playtest history. Campaign saves are independent.')
  const notice = document.createElement('div')
  notice.id = 'log-warning'
  notice.textContent = 'Playtest history unavailable'
  document.body.append(notice)
}

async function deliver() {
  if (sending || !pending.size || retrying) {
    return
  }
  sending = true
  try {
    for (const [key, body] of pending) {
      const response = await fetch('/__playtests', { method: 'POST', body, headers, keepalive: true })
      if (response.status === 400 || response.status === 413) {
        console.warn('Local journal rejected playtest batch', key)
      } else if (response.status !== 204) {
        throw Error('No local journal')
      }
      pending.delete(key)
      try {
        localStorage.removeItem(key)
      } catch {
        // Storage may be unavailable in temporary mode.
      }
    }
    document.querySelector('#log-warning')?.remove()
  } catch {
    warn()
    retrying = true
    setTimeout(() => {
      retrying = false
      void deliver()
    }, 10000)
  } finally {
    sending = false
  }
}

export function journal() {
  const log = recorder(batch => {
    const key = prefix + batch.id
    const mode = query.has('check') ? 'check' : practice ? 'practice' : 'campaign'
    const body = JSON.stringify({ schema: 1, build, mode, ...batch })
    // Keep unacknowledged batches across manual refreshes and
    // deduplicate their UUIDs when reading the local journal.
    try {
      localStorage.setItem(key, body)
    } catch {
      if (pending.size >= 512) {
        warn()
        return
      }
    }
    pending.set(key, body)
    void deliver()
  })

  if (local) {
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(prefix)) continue
        const body = localStorage.getItem(key)
        if (body) pending.set(key, body)
      }
    } catch {
      // Continue with an in-memory delivery queue.
    }
    void deliver()
    setInterval(log.flush, 2000)
    window.addEventListener('pagehide', log.flush)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) log.flush()
    })
  }

  return {
    ...log,
    begin(...args: Parameters<typeof log.begin>) {
      if (local) log.begin(...args)
    },
  }
}
