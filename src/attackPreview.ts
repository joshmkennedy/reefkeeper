import * as T from 'three'
import { attackWake } from './attackWake.ts'
import { solitudeRadius, sporeCore, sporeRadius, urchinThreshold, type Game, type Turret } from './game.ts'
import type { Point } from './layout.ts'
import { crestHalfWidth, direction, fanHalfAngle } from './rooted.ts'

const mint = new T.Color(0x6dffc0)
const violet = new T.Color(0xc183ff)
const foam = new T.Color(0x6edfff)
const pollen = new T.Color(0xc9ff62)
const spark = new T.Color(0xff9a55)
const pearl = new T.Color(0xfff7d0)
const sapphire = new T.Color(0x579dff)
const { PI, sin, cos } = Math

// Only dots already lit by this turret can be used as a hypothetical target.
// Drawing a shot never changes who the turret will actually target.
export function attackPreview(scene: T.Object3D) {
  // Four 96-segment rings for Giant Bloom plus the 24-segment aim marker.
  const wake = attackWake(scene, 4 * 2 * 97 + 2 * 25)
  const lip = new T.Vector3()
  const tail = new T.Vector3()
  const aim = { x: 0, z: 0 }
  let last: Turret | undefined
  let lastReach = 0
  let showingBand = false
  let lastSolitude: boolean | undefined

  function arc(center: Point, inner: number, outer: number, color: T.Color,
               opacity: number, fade: number, bearing = 0, half = PI, dashed = false) {
    const segments = outer < 1 ? 24 : half < PI ? 36 : 96
    wake.begin()
    for (let i = 0; i <= segments; i++) {
      if (dashed && i % 4 === 0) {
        wake.begin()
      }
      const a = bearing + (i * 2 / segments - 1) * half
      const x = cos(a), z = sin(a)
      lip.set(center.x + x * outer, 0.152, center.z + z * outer)
      tail.set(center.x + x * inner, 0.152, center.z + z * inner)
      wake.edge(lip, tail, color, opacity, fade)
    }
  }

  // A strip starts and ends at distances along a bearing. Its sides are
  // offsets perpendicular to that bearing, in world units.
  function strip(from: Point, angle: number, start: number, end: number,
                 left: number, right: number, color: T.Color, alpha: number) {
    const x = cos(angle), z = sin(angle)
    wake.begin()
    for (const d of [start, end]) {
      lip.set(from.x + x * d - z * right, 0.154, from.z + z * d + x * right)
      tail.set(from.x + x * d - z * left, 0.154, from.z + z * d + x * left)
      wake.edge(lip, tail, color, alpha, alpha)
    }
  }

  function fan(from: Point, angle: number, reach: number, color: T.Color) {
    arc(from, 0, reach, color, 0.16, 0.045, angle, fanHalfAngle)
    arc(from, reach - 0.12, reach, color, 0.88, 0.16, angle, fanHalfAngle)
    for (const side of [-1, 1]) {
      strip(from, angle + side * fanHalfAngle, 0.42, reach, -0.028, 0.028, color, 0.67)
    }
  }

  function draw(game: Game, turret: Turret, reach: number) {
    const axis = direction({ from: turret, to: aim })
    const angle = Math.atan2(axis.z, axis.x)
    if (turret.kind === 'veil') {
      fan(turret, angle, reach, mint)
      if (game.colony?.mutations.includes('mirrorFan')) {
        fan(turret, angle + PI, reach, violet)
      }
    } else if (turret.kind === 'reed') {
      const width = crestHalfWidth(game.combatVersion)
      strip(turret, angle, 0, reach, -width, width, foam, 0.16)
      for (const side of [-width, width]) {
        strip(turret, angle, 0, reach, side - 0.03, side + 0.03, foam, 0.79)
      }
      strip(turret, angle, reach - 0.07, reach, -width, width, foam, 0.84)
    } else if (turret.kind === 'spore') {
      const core = game.combatVersion === 1 ? sporeRadius : sporeCore
      arc(aim, 0, core, pollen, 0.21, 0.21)
      if (core < sporeRadius) {
        arc(aim, core, sporeRadius, pollen, 0.05, 0.16)
      }
      arc(aim, sporeRadius - 0.065, sporeRadius, pollen, 0.82, 0.42)
      if (game.largeBlastRadius > sporeRadius) {
        arc(aim, game.largeBlastRadius - 0.055, game.largeBlastRadius, pollen, 0.55, 0.42, 0, PI, true)
      }
    } else {
      arc(aim, 0, game.jumpReach, spark, 0.09, 0.01)
      arc(aim, game.jumpReach - 0.065, game.jumpReach, spark, 0.85, 0.64, 0, PI, true)
    }
    arc(aim, 0.14, 0.21, pearl, 1, 0.72)
    wake.flush()
  }

  return (
    game: Game, turret: Turret | undefined, cursor: Point | undefined, count: number,
    dots: T.BufferAttribute | T.InterleavedBufferAttribute,
    urchinGhost?: Point, level = 1,
  ) => {
    // The outer band earns charge even when the player isn't probing a dot.
    // Range upgrades extend its outer edge, leaving the seven-unit cutoff fixed.
    const crown = turret?.kind === 'urchin' ? turret : urchinGhost
    if (crown) {
      const reach = game.range('urchin', turret?.level ?? level)
      const isolated = game.solitude(crown)
      if (!showingBand || crown.x !== aim.x || crown.z !== aim.z || reach !== lastReach || isolated !== lastSolitude) {
        lastSolitude = isolated
        last = undefined
        showingBand = true
        aim.x = crown.x
        aim.z = crown.z
        lastReach = reach
        arc(aim, urchinThreshold, reach, sapphire, 0.13, 0.28)
        arc(aim, urchinThreshold, urchinThreshold + 0.065, sapphire, 0.69, 0.98, 0, PI, true)
        if (isolated !== undefined) {
          arc(aim, solitudeRadius - 0.065, solitudeRadius, isolated ? foam : spark, 0.83, 0.25)
        }
        wake.flush()
      }
      return
    }
    if (showingBand) {
      showingBand = false
      wake.flush()
    }

    const kind = turret?.kind
    if (turret && cursor && game.phase === 'build' &&
        (kind === 'veil' || kind === 'reed' || kind === 'spore' || kind === 'coral')) {
      let closest = -1
      let distance = 1
      for (let i = 0; i < count; i++) {
        const d = (dots.getX(i) - cursor.x) ** 2 + (dots.getZ(i) - cursor.z) ** 2
        if (d < distance) {
          closest = i
          distance = d
        }
      }
      if (closest >= 0) {
        const reach = game.range(kind, turret.level)
        const x = dots.getX(closest), z = dots.getZ(closest)
        if (last !== turret || x !== aim.x || z !== aim.z || reach !== lastReach) {
          last = turret
          lastReach = reach
          aim.x = x
          aim.z = z
          draw(game, turret, reach)
        }
        return
      }
    }
    if (last) {
      last = undefined
      wake.flush()
    }
  }
}
