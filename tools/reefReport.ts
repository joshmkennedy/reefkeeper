/// <reference lib="es2024.collection" />
import { expeditionRoute } from '../src/expeditionTypes.ts'
import type { Evidence } from '../src/playtestReport.ts'

function peak(events: Evidence[] | undefined) {
  let largest: number | undefined
  for (const event of events ?? []) {
    if (event.board) {
      largest = Math.max(largest ?? 0, event.board.length)
    }
  }
  return largest
}

// Use recorded balances, including historical prices. A partial recording
// can still show combat, but cannot establish how much the shop cost.
function opening(events: Evidence[]) {
  const first = events.findIndex(e => e.wave !== 1 || e.t > 0 ||
    e.type === 'plant' || e.type === 'deploy' || e.type === 'start' ||
    e.type === 'fire' || e.type === 'end' || e.board?.length)
  const before = first < 0 ? events : events.slice(0, first)
  const committed = ['plant', 'deploy', 'start'].includes(events[first]?.type)
  const arrival = before.find(e => e.type === 'arrival' || e.type === 'new')
  const pick = before.findIndex(e => e.type === 'blessing')
  const gift = before[pick]
  const shopping = pick < 0 ? before : before.slice(0, pick)
  const wallet = shopping.findLast(e => e.pearls !== undefined)?.pearls
  return {
    arrival: arrival?.pearls,
    afterShop: arrival && (committed || gift) ? wallet : undefined,
    blessing: gift?.choice,
    opening: gift?.pearls ?? (arrival && committed ? wallet : undefined),
  }
}

export function reefReport(log: Evidence[]) {
  const rows = []
  for (const [run, events] of Map.groupBy(log, e => e.run)) {
    const reefs = Map.groupBy(events, e => e.reef)
    for (const [reef, visit] of reefs) {
      const previous = expeditionRoute.find((_, i) => expeditionRoute[i + 1] === reef)
      const terminal = visit.find(e => e.result && ['victory', 'reclaimed', 'seed', 'stranded'].includes(e.result))
      const started = visit.findLast(e => e.type === 'start')
      const fired = new Set(visit.flatMap(e => e.type === 'fire' && e.kind ? [e.kind] : []))
      rows.push({
        run, seed: visit[0].seed, builds: [...new Set(visit.map(e => e.build))], reef,
        previousPeak: previous ? peak(reefs.get(previous)) : undefined,
        ...opening(visit),
        peak: peak(visit), fired: [...fired],
        sales: visit.filter(e => e.type === 'sell').length,
        leaks: visit.filter(e => e.type === 'leak').length,
        wave: terminal?.wave ?? started?.wave,
        outcome: terminal?.result ?? (visit.some(e => e.type === 'restart') ? 'restart' : 'unfinished'),
      })
    }
  }
  return rows
}
