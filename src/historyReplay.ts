import { chartVersionFor, expeditionRoute } from './expeditionTypes.ts'
import { battleMap } from './layout.ts'
import type { Evidence } from './playtestReport.ts'
import { routeLabel } from './waveGuide.ts'

// A reload records another copy of the same reef. Retain the actual sampled
// paths and look them up once per reef while scrubbing a long expedition.
export function replayRoutes(events: Evidence[]) {
  const charts = new Map<string, { paths: NonNullable<Evidence['routes']>; labels: string[] }>()
  for (const { reef, routes, seed, combatVersion } of events) {
    if (!routes?.length || charts.has(reef)) {
      continue
    }
    const id = expeditionRoute.find(id => id === reef)
    // Kelp used a single channel before the shortcut. The path count is
    // available even on journals that predate the combat version field.
    const legacy = id === 'kelp' && routes.length === 1 ? 2 : 3
    const map = id && battleMap(id, combatVersion ? chartVersionFor(combatVersion, id, seed) : legacy)
    const labels = routes.map((_, index) => {
      if (!map || index >= map.routes.length) {
        return 'Gate ' + (index + 1)
      }
      const prefix = map.entries.length > 1 ? 'Gate ' : ''
      return prefix + routeLabel(map, index)
    })
    charts.set(reef, { paths: routes, labels })
  }
  return charts
}
