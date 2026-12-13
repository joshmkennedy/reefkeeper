import type { Level } from './layout.ts'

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

export function createCampaign(levels: Level[]) {
  let defended = readProgress(levels.length)
  let reveal: Level | undefined

  function unlocked(map: Level) {
    const index = levels.indexOf(map)
    return index >= 0 && index <= defended
  }

  return {
    get defended() {
      return defended
    },
    get current() {
      return levels[Math.min(defended, levels.length - 1)]
    },
    unlocked,
    destination(id: string | null) {
      return levels.find((map) => map.id === id && unlocked(map))
    },
    win(map: Level) {
      // An older tab or a replay must never roll back another victory.
      defended = Math.max(defended, readProgress(levels.length))
      if (map !== levels[defended]) {
        return
      }

      defended++
      reveal = levels[defended]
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
