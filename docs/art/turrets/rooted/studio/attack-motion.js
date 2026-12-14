// Shared by the turret poses, their baked clips and the staged swimmers.
// All times are fractions of a three-second study.
import { sin, cos, tau, PI, v, joint, vein, sheet, mix, pulse, smooth } from './anatomy.js'

export const biteAt = 0.39
export const sweepAt = (i) => 0.416 + i * 0.035
export const sliceAt = (i) => 0.458 + i * 0.099
export const markAt = 0.57
export const beckon = (t) => pulse(t, 0.035, 0.295, 0.34, 0.593)
export const drawBack = (t) => pulse(t, 0.34, 0.614, 0.709, 0.92)
export const shut = (t) => pulse(t, 0.55, 0.672, 0.753, 0.935)
export const scale = (n) => Math.max(0.0001, n)

export function ambush(root) {
  const feelers = []
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    const base = joint(root, 0.32 * cos(a), 0.36, 0.32 * sin(a))
    base.rotation.y = -a
    const tip = joint(base)
    const point = (u) => v(0.46 * u + 0.16 * sin(PI * u), 0.56 * u * u, 0.084 * sin(PI * u))
    vein(tip, point, (u) => 0.032 - 0.025 * u, 0xff9b12, 0xb63202)
    vein(
      tip,
      (u) => point(0.76 + 0.24 * u),
      (u) => 0.04 * sin(PI * u) + 0.001,
      0xffefa2,
      0xffb925,
    )
    feelers.push(tip)
  }
  return (t) => {
    const flare = pulse(t, 0.205, 0.311, 0.321, biteAt)
    const grab = pulse(t, 0.313, biteAt, 0.63, 0.79)
    feelers.forEach((tip, i) => {
      tip.rotation.z = 0.03 * sin(tau * t + i) - 0.44 * flare + 1.14 * grab
      tip.scale.setScalar(0.29 + 0.91 * flare + 0.43 * grab)
    })
  }
}

export function veilSpray(root, fringe) {
  const sprays = fringe.map(({ gland }, i) => {
    const ribbon = joint(root)
    const line = (u) => v(0.1 * sin(PI * u + i) * u, -0.18 * u * u, u)
    vein(ribbon, line, (u) => 0.003 + 0.032 * sin(PI * u) ** 0.75, 0xd4ff63, 0x72b90a)
    vein(
      ribbon,
      (u) => line(u).add(v(0.079 * sin(u * PI), 0.045 * sin(PI * u), 0)),
      (u) => 0.012 * sin(PI * u),
      0xc4ff3b,
      0x5aaf0c,
    )
    return { gland, ribbon }
  })
  return (t) => {
    // Use the moving gland tips themselves as the emission points.
    root.updateWorldMatrix(true, true)
    sprays.forEach(({ gland, ribbon }, i) => {
      const age = t - (0.328 + 0.008 * i)
      const extent = pulse(age, 0, 0.091, 0.112, 0.19)
      ribbon.position.copy(root.worldToLocal(gland.getWorldPosition(v())))
      ribbon.rotation.set(0.53 + 0.19 * sin(i), 0.3 * (i / 9 - 0.5), 0)
      ribbon.scale.set(scale(extent), scale(extent), scale(0.84 * extent))
    })
  }
}

export function pressureWave(root) {
  const crest = joint(root)
  crest.name = 'Cutwater'
  for (let i = 0; i < 3; i++) {
    const arc = (u, w) =>
      v(
        -0.21 * i - 0.41 * (2 * u - 1) ** 2 - 0.17 * w * sin(PI * u),
        1.48 * (u - 0.5),
        0.16 * sin(PI * u) * i,
      )
    const film = sheet(crest, 28, 4, arc, (u, w) => mix(0xafffff, 0x086bd4, w), 0x0446a6)
    film.material.transparent = true
    film.material.opacity = 0.61 - i * 0.13
    film.material.depthWrite = false
    vein(
      crest,
      (u) => arc(u, 0),
      (u) => 0.002 + (0.027 - 0.007 * i) * sin(PI * u),
      0xe1ffff,
      0x2bdfff,
      32,
    )
  }
  // The second plane makes the same advancing front legible overhead.
  for (const side of [-1, 1]) {
    vein(
      crest,
      (u) => v(-0.43 * u * u, 0.04 * sin(PI * u), side * 0.71 * u),
      (u) => 0.026 * (1 - u),
      0xbcffff,
      0x19bbfb,
    )
  }
  return (t) => {
    const a = t < 0.82 ? t : 0
    const distance = Math.max(0, Math.min(1, (a - 0.39) / 0.34))
    crest.position.set(1.08 + 3.57 * distance, 1.22, 0)
    crest.scale.setScalar(scale(pulse(t, 0.377, 0.427, 0.664, 0.739)))
  }
}

export function sunPulse(root) {
  const rings = []
  for (let i = 0; i < 2; i++) {
    const ring = joint(root)
    ring.name = 'SolarTide' + i
    const arcs = []
    for (let j = 0; j < 12; j++) {
      const axis = joint(ring)
      axis.rotation.y = (-tau * (j + 0.481)) / 12
      const arc = joint(axis)
      arcs.push(arc)
      const point = (u) => {
        const a = (tau * (u - 0.5) * 0.962) / 12
        return v(cos(a) - 1, 0.1 * sin(PI * u), sin(a))
      }
      vein(arc, point, (u) => 0.004 + 0.008 * sin(PI * u), 0xffe179, 0xfca713, 10)
      vein(
        arc,
        (u) => point(u).add(v(-0.051, 0, 0)),
        (u) => 0.005 * sin(PI * u),
        0xff9950,
        0xd84504,
        10,
      )
    }
    rings.push({ ring, arcs })
  }
  const streams = []
  for (let i = 0; i < 16; i++) {
    const axis = joint(root)
    axis.rotation.y = (i * tau) / 16
    const filament = joint(axis)
    vein(
      filament,
      (u) => v(0.54 * u, 0.15 * sin(PI * u), 0.31 * u * u),
      (u) => 0.019 * sin(PI * u),
      0xffcd67,
      0xe88c15,
    )
    streams.push(filament)
  }

  return (t) => {
    const a = t < 0.85 ? t : 0
    rings.forEach(({ ring, arcs }, i) => {
      const age = a - 0.365 - 0.043 * i
      const u = Math.min(1, Math.max(0, age / 0.31))
      const r = 0.12 + 3.22 * u
      const strength = pulse(age, 0, 0.063, 0.22, 0.31)
      ring.position.y = 0.93 - 0.72 * u
      ring.rotation.y = u * 0.55
      for (const arc of arcs) {
        arc.position.x = r
        arc.scale.set(scale(r * strength), scale(strength), scale(r * strength))
      }
    })
    streams.forEach((stream, i) => {
      const u = smooth(a, 0.025 + (i % 4) * 0.025, 0.34)
      stream.position.set(1.94 - 1.61 * u, 0.35 + 0.96 * sin(i * 7) ** 2 + 0.28 * u, 0)
      stream.scale.setScalar(scale(1.12 * sin(PI * u)))
    })
  }
}

export function bloom(lure) {
  const petals = []
  for (let i = 0; i < 8; i++) {
    const socket = joint(lure, 0, -0.19, 0)
    socket.rotation.y = (i * tau) / 8
    const leaf = joint(socket)
    const point = (u, w) => v(0.38 * u, -0.14 * sin(PI * u) + 0.076 * u, 0.105 * sin(PI * u) * (2 * w - 1))
    sheet(leaf, 16, 7, point, (u, w) => mix(0xff327c, 0xffe9ae, 0.7 * u + 0.3 * w), 0x9c183c)
    vein(
      leaf,
      (u) => point(u, 0.5),
      (u) => 0.014 * sin(PI * u),
      0xffeca6,
      0xd45222,
    )
    petals.push(leaf)
  }
  return (t) => {
    petals.forEach((leaf, i) => {
      const open = pulse(t, 0.08, 0.29, 0.432, 0.61)
      leaf.rotation.z = -1.16 + open * (1.33 + 0.19 * sin(i + tau * t * 3))
      leaf.scale.setScalar(0.39 + open * 0.64)
    })
  }
}
