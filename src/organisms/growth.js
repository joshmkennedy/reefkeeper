// Growth-specific anatomy. Each feature is attached to the joint that moves it.
import { CatmullRomCurve3 } from 'three'
import { PI, tau, cos, sin, v, mix, joint, blade, vein, sheet, stalk, oval, holdfast, pulse } from './anatomy.js'
import { biteAt } from './attack-motion.js'

export function antler(parent, side) {
  const tree = joint(parent, side * 0.36, 0, 0.09)
  const fork = (path, radius) => {
    const points = path.map(([x, y, z]) => v(side * x, y, z))
    stalk(
      tree,
      points,
      (u) => radius * (1 - 0.67 * u),
      (u) => mix(0x003557, 0x15ffb5, u ** 1.3),
      0x035138,
      11,
      7,
      (u) => 0.14 + 3.78 * u ** 1.65,
    )
    const end = points.at(-1)
    const tip = end.clone().sub(points.at(-2)).normalize()
    vein(
      tree,
      (u) => end.clone().addScaledVector(tip, (u - 0.35) * 0.17),
      (u) => (radius * 0.39 + 0.021) * sin(PI * u) ** 0.45,
      0xff8c1d,
      0xff4408,
      6,
    )
  }
  if (!side) {
    // The first cutting has a single bright split at the crown.
    const sprout = (points, base) => {
      stalk(
        tree,
        points,
        (u) => base * (1 - u * 0.68),
        (u) => mix(0x003557, 0x15ffb5, u ** 1.1),
        0x22bb68,
        14,
        8,
        (u) => 0.23 + 3.36 * u ** 1.74,
      )
      oval(tree, points.at(-1), [0.07, 0.117, 0.07], 0xff9221, 0xff4408)
    }
    sprout([
      [0, 0, 0],
      [0.02, 0.39, 0],
      [-0.23, 0.67, 0],
      [-0.27, 0.99, 0],
    ], 0.123)
    sprout([
      [0.02, 0.39, 0],
      [0.25, 0.66, 0.04],
      [0.31, 0.92, 0.05],
    ], 0.089)
    sprout([[-0.18, 0.64, 0], [-0.46, 0.74, 0.11], [-0.52, 0.87, 0.13]], 0.047)
    sprout([[0.24, 0.66, 0.04], [0.14, 0.81, 0.14], [0.13, 1.02, 0.24]], 0.053)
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
  holdfast(root, 0x153539, 0x4aab79, 0.63)
  const leaves = []
  for (let i = 0; i < 7; i++) {
    const base = joint(root, 0, 0.09, 0)
    base.rotation.y = (tau * i) / 7
    blade(base, {
      axis: (u) => v((0.86 + 0.16 * sin(i * 3.6)) * u, 0.06 * sin(PI * u) + 0.24 * u ** 3, 0),
      normal: v(0, 1, 0),
      width: (u) => 0.24 * sin(PI * u) ** 0.7,
      base: 0x0b2837,
      tip: 0x079574,
      rim: 0x82cc66,
      twist: 0.42 * cos(i),
      curl: 0.55,
    })
  }
  for (const side of [-1, 1]) {
    const socket = joint(root, 0, 0.26, 0)
    socket.rotation.y = side === 1 ? 0 : PI
    const jaw = joint(socket)
    const surface = (u, w) => {
      const a = PI * (w - 0.5)
      const r = (0.61 + 0.021 * sin(w * tau * 6 + u * 3)) * sin(u * PI) ** 0.63
      return v(0.02 + cos(a) * r * 0.77, 1.15 * u, sin(a) * r)
    }
    sheet(
      jaw,
      28,
      32,
      surface,
      (u, w) => mix(0x380f38, 0xff1525, u ** 1.26 + 0.14 * sin(w * 37 + u * 4)),
      0x4c0213,
      (u) => 0.18 + 1.1 * u ** 2,
    )
    for (const w of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
      const edge = w === 0 || w === 1
      vein(
        jaw,
        (u) => surface(u, w),
        edge ? 0.038 : 0.012,
        (u) => edge ? mix(0xb20728, 0xff7111, u) : mix(0x580c39, 0xff2331, u),
        edge ? 0x981008 : 0x710325,
        20,
        (u) => (edge ? 0.3 : 0.16) + u * (edge ? 1.75 : 0.48),
      )
    }
    const throat = (u, w) => v(0.022 + 0.19 * sin(PI * w) * sin(PI * u), u * 1.15, surface(u, 1).z * (2 * w - 1))
    sheet(
      jaw,
      28,
      18,
      throat,
      (u, w) => mix(0x390827, 0xff260c, (1 - sin(PI * w)) * u + 0.06 * cos(27 * u)),
      0x500313,
      (u) => 0.13 + 0.54 * u,
    )
    for (let j = 1; j <= 7; j++) {
      vein(jaw, (u) => throat(u, j / 8), (u) => 0.012 * sin(PI * u), 0xad0f24, 0x570208, 14)
    }
    // Two interleaving combs leave a dark throat between the glowing hooks.
    for (let i = -6; i <= 6; i++) {
      const w = i < 0 ? 0 : 1
      const u = 0.99 - 0.067 * Math.abs(i) - (side > 0 ? 0.023 : 0)
      const start = surface(u, w)
      const length = 0.12 + 0.085 * cos(i * 2) ** 2 + 0.075 * u
      vein(
        jaw,
        (t) => start.clone().add(v(-length * t, 0.085 * sin(PI * t) + 0.08 * t, -0.012 * i * t)),
        (t) => 0.048 * (1 - t) ** 0.71 + 0.002,
        (t) => mix(0xff4621, 0xffe373, t),
        0xff5a08,
        10,
        (t) => 0.44 + 2.62 * t,
      )
      const dot = surface(u * 0.9, w ? 0.87 : 0.13)
      oval(jaw, dot.toArray(), [0.023, 0.03, 0.027], 0xff830e, 0xff4c02)
    }
    leaves.push(jaw)
  }
  return (t, active) => {
    const a = active ? t : 0
    const flare = pulse(a, 0.09, 0.29, 0.313, biteAt)
    const catchPrey = pulse(a, 0.313, biteAt, 0.6, 0.86)
    for (const jaw of leaves) {
      jaw.position.y = 0.08 * flare
      jaw.rotation.z = -0.49 - 0.05 * sin(tau * t) - 0.52 * flare + 0.4 * catchPrey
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
      tip: 0x114dfa,
      rim: 0x0bdcff,
      glow: 0x00144c,
      emission: (u) => 0.17 + u ** 2 * 1.98,
      midrib: false,
      ribs: 6,
      twist: 0.7,
      curl: 0.75,
    })
    vein(hinge, axis, (u) => 0.028 - 0.019 * u, 0x29dfff, 0x008aa6, 40, (u) => 0.28 + u * 1.7)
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
      (u, w) => mix(0x9b1220, 0xff9400, u + 0.14 * cos(w * tau * 7)),
      0x701e00,
      (u) => 0.26 + u ** 2 * 1.3,
    )
    sheet(
      pipe,
      10,
      35,
      (u, w) => {
        const p = surface(0.52 + u * 0.48, w)
        return p.lerp(surface(0.52 + u * 0.48, (w + 0.5) % 1), 0.065)
      },
      (u) => mix(0x4c0c26, 0xf25600, u ** 3),
      0x280600,
      (u) => 0.13 + u ** 2 * 0.95,
    )
    vein(pipe, (w) => surface(1, w), 0.023, 0xffd337, 0xff7903, 42, () => 3.2)
    for (let j = 0; j < 7; j += 2) {
      vein(pipe, (u) => surface(u, j / 7), 0.01, 0xff860a, 0x853300, 12)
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
      base: 0x820326,
      tip: 0xf9014e,
      rim: 0xff5b36,
      glow: 0x670627,
      emission: (u) => 0.2 + u * 1.37,
      ripple: 0.14,
      midrib: false,
      ribs: 4,
    })
    vein(hinge, axis, (u) => 0.019 - 0.013 * u, 0xffc39d, 0xe72c42, 22)
    return hinge
  })
}
