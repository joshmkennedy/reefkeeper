import { onRoute, segment, type Game } from '../../src/game.ts'
import type { Point } from '../../src/layout.ts'
import type { Trial } from './play.ts'

// Offer both banks at regular intervals, in swim order. These are landmarks,
// not placement slots. Every command still goes through game.placementError.
export function banks(game: Game) {
  const result: Point[] = []
  for (const route of game.map.routes) {
    for (let i = 30; i < route.length - 10; i += 50) {
      const p = route[i]
      const dx = (route[i + 1].x - p.x) / segment
      const dz = (route[i + 1].z - p.z) / segment
      for (const side of [-1, 1]) {
        for (const d of [2, 3.5, 1.5]) {
          const point = { x: Math.round(p.x - side * d * dz), z: Math.round(p.z + side * d * dx) }
          // A player can inspect a site before saving enough to buy a turret.
          if (game.siteError(point) || onRoute(point, game.map) ||
              result.some(r => Math.hypot(r.x - point.x, r.z - point.z) < 1.35)) {
            continue
          }
          result.push(point)
          break
        }
      }
    }
  }
  return result
}

export function board(trial: Trial) {
  const view = trial.view()
  if (trial.phase !== 'build' && trial.phase !== 'wave') {
    return view
  }

  const { game } = trial.run
  const paths = game.map.routes.map(route => route.filter((_, i) => i % 50 === 0 || i === route.length - 1)
    .map(p => [Math.round(p.x), Math.round(p.z)]))
  return { ...view, paths, safeBanks: banks(game).map(p => [p.x, p.z]) }
}
