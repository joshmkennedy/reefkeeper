// Growth-specific anatomy. Each feature is attached to the joint that moves it.
import { CatmullRomCurve3 } from 'three'
import { PI, tau, cos, sin, v, mix, joint, blade, vein, sheet, stalk, holdfast, pulse } from './anatomy.js'
import { biteAt } from './attack-motion.js'

export function antler(parent, side) {
  const tree = joint(parent, side * 0.36, 0, 0.09)
  const fork = (path, radius) => {
    const points = path.map(([x, y, z]) => v(side * x, y, z))
    stalk(
      tree,
      points,
      (u) => radius * (1 - 0.77 * u),
      (u) => mix(0x007c71, 0x9affbe, u * u),
      0x035138,
      11,
    )
    const end = points.at(-1)
    const tip = end.clone().sub(points.at(-2)).normalize()
    vein(
      tree,
      (u) => end.clone().addScaledVector(tip, (u - 0.35) * 0.085),
      (u) => (radius * 0.22 + 0.009) * sin(PI * u) ** 0.45,
      0xafffd4,
      0x4eff87,
      6,
    )
  }
  if (!side) {
    // A single Y cutting has a much simpler profile than the nursery.
    const sprout = (points) =>
      stalk(
        tree,
        points,
        (u) => 0.046 - u * 0.028,
        (u) => mix(0x00ad90, 0xeeffba, u),
        0x22bb68,
        10,
      )
    sprout([
      [0, 0, 0],
      [0.02, 0.33, 0],
      [-0.12, 0.53, 0],
      [-0.14, 0.64, 0],
    ])
    sprout([
      [0.02, 0.32, 0],
      [0.15, 0.48, 0.04],
      [0.18, 0.62, 0.05],
    ])
    return tree
  }
  fork(
    [
      [0, 0, 0],
      [0.19, 0.39, 0.02],
      [0.32, 0.89, 0.05],
      [0.26, 1.3, 0],
      [0.36, 1.66, 0.04],
    ],
    0.112,
  )
  fork(
    [
      [0.13, 0.28, 0],
      [0.48, 0.55, 0.13],
      [0.67, 0.85, 0.12],
      [0.76, 1.24, 0],
    ],
    0.078,
  )
  fork(
    [
      [0.31, 0.77, 0.05],
      [0.06, 1.03, 0],
      [-0.06, 1.36, 0.12],
    ],
    0.073,
  )
  fork(
    [
      [0.31, 0.96, 0.05],
      [0.51, 1.26, -0.12],
      [0.56, 1.55, -0.11],
    ],
    0.066,
  )
  for (const [x, y, z, d] of [
    [0.53, 0.61, 0.13, 1],
    [0.72, 1.02, 0.08, 1],
    [0.65, 0.85, 0.12, -1],
    [0.02, 1.14, 0.04, -1],
    [0.27, 1.29, 0, -1],
    [0.54, 1.39, -0.12, 1],
    [0.3, 1.49, 0, -1],
    [0.23, 0.53, 0, -1],
  ]) {
    fork(
      [
        [x, y, z],
        [x + d * 0.15, y + 0.12, z + 0.06],
        [x + d * 0.18, y + 0.26, z + 0.03],
      ],
      0.044,
    )
  }
  return tree
}

export function mawBud(root) {
  holdfast(root, 0x085447, 0x8ec246, 0.63)
  const leaves = []
  for (let i = 0; i < 5; i++) {
    const base = joint(root, 0, 0.09, 0)
    base.rotation.y = (tau * i) / 5
    blade(base, {
      axis: (u) => v(0.73 * u, 0.1 * sin(PI * u), 0),
      normal: v(0, 1, 0),
      width: (u) => 0.21 * sin(PI * u) ** 0.7,
      base: 0x195635,
      tip: 0x50bb66,
      rim: 0xbbea70,
      curl: 0.55,
    })
  }
  for (const side of [-1, 1]) {
    const socket = joint(root, 0, 0.17, 0)
    socket.rotation.y = side === 1 ? 0 : PI
    const jaw = joint(socket)
    const surface = (u, w) => {
      const a = PI * (w - 0.5)
      const r = 0.66 * sin(u * PI) ** 0.63
      return v(0.02 + cos(a) * (r + 0.05 * u), 1.22 * u, sin(a) * r)
    }
    sheet(
      jaw,
      28,
      32,
      surface,
      (u, w) => mix(0x074837, 0x36de98, 0.58 * u + 0.19 * sin(w * 32 + u * 4)),
      0x042917,
    )
    for (const w of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
      const edge = w === 0 || w === 1
      vein(
        jaw,
        (u) => surface(u, w),
        edge ? 0.027 : 0.011,
        edge ? 0xffe566 : 0xadf774,
        edge ? 0xff7906 : 0x387408,
      )
    }
    sheet(
      jaw,
      24,
      8,
      (u, w) => v(0.028, u * 1.22, surface(u, 1).z * (2 * w - 1)),
      (u, w) => mix(0xff8121, 0xffef8a, u * sin(PI * w)),
      0xcf4602,
    )
    for (const d of [-1, 1]) {
      vein(
        jaw,
        (u) => v(0.06 + 0.17 * u, 1.15 + 0.33 * u, d * (0.12 + 0.09 * sin(PI * u))),
        (u) => 0.028 - 0.024 * u,
        0xffec7b,
        0xff9806,
      )
    }
    leaves.push(jaw)
  }
  return (t, active) => {
    const a = active ? t : 0
    const flare = pulse(a, 0.09, 0.29, 0.313, biteAt)
    const catchPrey = pulse(a, 0.313, biteAt, 0.6, 0.86)
    for (const jaw of leaves) {
      jaw.position.y = 0.08 * flare
      jaw.rotation.z = -0.11 - 0.04 * sin(tau * t) - 0.75 * flare + 0.066 * catchPrey
      jaw.scale.y = 1 + 0.04 * cos(tau * t) - 0.12 * catchPrey
    }
  }
}

export function lyre(stem) {
  const fronds = []
  for (const side of [-1, 1]) {
    const hinge = joint(stem, -0.49, side > 0 ? 1.16 : 0.72, -0.16)
    const path = new CatmullRomCurve3(
      (side > 0
        ? [
            [0, 0, 0],
            [-0.63, 0.36, 0.05],
            [-0.79, 1.06, -0.07],
            [-0.33, 1.57, -0.15],
            [0.37, 1.69, -0.08],
            [0.85, 1.48, 0.04],
            [0.75, 1.21, 0.1],
            [0.62, 1.34, 0.12],
          ]
        : [
            [0, 0, 0],
            [-0.42, 0.04, -0.18],
            [-0.93, 0.29, -0.22],
            [-1.23, 0.15, -0.1],
            [-1.24, -0.17, 0],
            [-1.02, -0.28, 0.1],
            [-0.93, -0.15, 0.09],
          ]
      ).map((p) => v(...p)),
    )
    const axis = (u) => path.getPoint(u)
    blade(hinge, {
      axis,
      width: (u) => (side > 0 ? 0.29 : 0.18) * sin(PI * u) ** 0.7 * (1 - 0.9 * u),
      base: 0x062766,
      tip: 0x008cff,
      rim: 0x68ffff,
      glow: 0x00144c,
      twist: 0.7,
      curl: 0.75,
    })
    vein(hinge, axis, (u) => 0.028 - 0.021 * u, 0x6fffff, 0x008aa6, 40)
    fronds.push(hinge)
  }
  return fronds
}

export function trumpetCrown(root) {
  const trunk = joint(root, 0, 0.07, 0)
  const core = (u, w) => {
    const a = tau * w + 0.56 * u
    const r = 0.16 + 0.085 * sin(u * PI) + 0.018 * cos(7 * tau * w)
    return v(r * cos(a), u * 1.91, r * sin(a))
  }
  sheet(trunk, 18, 35, core, (u, w) => mix(0x151943, 0x99532a, 0.45 * sin(tau * w * 7) ** 2), 0x321104)
  for (let i = 0; i < 7; i++) {
    vein(trunk, (u) => core(u, i / 7), 0.018, 0xffcf61, 0xff7408)
  }
  const pipes = []
  for (let i = 0; i < 7; i++) {
    const socket = joint(trunk, 0, 1.85, 0)
    socket.rotation.y = (i * tau) / 6 + 0.26
    const pipe = joint(socket)
    const reach = i === 6 ? 0 : 0.85 + 0.2 * cos(i * PI)
    const rise = i === 6 ? 1.04 : 0.65 - 0.14 * cos(i * PI)
    const surface = (u, w) => {
      const a = w * tau
      const r = (0.079 + 0.202 * u ** 4) * (1 + 0.13 * cos(7 * a) * u)
      const tilt = 0.46 * reach * u
      const lip = u ** 6 * 0.034 * sin(a * 7)
      return v(
        reach * (0.12 + 0.88 * u ** 1.55) + r * cos(a) * cos(tilt),
        rise * u + lip - r * cos(a) * sin(tilt),
        r * sin(a),
      )
    }
    sheet(
      pipe,
      20,
      35,
      surface,
      (u, w) => mix(0x10174a, 0x6868c4, 0.28 * u + 0.25 * cos(w * tau * 7)),
      0x070e38,
    )
    sheet(
      pipe,
      10,
      35,
      (u, w) => {
        const p = surface(0.52 + u * 0.48, w)
        return p.lerp(surface(0.52 + u * 0.48, (w + 0.5) % 1), 0.03)
      },
      (u) => mix(0xff5a00, 0xffdc64, u),
      0xff6900,
    )
    vein(pipe, (w) => surface(1, w), 0.017, 0xffda8a, 0xff7903, 42)
    for (let j = 0; j < 7; j++) {
      vein(pipe, (u) => surface(u, j / 7), 0.009, 0xffc250, 0xab4604, 12)
    }
    pipes.push(pipe)
  }
  return { trunk, pipes }
}

export function wings(bend) {
  return [-1, 1].map((side) => {
    const wing = joint(bend, 0.85, 1.39, 0)
    wing.rotation.y = side < 0 ? PI + 0.16 : -0.16
    const hinge = joint(wing)
    const axis = (u) => v(0.73 * sin(u * 2.38), 0.27 * sin(PI * u * 1.5) - 0.33 * u, 0.11 * sin(PI * u))
    blade(hinge, {
      axis,
      width: (u) => 0.245 * sin(PI * u) ** 0.76,
      curl: 0.68,
      twist: side * 0.87,
      base: 0xdd285f,
      tip: 0x9c104f,
      rim: 0xff9cba,
      glow: 0x670627,
      ripple: 0.14,
    })
    vein(hinge, axis, (u) => 0.019 - 0.013 * u, 0xffc39d, 0xe72c42, 22)
    return hinge
  })
}
