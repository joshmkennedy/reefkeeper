import * as T from 'three'
import type { attackWake } from './attackWake.ts'
import type { CombatVersion, Shot } from './game.ts'
import { crestHalfWidth, crestSpeed, fanHalfAngle, rootedAttacks } from './rooted.ts'

const { cos, sin, PI } = Math
const { smoothstep: smooth, lerp } = T.MathUtils
const sides = [-1, 1] as const
const mint = new T.Color(0x64ffcd)
const lime = new T.Color(0xadff33)
const violet = new T.Color(0xba8bff)
const gold = new T.Color(0xff9432)
const cream = new T.Color(0xffed91)
const pearl = new T.Color(0xeafff4)
const foam = new T.Color(0x9af9ff)
const current = new T.Color(0x32bbff)
const scarlet = new T.Color(0xff5526)
const rose = new T.Color(0xff63a0)

type Segment = (from: T.Vector3, to: T.Vector3, color: T.Color, width: number) => void
type Mote = (at: T.Vector3, radius: number, color: T.Color, gain: number) => void

// All six recruits share the same drawing batches.
// Their cues follow the combat clock and the animated skin's attachment points.
export function rootedEffects(wake: ReturnType<typeof attackWake>, segment: Segment, mote: Mote) {
  const point = new T.Vector3()
  const next = new T.Vector3()
  const first = new T.Vector3()
  const other = new T.Vector3()
  const previous = new T.Vector3()

  // The Veil unfurls with the same bearing as the locked attack. A mirrored
  // sweep grows from the same crown and reaches the opposite bank on the same tick.
  function fan(shot: Shot, origin: T.Vector3, age: number, angle: number, rear: boolean) {
    const u = smooth(age, 0.02, shot.duration)
    const fade = smooth(u, 0, 0.35) * (1 - smooth(age, shot.duration, shot.duration + 0.43))
    if (fade <= 0) {
      return
    }
    const radius = shot.radius! * u
    const x = lerp(origin.x, shot.from.x, u)
    const z = lerp(origin.z, shot.from.z, u)
    const y = lerp(origin.y, 0.74, u)
    const recede = smooth(age, shot.duration, shot.duration + 0.45)
    const base = radius * (0.08 + recede * 0.64)
    const color = rear ? violet : mint
    wake.begin()
    for (let i = 0; i <= 36; i++) {
      const f = i / 36
      const a = angle + (2 * f - 1) * fanHalfAngle
      const dx = cos(a), dz = sin(a)
      const rib = (1 - cos(f * 12 * PI)) / 2
      const length = radius * (0.94 + 0.06 * rib)
      const lift = 0.18 * sin(f * PI) + rib * 0.18 + recede * 0.36
      next.set(x + dx * length, y + lift, z + dz * length)
      point.set(x + dx * base, y + 0.41 + 0.13 * rib, z + dz * base)
      wake.edge(next, point, color, (0.68 - 0.39 * rib) * fade)
      if (i % 3 === 0) {
        mote(next, (i % 6 === 0 ? 0.045 : 0.077) * fade, lime, 1.65)
      }
      if (i % 6 === 0) {
        point.lerp(next, 0.58)
        mote(point, 0.05 * fade, rear ? cream : mint, 1.3)
      }
    }
  }

  function sunlight(shot: Shot, origin: T.Vector3, age: number) {
    const u = smooth(age, 0.02, shot.duration)
    const fade = smooth(u, 0, 0.26) * (1 - smooth(age, shot.duration, shot.duration + 0.35))
    if (fade <= 0) {
      return
    }
    const radius = shot.radius! * u
    const x = lerp(origin.x, shot.from.x, u)
    const z = lerp(origin.z, shot.from.z, u)
    const y = lerp(origin.y, 0.55, u)
    // Fade both sides of the scalloped lip into the water. The farthest
    // motes trace the actual limit of the pulse.
    for (const side of sides) {
      wake.begin()
      for (let i = 0; i <= 60; i++) {
        const a = 2 * PI * i / 60
        const ray = 0.5 + 0.5 * cos(a * 10)
        const dx = cos(a), dz = sin(a)
        const crest = radius * (0.86 + 0.1 * ray)
        const edge = side === 1 ? radius : radius * (0.72 - 0.29 * ray)
        next.set(x + crest * dx, y + 0.24 * ray + 0.3 * (1 - fade), z + crest * dz)
        point.set(x + edge * dx, y - 0.12, z + edge * dz)
        wake.edge(next, point, gold, (0.09 + ray * 0.19) * fade)
        if (side === 1 && i % 2 === 0 && i < 60) {
          point.y += 0.4 + 0.25 * ray
          mote(point, (0.028 + 0.026 * ray) * fade, cream, 1.35)
        }
      }
    }
  }

  // Each open rosette is one available hit. Twin Suns spends the left one
  // first, so the remaining charge stays in place as the other folds down.
  function sun(x: number, y: number, z: number, time: number, use?: 1 | 2, closing = 0) {
    const size = 1 - closing
    const side = use === 1 ? -1 : use === 2 ? 1 : 0
    const radius = (use ? 0.216 : 0.31) * size
    const center = x + side * 0.4 * size
    const height = y - 0.04 - closing * 0.72
    const front = z + 0.16 * size
    point.set(center, height, front)
    mote(point, (use ? 0.086 : 0.106) * size, cream, 1.36)

    for (let i = 0; i < 5; i++) {
      const a = time * 0.86 + i * 2 * PI / 5 + closing * 1.25 + side * 0.38
      first.set(center + radius * cos(a), height, front + radius * sin(a))
      other.set(center + radius * 0.59 * cos(a + 0.28), height + 0.06 * size, front + radius * 0.59 * sin(a + 0.28))
      segment(first, other, gold, (use ? 0.029 : 0.036) * size)
    }
  }

  function ready(tip: T.Vector3, empowered: boolean) {
    point.copy(tip)
    point.y += 0.16
    mote(point, empowered ? 0.21 : 0.14, empowered ? gold : mint, 1.42)
    point.y += empowered ? 0.165 : 0.11
    mote(point, empowered ? 0.093 : 0.07, pearl, 1.5)
  }

  // A kill feeds the mantle along a short, low arc. The outgoing cuttings
  // vault up over the reef. Only a doubled volley carries the amber trail.
  function pearlArc(from: T.Vector3, to: T.Vector3, u: number, fed: boolean, incoming: boolean) {
    const color = fed ? gold : mint
    const angle = Math.atan2(to.z - from.z, to.x - from.x)
    const dx = cos(angle), dz = sin(angle)
    const size = incoming ? 0.108 : fed ? 0.19 : 0.145
    const tail = Math.max(0, u - (incoming ? 0.34 : 0.48))
    wake.begin()
    for (let i = 0; i <= 9; i++) {
      const t = i / 9
      const travel = lerp(tail, u, t)
      point.lerpVectors(from, to, travel)
      point.y += (incoming ? 0.84 : 1.34) * sin(PI * travel)
      const width = size * t
      first.set(point.x - dz * width, point.y, point.z + dx * width)
      other.set(point.x + dz * width, point.y + width, point.z - dx * width)
      wake.edge(first, other, color, 0.48 * t, 0.19 * t)
    }
    mote(point, size, fed ? cream : pearl, 1.5)
    if (!incoming) {
      for (const side of sides) {
        const spread = side * size * 1.4
        next.set(point.x + dx * 0.25 - dz * spread, point.y + 0.14, point.z + dz * 0.25 + dx * spread)
        segment(point, next, color, 0.056)
      }
    }
  }

  function cutting(shot: Shot, origin: T.Vector3, target: T.Vector3, age: number) {
    if (age < 0.1) {
      return
    }
    const fed = !!shot.charged
    if (age < shot.duration) {
      pearlArc(origin, target, (age - 0.1) / (shot.duration - 0.1), fed, false)
      return
    }

    const u = smooth(age - shot.duration, 0, 0.34)
    const radius = 0.85 - 0.53 * u
    const y = 0.32 + u * 0.78
    wake.begin()
    for (let i = 0; i <= 36; i++) {
      const a = i * PI / 18 + u * 0.7
      const lobe = 0.5 + 0.5 * cos(6 * a - u * 4.2)
      const r = radius + 0.19 * lobe
      next.set(shot.to.x + r * cos(a), y + 0.38 * lobe, shot.to.z + r * sin(a))
      point.set(shot.to.x + 0.36 * cos(a), 0.1, shot.to.z + 0.36 * sin(a))
      wake.edge(next, point, fed ? gold : mint, (0.47 + 0.25 * lobe) * (1 - u))
      if (i % 6 === 0 && i < 36) {
        mote(next, 0.082 * (1 - u), fed ? cream : pearl, 1.5)
      }
    }
  }

  // Forked staghorn cuttings curl up from the seabed. Leave gaps between
  // the branches so the swimmer and any remaining marks stay visible.
  function pin(center: T.Vector3, height: number, strength: number, large: boolean) {
    const reach = (large ? 0.92 : 0.76) * strength
    for (let i = 0; i < 5; i++) {
      const bearing = i * 2 * PI / 5
      const rise = center.y + height * (0.65 + 0.14 * cos(bearing * 2))
      first.set(center.x + reach * 0.36 * cos(bearing), 0.12, center.z + reach * 0.36 * sin(bearing))
      for (let j = 1; j <= 5; j++) {
        const u = j / 5
        const a = bearing + 0.68 * u
        const r = reach * (0.36 + 0.72 * sin(2.2 * u))
        next.set(center.x + r * cos(a), 0.12 + rise * strength * u, center.z + r * sin(a))
        segment(first, next, mint, (0.043 - 0.023 * u) * strength)
        if (j === 3) {
          other.set(center.x + r * cos(a - 0.32), next.y + 0.24 * strength, center.z + r * sin(a - 0.32))
          segment(next, other, mint, 0.021 * strength)
          mote(other, 0.042 * strength, pearl, 1.45)
        }
        first.copy(next)
      }
      mote(next, 0.056 * strength, pearl, 1.5)
    }
  }

  // The leading edge keeps the real hit width at every strength. Each
  // contact raises the wake behind it and puts one more pearl on the lip.
  function crest(shot: Shot, origin: T.Vector3, angle: number, age: number, version: CombatVersion) {
    const travel = (age - rootedAttacks.reed.duration) * crestSpeed
    if (travel < 0 || age >= shot.duration + 0.16) {
      return
    }
    const dx = cos(angle), dz = sin(angle)
    const front = shot.returning && travel > shot.radius! ? Math.max(0, 2 * shot.radius! - travel) : Math.min(travel, shot.radius!)
    const half = crestHalfWidth(version) + (shot.wide ? 0.6 : 0)
    const power = shot.charged ? Math.min(4, shot.contacts!.length) : 0
    const fade = 1 - smooth(age, shot.duration, shot.duration + 0.16)
    const rise = smooth(front, 0, 1.5)
    const height = lerp(origin.y, 0.65, rise)
    const trail = Math.min(front, 0.84 + 0.25 * power) * fade
    const lift = (0.34 + 0.195 * power) * rise * fade
    const x = lerp(origin.x, shot.from.x, rise) + dx * front
    const z = lerp(origin.z, shot.from.z, rise) + dz * front
    wake.begin()
    for (let i = 0; i <= 16; i++) {
      const u = i / 8 - 1
      const bow = u * u
      const across = u * half
      const lip = 0.22 * bow
      const top = height + lift * (1 - 0.7 * bow) + 0.065 * cos(3 * u * PI)
      next.set(x - dx * lip - dz * across, top, z - dz * lip + dx * across)
      const back = lip + trail * (1 - 0.48 * bow)
      point.set(x - dx * back - dz * across, height - 0.42, z - dz * back + dx * across)
      wake.edge(next, point, current, (0.56 + 0.07 * power) * fade)
      if (i) {
        segment(previous, next, power === 4 ? cream : foam, (0.029 + 0.014 * (1 - bow)) * fade)
      }
      previous.copy(next)
      if (i % 2 === 0) {
        point.lerp(next, 0.33 + 0.19 * sin(i * 4 + travel))
        mote(point, (0.031 + power * 0.005) * fade, foam, 1.35)
      }
    }
    for (let i = 0; i < power; i++) {
      const u = (i - (power - 1) / 2) * 0.37
      const y = height + lift * (1 - 0.7 * u * u) + 0.17
      point.set(x - dx * 0.18 - dz * u * half, y, z - dz * 0.18 + dx * u * half)
      mote(point, 0.087 * fade, cream, 1.63)
    }
  }

  // Two combs reach from the jaws. Giant Bite wraps farther around the
  // body and exposes a second set of bright inward-facing teeth.
  function bite(origin: T.Vector3, target: T.Vector3, age: number, release: number, giant: boolean, attached: boolean) {
    const extend = smooth(age, 0, 0.1) * (1 - smooth(age, release, release + 0.18))
    if (!extend) {
      return
    }
    const close = smooth(age, 0.095, 0.23)
    const gape = ((giant ? 1.42 : 0.87) - close * (giant ? 0.45 : 0.32)) * extend
    const angle = Math.atan2(target.z - origin.z, target.x - origin.x)
    const dx = cos(angle), dz = sin(angle)
    const reach = Math.min(1, origin.distanceTo(target) / 2)
    for (const side of sides) {
      // A sold or destroyed plant leaves just the closing combs on the prey.
      if (attached) {
        previous.copy(origin)
        wake.begin()
        for (let i = 0; i <= 9; i++) {
          const t = i / 9
          const bow = reach * sin(PI * t)
          const sideward = side * gape * (0.61 * t + 0.48 * bow)
          const back = gape * 0.65 * t
          next.lerpVectors(origin, target, extend * t)
          next.x -= dx * back + dz * sideward
          next.z += dx * sideward - dz * back
          next.y += extend * (0.17 * t + 0.52 * bow)
          const fold = 0.21 * side * bow
          other.set(next.x + dz * fold, next.y - 0.24 * bow, next.z - dx * fold)
          wake.edge(next, other, scarlet, 0.51 * extend)
          if (i) {
            segment(previous, next, scarlet, (0.046 - t * 0.024) * extend)
          }
          previous.copy(next)
        }
      }

      // Each half curls past the victim's midline and hooks back in.
      point.lerpVectors(origin, target, extend)
      point.y += 0.17 * extend
      wake.begin()
      for (let i = 0; i <= 10; i++) {
        const t = i / 10
        const away = side * gape * (0.61 + 0.36 * sin(PI * t) - 0.44 * t ** 3)
        const along = gape * (1.67 * t - 0.65)
        next.set(point.x + dx * along - dz * away, point.y + 0.35 * extend * sin(PI * t), point.z + dz * along + dx * away)
        other.set(next.x + dz * away * 0.54, next.y - 0.22 * extend, next.z - dx * away * 0.54)
        wake.edge(next, other, giant ? gold : scarlet, 0.47 * extend)
        if (i) {
          const pale = i >= 8 || (giant && i >= 3)
          segment(previous, next, pale ? cream : scarlet, (giant ? 0.056 : 0.041) * (1.2 - t * 0.65) * extend)
        }
        if (i === 7 || (giant && (i === 3 || i === 5 || i === 9))) {
          const tooth = (giant ? 0.27 : 0.17) * extend
          first.set(next.x + (dz * side - 0.34 * dx) * tooth, next.y + tooth * 0.33, next.z - (dx * side + 0.34 * dz) * tooth)
          segment(next, first, giant ? cream : gold, (giant ? 0.054 : 0.034) * extend)
        }
        previous.copy(next)
      }
    }
  }

  // Follow the captured swimmer all the way upstream. Only an unpaired
  // strike opens the six-petal flower depicted on the Solo Bloom relic.
  function pull(origin: T.Vector3, target: T.Vector3, u: number, solo: boolean) {
    if (u >= 1) {
      return
    }
    const fade = smooth(u, 0, 0.13) * (1 - smooth(u, 0.64, 1))
    const bearing = Math.atan2(origin.z - target.z, origin.x - target.x)
    const dx = cos(bearing), dz = sin(bearing)
    wake.begin()
    for (let i = 0; i <= 16; i++) {
      const t = i / 16
      const phase = (t - u) * 2 * PI
      const arc = sin(t * PI)
      const sway = 0.19 * arc * sin(phase)
      point.lerpVectors(target, origin, t)
      point.y += 0.51 * arc + 0.14 * arc * cos(phase)
      point.x -= dz * sway
      point.z += dx * sway
      const width = (solo ? 0.21 : 0.14) * arc
      other.set(point.x - dz * width, point.y + width * 0.88, point.z + dx * width)
      wake.edge(point, other, rose, 0.68 * fade)
      const bud = Math.max(0, cos(2 * phase))
      if (bud > 0.15) {
        mote(point, (0.035 + 0.039 * bud) * fade, solo ? cream : rose, 1.42)
      }
    }
    if (!solo) {
      return
    }

    const spread = 1.28 * smooth(u, 0, 0.28) * (1 - 0.68 * smooth(u, 0.43, 1))
    for (let i = 0; i < 6; i++) {
      const a = i * PI / 3 + 0.85 * u
      const x = cos(a), z = sin(a)
      wake.begin()
      for (let j = 0; j <= 8; j++) {
        const t = j / 8
        const w = 0.32 * spread * sin(t * PI) * (0.42 + t)
        const r = (0.26 + t * 0.74) * spread
        const y = target.y + 0.08 + 0.42 * sin(PI * t) + 0.66 * u
        first.set(target.x + x * r - z * w, y, target.z + z * r + x * w)
        other.set(target.x + x * r + z * w, y - w * 0.9, target.z + z * r - x * w)
        wake.edge(first, other, i % 2 ? rose : violet, 0.86 * fade, 0.21 * fade)
      }
      mote(first, 0.072 * fade, cream, 1.58)
    }
  }

  return { fan, sunlight, sun, ready, pearlArc, cutting, pin, crest, bite, pull }
}
