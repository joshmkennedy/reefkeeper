import { installErrorReporting } from './errors.ts'
import { recorder } from './recordPlay.ts'
import { remoteDelivery } from './remoteDelivery.ts'
import { stagingOrigin } from './remoteSchema.ts'
import { practice } from './session.ts'

export const build = document.querySelector<HTMLMetaElement>('meta[name=reef-build]')?.content ?? 'local'
// Static files can also be served on loopback. Only the development and
// preview servers provide a journal. Never probe for it with a player's data.
const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
const journalAvailable = import.meta.env.DEV || navigation?.serverTiming?.some(entry => entry.name === 'reef-journal')
export const local = !!journalAvailable && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
const query = new URLSearchParams(location.search)
const release = navigation?.serverTiming?.find(entry => entry.name === 'reef-remote')?.description
const preference = 'reefkeeper.shareCampaign'
const changes = new EventTarget()
let available = !!release && !journalAvailable && !query.has('practice') && !query.has('check') &&
  !!globalThis.crypto?.randomUUID

function sharing() {
  if (!available) {
    return false
  }
  try {
    return localStorage.getItem(preference) !== 'off'
  } catch {
    return false
  }
}

function changed() {
  changes.dispatchEvent(new Event('change'))
}

function disable() {
  available = false
  changed()
}

export function sharingControl() {
  const label = document.createElement('label')
  label.className = 'share-campaign'
  const input = document.createElement('input')
  input.type = 'checkbox'
  label.append(input, 'Share expedition choices and results with the developer. Kept for 30 days.')

  function update() {
    label.hidden = !available || location.origin === stagingOrigin
    input.checked = sharing()
  }
  input.onchange = () => {
    try {
      localStorage.setItem(preference, input.checked ? 'on' : 'off')
      changed()
    } catch {
      disable()
    }
  }
  changes.addEventListener('change', update)
  update()
  return label
}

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
  if (!local) {
    const delivery = remoteDelivery(build, release ?? '', sharing, disable)
    const log = recorder(delivery.write, 'summary')
    if (available) {
      changes.addEventListener('change', () => {
        if (!sharing()) {
          log.stop()
          delivery.clear()
        }
      })
      window.addEventListener('storage', event => {
        if (event.key === preference || event.key === null) changed()
      })
      window.addEventListener('pageshow', changed)
      setInterval(log.flush, 5000)
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) log.flush()
      })
    }
    return {
      ...log,
      begin(...args: Parameters<typeof log.begin>) {
        if (sharing() && !practice) log.begin(...args)
      },
    }
  }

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

  // Local signatures belong to the active replay only.
  installErrorReporting(window, log.softwareError)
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

  return log
}
