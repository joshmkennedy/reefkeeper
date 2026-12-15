/// <reference lib="es2024.collection" />
import { expeditionRoute, hasShop } from '../src/expeditionTypes.ts'
import { mutationInfo } from '../src/mutations.ts'
import type { Evidence } from '../src/playtestReport.ts'
import { isSpecies } from '../src/species.ts'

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
  // The long voyage banks Kelp's shell through Ember. Only real shop stops
  // can be skipped. Unversioned records predate the five-reef route.
  const index = expeditionRoute.findIndex(id => id === arrival?.reef)
  const stop = arrival?.type === 'arrival' && hasShop(index, arrival.combatVersion ?? 2)
  const pick = before.findIndex(e => e.type === 'blessing')
  const gift = before[pick]
  const shopping = pick < 0 ? before : before.slice(0, pick)
  const wallet = shopping.findLast(e => e.pearls !== undefined)?.pearls
  const shells = shopping.findLast(e => e.shells !== undefined)?.shells
  const refreshes = shopping.filter(e => e.type === 'refresh')
  const visited = shopping.some(e => e.type === 'shop' || e.type === 'buy' || e.type === 'repair' || e.type === 'refresh')
  // Defend Reef closes the shop before the first blessing or planting.
  // Simply going back to the map leaves the visit open.
  const entered = committed || !!gift || shopping.some(e => e.type === 'resume')
  return {
    arrival: arrival?.pearls,
    afterShop: stop && entered ? wallet : undefined,
    ...(stop && arrival.shells !== undefined && {
      shellsIn: arrival.shells,
      shellsLeft: entered ? shells : undefined,
      visited: visited || entered ? visited : undefined,
      purchases: shopping.filter(e => e.type === 'buy').length,
      refreshes: refreshes.length,
      freeRefreshes: refreshes.every(e => e.freeRefresh !== undefined)
        ? refreshes.filter(e => e.freeRefresh).length : undefined,
      repairs: shopping.filter(e => e.type === 'repair').length,
    }),
    blessing: gift?.choice,
    opening: gift?.pearls ?? (arrival && committed ? wallet : undefined),
  }
}

// Look forward from a Shell purchase, across reef changes and reloads. Old
// pearl logs lack the planting reserve needed to establish affordability.
function recruitFollowups(events: Evidence[], reef: string) {
  return events.flatMap((event, index) => {
    const kind = event.choice
    if (event.reef !== reef || event.type !== 'buy' || event.shells === undefined || !kind || !isSpecies(kind)) {
      return []
    }

    const offered = new Set<string>()
    const affordable = new Set<string>()
    const acquired = new Set<string>()
    const triggered = new Set<string>()
    let fired = false
    for (const later of events.slice(index + 1)) {
      if (later.type === 'fire' && later.kind === kind) {
        fired = true
      }
      if (later.type === 'offers') {
        for (const card of later.cards ?? []) {
          if (mutationInfo(card.id)?.requires.includes(kind)) {
            offered.add(card.id)
            if ((later.shells ?? 0) >= card.cost) {
              affordable.add(card.id)
            }
          }
        }
      }
      if ((later.type === 'choose' || later.type === 'buy') && later.choice && offered.has(later.choice)) {
        acquired.add(later.choice)
      }
      if (later.type === 'trigger' && later.ability && acquired.has(later.ability)) {
        triggered.add(later.ability)
      }
    }
    return [{ kind, fired, offered: [...offered], affordable: [...affordable], acquired: [...acquired], triggered: [...triggered] }]
  })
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
      const recruits = recruitFollowups(events, reef)
      rows.push({
        run, seed: visit[0].seed, builds: [...new Set(visit.map(e => e.build))], reef,
        previousPeak: previous ? peak(reefs.get(previous)) : undefined,
        ...opening(visit),
        ...(recruits.length && { recruits }),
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
