import * as T from 'three'
import type { attackWake } from './attackWake.ts'
import { needleContact, sprayContact } from './impactTiming.ts'

const { sin, cos, PI } = Math
const seafoam = new T.Color(0x27ffdc)
const glass = new T.Color(0x579dff)
const white = new T.Color(0xdbffff)

type Segment = (from: T.Vector3, to: T.Vector3, color: T.Color, width: number) => void
type Mote = (at: T.Vector3, radius: number, color: T.Color, gain: number) => void

// Share the existing water, arc and particle batches across the whole board.
// Each shot is sampled from its simulation age, including at double speed.
export function openerEffects(wake: ReturnType<typeof attackWake>, segment: Segment, mote: Mote) {
  const point = new T.Vector3()
  const rim = new T.Vector3()
  const side = new T.Vector3()

  function impact(target: T.Vector3, progress: number, color: T.Color, charged: boolean) {
    if (progress <= 0 || progress >= 1) {
      return
    }
    const radius = (charged ? 0.42 : 0.23) * progress
    for (let i = 0; i < (charged ? 16 : 8); i++) {
      point.set(sin(i * 3.18), cos(i * 3.76), sin(i * 2.4)).multiplyScalar(radius).add(target)
      mote(point, (charged ? 0.046 : 0.03) * (1 - progress), i % 3 ? color : white, 2.2)
    }
  }

  function spray(from: T.Vector3, to: T.Vector3, u: number, charged: boolean) {
    const head = Math.min(1, u / sprayContact)
    const tail = Math.max(0, (u - 0.48) * 1.92)
    const fade = 1 - u ** 3
    side.set(from.z - to.z, 0, to.x - from.x).normalize()
    if (side.lengthSq() === 0) {
      side.set(1, 0, 0)
    }

    // Two rippling edges share a bright center seam. Drops fan out toward the
    // swimmer and the jet leaves the siphon before the next paddle comes down.
    for (let sign = -1; sign <= 1; sign += 2) {
      wake.begin()
      for (let i = 0; i <= 14; i++) {
        const t = i / 14
        const f = tail + (head - tail) * t
        const phase = i * 2.4 + u * 12 + sign
        const width = (charged ? 0.092 : 0.072) * (1 - 0.6 * t) * (1 + 0.2 * sin(phase)) * fade
        point.lerpVectors(from, to, f)
        point.y += 0.072 * sin(PI * f)
        rim.copy(point).addScaledVector(side, width * sign)
        wake.edge(point, rim, seafoam, 0.99, 0.44 * fade)
        if (i % 3 === 0) {
          mote(rim, width * 0.45, white, 1.7)
        }
        rim.addScaledVector(side, sign * (0.035 + 0.092 * t) * sin(phase))
        rim.y += 0.11 * cos(phase)
        mote(rim, (0.016 + 0.009 * cos(phase)) * fade, seafoam, 2.1)
      }
    }
    impact(to, (u - sprayContact) / (1 - sprayContact), seafoam, charged)
  }

  function needle(from: T.Vector3, to: T.Vector3, u: number, charged: boolean) {
    const head = Math.min(1, u / needleContact)
    const length = Math.min(head, charged ? 0.43 : 0.34)
    const fade = 1 - u ** 3
    // A thicker, longer crystal and white ridge distinguish a critical hit.
    for (let i = 0; i < 8; i++) {
      const t = i / 8
      point.lerpVectors(from, to, head - length * (1 - t))
      rim.lerpVectors(from, to, head - length * (1 - t - 1 / 8))
      const width = (charged ? 0.063 : 0.038) * (i === 0 ? 0.56 : 1 - t) * fade
      segment(point, rim, glass, width)
      point.y += width
      rim.y += width * 0.88
      segment(point, rim, white, width * 0.24)
    }
    impact(to, (u - needleContact) / (1 - needleContact), glass, charged)
  }

  return { spray, needle }
}
