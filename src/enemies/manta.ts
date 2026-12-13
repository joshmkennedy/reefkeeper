import * as T from 'three'
import { Surface, wave, seeded, tau, type Point, type Ring } from '../marine.ts'
import { mesh, tube, thorn, list } from './geometry.ts'
const { cos, sin, PI, abs, pow } = Math
const sides = [-1, 1]
const dark = 0x0b0d1d,
  ivory = 0xf8ddb4
const mantas = [
  null,
  [0x0c142c, 0x18345a, 0x2a859a, 0x85dbec, 0xddfff7],
  [0x17182c, 0x244248, 0x278466, 0xabff38, 0xebfd68],
  [0x160f24, 0x48182e, 0x8c2834, 0xfc4029, 0xffb33d],
  [0x080917, 0x201934, 0x573987, 0xb676ff, 0x94f9fe],
]
export function buildRay(k: number) {
  const root = new T.Group()
  const body = new Surface(),
    thread = new Surface(),
    face = new Surface()
  const [ink, base, accent, light, eye] = mantas[k]!
  const moon = k === 1,
    veil = k === 4,
    bat = k === 3,
    spot = k === 2
  const span = [0, 1.26, 1.22, 1.38, 1.5][k]
  const rand = seeded(965 + k)
  const { smoothstep: smooth } = T.MathUtils
  function wing(u: number, v: number): Point {
    const notch = 0.092 * Math.exp(-(((u - 0.223) / 0.06) ** 2))
    const leading = 0.54 - 0.78 * u ** (bat ? 1.84 : moon ? 1.19 : 1.52) - notch - (moon ? 0.174 * u ** 5 : 0)
    const trailing = -0.24 - 0.36 * (1 - u) ** 3 - 0.076 * sin(PI * u) ** 2 - (moon ? 0.174 * u ** 5 : 0)
    const fold = bat
      ? 0.228 - 0.206 * abs(cos((u - 0.12) * PI * 5.5)) ** 0.48
      : veil
        ? 0.06 * (0.56 - 0.5 * cos(9 * u * PI)) ** 2
        : 0
    const depth = 0.05 + 0.112 * Math.exp(-18 * u * u)
    const lift = 0.025 * sin(PI * v) + 0.134 * u ** 3
    const z = trailing + (leading - trailing) * v - fold * (1 - v) ** 3 * sin(PI * u) ** 0.57
    const height =
      depth *
      pow(Math.max(0, 1 - u ** 1.66), 0.71) *
      (0.45 + v) *
      Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2))
    return [u * span, lift + height, z]
  }
  const darkC = new T.Color(ink),
    c1 = new T.Color(base),
    c2 = new T.Color(accent),
    c3 = new T.Color(light),
    c4 = new T.Color(eye)
  const stripe = list<Ring>(193, (t) => [
    [(2 * t - 1) * span, 0, 0],
    1,
    base,
    0.185 + pow(abs(2 * t - 1), 5) * 0.79,
  ])
  body.sweep(stripe, 76, (p, color, a, row) => {
    const u = abs((2 * row) / 192 - 1),
      v = (sin(a) + 1) * 0.5
    const [, y, z] = wing(u, v)
    p.y = cos(a) > 0 ? y : 2 * (0.025 * sin(PI * v) + 0.134 * u ** 3) - y
    p.z = z
    const r = Math.hypot((u - 0.506) * 1.23, (v - 0.594) * 0.51)
    const rim = pow(abs(v * 2 - 1), 13)
    const lines = sin((u + 0.13 * v) * 35 + sin(v * 5) + sin(u * 12))
    const border = Math.exp(-(((v - 0.69 + 0.12 * sin(u * 8)) / 0.073) ** 2))
    color.lerp(darkC, 0.44 + 0.27 * sin(7 * u) * cos(v * 8)).lerp(c2, border * 0.67)
    if (cos(a) < 0) {
      color.lerp(c1, 0.56)
    } else if (spot) {
      if (r < 0.171)
        color
          .copy(darkC)
          .lerp(c3, 0.97 * smooth(r, 0.112, 0.158))
          .lerp(c4, 1 - smooth(r, 0.059, 0.082))
      if (r < 0.044) color.copy(darkC)
      if (r > 0.186 && lines > 0.69) color.lerp(c2, 0.68)
    } else if (veil) {
      const vein = 0.5 + 0.5 * cos(44 * u + 2.4 * sin(5 * v + 4 * u))
      const edge = pow(1 - v, 1.9)
      color.lerp(c2, 0.49 * vein * edge + 0.26 * border).lerp(c3, 0.62 * pow(vein, 4) * edge)
    } else if (bat) {
      const striation = abs(cos(5.5 * (u - 0.12) * PI + 0.32 * v))
      color
        .lerp(c2, 0.62 * smooth(striation, 0.89, 0.995))
        .lerp(c3, 0.69 * (1 - smooth(striation, 0.014, 0.19)) * (1 - v) * smooth(u, 0.12, 0.19))
    } else {
      const crest = 0.82 - 0.38 * sin(PI * (u + 0.068)) + 0.026 * sin(14 * u)
      const taper = smooth(u, 0.04, 0.26) * (1 - smooth(u, 0.6, 0.925))
      const line = v - crest
      const moonlight = taper * (1 - smooth(abs(line), 0.026 * taper, 0.132 * taper + 0.014))
      color.lerp(c2, 0.37 * (1 - v) + 0.42 * moonlight).lerp(c4, 0.88 * moonlight)
      color.lerp(
        c3,
        0.62 *
          taper *
          pow(Math.max(0, cos(30 * (line + 0.15))), 18) *
          (1 - smooth(abs(line + 0.15), 0.12, 0.165)),
      )
    }
    color.lerp(c3, rim * (0.2 + 0.8 * u)).multiplyScalar(0.87 + 0.24 * rand())
  })
  for (const s of sides) {
    const pos = (u: number, v: number, h = 0): Point => {
      const [x, y, z] = wing(u, v)
      return [s * x, y + h, z]
    }
    for (let j = 0; j < (moon ? 0 : 24); j++) {
      const u = 0.164 + j * 0.032,
        v = 0.81 + 0.04 * cos(16 * u)
      const r = 0.007 + 0.012 * rand()
      body.oval(pos(u, v, 0.005), [r * 1.33, r * 0.59, r], j % 5 ? light : eye, j % 5 ? 0.64 : 1.79, 6)
    }
    if (spot) {
      for (let j = 0; j < 38; j++) {
        const a = (j * tau) / 38
        body.oval(
          pos(0.506 + 0.116 * cos(a), 0.594 + 0.285 * sin(a), 0.004),
          [0.009, 0.007, 0.009],
          eye,
          1.75,
          6,
        )
      }
    }
    if (moon) {
      for (let j = 0; j < 48; j++) {
        const u = 0.12 + 0.71 * rand(),
          v = 0.67 + 0.21 * rand()
        const r = 0.004 + 0.009 * rand() ** 3
        body.oval(pos(u, v, 0.001), [r, r * 0.64, r], j % 4 ? light : eye, 0.64, 6)
      }
    }
    if (bat) {
      for (let j = 0; j < 4; j++) {
        const u = 0.21 + j * 0.182
        const [x, y, z] = pos(u, 0.008)
        const len = 0.198 * (0.82 + 0.24 * sin(j * 2.4))
        const tail = list<Point>(17, (t) => [
          x + s * (0.149 * t + 0.066 * sin(6 * t) * t),
          y + 0.067 * sin(5 * t),
          z - len * t,
        ])
        tube(
          body,
          tail,
          tail.map((_, i) => (0.041 + 0.02 * cos((7 * i) / 16)) * (1 - i / 16)),
          tail.map((_, i) => (i < 4 ? base : i > 12 ? eye : light)),
          tail.map((_, i) => 0.12 + (0.61 * i) / 16),
          7,
          0.44,
        )
        tube(
          body,
          list(17, (v) => pos(u, v, 0.003)),
          list(17, (v) => 0.022 * (1 - v) ** 0.61),
          base,
          0.18,
          6,
          0.69,
        )
      }
    }
    tube(
      face,
      [
        [s * 0.17, 0.054, 0.322],
        [s * 0.232, 0.066, 0.39],
        [s * 0.251, 0.049, 0.465],
      ],
      [0.081, 0.086, 0.044],
      [ink, base, ink],
      0.11,
      10,
    )
    const count = veil ? 4 : bat ? 2 : 1
    for (let i = 0; i < count; i++) {
      const x = s * (0.244 - 0.041 * i),
        y = 0.09 + 0.014 * i,
        z = 0.436 - 0.039 * i
      face.oval([x, y, z], [0.043, 0.039, 0.051], dark, 0.11, 10)
      face.oval([x + s * 0.009, y + 0.017, z + 0.019], [0.029, 0.019, 0.031], eye, k > 1 ? 2.83 : 0.79, 11)
      if (moon) face.oval([x + s * 0.019, y + 0.027, z + 0.032], [0.018, 0.013, 0.022], ink, 0.12, 10)
    }
    const horn = list<Point>(25, (t) => [
      s * (0.183 + (0.069 + 0.033 * k) * sin(3.16 * t) + t * (bat ? 0.172 : 0.01)),
      0.031 - 0.048 * sin(5 * t) + (0.027 * k + 0.02) * t + (bat || veil ? 0.135 : 0) * t * t,
      0.401 + (0.27 + 0.043 * k) * t,
    ])
    tube(
      face,
      horn,
      list(25, (t) => 0.087 * (1 - t ** 1.74)),
      list(25, (t) => (t < 0.3 ? base : t < 0.75 ? accent : eye)),
      list(25, (t) => 0.14 + t ** 3 * 1.12),
      11,
      0.73,
    )
    if (k > 1) {
      for (let j = 0; j < 5; j++) {
        const p = horn[5 + 3 * j]
        thorn(
          face,
          p,
          [p[0] + s * 0.069, p[1] + 0.035, p[2]],
          [p[0] + s * 0.084, p[1] + 0.072, p[2] - 0.085],
          0.026,
          accent,
          eye,
        )
      }
    }
  }
  face.oval([0, 0.003, 0.532], [0.181, 0.051, 0.038], dark, 0.08, 16)
  face.oval([0, -0.033, 0.524], [0.156, 0.024, 0.044], base, 0.12, 20)
  if (k > 1) {
    for (let j = 0; j < 12; j++) {
      const x = (j - 5.5) * 0.024,
        z = 0.565 - 0.014 * (x / 0.136) ** 2
      thorn(
        face,
        [x, 0.046, z],
        [x, 0.022, z + 0.003],
        [x, 0.005 - 0.028 * rand(), z + 0.001],
        0.012,
        ivory,
        ivory,
      )
    }
  }
  for (let j = 0; j < (moon || veil ? 0 : 8); j++) {
    const z = 0.208 - j * 0.106,
      h = (0.12 + 0.04 * k) * sin((j + 0.2) * 0.39)
    thorn(body, [0, 0.074, z], [0, h, z - 0.042], [0, h + 0.041, z - 0.146], 0.048, base, light)
  }
  if (veil) veilTrain(root, wing)
  const num = [0, 1, 1, 3, 0][k]
  for (let j = 0; j < num; j++) {
    const s = (j - (num - 1) / 2) * 0.62
    const len = (1 - 0.25 * abs(s)) * (moon ? 1.47 : 1.06)
    const tail = list<Point>(36, (t) => [
      s * (0.057 + 0.42 * t + 0.06 * sin(6 * t)),
      0.052 - 0.081 * t + 0.076 * sin(5 * t + s) * t,
      -0.389 - len * t,
    ])
    tube(
      thread,
      tail,
      list(36, (t) => 0.038 * (1 - t) ** 4 + 0.013 * (1 - t ** 5)),
      list(36, (t) => (t < 0.35 ? ink : t < 0.69 ? accent : light)),
      list(36, (t) => 0.24 + 0.87 * t * t),
      9,
    )
    if (k >= 2) {
      const p = tail.at(-3)!
      thorn(
        thread,
        p,
        [p[0], p[1] + 0.025, p[2] - 0.088],
        [p[0], p[1] + 0.106, p[2] - 0.211],
        0.037,
        accent,
        eye,
      )
    }
  }
  mesh(root, 'mask', face)
  mesh(root, 'wings', body, (x, _y, z, p) => {
    const u = abs(x) / span,
      a = p - 2.15 * u + 1.49 * z
    return [
      -0.066 * Math.sign(x) * u ** 2 * cos(a),
      0.406 * u ** 1.88 * sin(a) + 0.156 * Math.max(0, -z - 0.51) * cos(p + 4 * z),
      0.076 * u ** 2 * cos(a),
    ]
  })
  if (!veil) {
    mesh(root, 'tail', thread, (x, _y, z, p) => {
      const t = Math.max(0, -z - 0.421)
      return [
        0.149 * t * sin(p + 4 * z + x),
        0.091 * t * cos(p + 4.4 * z + 2 * x),
        0.026 * t * sin(p + 3 * z + x),
      ]
    })
  }
  return root
}

// Each point carries the movement of the wing where the tentacle attaches.
// A delayed stroke and a slower crosscurrent pass down its length.
function veilTrain(root: T.Group, wing: (u: number, v: number) => Point) {
  const random = seeded(2971)
  const stream = new Surface()
  const frames: { s: number; u: number; d: number; t: number; bz: number; phase: number; twist: number }[] =
    []
  for (const s of sides) {
    for (let i = 0; i < 24; i++) {
      const u = (i + 0.54 + 0.26 * (random() - 0.5)) / 24.6
      const [bx, by, bz] = wing(u, 0.015)
      const long = [1, 4, 5, 11, 16, 21].includes(i + (s === 1 && i > 8 ? 1 : 0))
      const clump = 0.5 + 0.5 * sin(i * 1.77 + 0.86 * s)
      const length =
        (long ? 1.98 + 0.79 * random() : 0.34 + 0.68 * clump + 0.73 * random()) * (1 - 0.37 * u ** 2)
      const phase = 0.86 * sin(9 * u) + 0.53 * random() + 0.32 * s
      const twist = tau * random()
      const width = long ? 0.027 + random() * 0.008 : 0.009 + random() * 0.009
      const rings: Ring[] = []
      const count = long ? 47 : 33
      const segments = long ? 8 : 6
      const tone = long ? 0xbd91ff : i % 3 ? 0x9061e7 : 0x65bfff
      for (let n = 0; n <= count; n++) {
        const t = n / count
        const d = length * t
        const flare = 0.093 * t + 0.119 * t * t
        const drift = 0.066 * sin(5.52 * d + phase) + 0.026 * sin(8 * d + twist)
        const curl = long ? 0.021 * sin(17 * d + twist) : 0
        const x = s * (bx + flare * (u - 0.28) + t * drift) + curl * t
        const y = by - 0.131 * d + 0.089 * sin(d * 4.7 + twist) * t
        const z = bz - d + 0.028 * sin(t * 8 + phase) * t
        const bead = long ? 0.01 * pow(sin(t * 20 + twist), 4) : 0.003
        const r = (width * (1 - 0.52 * t) + bead + width * 0.56 * (1 - t) ** 8) * (1 - t ** 7)
        const color = t < 0.076 ? 0x523877 : t < 0.2 ? 0x8963bd : t > 0.923 ? 0xc2faff : tone
        const light =
          0.25 +
          (0.67 + (long ? 0.46 : 0.06)) * t +
          0.91 * pow(Math.max(0, cos(11 * d + twist)), 7) * t +
          1.59 * T.MathUtils.smoothstep(t, 0.81, 0.974)
        rings.push([[x, y, z], r, color, light, r * (long ? 0.69 : 1)])
        const info = { s, u, d, t, bz, phase, twist }
        for (let j = 0; j < segments; j++) frames.push(info)
      }
      stream.sweep(rings, segments)
    }
  }
  const veil = mesh(root, 'train', stream)
  const geo = veil.geometry
  const base = geo.attributes.position
  geo.morphTargetsRelative = true
  geo.morphAttributes.position = [0, 1, 2, 3].map((k) => {
    const delta = new T.BufferAttribute(new Float32Array(base.count * 3), 3)
    const p = (k % 2) * PI * 0.5
    for (let n = 0; n < base.count; n++) {
      const { s, u, d, t, bz, phase, twist } = frames[n]
      const wingPhase = p - 2.15 * u + 1.49 * bz
      const falloff = Math.exp(-1.3 * d)
      const a = wingPhase - 2.63 * d
      const b = p + phase - d * (4.68 + 0.38 * cos(twist)) + 0.28 * sin(1.7 * d + twist)
      const weight = 1 - Math.exp(-1.51 * d)
      if (k < 2) {
        delta.setXYZ(
          n,
          -0.066 * s * u * u * cos(a) * falloff + 0.044 * sin(b) * weight,
          0.406 * u ** 1.88 * sin(a) * (0.63 + 0.37 * falloff) + 0.154 * weight * sin(b + 0.26 * twist),
          0.076 * u * u * cos(a) * falloff + 0.033 * weight * sin(b + 0.55),
        )
      } else {
        delta.setXYZ(
          n,
          weight * (0.129 * sin(b) + 0.052 * t * cos(p - 7.1 * d + twist)),
          weight * 0.107 * cos(p - 3.82 * d + phase + twist * 0.26),
          0.035 * weight * sin(b),
        )
      }
    }
    return delta
  })
  veil.updateMorphTargets()
}

export function rayMotion(model: T.Group, k: number) {
  const wings = model.getObjectByName('wings')!
  const train = model.getObjectByName('train') as T.Mesh | undefined
  const tail = model.getObjectByName('tail')
  return (a: number, lunge: number) => {
    const phase = a * (3.21 - 0.17 * k)
    wave(wings, phase)
    if (train) {
      wave(train, phase)
      const drift = a * 1.58
      train.morphTargetInfluences![2] = cos(drift)
      train.morphTargetInfluences![3] = sin(drift)
    } else {
      wave(tail!, phase)
    }
    model.rotation.set(
      0.067 * cos(phase) - 0.189 * lunge,
      0.056 * sin(phase * 0.5),
      0.087 * sin(phase * 0.68),
    )
  }
}
