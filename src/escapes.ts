import { expeditionRoute, type ChartVersion, type ReefId } from './expeditionTypes.ts'
import type { EnemyKind, Variant } from './game.ts'
import type { Stage } from './enemies/progression.ts'
import { battleMap } from './layout.ts'

export type Escape = {
  route: number
  kind: EnemyKind
  stage: Stage
  variant: Variant
  hp: number
  harm: number
  lost: number
}

export type DamageWave = {
  reef: ReefId
  chart: ChartVersion
  wave: number
  partial?: true
  escapes: Escape[]
}

// An invalid optional recap must never block an otherwise playable old save.
export function readableDamage(data?: DamageWave) {
  if (!data || !expeditionRoute.includes(data.reef) || ![1, 2, 3, 4, 5, 6, 7, 8].includes(data.chart) ||
      !Number.isInteger(data.wave) || data.wave < 1 || data.wave > 10 ||
      !Array.isArray(data.escapes) || !data.escapes.length) {
    return false
  }

  const routes = battleMap(data.reef, data.chart).routes.length
  return data.escapes.every(e => e && Number.isInteger(e.route) && e.route >= 0 && e.route < routes &&
    ['dart', 'jelly', 'crab', 'manta', 'puffer', 'eel'].includes(e.kind) && [0, 1, 2, 3, 4].includes(e.stage) &&
    ['standard', 'large'].includes(e.variant) && Number.isFinite(e.hp) && e.hp > 0 &&
    Number.isSafeInteger(e.harm) && Number.isSafeInteger(e.lost) && e.lost > 0 && e.lost <= e.harm)
}

export function groupEscapes({ escapes }: DamageWave) {
  const groups: Escape[][] = []
  for (const e of escapes) {
    const group = groups.find(([first]) => first.route === e.route && first.kind === e.kind &&
      first.variant === e.variant && first.stage === e.stage)
    if (group) {
      group.push(e)
    } else {
      groups.push([e])
    }
  }
  return groups.sort(([a], [b]) => a.route - b.route)
}
