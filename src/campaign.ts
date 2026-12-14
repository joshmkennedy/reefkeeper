import type { Reef } from './layout.ts'

const key = 'reefkeeper.defended'

function readProgress(total: number) {
  function valid(value: number) {
    return Number.isInteger(value) && value >= 0 && value <= total ? value : 0
  }

  // History can be ahead of a read-only save when storage runs out of space.
  const tab = valid(globalThis.history?.state?.defended)
  try {
    return Math.max(tab, valid(Number(globalThis.localStorage?.getItem(key))))
  } catch {
    return tab
  }
}

export function createCampaign(reefMaps: Reef[]) {
  let defended = readProgress(reefMaps.length)
  let reveal: Reef | undefined

  function unlocked(map: Reef) {
    const index = reefMaps.indexOf(map)
    return index >= 0 && index <= defended
  }

  return {
    get defended() {
      return defended
    },
    get current() {
      return reefMaps[Math.min(defended, reefMaps.length - 1)]
    },
    unlocked,
    destination(id: string | null) {
      return reefMaps.find((map) => map.id === id && unlocked(map))
    },
    win(map: Reef) {
      // An older tab or a replay must never roll back another victory.
      defended = Math.max(defended, readProgress(reefMaps.length))
      if (map !== reefMaps[defended]) {
        return
      }

      defended++
      reveal = reefMaps[defended]
      try {
        localStorage.setItem(key, String(defended))
      } catch {
        history.replaceState({ ...history.state, defended }, '')
      }
    },
    takeReveal() {
      const next = reveal
      reveal = undefined
      return next
    },
  }
}
