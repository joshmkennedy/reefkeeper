import type { Enemy, Game, Turret } from './game.ts'
import type { Point } from './layout.ts'

// Practice-only prototype. No expedition, replay or saved battle enables it.
export const dischargeRadius = 3.2
export const warningSeconds = 1.6
export const pauseSeconds = 0.65
export const protectedSeconds = 4

type Pulse = Point & { at: number, fired: boolean }

export class JellyDischarge {
  readonly pulses: Pulse[] = []
  private readonly protectedUntil = new Map<Turret, number>()

  reset() {
    this.pulses.length = 0
    this.protectedUntil.clear()
  }

  killed(game: Game, enemy: Enemy) {
    if (enemy.kind !== 'jelly' || enemy.variant !== 'large' || game.stageOf(enemy.kind, enemy.variant) !== 2) {
      return
    }

    const { x, z } = enemy
    this.pulses.push({ x, z, at: game.waveSeconds + warningSeconds, fired: false })
    game.observe?.('dischargeWarning', { x, z, victim: enemy.id })
  }

  tick(game: Game) {
    const now = game.waveSeconds
    for (const pulse of this.pulses) {
      if (pulse.fired || now + 1e-9 < pulse.at) {
        continue
      }

      pulse.fired = true
      for (const turret of game.turrets) {
        const distance2 = (turret.x - pulse.x) ** 2 + (turret.z - pulse.z) ** 2
        if (distance2 > dischargeRadius ** 2 || game.disabled(turret) || now < (this.protectedUntil.get(turret) ?? 0)) {
          continue
        }
        turret.disabledUntil = now + pauseSeconds
        this.protectedUntil.set(turret, turret.disabledUntil + protectedSeconds)
        game.observe?.('discharge', { turret: turret.id, x: pulse.x, z: pulse.z })
      }
    }
    while (this.pulses.length && this.pulses[0].at + pauseSeconds <= now) {
      this.pulses.shift()
    }
  }
}
