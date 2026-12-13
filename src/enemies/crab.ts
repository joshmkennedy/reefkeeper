import * as T from 'three'
import { Surface, seeded, tau, type Point, type Finish } from '../marine.ts'
import { mesh, tube, thorn, list } from './geometry.ts'
const { cos, sin, PI, abs } = Math
const sides = [-1, 1]
const dark = 0x0b0d1d,
  ivory = 0xf8ddb4
function buildShell(parent: T.Group) {
  const metal = new Surface(),
    reef = new Surface(),
    bronze = 0x926336,
    gold = 0xe1ac61,
    patina = 0x2a7065
  const rim = [
    [0.425, 0],
    [0.471, 0.021],
    [0.475, 0.052],
    [0.437, 0.069],
    [0.431, 0.093],
    [0.408, 0.106],
    [0.393, 0.11],
    [0.378, 0.14],
    [0.346, 0.21],
    [0.324, 0.32],
    [0.317, 0.356],
    [0.328, 0.37],
    [0.325, 0.394],
    [0.308, 0.404],
    [0.296, 0.455],
    [0.258, 0.493],
    [0.181, 0.523],
    [0.107, 0.542],
    [0.097, 0.571],
    [0.085, 0.579],
    [0, 0.582],
  ]
  const rad = (a: number, r: number, y: number): Point => [r * cos(a), y, r * sin(a)]
  metal.sweep(
    rim.map(([r, y], i) => [
      [0, y, 0],
      r,
      [1, 2, 4, 10, 11, 12, 17, 18].includes(i) ? gold : [3, 6, 13].includes(i) ? bronze : patina,
      0.16,
    ]),
    168,
    (p, c, a, i) => {
      const chip = Math.max(0, cos(a + 1.1) * 0.5 + 0.5) ** 72
      p.y += chip * Math.max(0, 1 - p.y / 0.265) * (0.134 + 0.051 * sin(39 * a))
      const nick = abs(a - 3.77 - 0.049 * sin(p.y * 32))
      if (nick < 0.031 && p.y < 0.393) c.setHex(0x142521)
      if (sin(a * 23 + 2 * i) * sin(i + a * 9) > 0.57) c.lerp(new T.Color(0x427d6b), 0.6)
      c.multiplyScalar(0.81 + 0.14 * cos(38 * a) + 0.1 * sin(3.73 * i + 17 * a))
    },
  )
  for (let j = 0; j < 16; j++) {
    const a = (tau * j) / 16
    tube(
      metal,
      [
        [a, 0.224, 0.353],
        [a - 0.111, 0.29, 0.342],
        [a, 0.35, 0.323],
        [a + 0.111, 0.29, 0.342],
        [a, 0.224, 0.353],
      ].map(([b, y, r]) => rad(b, r, y)),
      0.009,
      bronze,
      0.18,
      6,
    )
    metal.oval(rad(a, 0.339, 0.29), [0.016, 0.026, 0.017], 0x72f8c3, 1.25, 7)
  }
  tube(
    metal,
    list(25, (t) => [0.11 * cos(t * tau), 0.644 + 0.106 * sin(t * tau), 0]),
    0.035,
    bronze,
    0.23,
    10,
  )
  const random = seeded(51)
  for (let j = 0; j < 19; j++) {
    const a = 3.02 + 0.82 * random(),
      y = 0.144 + 0.37 * random(),
      r = 0.31 + 0.19 * (0.46 - y),
      p = rad(a, r, y),
      k = 0.018 + 0.039 * random()
    tube(
      reef,
      [p, rad(a, r + k, y + k * 0.62), rad(a, r + k * 1.12, y + k * 0.7), rad(a, r + k * 1.13, y + k * 0.71)],
      [k, k * 0.74, k * 0.56, 0.001],
      [0x846348, ivory, 0xafa084, 0x312532],
      0.12,
      8,
    )
  }
  function branch(pos: Point, len: number, angle: number, d: number) {
    const end: Point = [pos[0] + len * sin(angle), pos[1] + len * cos(angle), pos[2] + len * (random() - 0.5)]
    tube(
      reef,
      [pos, end],
      [0.009 + d * 0.008, 0.008 + d * 0.005],
      [0xbf4126, d === 0 ? 0xffbd68 : 0xfa6129],
      [0.16, d === 0 ? 0.8 : 0.28],
      7,
    )
    if (d > 0) {
      branch(end, len * 0.77, angle + 0.36 + random() * 0.33, d - 1)
      branch(end, len * 0.72, angle - 0.61 - random() * 0.37, d - 1)
    }
  }
  branch([-0.18, 0.45, 0.032], 0.117, -0.4, 3)
  branch([-0.21, 0.41, -0.08], 0.135, -1, 2)
  const bell = new T.Group()
  bell.name = 'bell'
  mesh(bell, 'metal', metal)
  mesh(bell, 'reef', reef)
  bell.position.set(0, 0.12, -0.103)
  parent.add(bell)
}
const crabColors = [
  null,
  [0x193652, 0x24678a, 0xf58334, 0xffda71, 0x7feafa],
  [0x3d2525, 0x993e23, 0xe5642b, 0xffbf79, 0x8bffcb],
  [0x37142a, 0x872740, 0xcf654f, 0xfbe5bd, 0xff292d],
  [0x15101d, 0x341d30, 0x4c2d37, 0xfe6020, 0xff3709],
]
export function buildCrab(k: number) {
  const root = new T.Group(),
    body = new Surface(),
    face = new Surface()
  const [base, plate, rust, rim, hot] = crabColors[k]!
  const king = k === 4,
    bone = k === 3,
    bell = k === 2
  const rand = seeded(771 + k)
  const scale = king ? 1.14 : bone ? 0.84 : 1
  const rough: Finish = (p, c, a, j) => {
    const mottling = sin(p.x * 51 + p.z * 13) * cos(p.z * 55 + sin(67 * p.y))
    if (mottling > 0.74) c.lerp(new T.Color(rim), king ? 0.12 : 0.48)
    c.multiplyScalar(0.7 + 0.42 * rand() + 0.08 * cos(6 * a + j))
  }
  body.sweep(
    [
      [-0.139, 0, base],
      [-0.078, 0.28, base],
      [0.004, 0.413, plate],
      [0.038, 0.43, king ? hot : rust],
      [0.061, 0.421, base],
      [0.094, 0.395, plate],
      [0.159, 0.28, plate],
      [0.188, 0.11, base],
      [0.186, 0, plate],
    ].map(([y, r, c]) => [[0, y, -0.02], r * scale, c, king && c === hot ? 1.95 : 0.12, r * 0.77]),
    48,
    rough,
  )
  for (let i = 0; i < 49; i++) {
    const a = 2.4 * i,
      r = 0.05 + 0.94 * rand(),
      sz = 0.007 + rand() * 0.018
    body.oval(
      [cos(a) * 0.364 * r * scale, 0.177 - 0.069 * r * r, sin(a) * 0.24 * r - 0.027],
      [sz, sz * 0.67, sz],
      i % 4 ? rust : rim,
      0.16,
      6,
    )
  }
  if (bell) buildShell(root)
  for (const s of sides) {
    for (let j = 0; j < 8; j++) {
      const a = -0.91 + 0.25 * j,
        x = s * 0.388 * cos(a) * scale,
        z = 0.26 * sin(a)
      const h = bone ? 0.16 + 0.14 * rand() : king ? 0.15 + rand() * 0.12 : 0.03 + 0.05 * rand()
      thorn(
        body,
        [x * 0.85, 0.061, z],
        [x, 0.114, z],
        [x * (bone ? 1.37 : 1.21), 0.091 + h, z * 1.25 - 0.069],
        king ? 0.084 : 0.052,
        bone ? ivory : plate,
        rim,
      )
    }
    if (!bell) {
      for (let j = 0; j < 8; j++) {
        const z = 0.19 - 0.049 * j,
          x = s * (0.1 + 0.052 * sin(j * 0.65))
        const h = king ? 0.11 + (0.23 + 0.19 * rand()) * sin(j * 0.43) : bone ? 0.089 + 0.19 * rand() : 0.011
        thorn(
          body,
          [x, 0.14, z],
          [x * 1.17, 0.158 + h * 0.55, z - 0.04],
          [x * 1.34, 0.162 + h, z - 0.047 - h * 0.21],
          king ? 0.098 : 0.052,
          king ? base : bone ? ivory : rust,
          king ? rust : rim,
        )
        if (king) {
          body.oval([x * 0.67, 0.17, z], [0.019, 0.03, 0.032], hot, 2.33)
          if (j % 2 === 0) {
            tube(
              body,
              [
                [x, 0.187, z + 0.05],
                [x * 1.106, 0.191 + h * 0.26, z + 0.034],
                [x * 1.217, 0.187 + h * 0.53, z],
                [x * 1.29, 0.174 + h * 0.81, z - 0.069],
              ],
              [0.014, 0.011, 0.008, 0.001],
              [hot, hot, 0xf36221, rust],
              [2.16, 1.7, 1.3, 0.5],
              6,
            )
          }
        }
      }
    }
    const x = 0.202 * s
    tube(
      face,
      [
        [x, 0.037, 0.215],
        [x, 0.126, 0.281],
        [x, 0.13, 0.33],
      ],
      [0.061, 0.044, 0.035],
      [base, plate, base],
    )
    face.oval([x, 0.134, 0.336], [0.052, 0.043, 0.042], dark, 0.03, 13)
    face.oval([x, 0.138, 0.363], [0.043, k < 3 ? 0.026 : 0.018, 0.027], hot, k < 3 ? 0.68 : 3.32, 11)
    if (k < 3) face.oval([x, 0.139, 0.384], [0.016, 0.021, 0.014], dark, 0.02, 9)
    thorn(face, [x * 0.7, 0.145, 0.256], [x, 0.17, 0.33], [x * 1.51, 0.192, 0.32], 0.043, plate, rim)
    for (let j = 0; j < 4; j++) {
      const u = j * 0.032
      thorn(
        face,
        [s * (0.034 + u), 0.044, 0.278],
        [s * (0.021 + u), 0.001, 0.367],
        [s * (u - 0.002), -0.036, 0.334],
        0.022,
        base,
        k > 2 ? ivory : rim,
      )
    }
    tube(
      face,
      [
        [s * 0.06, 0.06, 0.23],
        [s * 0.078, 0.16, 0.39],
        [s * 0.135, 0.231, 0.515],
        [s * 0.22, 0.269, 0.661],
      ],
      [0.016, 0.012, 0.006, 0],
      [plate, rim, rim, ivory],
    )
    const arm = new T.Group()
    arm.name = 'arm' + s
    arm.position.set(s * 0.244, -0.049, 0.106)
    if (bone && s === -1) {
      greatClaw(arm)
      root.add(arm)
      continue
    }
    const palm = new Surface(),
      pincer = new Surface()
    const hand = k === 1 ? (s < 0 ? 1.37 : 0.72) : bell ? (s < 0 ? 1.08 : 0.78) : king ? 1.41 : 0.86
    const off = bone ? 0.2 : 0.065
    const p = (x: number, y: number, z: number): Point => [s * x, y, z]
    tube(
      palm,
      [p(0, 0, 0), p(0.164, 0.014, 0.069), p(0.27, 0.076, 0.152 + off), p(0.278, 0.122, 0.197 + off)],
      [0.073, 0.066, 0.082, 0.065],
      [base, plate, rust, base],
    )
    const claw = (x: number, y: number, z: number): Point =>
      p(0.275 + x * hand, 0.123 + y * hand, 0.202 + off + z * hand)
    const shell = k === 1 && s < 0 ? 0xef7f2e : plate
    palm.sweep(
      [
        [0, 0, 0, 0.08, base],
        [0.02, 0.002, 0.062, 0.124, shell],
        [0.028, 0.007, 0.128, 0.151, shell],
        [0.023, 0.024, 0.184, 0.138, k === 1 ? rust : shell],
        [-0.002, 0.022, 0.236, 0.087, rust],
        [-0.041, -0.04, 0.306, 0.054, rim],
        [-0.134, -0.047, 0.37, 0.033, king ? hot : base],
        [-0.168, -0.027, 0.357, 0, base],
      ].map(([x, y, z, r, c]) => [claw(x, y, z), r * hand * 0.84, c, c === hot ? 2 : 0.16, r * hand]),
      13,
      rough,
    )
    for (let j = 0; j < 4; j++) {
      const z = 0.061 + 0.047 * j
      thorn(
        palm,
        claw(0.039, 0.052, z),
        claw(0.09, 0.105, z),
        claw(0.133, 0.137 + (king ? 0.074 : 0.012), z - 0.021),
        0.033 * hand,
        king ? base : rust,
        rim,
      )
    }
    const pivot = claw(-0.014, 0.062, 0.154)
    const f = (x: number, y: number, z: number): Point => [s * x * hand, y * hand, z * hand]
    tube(
      pincer,
      [
        f(0, 0, 0),
        f(-0.029, 0.041, 0.051),
        f(-0.082, 0.066, 0.133),
        f(-0.154, 0.063, 0.18),
        f(-0.168, 0.027, 0.184),
      ],
      [0.063, 0.073, 0.049, 0.023, 0].map((v) => v * hand),
      [shell, rust, rim, king ? hot : base, base],
      [0.15, 0.19, 0.17, king ? 2 : 0.18, 0.1],
      10,
    )
    for (let j = 0; j < 4; j++) {
      const u = j / 4
      thorn(
        pincer,
        f(-0.033 - 0.112 * u, 0.059, 0.08 + 0.106 * u),
        f(-0.045 - 0.11 * u, 0.01, 0.08 + 0.105 * u),
        f(-0.049 - 0.11 * u, -0.016, 0.082 + 0.104 * u),
        0.021 * hand,
        ivory,
        ivory,
      )
    }
    mesh(arm, 'palm', palm)
    mesh(arm, 'finger' + s, pincer).position.set(...pivot)
    root.add(arm)
  }
  mesh(root, 'carapace', body)
  mesh(root, 'face', face)
  return root
}
function greatClaw(arm: T.Group) {
  const palm = new Surface(),
    pincer = new Surface()
  const garnet = 0x6f1d38,
    red = 0xc34439,
    ember = 0xe56038,
    joint = 0x451829,
    bone = 0xe5c08e,
    edge = 0xffedc9
  const seed = seeded(3751)
  const enamel: Finish = (_p, c, a, i) => {
    const band = 0.84 + 0.106 * sin(7 * a + 0.26 * i) + 0.14 * seed()
    c.multiplyScalar(band)
    if (cos(a * 9 + i * 1.11) > 0.88) c.lerp(new T.Color(bone), 0.145)
  }
  function clawShell(g: Surface, rings: number[][]) {
    g.sweep(
      rings.map(([x, y, z, r, h, c]) => [[-x, y, z], r, c, 0.14, h]),
      16,
      enamel,
    )
  }
  // Tendons, flared wrist, armored palm and the long fixed lower hook.
  clawShell(palm, [
    [0, 0, 0, 0.076, 0.073, garnet],
    [0.114, -0.022, 0.084, 0.103, 0.09, red],
    [0.225, 0.018, 0.171, 0.083, 0.081, bone],
    [0.289, 0.075, 0.224, 0.071, 0.068, joint],
    [0.307, 0.085, 0.27, 0.113, 0.117, red],
    [0.322, 0.084, 0.342, 0.155, 0.182, garnet],
    [0.329, 0.093, 0.432, 0.17, 0.211, red],
    [0.326, 0.096, 0.53, 0.148, 0.194, ember],
    [0.313, 0.079, 0.607, 0.127, 0.127, red],
    [0.297, 0.001, 0.661, 0.087, 0.092, garnet],
    [0.256, -0.026, 0.739, 0.069, 0.069, bone],
    [0.198, -0.041, 0.821, 0.054, 0.05, edge],
    [0.129, -0.032, 0.895, 0.034, 0.033, bone],
    [0.069, -0.009, 0.949, 0.017, 0.014, edge],
    [0.017, 0.046, 0.981, 0.0001, 0.0001, edge],
  ])
  for (let j = 0; j < 5; j++) {
    const u = j / 4,
      z = 0.286 + 0.055 * j,
      h = 0.162 + 0.118 * sin(PI * u * 0.87)
    thorn(
      palm,
      [-0.363, h - 0.059, z],
      [-0.412, h, z - 0.012],
      [-0.469, h + 0.108 + 0.074 * (1 - u), z - 0.086],
      0.052,
      bone,
      edge,
    )
    tube(
      palm,
      [
        [-0.419, 0.181, z],
        [-0.484, 0.111, z + 0.029],
        [-0.461, 0.038, z + 0.078],
      ],
      [0.018, 0.021, 0.001],
      [bone, bone, red],
      0.11,
      8,
    )
  }
  for (let j = 0; j < 5; j++) {
    const u = j / 4,
      x = -0.27 + 0.157 * u,
      z = 0.722 + 0.19 * u
    thorn(
      palm,
      [x, -0.018, z],
      [x + 0.008, 0.017, z],
      [x + 0.006, 0.058 + 0.037 * (1 - u), z - 0.016],
      0.025,
      bone,
      edge,
    )
  }
  palm.oval([-0.459, 0.132, 0.506], [0.031, 0.064, 0.062], joint, 0.14, 14)
  palm.oval([-0.481, 0.132, 0.506], [0.017, 0.041, 0.039], ember, 0.41, 13)
  // The opposed finger rotates around the wrist end of the joint.
  clawShell(pincer, [
    [0, 0, -0.026, 0.073, 0.071, joint],
    [0.002, 0.047, 0.028, 0.105, 0.097, garnet],
    [-0.019, 0.09, 0.091, 0.084, 0.08, red],
    [-0.059, 0.118, 0.175, 0.068, 0.066, bone],
    [-0.107, 0.131, 0.253, 0.052, 0.05, edge],
    [-0.166, 0.124, 0.337, 0.034, 0.038, bone],
    [-0.226, 0.096, 0.412, 0.022, 0.021, edge],
    [-0.273, 0.041, 0.458, 0.001, 0.001, edge],
  ])
  for (let j = 0; j < 6; j++) {
    const u = j / 5,
      x = 0.037 + 0.167 * u,
      z = 0.127 + 0.263 * u
    thorn(pincer, [x, 0.117, z], [x, 0.066, z], [x - 0.015, 0.004 + 0.049 * u, z - 0.021], 0.027, bone, edge)
  }
  mesh(arm, 'greatPalm', palm)
  mesh(arm, 'finger-1', pincer).position.set(-0.319, 0.15, 0.516)
}

export function crabMotion(model: T.Group, k: number) {
  const bell = model.getObjectByName('bell')
  const arms = sides.map((s) => ({
    s,
    arm: model.getObjectByName('arm' + s)!,
    finger: model.getObjectByName('finger' + s)!,
  }))
  return (a: number, cycle: number, lunge: number) => {
    if (bell) {
      bell.rotation.set(-0.34 + 0.039 * sin(cycle), 0.05, 0.24 + 0.047 * cos(cycle * 0.5))
    }
    for (const { s, arm, finger } of arms) {
      const strike = Math.pow(Math.max(0, cos(a * 3.8 + s * 1.7)), 6)
      arm.rotation.x = -0.07 - 0.113 * cos(a * 3.6 + s * 2) - 0.25 * lunge
      arm.rotation.y = s * (0.101 + 0.17 * sin(a * 2.33 + s) - 0.145 * lunge)
      arm.position.z = 0.103 + 0.077 * strike + 0.05 * lunge
      if (k === 3 && s === -1) {
        const snap = Math.max(0, cos(3.72 * a - 2.72)) ** 14
        arm.rotation.x = 0.042 - 0.036 * sin(2.37 * a) - 0.093 * lunge
        arm.rotation.y = -0.29 + 0.091 * sin(2.15 * a) + 0.139 * lunge
        arm.position.z = 0.095 + 0.091 * snap
        finger.rotation.x = -0.239 - 0.069 * sin(3.72 * a) + 0.57 * snap
      } else {
        finger.rotation.x = -0.28 + 0.138 * cos(3.8 * a + s) + 0.509 * strike
      }
    }
  }
}
