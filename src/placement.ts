import type { Expedition } from './expedition.ts'
import type { Point } from './layout.ts'
import type { Species } from './species.ts'

export type PlacementMethod = 'drag' | 'click'
export const cancellations = ['hud', 'outside', 'pointercancel', 'blur', 'interrupted', 'state'] as const
export type Cancellation = typeof cancellations[number]

const invalidSites = new Map([
  ['Outside the reef', 'bounds'],
  ['Choose a spot on the reef.', 'no-ground'],
  ['Keep the gate and seed clear', 'gate-seed'],
  ['Move off the rocks', 'rock'],
  ['Too close to another turret.', 'spacing'],
  ['Plant during preparation or combat.', 'phase'],
  ['Deploy reserves during preparation.', 'phase'],
  ['This turret is no longer in reserve.', 'reserve'],
  ['Choose a turret species.', 'species'],
  ['Recruit this species first.', 'roster'],
])

export const rejectionCodes = [...new Set(invalidSites.values()), 'cost', 'other']
export function rejectionCode(reason: string) {
  return reason.startsWith('Need ') ? 'cost' : invalidSites.get(reason) ?? 'other'
}

// Resolve both gestures at release, even if a fast drag skipped the preview frame.
// Keep journaling, checkpoints and presentation outside this exception boundary.
export function attemptPlacement(expedition: Expedition, ground: () => Point | undefined, kind: Species, reserve?: number) {
  try {
    const point = ground()
    const game = expedition.game
    const reason = point && game.placementError(point, kind, reserve)
    if (!point || reason) {
      return { outcome: 'rejected', point, reason: reason || 'Choose a spot on the reef.' } as const
    }

    const placed = reserve === undefined ? game.plant(point, kind) : expedition.deploy(reserve, point)
    if (!placed) {
      return { outcome: 'fault', code: 'refused', error: new Error('Validated placement refused') } as const
    }
    return { outcome: 'placed', type: reserve === undefined ? 'plant' : 'deploy', id: game.turrets.at(-1)!.id } as const
  } catch (error) {
    return { outcome: 'fault', code: 'exception', error } as const
  }
}
