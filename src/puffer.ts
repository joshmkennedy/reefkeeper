import * as T from 'three'
import { Surface, scales, tau, seeded, scaledFish, type Living, type Point, type Ring } from './marine.ts'
import { list, tube, thorn } from './enemies/geometry.ts'
import type { Stage } from './enemies/progression.ts'

import { inflateTime, surgeDuration, type Enemy, type Variant } from './game.ts'

const { sin, cos, PI, abs, max, sqrt } = Math
const { smoothstep: smooth, lerp } = T.MathUtils
const inks = [
  // Back, side, belly, mask, fins, margin, light, iris
  [0x945522, 0xffaf37, 0xffebbb, 0x42202a, 0xe9882e, 0xffcc56, 0xffc041, 0x57e4ec],
  [0x0b443e, 0x2d9d70, 0xc2e7a6, 0x092232, 0x368461, 0xbfdb42, 0xcbe841, 0xffb730],
  [0x2f1224, 0xaa3225, 0xc0724f, 0x211322, 0x781927, 0xff7325, 0xff5612, 0xffbb32],
  [0x143061, 0x517aae, 0xc0e5ef, 0x0b1438, 0x285080, 0x89f7ff, 0x3cd5ff, 0x8efffa],
  [0x100c1e, 0x501f45, 0x713043, 0x100918, 0x411236, 0xa4ed28, 0x95fa21, 0xff572d],
]
const dark = 0x090a16,
  bone = 0xffe0a5
const sides = [-1, 1]
const point = (v: T.Vector3) => v.toArray() as Point
const v = (...p: Point) => new T.Vector3(...p)
const baseWidth = [0.293, 0.297, 0.33, 0.286, 0.37]
const baseHeight = [0.291, 0.328, 0.34, 0.306, 0.38]
const length = [0.5, 0.52, 0.535, 0.577, 0.582]

// Inflation rounds out the narrow tail stock and drops the belly further than
// the back rises. The forehead and beak stay nearly fixed through the gulp.
function section(k: Stage, u: number, puff: number) {
  const s = sqrt(max(0, 1 - u * u))
  const taper = 1 + 0.215 * u - 0.186 * smooth(-u, 0.26, 0.98)
  const width = lerp(baseWidth[k] * taper, length[k] * 0.978 * (1 + 0.056 * u), puff)
  const height = lerp(baseHeight[k] * taper, length[k] * (1 + 0.044 * u), puff)
  return {
    w: s * width,
    h: s * height,
    y: 0.023 * (1 - u * u) - puff * 0.121 * s * s + 0.033 * u,
    z: length[k] * u - puff * 0.035 * (1 - u),
  }
}
function skinPoint(k: Stage, u: number, a: number, puff: number) {
  const { w, h, y, z } = section(k, u, puff)
  return v(w * cos(a), y + h * sin(a), z)
}

function body(k: Stage, puff: number) {
  const [back, flank, belly, mask, fin, edge, light, iris] = inks[k]
  const random = seeded(17824 + k)
  const m = new Surface()
  const rows = 76
  const colorBack = new T.Color(back),
    colorBelly = new T.Color(belly),
    ink = new T.Color(mask),
    border = new T.Color(edge),
    flare = new T.Color(light)
  const cream = new T.Color(0xffedbd)
  const adult = new T.Color()
  const profile = list(rows + 1, (_, j) => {
    const r = section(k, -cos((j * PI) / rows), puff)
    return [[0, r.y, r.z], r.w, flank, 0.13, r.h] satisfies Ring
  })
  m.sweep(
    profile,
    116,
    (p, c, a, j) => {
      const row = profile[j]
      const h = sin(a)
      p.set(row[1] * cos(a), row[0][1] + row[4] * h, row[0][2])

      // Inflation only uses positions and normals. Consume the same noise
      // sample for both poses so their spines still line up vertex-for-vertex.
      const speckle = random()
      if (puff !== 0) {
        return
      }
      const u = -cos((j * PI) / rows)
      const x = abs(cos(a))
      c.lerp(colorBack, 0.86 * smooth(h, -0.12, 1)).lerp(colorBelly, 1 - smooth(h, -0.66, -0.12))
      const band = 6 * u + 0.17 * sin(a * 4)
      const stripe = cos(3 * band + 0.77 * sin(5 * h) + h)
      const dots = (a * 13) / tau + 0.5 * (Math.round(band) % 2) + 0.13 * sin(4 * a + band)
      const spot = Math.hypot((dots - Math.round(dots)) * 2.3, (band - Math.round(band)) * 1.88)
      if (k === 0) {
        c.lerp(ink, 0.59 * smooth(stripe, 0.02, 0.65) * smooth(h, 0.22, 0.65))
        c.lerp(ink, (1 - smooth(spot, 0.28, 0.46)) * smooth(h, -0.54, -0.14) * smooth(-u, -0.71, -0.56))
        c.lerp(border, 0.66 * (1 - smooth(spot, 0.04, 0.21)))
      } else if (k === 1) {
        const bars = cos(u * 14 + h * 2 + 0.9 * cos(a * 4) + 0.22 * cos(16 * h + 5 * u))
        c.lerp(ink, smooth(bars, -0.26, 0.21) * smooth(h, -0.64, -0.23))
        c.lerp(border, 0.85 * smooth(-bars, 0.47, 0.92) * smooth(h, -0.23, 0.41))
        if (spot < 0.28 && h > -0.3 && u < 0.43) {
          c.lerp(flare, 0.81)
        }
      } else if (k === 2) {
        const seam = abs(sin(8 * u + sin(6 * a) + 0.19 * cos(13 * a + 10 * u)))
        c.lerp(ink, 0.85 * smooth(seam, 0.08, 0.31) * smooth(h, -0.82, -0.11))
        c.lerp(flare, 0.76 * (1 - smooth(seam, 0, 0.19)) * smooth(-u, -0.7, -0.52))
      } else if (k === 3) {
        const chevrons = sin(16 * u - 3.2 * abs(h) + 0.35 * sin(10 * h))
        c.lerp(ink, 0.92 * smooth(chevrons, 0.145, 0.64) * smooth(h, -0.41, 0.06))
        c.lerp(border, 0.93 * smooth(-chevrons, 0.71, 0.97))
        c.lerp(colorBelly, 0.48 * smooth(h, 0.39, 0.76))
      } else {
        c.lerp(ink, smooth(stripe, -0.9, 0.4) * 0.78)
        c.lerp(flare, smooth(h, -0.66, -0.35) * (1 - smooth(spot, 0.16, 0.35)) * 0.76)
        c.lerp(colorBack, 0.62 * smooth(h, 0.36, 0.87))
      }
      // Dark eye saddle, nostrils and broad beak are readable from above.
      const saddle = abs(u - 0.68 + 0.245 * (h - 0.42))
      c.lerp(ink, smooth(x, 0.25, 0.86) * (1 - smooth(saddle, 0.105, 0.213)) * smooth(h, -0.29, 0.02))
      if (h < -0.32) {
        const fleck = 0.5 + 0.5 * cos(15 * a + 3 * sin(8 * u)) * sin(23 * u + 0.43 * cos(a * 17))
        c.lerp(ink, 0.265 * smooth(fleck, 0.65, 0.95))
        c.lerp(border, 0.18 * (1 - smooth(fleck, 0, 0.24)))
      }
      c.multiplyScalar(0.79 + 0.38 * speckle + 0.067 * sin(23 * a))
      // Paint the mature shoulder band in body coordinates so it follows the swell.
      if (h > -0.32) {
        const d = abs(u - 0.25 + 0.33 * x * x)
        adult.copy(c).lerp(ink, 1 - smooth(d, 0.17, 0.23))
        m.mark(adult.lerp(cream, 1 - smooth(d, 0.085, 0.14)))
      }
    },
    true,
  )
  const nRows = [7, 7, 9, 6, 6][k]
  const columns = [12, 12, 16, 10, 10][k]
  for (let row = 0; row < nRows; row++) {
    for (let j = 0; j < columns; j++) {
      const u = -0.813 + (1.45 * row) / (nRows - 1) + (random() - 0.5) * 0.054
      const a = (tau * (j + (row % 2) * 0.5 + 0.16 * (random() - 0.5))) / columns
      const h = sin(a)
      const nearEye = u > 0.41 && h > -0.34 && h < 0.84
      const nearFin = abs(u - 0.04) < 0.18 && abs(h + 0.02) < 0.32
      if (nearEye || nearFin || (u < -0.5 && abs(cos(a)) < 0.18)) {
        continue
      }
      const p = skinPoint(k, u, a, puff)
      const normal = v(cos(a), sin(a), (u * 0.91) / max(0.44, sqrt(1 - u * u))).normalize()
      const tailward = v(0, 0, -1).addScaledVector(normal, normal.z).normalize()
      const huge = k === 3 && h > -0.34 && (j + row) % 2 === 0
      const prominent = k === 4 && (j + row) % 2 === 0
      const len =
        (huge ? 0.424 : prominent ? 0.296 : [0.092, 0.142, 0.194, 0.205, 0.15][k]) *
        (0.79 + 0.37 * random()) *
        (h < -0.5 ? 0.67 : 1)
      const gauge =
        (huge ? 0.054 : prominent ? 0.061 : [0.018, 0.024, 0.036, 0.029, 0.041][k]) * (0.83 + 0.29 * random())
      const lean = lerp([0.17, 0.245, 0.354, 0.212, 0.452][k], 1.43, puff)
      const at = (d: number, arc = 0) =>
        point(
          p
            .clone()
            .addScaledVector(normal, len * d * sin(lean) + arc)
            .addScaledVector(tailward, len * d * cos(lean)),
        )
      const mount = point(p.clone().addScaledVector(normal, -0.018))
      const tip = at(1, k === 3 ? 0.044 : 0.009)
      if (huge) {
        tip[2] -= 0.102 + 0.066 * puff
      }
      const core = k === 0 ? bone : k === 1 ? edge : k === 3 ? 0xceedff : k === 4 ? 0xaa4c68 : 0xa32b21
      if (prominent) {
        m.sweep(
          [
            [mount, gauge * 1.34, mask],
            [at(0.16), gauge, fin],
            [at(0.56), gauge * 0.51, mask],
            [at(0.74), gauge * 0.47, edge, 0.41],
            [at(0.89), gauge * 0.9, mask, 0.23],
            [tip, gauge * 0.91, fin],
            [at(1.124), gauge * 0.47, mask],
            [at(1.29), 0, edge, 0.68],
          ],
          8,
        )
        m.oval(tip, [gauge * 0.84, gauge * 0.84, gauge * 0.84], light, 1.21, 7)
      } else {
        const glow = k < 2 ? 0.23 : k === 3 ? 0.88 : 1.56
        const bend = huge ? 0.061 : 0
        m.sweep(
          [
            [mount, gauge * 1.19, mask],
            [at(0.073, 0.006), gauge, back],
            [at(0.211, bend * 0.7), gauge * 0.812, core, 0.21],
            [at(0.57, bend), gauge * 0.501, k === 2 ? 0xf63d0e : core, 0.46],
            [at(0.81, bend * 0.8), gauge * 0.33, k === 0 ? bone : light, glow],
            [tip, 0.0002, k === 0 ? bone : edge, glow],
          ],
          huge ? 4 : 6,
        )
      }
    }
  }
  // Lateral line pores and a pair of short nasal papillae.
  for (const s of sides) {
    for (let i = 0; i < 11; i++) {
      const u = -0.8 + i * 0.114
      const p = skinPoint(k, u, s === 1 ? -0.264 : PI + 0.264, puff)
      m.oval(point(p), [0.011, 0.012, 0.013], k === 0 ? mask : edge, k === 0 ? 0.13 : 0.78, 6)
    }
    const nose = skinPoint(k, 0.93, s === 1 ? 0.504 : PI - 0.504, puff)
    tube(
      m,
      [
        point(nose),
        point(nose.clone().add(v(0.011 * s, 0.027, 0.023))),
        point(nose.clone().add(v(0.014 * s, 0.034, 0.032))),
      ],
      [0.016, 0.023, 0.009],
      [back, flank, mask],
      0.12,
      7,
    )
  }
  if (k === 3 || k === 4) {
    for (const s of sides) {
      const front = s === 1 ? 0.38 : PI - 0.38
      if (k === 3) {
        const a = skinPoint(k, 0.61, front + s * 0.42, puff)
        const b = a.clone().add(v(0.127 * s, 0.087, 0.013))
        const c = b.clone().add(v(0.114 * s, 0.103, -0.181))
        const d = c.clone().add(v(0.038 * s, 0.066, -0.155))
        tube(
          m,
          [point(a), point(b), point(c), point(d)],
          [0.063, 0.069, 0.028, 0],
          [back, 0xd6f9ff, edge, 0xffffff],
          0.5,
          5,
          0.61,
        )
      } else {
        for (let i = 0; i < 3; i++) {
          const a = skinPoint(k, 0.396 - 0.086 * i, front + s * (0.23 + 0.18 * i), puff)
          const r = 0.039 - i * 0.006
          m.oval(point(a), [r, r, r], mask, 0.12, 11)
          m.oval(point(a.add(v(0.018 * s, 0.015, 0.008))), [r * 0.731, r * 0.731, r * 0.731], iris, 1.69, 10)
        }
      }
    }
  }
  return m.mesh(scales)
}

// Both endpoints share a topology. Spines rotate away from the skin, and
// their normals move with them, so they catch the light during the swell.
function inflate(k: Stage) {
  const rest = body(k, 0),
    full = body(k, 1)
  for (const key of ['position', 'normal'] as const) {
    const attr = full.geometry.getAttribute(key)
    rest.geometry.morphAttributes[key] = [attr as T.BufferAttribute]
  }
  rest.updateMorphTargets()
  rest.name = 'body'
  full.geometry.dispose()
  return rest
}

function eye(k: Stage) {
  const m = new Surface(),
    [back, side, , mask, , edge, , iris] = inks[k]
  const r = k === 0 ? 0.087 : 0.096
  m.oval([0, 0, 0], [r * 1.28, r * 1.19, 0.073], mask, 0.09, 22)
  m.oval([0, 0, 0.029], [r, r, 0.066], dark, 0.09, 26)
  m.oval([0, 0, 0.062], [r * 0.866, r * 0.808, 0.04], iris, k < 2 ? 0.57 : 1.8, 34, (_p, c, a) => {
    c.multiplyScalar(0.78 + 0.22 * cos(19 * a))
  })
  m.oval([0, 0, 0.088], [r * (k < 2 ? 0.582 : 0.191), r * (k < 2 ? 0.597 : 0.694), 0.024], dark, 0.02, 24)
  m.oval([-0.022, 0.028, 0.111], [0.014, 0.012, 0.007], 0xe5fafe, 1.78, 9)
  m.oval([0.029, 0.012, 0.104], [0.005, 0.006, 0.004], 0xf5ffff, 1.4, 8)
  const brow = list(
    24,
    (t) =>
      [
        (t - 0.5) * r * 2.88,
        r * ((k < 2 ? 0.398 : 0.07) + 0.73 * sin(PI * t)),
        0.053 + 0.013 * sin(t * PI),
      ] as Point,
  )
  tube(
    m,
    brow,
    list(24, (t) => 0.002 + (0.02 + 0.009 * k) * sin(PI * t) ** 0.73),
    k === 0 ? side : back,
    0.19,
    9,
  )
  if (k > 1) {
    tube(
      m,
      brow.map(([x, y, z]) => [x, y + 0.011, z + 0.028]),
      list(24, (t) => 0.009 * sin(PI * t)),
      edge,
      0.91,
      6,
    )
  }
  const mesh = m.mesh(scales)
  if (k === 3) {
    mesh.scale.set(1.24, 0.675, 1)
  }
  return mesh
}

function face(k: Stage) {
  const [, flank, belly, mask] = inks[k]
  const skull = new Surface(),
    jaw = new Surface()
  const w = k === 4 ? 0.188 : 0.104 + 0.009 * k
  const f = k > 1
  skull.oval([0, 0, 0], [w, 0.063, 0.045], mask, 0.08, 18)
  if (k === 4) {
    skull.oval([0, -0.023, -0.011], [0.174, 0.121, 0.082], 0x290b24, 0.18, 22)
    skull.oval([0, -0.021, 0.018], [0.142, 0.079, 0.061], 0x100617, 0.1, 23)
    for (const s of sides) {
      const cheek: Point[] = [
        [s * 0.129, 0.045, 0.012],
        [s * 0.179, 0.061, -0.047],
        [s * 0.241, 0.015, -0.133],
        [s * 0.238, -0.089, -0.191],
      ]
      tube(skull, cheek, [0.045, 0.049, 0.033, 0], [0xa0434a, 0x681432, 0x370923, 0x381829], 0.27, 8)
      thorn(
        jaw,
        [s * 0.145, -0.091, 0.008],
        [s * 0.197, -0.029, 0.076],
        [s * 0.171, 0.112, 0.097],
        0.047,
        0xba6560,
        0xffefcd,
        0.26,
      )
      for (let i = 0; i < 4; i++) {
        const x = (0.019 + 0.035 * i) * s
        const y = 0.055 - 0.023 * (i / 3) ** 2
        thorn(
          skull,
          [x, y, 0.055],
          [x, y - 0.029, 0.082],
          [x * 0.89, y - 0.064 - 0.042 * (i % 2), 0.092],
          0.026,
          0xe9bb8b,
          0xffebcd,
          0.35,
        )
        thorn(jaw, [x, -0.069, 0.045], [x, -0.042, 0.071], [x * 0.96, -0.011, 0.079], 0.019, 0xcc686c, bone)
      }
      jaw.oval([s * 0.102, -0.09, 0.013], [0.084, 0.041, 0.058], 0x651943, 0.22, 11)
    }
    return [skull.mesh(scales), jaw.mesh(scales)]
  }
  const lip = (lower: boolean) =>
    list(
      18,
      (t) =>
        [
          (t * 2 - 1) * w,
          (lower ? -0.038 : 0.034) * sin(t * PI) - 0.007,
          0.024 + 0.029 * sin(PI * t),
        ] as Point,
    )
  tube(skull, lip(false), 0.023, k === 0 ? 0xee9254 : flank, 0.18, 10)
  tube(jaw, lip(true), 0.023, k === 0 ? 0xe5a55c : belly, 0.16, 9)
  if (f) {
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        const x = s * (i + 0.5) * w * 0.246
        const len = i === 0 ? 0.057 : i === 1 ? 0.038 : 0.029
        thorn(
          skull,
          [x, 0.036, 0.04],
          [x, 0.011, 0.064],
          [x * 0.88, -len + 0.031, 0.072],
          0.021,
          bone,
          0xfffbe0,
        )
      }
      const x = w * 0.873 * s
      thorn(
        jaw,
        [x, -0.032, 0.019],
        [x * 1.2, 0.012, 0.052],
        [x * 1.11, 0.046 + 0.024 * (k - 2), 0.075],
        0.024,
        0xc17950,
        bone,
      )
    }
  }
  return [skull.mesh(scales), jaw.mesh(scales)]
}

// Fan rays and the film between them bend away from the leading edge.
function fin(k: Stage, tail: boolean) {
  const m = new Surface(),
    [, side, , , base, rim] = inks[k]
  const l = (tail ? 0.369 : 0.232) * (k === 1 ? 1.17 : 1)
  const n = tail ? 13 : 9
  const span = (tail ? 0.211 : 0.134) * (k === 1 ? 1.17 : 1)
  const ray = (f: number, t: number): Point => {
    const scallop = (k === 1 ? 0.19 : k === 3 ? 0.12 : 0.058) * cos(f * PI * (n - 1))
    return [
      0.039 * t * t * (1 - f * f),
      span * f * t,
      -l * t * (0.97 - 0.18 * f * f + scallop * t * t + (k === 3 ? 0.5 * f * f : 0)),
    ]
  }
  for (let i = 0; i < n; i++) {
    const f = (2 * i) / (n - 1) - 1
    tube(
      m,
      list(9, (t) => ray(f, t)),
      list(9, (t) => 0.008 * (1 - 0.74 * t)),
      [side, base, base, base, base, base, rim, rim, rim],
      0.33,
      5,
    )
  }
  m.sweep(
    list(18, (t, j) => [[0, 0, -t * l], 0.01, j === 17 ? rim : j > 11 ? base : side, j > 15 ? 0.53 : 0.14]),
    (n - 1) * 6,
    (p, c, a, j) => {
      const s = j / 17
      const f = 1 - 2 * abs(a / PI - 1)
      p.set(...ray(f, s))
      p.x += 0.006 * sin(a)
      c.multiplyScalar(0.87 + 0.13 * cos(f * PI * 8))
    },
  )
  return m.mesh(scales, (_x, y, z, p) => [
    0.038 * sin(p + 4 * z + 2 * y) * (z / l) ** 2,
    0.011 * cos(p + 5 * z) * (z / l) ** 2,
    0,
  ])
}
function build(k: Stage) {
  const eyes = eye(k),
    paddle = fin(k, false),
    tail = fin(k, true)
  const top = paddle.clone(),
    bottom = paddle.clone()
  return [inflate(k), tail, eyes, eyes.clone(), paddle, paddle.clone(), top, bottom, ...face(k)]
}

export function createPuffer(k: Stage, variant: Variant, formScale: number, enemy?: Enemy): Living {
  const { root, actor, size } = scaledFish('puffer' + k, variant, () => build(k))
  actor.scale.multiplyScalar(formScale)
  const id = enemy?.id ?? 0
  const [body, tail, left, right, lfin, rfin, top, bottom, snout, jaw] = actor.children as T.Mesh[]
  const faceY = 0.023
  const eyes = [left, right]
  const fins = [lfin, rfin]
  const verticalFins = [top, bottom]
  const mounts = sides.map((s) =>
    [0, 1].map((amount) => skinPoint(k, 0.698, s === 1 ? 0.44 : PI - 0.44, amount)),
  )
  const hinges = sides.map((s) =>
    [0, 1].map((amount) => skinPoint(k, 0.103, s === 1 ? -0.06 : PI + 0.06, amount)),
  )
  function animate(time: number) {
    // The simulation clock drives the windup and release, even at double speed.
    const age = enemy && enemy.surge > 0 ? inflateTime + surgeDuration - enemy.surge : -1
    const release = age - inflateTime
    const fill = 0.53 * smooth(age, 0, 0.221) + 0.47 * smooth(age, 0.18, 0.461)
    const puff = fill * (1 - smooth(release, 0.035, 0.503))
    const dash = smooth(release, -0.062, 0.083) * (1 - smooth(release, surgeDuration - 0.24, surgeDuration))
    const gulp = sin(PI * smooth(age, 0.005, 0.225)) + 0.83 * sin(PI * smooth(age, 0.22, 0.471))

    const t = time + id * 0.725
    const d = Math.max(0, release)
    const effort = smooth(d, 0, 0.256)
    const beat = 14 * t + tau * effort
    const tailbeat = 8.5 * t + 2 * tau * smooth(d, 0, surgeDuration)
    body.morphTargetInfluences![0] = puff
    for (let i = 0; i < sides.length; i++) {
      const side = sides[i]
      const eye = eyes[i]
      eye.position.copy(mounts[i][0]).lerp(mounts[i][1], puff)
      eye.rotation.set(
        -0.28 + 0.054 * sin(2.7 * t),
        side * (0.82 + 0.13 * puff + 0.086 * sin(2.28 * t)),
        side * (k > 1 ? 0.43 : 0.091),
        'YXZ',
      )
      fins[i].position.copy(hinges[i][0]).lerp(hinges[i][1], puff)
      fins[i].rotation.set(
        0.33 * sin(beat + side * 0.37),
        -side * (0.78 + 0.49 * cos(beat + side * 0.37)) * (1 - 0.47 * dash),
        side * (0.14 + 0.32 * sin(beat)),
        'YXZ',
      )
      fins[i].morphTargetInfluences![0] = cos(beat)
      fins[i].morphTargetInfluences![1] = sin(beat)
    }
    tail.position.set(0, -0.031, -length[k] * 0.87 - puff * 0.077)
    tail.rotation.y = (0.31 + 0.52 * dash) * sin(tailbeat - 0.88)
    tail.rotation.x = 0.08 * cos(3 * t) + 0.17 * puff
    tail.morphTargetInfluences![0] = cos(tailbeat)
    tail.morphTargetInfluences![1] = sin(tailbeat)
    const { h, z, y } = section(k, -0.68, puff)
    for (let i = 0; i < verticalFins.length; i++) {
      const part = verticalFins[i]
      const s = i === 0 ? 1 : -1
      part.position.set(0, y + s * h * 0.87, z)
      part.rotation.set(s * (0.83 - 0.46 * puff - 0.22 * dash), 0.31 * sin(beat - 0.45), s * 0.3 * cos(beat))
      part.scale.set(1, 0.72, i === 0 ? 1.02 : 0.76)
      part.morphTargetInfluences![0] = cos(beat)
      part.morphTargetInfluences![1] = sin(beat)
    }
    snout.position.set(0, faceY - 0.021 * puff + 0.01 * gulp, length[k] + 0.005 + 0.02 * gulp)
    jaw.position.copy(snout.position)
    jaw.position.y -= 0.012 + 0.012 * sin(t * 4.75) + 0.046 * gulp + 0.026 * dash
    jaw.rotation.x = -0.35 * gulp
    actor.rotation.set(
      0.048 * cos(2.23 * t) - 0.17 * puff + 0.088 * dash,
      (0.038 + 0.12 * dash) * sin(tailbeat),
      0.061 * sin(3.27 * t) + 0.084 * dash,
    )
    actor.position.y = size * (0.75 + 0.045 * k + formScale * (0.044 * sin(2.65 * t) + 0.126 * puff))
  }
  animate(0)
  return { root, animate }
}
