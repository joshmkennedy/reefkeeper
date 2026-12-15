// A second independent buyer, based on the pilot's recorded win on 776545053.
// Maximize reach on each route separately, value the distant Urchin band,
// and discount water already covered. Equal spending rules for all openers.
import type { Game, Species } from '../../../src/game.ts'
import type { Point, Reef } from '../../../src/layout.ts'
import { species } from '../../../src/species.ts'
import { banks } from '../board.ts'
import type { Trial } from '../play.ts'

const samples = new Map<Reef, Point[][]>()
const sites = new Map<Reef, Point[]>()
const d2 = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2

function score(game: Game, kind: Species, options: Point[]) {
  const map = game.map
  if (!samples.has(map)) {
    samples.set(map, map.routes.map(r => r.filter((_, i) => i % 15 === 0)))
  }
  const weights = samples.get(map)!.map(path => path.map(p => {
    const neighbors = game.turrets.filter(t => d2(t, p) <= game.range(t.kind, t.level) ** 2)
    const overlap = (kind === 'anemone' || kind === 'sponge') ? neighbors.filter(t => t.kind !== kind).length : 0
    return { p, weight: 1 / (1 + neighbors.length * 0.25), overlap }
  }))
  const reach = (game.range(kind, 1) + 0.7) ** 2
  const solitary = game.turrets.filter(t => t.kind === 'urchin' && game.solitude(t))
  let best = -1
  let site = options[0]
  for (const point of options) {
    let total = 0
    let overlap = 0
    for (const route of weights) {
      let sum = 0
      for (const sample of route) {
        const distance = d2(sample.p, point)
        if (distance <= reach) {
          sum += sample.weight * (kind === 'urchin' && distance >= 49 ? 1.45 : 1)
          overlap += sample.overlap
        }
      }
      total += Math.sqrt(sum)
    }
    if (kind === 'urchin' && game.solitude(point) === false) {
      total *= 0.7
    }
    if (solitary.some(t => d2(t, point) <= 4.8 ** 2)) {
      total *= 0.84
    }
    total += overlap * 0.025
    if (total > best) {
      site = point
      best = total
    }
  }
  return site
}

export function routePlacement(game: Game) {
  // Only cache the empty map for this pilot. Recheck every actual purchase.
  if (!sites.has(game.map) && game.turrets.length === 0) {
    sites.set(game.map, banks(game))
  }
  const options = (sites.get(game.map) ?? banks(game)).filter(p => !game.turrets.some(t => d2(p, t) < 1.35 ** 2))
  return { sites: options, choose: score }
}

export function cover(trial: Trial, rotation: Species[], reserve: number) {
  const { game } = trial.run
  const options = routePlacement(game).sites
  while (game.pearls > reserve) {
    const count = game.turrets.length
    const upgrade = game.turrets.find(t => t.kind !== 'anemone' && t.level < 3)
    if (upgrade && (count > 1 || upgrade.level === 1)) {
      if (game.upgradeCost(upgrade) > game.pearls - reserve) {
        break
      }
      trial.act('upgrade ' + upgrade.id)
      continue
    }
    const kind = rotation[count % rotation.length]
    if (!options.length || species[kind].cost > game.pearls - reserve) {
      break
    }
    const site = score(game, kind, options)
    trial.act('plant ' + kind + ' ' + site.x + ' ' + site.z)
    options.splice(options.indexOf(site), 1)
  }
}
