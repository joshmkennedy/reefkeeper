import type { Reef } from './layout.ts'
import type { PreparedScenery } from './scenery.ts'

type Pending = {
  id: number
  map: Reef
  promise: Promise<void>
  resolve: () => void
}

function snapshotReef(map: Reef): Reef {
  return {
    id: map.id,
    name: map.name,
    description: map.description,
    accent: map.accent,
    previous: map.previous,
    alternate: map.alternate,
    bounds: map.bounds,
    entries: map.entries,
    seed: map.seed,
    routes: map.routes,
    lanes: map.lanes,
    reefs: map.reefs,
  }
}

// Maintain at most one background worker to avoid multiplying CPU load on
// constrained machines while keeping reef switches off the main thread.
export function sceneryPreparer() {
  let worker: Worker | undefined
  let nextId = 0
  let ready: { map: Reef; prepared: PreparedScenery } | undefined
  let inFlight: Pending | undefined
  let failed = false

  // All waiting launch paths can fall back to creating the reef locally.
  function fallback() {
    failed = true
    worker?.terminate()
    worker = undefined
    inFlight?.resolve()
    inFlight = undefined
  }

  function ensureWorker() {
    if (failed || typeof Worker === 'undefined') {
      return
    }
    if (worker) {
      return worker
    }

    try {
      worker = new Worker(new URL('./sceneryWorker.ts', import.meta.url), { type: 'module' })
      worker.addEventListener('message', (event: MessageEvent<{ id: number; prepared: PreparedScenery }>) => {
        const { id, prepared } = event.data
        if (!inFlight || inFlight.id !== id) {
          return
        }
        const completed = inFlight
        inFlight = undefined
        ready = { map: completed.map, prepared }
        completed.resolve()
      })
      worker.addEventListener('error', fallback)
      worker.addEventListener('messageerror', fallback)
      return worker
    } catch {
      fallback()
      return
    }
  }

  function prepare(map: Reef): Promise<void> {
    if (ready?.map === map) {
      return Promise.resolve()
    }
    if (inFlight?.map === map) {
      return inFlight.promise
    }

    const activeWorker = ensureWorker()
    if (!activeWorker) {
      return Promise.resolve()
    }

    if (inFlight) {
      inFlight.resolve()
      inFlight = undefined
    }
    ready = undefined

    const id = ++nextId
    let resolve!: () => void
    const promise = new Promise<void>((done) => {
      resolve = done
    })
    inFlight = { id, map, promise, resolve }
    try {
      activeWorker.postMessage({ id, map: snapshotReef(map) })
    } catch {
      fallback()
    }
    return promise
  }

  function take(map: Reef) {
    if (ready?.map !== map) {
      return
    }
    const prepared = ready.prepared
    ready = undefined
    return prepared
  }

  return { prepare, take }
}
