import type { Enemy, Game, Shot } from './game.ts'

// Fractions of the existing spray and needle animations at which the
// projectile reaches its target. Recoil and particles continue afterwards.
export const sprayContact = 0.53
export const needleContact = 0.595

export function dischargeStart(shot: Shot, hop: number) {
  return shot.kind === 'anemone' ? 0.108 : hop * 0.038
}

export function contactAge(shot: Shot, hop: number) {
  switch (shot.kind) {
    case 'drum':
      return shot.duration * sprayContact
    case 'urchin':
      return shot.duration * needleContact
    case 'coral':
    case 'anemone':
      return dischargeStart(shot, hop) + shot.duration * 0.28
    case 'maw':
      return 0.18
    case 'orchid':
      return shot.duration * 0.13
    default:
      // Traveling attacks already resolve on contact in the simulation.
      return 0
  }
}

// Only the view waits for contact. No delayed swimmer can leak, absorb
// another hit or affect the deterministic checkpoint after it died.
export class ImpactTiming {
  private pending: { id: number; damage: number; at: number }[] = []
  private hiddenDamage = new Map<number, number>()
  readonly dying = new Set<Enemy>()

  reset() {
    this.pending.length = 0
    this.hiddenDamage.clear()
    this.dying.clear()
  }

  health(enemy: Enemy) {
    return Math.max(0, enemy.hp) + (this.hiddenDamage.get(enemy.id) ?? 0)
  }

  update(game: Pick<Game, 'impacts' | 'kills'>, now: number, burst: (enemy: Enemy) => void) {
    // The previous frame drew the hit on the swimmer. Remove the model
    // only after that frame, even when one frame spans several ticks.
    for (const enemy of this.dying) {
      if (!this.hiddenDamage.has(enemy.id)) {
        burst(enemy)
        this.dying.delete(enemy)
      }
    }

    for (const { enemy, damage, shot, hop } of game.impacts) {
      this.pending.push({ id: enemy.id, damage, at: now - shot.age + contactAge(shot, hop) })
    }
    game.impacts.length = 0
    this.hiddenDamage.clear()
    let keep = 0
    for (const hit of this.pending) {
      if (now < hit.at) {
        this.pending[keep++] = hit
        this.hiddenDamage.set(hit.id, (this.hiddenDamage.get(hit.id) ?? 0) + hit.damage)
      }
    }
    this.pending.length = keep
    for (const enemy of game.kills) {
      this.dying.add(enemy)
    }
    game.kills.length = 0
  }
}
