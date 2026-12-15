import { summarizeCombat } from '../../../src/combatStats.ts'
import { Expedition } from '../../../src/expedition.ts'
import { Game, segment, type Species } from '../../../src/game.ts'
import type { Point, Reef } from '../../../src/layout.ts'
import { isOpener, speciesIds } from '../../../src/species.ts'
import { check } from '../play.ts'

// Borrow Temple's ordinary combat rules. This chart is never registered with
// the campaign, rendered in the browser, or written to a player's save.
// Integrate the tangent outwards from the common firing position. Every
// course has 20 units before and after the midpoint, sampled at game spacing.
function course(name: string, heading: (distance: number) => number): Reef {
  const half = Math.round(20 / segment)
  const route: Point[] = []
  route[half] = { x: 0, z: 0 }
  for (const direction of [-1, 1]) {
    for (let i = 1; i <= half; i++) {
      const index = half + i * direction
      const previous = route[index - direction]
      const angle = heading(direction * (i - 0.5) * segment)
      route[index] = {
        x: previous.x + direction * segment * Math.cos(angle),
        z: previous.z + direction * segment * Math.sin(angle),
      }
    }
  }
  return {
    id: 'temple', name, description: 'Combat control', accent: '',
    bounds: { x: 22, z: 22 }, entries: [route[0]], seed: route.at(-1)!,
    routes: [route], lanes: [route], reefs: [],
  }
}

// A split uses one gate and rejoins at the seed. A merge has two gates.
// Each diagonal travels eight units and shifts four units sideways. A
// near-seed split has only four units per diagonal, so scales to half width.
function junction(kind: 'split' | 'merge', at: number): Reef {
  const sharedFirst = kind === 'split'
  const start = sharedFirst ? at : 0
  const end = sharedFirst ? 40 : at
  const slope = Math.min(8, (end - start) / (sharedFirst ? 2 : 1))
  const route: Point[] = [{ x: 0, z: sharedFirst ? 0 : slope / 2 }]
  for (let i = 1; i <= Math.round(40 / segment); i++) {
    const s = i * segment
    const z = Math.max(0, Math.min(sharedFirst ? s - start : slope, slope, end - s)) / 2
    const previous = route[i - 1]
    const x = previous.x + Math.sqrt(segment ** 2 - (z - previous.z) ** 2)
    route.push({ x, z })
  }
  const middle = route[Math.round(20 / segment)].x
  const routes = [-1, 1].map(side => route.map(p => ({ x: p.x - middle, z: side * p.z })))
  const index = Math.round(at / segment)
  const second = sharedFirst ? routes[1].slice(index) : routes[1].slice(0, index + 1)
  return {
    id: 'temple', name: kind + ' at ' + at, description: 'Junction control', accent: '',
    bounds: { x: 22, z: 22 }, entries: sharedFirst ? [routes[0][0]] : routes.map(r => r[0]),
    seed: routes[0].at(-1)!, routes, lanes: [routes[0], second], reefs: [],
  }
}

export const courses = {
  straight: course('Straight', () => 0),
  bend: course('Single bend', s => Math.max(-Math.PI / 2, Math.min(Math.PI / 2, s / 6))),
  winding: course('Opposing bends', s => Math.min(Math.PI, Math.abs(s) / 4)),
  earlySplit: junction('split', 8),
  lateSplit: junction('split', 32),
  earlyMerge: junction('merge', 8),
  lateMerge: junction('merge', 32),
}

const lineups: Species[][] = [
  ...speciesIds.map(kind => [kind]),
  ['coral', 'sponge'], ['maw', 'sponge'], ['anemone', 'spore'],
  ['clam', 'reed'], ['orchid', 'veil'], ['veil', 'anemone'],
]

export function laneTrial(lane: Reef, kinds: Species[], level: number, school: number) {
  const run = new Expedition({ seed: 106 })
  const { colony } = run
  const opener = kinds.find(isOpener) ?? 'coral'
  check(kinds.every(kind => !isOpener(kind) || kind === opener), 'A lane can test only one opener at a time.')
  colony.roster = [...new Set<Species>([opener, ...kinds])]
  // Finish the whole school even when a lone support cannot stop a swimmer.
  colony.health = colony.maxHealth = 1000
  colony.pearls = 1000
  const game = new Game(lane, undefined, { colony, encounters: [school] })
  run.game = game
  run.trackCombat()
  for (const [i, kind] of kinds.entries()) {
    check(game.plant({ x: 0, z: i ? -2 : 2 }, kind), 'Invalid lane site.')
    for (let n = 1; n < level; n++) {
      check(game.upgrade(game.turrets[i].id), 'Could not upgrade lane turret.')
    }
  }
  const spent = 1000 - game.pearls
  const leaks = lane.routes.map(() => 0)
  game.observe = (event, fields) => {
    if (event === 'leak') {
      leaks[Number(fields.route)]++
    }
  }
  check(game.start(), 'Could not start lane.')
  game.update(180)
  check(game.phase === 'won', 'Test course did not finish.')
  const report = summarizeCombat(game.report!.waves)
  return {
    spent, damage: Math.round(report.totals.damage), kills: report.totals.kills,
    leaks, leakedHealth: 1000 - game.health, seconds: +game.waveSeconds.toFixed(2),
    output: Object.fromEntries(report.species.map(s => [s.kind, {
      attacks: s.attacks, effects: s.effects, damage: Math.round(s.damage),
    }])),
  }
}

export function laneReport(team?: string) {
  const rows: Record<string, ReturnType<typeof laneTrial>> = {}
  for (const [name, lane] of Object.entries(courses)) {
    for (const kinds of lineups) {
      if (team && kinds.join('+') !== team) {
        continue
      }
      for (const level of [1, 2, 3]) {
        for (const school of [1, 16, 19]) {
          const key = [name, kinds.join('+'), 'L' + level, school].join('/')
          rows[key] = laneTrial(lane, kinds, level, school)
        }
      }
    }
  }
  check(Object.keys(rows).length, 'Unknown test lineup. Use a species or a pair such as clam+reed.')
  return rows
}
