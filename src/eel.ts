import { stormcoilArcs } from './enemies/stormcoil.ts'
import type { Enemy, Variant } from './game.ts'
import * as T from 'three'
import { Surface, scales, largeScales, samplePigment, variantScale, seeded, tau, type Point, type Ring } from './marine.ts'
import { list, tube, thorn } from './enemies/geometry.ts'
import { stormcoilStage, type Stage } from './enemies/progression.ts'

const { sin, cos, PI, pow, max, sqrt } = Math
const sides = [-1, 1]
const hinge = 1.16
const span = 3.61
const count = 42
const bendAmplitude = list(count + 1, u => 0.159 + 0.91 * pow(u, 0.91))
const bone = 0xe4cc9e,
  shade = 0x87744e,
  ivory = 0xf6e5c6
const ink = 0x041020
const base = [0x13918b, 0x225ed5, 0x452338, bone, 0x201649]
const belly = [0xffe6a2, 0x69d5ff, 0xa84229, shade, 0x4542b3]
const back = [0x0c4040, 0x15185c, 0x1d0b20, shade, 0x0c0c2a]
const accent = [0xffda55, 0xffc921, 0xff4514, 0xa6ffda, 0x26deff]
const glint = [0xfff18e, 0xffff6d, 0xffc438, 0x71ffd7, 0xa9fcff]
const size = [0.196, 0.162, 0.245, 0.234, 0.232]

function section(k: Stage, t: number) {
  const r = size[k] * pow(max(0, 1 - pow(t, 1.78)), 0.76)
  return {
    z: hinge - span * t,
    y: 0.039 * sin(t * 7) - 0.042 * t,
    w: r * (1 - t * 0.44),
    h: r * (1 + 0.16 * sin(4 * t)),
  }
}
function flank(k: Stage, s: number, t: number, a: number, offset = 0): Point {
  const { y, z, w, h } = section(k, t)
  return [s * (w + offset) * cos(a), y + (h + offset) * sin(a), z]
}
function trunk(m: Surface, k: Stage) {
  const rng = seeded(927 + k)
  const dark = new T.Color(back[k]),
    light = new T.Color(belly[k]),
    fire = new T.Color(accent[k])
  const body = list<Ring>(115, (t) => {
    const { y, z, w, h } = section(k, 1 - t)
    return [[0, y, z], w, base[k], 0.18, h]
  })
  m.sweep(body, 36, (p, c, a) => {
    const v = sin(a),
      t = (hinge - p.z) / span
    c.lerp(dark, T.MathUtils.smoothstep(v, 0, 1))
    c.lerp(light, T.MathUtils.smoothstep(-v, 0.28, 0.92))
    if (k === 2) {
      const band = sin(54 * t + 2.65 * v + 0.53 * sin(6 * a + 23 * t))
      c.lerp(fire, T.MathUtils.smoothstep(band, 0.28, 0.95) * 0.9)
    } else if (k === 1) {
      c.lerp(fire, T.MathUtils.smoothstep(v, 0.76, 0.9))
    }
    c.multiplyScalar(0.84 + 0.28 * rng() + 0.1 * sin(a * 14 + 28 * t))
  })
  for (const s of sides) {
    if (k !== 4) {
      const line = list<Ring>(86, (t) => [
        flank(k, s, t, 0.33 + 0.11 * sin(t * 11)),
        0.013 * (1 - t ** 3),
        k === 2 ? 0xff7823 : accent[k],
        0.72,
      ])
      m.sweep(line, 7)
    }
    for (let row = 0; row < 3; row++) {
      const n = k === 0 ? 22 : 17
      for (let j = 0; j < n; j++) {
        const t = ((j + 0.62 * rng()) / n) * 0.91
        const a = [-0.21, 0.8, 1.34][row] + 0.2 * rng()
        const r = (0.014 + 0.022 * rng()) * (1 - t * 0.8)
        const p = flank(k, s, t, a)
        if (k === 0) {
          m.oval(p, [r * 0.68, r * 0.99, r * 1.2], row ? 0x05343b : 0x156265, 0.1, 7)
          m.oval(
            flank(k, s, t, a, r * 0.36),
            [r * 0.51, r * 0.66, r * 0.87],
            row === 1 ? 0xffb62e : 0xffe07b,
            0.48,
            7,
          )
        } else if (k === 1) {
          m.oval(p, [r * 0.4, r * 0.38, r * 1.56], row === 0 ? 0x3beaff : glint[k], 0.36, 6)
        } else if (k === 2 || row !== 0) {
          const cell = k === 4 ? 0x7251ff : 0xff4513
          m.oval(p, [r * 0.68, r, r * 2], cell, 0.6, 7)
          m.oval(flank(k, s, t, a, 0.009), [r * 0.58, r * 0.57, r * 1.13], glint[k], k === 4 ? 0.44 : 1.61, 6)
        }
      }
    }
  }
  for (const s of sides) {
    const start = s > 0 ? 0.005 : 0.38
    const edge = list<Ring>(126, (u, i) => {
      const t = start + (1 - start) * u
      const { y, z, h } = section(k, t)
      const spread = pow(max(0, sin(PI * u)), 0.51)
      const scallop = 1 + 0.1 * sin(24 * u) + 0.06 * sin(73 * u) + 0.035 * (i % 2)
      const height = ([0.108, 0.264, 0.128, 0, 0.163][k] + 0.17 * u) * spread * scallop * (s > 0 ? 1 : 0.44)
      return [
        [0.019 * spread * sin(t * 25), y + s * (0.86 * h + 0.43 * height), z],
        0.018 * spread,
        base[k],
        0.44,
        0.66 * height,
      ]
    })
    m.sweep(edge, 12, (_p, c, a, i) => {
      const v = sin(a) * s
      if (k === 1) {
        c.setHex(0xf69d06)
      } else if (k === 4) {
        c.setHex(0x382692)
        c.lerp(fire, 0.35 * T.MathUtils.smoothstep(v, 0, 1))
        return
      }
      c.lerp(fire, T.MathUtils.smoothstep(v, -0.6, 0.72))
      c.lerp(new T.Color(glint[k]), T.MathUtils.smoothstep(v, 0.52, 1))
      c.multiplyScalar(i % 2 ? 0.85 : 1.15)
    })
    if (k === 1) {
      for (let i = 2; i < 124; i += 4) {
        const [[x, y, z], , , , d] = edge[i]
        const { h, y: fy } = section(k, (hinge - z) / span)
        tube(
          m,
          [
            [0, fy + s * 0.83 * h, z + 0.05],
            [x, y, z],
            [x, y + s * d! * 0.97, z - 0.014],
          ],
          [0.009, 0.008, 0.002],
          [base[k], accent[k], glint[k]],
          0.6,
          5,
        )
      }
    }
  }
  if (k === 2 || k === 4) {
    for (let i = 0; i < 15; i++) {
      const t = (i + 0.4) / 15
      const { y, z, h } = section(k, t)
      const rise = (k === 4 ? 0.385 : 0.227) * (1 - t * 0.72) * (0.93 + 0.12 * sin(i * 2))
      const s = i % 2 ? 1 : -1
      const root: Point = [0, y + h * 0.62, z]
      const tip: Point = [s * rise * 0.38, y + h + rise, z - 0.22]
      const mid: Point = [s * rise * 0.18, y + h + rise * 0.57, z - 0.065]
      tube(
        m,
        [root, mid, tip],
        [0.092 * (1 - t * 0.6), 0.049 * (1 - t * 0.6), 0.001],
        [back[k], k === 4 ? 0x7144ff : 0xe62604, glint[k]],
        [0.1, 0.6, k === 4 ? 0.97 : 2.7],
        9,
        1.32,
      )
      for (const side of sides) {
        const p = flank(k, side, t, 0.84)
        thorn(
          m,
          p,
          [p[0] + side * 0.055, p[1] + 0.047, z - 0.08],
          [p[0] + side * 0.14 * (1 - t), p[1] + rise * 0.52, z - 0.24],
          0.047 * (1 - t * 0.81),
          base[k],
          accent[k],
          1.4,
        )
      }
    }
  }
}

function skeleton(m: Surface) {
  const n = 29
  const step = span / n
  for (let i = 0; i < n; i++) {
    const t = i / n
    const { y, z } = section(3, t)
    const f = (1 - 0.87 * t) ** 0.7
    const r = 0.081 * f
    const end = z - step
    tube(
      m,
      [
        [0, y, z + 0.02],
        [0, y, z],
        [0, y, z - 0.036],
        [0, y, end + 0.035],
        [0, y, end],
        [0, y, end - 0.012],
      ],
      [r * 0.4, r, r * 0.8, r * 0.72, r * 0.92, r * 0.37],
      [shade, ivory, bone, shade, bone, shade],
      0.28,
      10,
    )
    const sp = 0.27 * f * (1 + 0.09 * sin(i * 1.3))
    thorn(
      m,
      [0, y + r * 0.48, z],
      [0, y + sp * 0.61, z - 0.03],
      [0, y + sp, z - 0.102],
      r * 0.55,
      bone,
      ivory,
    )
    if (i > 15) {
      thorn(
        m,
        [0, y - r * 0.44, z],
        [0, y - sp * 0.59, z - 0.06],
        [0, y - sp, z - 0.123],
        r * 0.52,
        bone,
        ivory,
      )
    }
    for (const s of sides) {
      thorn(
        m,
        [s * r * 0.51, y, z],
        [s * r * 1.19, y + 0.04 * f, z - 0.057],
        [s * r * 1.62, y + 0.073 * f, z - 0.116],
        r * 0.45,
        shade,
        ivory,
      )
      if (i >= 19) {
        continue
      }
      const girth = (0.93 + 0.19 * sin(i * 0.24)) * (1 - 0.78 * (i / 19) ** 2)
      const rib = list<Point>(10, (u) => [
        s * (0.046 * f + 0.168 * girth * sin(2.61 * u)),
        y + 0.035 * f - girth * (0.35 * u - 0.046 * sin(2 * PI * u)),
        z - 0.028 - 0.205 * u ** 1.65,
      ])
      tube(
        m,
        rib,
        list(10, (u) => 0.028 * f * (1 - u ** 2.6)),
        list(10, (u) => (u < 0.2 ? shade : ivory)),
        0.24,
        7,
      )
    }
  }
}

function teeth(m: Surface, s: number, z0: number, length: number, width: number, dir: number, k: Stage) {
  const rng = seeded(s * 514 + dir * 31)
  const n = k === 3 ? 14 : 10
  for (let j = 0; j < n; j++) {
    const t = (j + (dir > 0 ? 0.33 : 0)) / n
    const z = z0 + length * t
    const x = s * width * (1 - (k === 3 ? 0.48 : 0.53) * t ** 2)
    const y =
      k === 3
        ? dir === 1
          ? -0.093 + 0.036 * t * t
          : 0.016 + 0.013 * t
        : dir === 1
          ? -0.061 - 0.016 * t
          : 0.012 + 0.039 * t * t
    const d =
      (j === n - 2 || j === 3 ? 0.176 : 0.093 + rng() * 0.046) * (k === 3 ? 0.82 : 1) * (dir === 1 ? 0.86 : 1)
    thorn(
      m,
      [x, y - dir * 0.024, z],
      [x, y + dir * d * 0.57, z + 0.007],
      [x * 0.93, y + dir * d, z - 0.032],
      d * (k === 3 ? 0.179 : 0.207),
      ivory,
      k === 4 ? 0x86e6ff : 0xffedc4,
      0.64,
    )
  }
}

function skull(m: Surface, j: Surface) {
  const glow = 0x5fffd8
  tube(
    m,
    [
      [0, 0.028, 1.095],
      [0, 0.07, 1.2],
      [0, 0.104, 1.38],
      [0, 0.103, 1.57],
      [0, 0.1, 1.72],
      [0, 0.061, 1.994],
      [0, 0.025, 2.057],
    ],
    [0.041, 0.155, 0.113, 0.067, 0.049, 0.097, 0.014],
    [shade, bone, ivory, bone, shade, bone, ivory],
    0.23,
    15,
    0.54,
  )
  for (const s of sides) {
    m.oval([s * 0.159, 0.022, 1.208], [0.065, 0.098, 0.113], bone, 0.19, 10)
    m.oval([s * 0.188, -0.075, 1.21], [0.047, 0.043, 0.055], shade, 0.24, 10)
    tube(
      m,
      [
        [s * 0.186, -0.092, 1.18],
        [s * 0.18, 0.025, 1.248],
        [s * 0.19, 0.153, 1.297],
        [s * 0.15, 0.183, 1.415],
        [s * 0.098, 0.166, 1.75],
        [s * 0.052, 0.097, 1.966],
      ],
      [0.044, 0.052, 0.064, 0.049, 0.032, 0.024],
      [shade, bone, bone, ivory, bone, ivory],
      0.25,
      10,
    )
    const orbit = list<Point>(27, (u) => [
      s * (0.146 - 0.036 * cos(u * tau)),
      0.096 + 0.097 * sin(u * tau),
      1.677 + 0.155 * cos(u * tau),
    ])
    tube(m, orbit, 0.026, bone, 0.29)
    m.oval([s * 0.109, 0.093, 1.68], [0.048, 0.097, 0.137], ink, 0.02, 12)
    m.oval([s * 0.157, 0.097, 1.69], [0.019, 0.036, 0.026], glow, 2.4, 11)
    m.oval([s * 0.17, 0.103, 1.701], [0.012, 0.017, 0.014], ivory, 2.9, 9)
    tube(
      m,
      [
        [s * 0.17, -0.096, 1.22],
        [s * 0.166, -0.052, 1.362],
        [s * 0.133, 0.021, 1.588],
        [s * 0.087, 0.039, 1.874],
        [s * 0.064, 0.023, 2.03],
        [0, 0.017, 2.055],
      ],
      [0.028, 0.029, 0.037, 0.028, 0.049, 0.034],
      [shade, bone, ivory, ivory, bone, ivory],
      0.21,
    )
    tube(
      m,
      [
        [s * 0.175, -0.056, 1.235],
        [s * 0.17, 0.048, 1.443],
        [s * 0.146, 0.087, 1.51],
      ],
      [0.046, 0.027, 0.034],
      bone,
      0.21,
    )
    thorn(m, [s * 0.12, 0.109, 1.55], [s * 0.155, 0.204, 1.425], [s * 0.18, 0.213, 1.19], 0.049, bone, ivory)
    teeth(m, s, 1.54, 0.51, 0.131, -1, 3)
    tube(
      j,
      [
        [s * 0.184, -0.059, 1.19],
        [s * 0.18, -0.094, 1.347],
        [s * 0.147, -0.106, 1.639],
        [s * 0.09, -0.077, 1.955],
        [s * 0.063, -0.056, 2.018],
        [0, -0.055, 2.03],
      ],
      [0.05, 0.044, 0.029, 0.034, 0.041, 0.029],
      [shade, bone, bone, ivory, bone, ivory],
      0.25,
    )
    teeth(j, s, 1.475, 0.534, 0.157, 1, 3)
  }
}

function face(m: Surface, j: Surface, k: Stage) {
  const r = size[k]
  const slim = k === 1
  const fierce = k > 1
  const snout = k === 0 ? 1.73 : slim ? 2.02 : 1.972
  const l = snout - hinge
  const w = r * (slim ? 0.91 : 0.95)
  const dark = new T.Color(back[k]),
    bright = new T.Color(belly[k])
  const upper = list<Ring>(38, (t) => {
    const a = sqrt(max(0, 1 - max(0, (t - 0.74) / 0.26) ** 2))
    const f = (1 - (slim ? 0.56 : fierce ? 0.36 : 0.14) * t) * a
    const h = r * (1 - 0.56 * T.MathUtils.smoothstep(t, 0, 0.71)) * a
    return [[0, (r - h) * (fierce ? 0.525 : 0.45) - 0.026 * t, hinge + l * t], r * f, base[k], 0.15, h]
  })
  m.sweep(upper, 32, (_p, c, a, i) => {
    c.lerp(dark, T.MathUtils.smoothstep(sin(a), 0.14, 0.92))
    c.lerp(bright, T.MathUtils.smoothstep(-sin(a), 0.36, 0.88))
    if (slim && sin(a) > 0.4) {
      c.setHex(accent[k])
    }
    if (k === 2) {
      c.lerp(new T.Color(0xee390e), 0.82 * T.MathUtils.smoothstep(sin(0.32 * i + 2 * sin(a)), 0.14, 0.94))
    }
  })
  const lower = list<Ring>(23, (t) => {
    const f = sqrt(max(0, 1 - max(0, (t - 0.74) / 0.26) ** 2))
    return [
      [0, -r * (0.51 - 0.17 * t), hinge + (l - 0.014) * t],
      w * (1 - (slim ? 0.53 : 0.28) * t) * f,
      belly[k],
      0.18,
      (0.47 - 0.28 * t) * r * f,
    ]
  })
  j.sweep(lower, 22, (_p, c, a) => {
    c.lerp(new T.Color(fierce ? 0x4a0b27 : 0x142536), T.MathUtils.smoothstep(sin(a), 0.19, 0.83))
  })
  const eyes = k === 0 ? 0.064 : slim ? 0.047 : 0.063
  for (const s of sides) {
    const x = r * s * (slim ? 0.69 : 0.82)
    const z = hinge + 0.48 * l
    const y = r * 0.459
    m.oval([x, y, z], [eyes * 0.64, eyes * 1.12, eyes * 1.22], back[k], 0.22, 15)
    m.oval(
      [x + s * 0.011, y, z],
      [eyes * 0.64, eyes * 0.91, eyes],
      fierce ? glint[k] : accent[k],
      fierce ? 2.3 : 0.61,
      16,
    )
    m.oval(
      [x + s * eyes * 0.5, y, z + 0.012],
      [eyes * 0.38, eyes * 0.74, eyes * (fierce ? 0.24 : 0.7)],
      ink,
      0.1,
      14,
    )
    m.oval([x + s * eyes * 0.81, y + 0.018, z + 0.024], [0.009, 0.012, 0.011], ivory, 1.27, 8)
    const snoutX = s * (slim ? 0.063 : r * (fierce ? 0.47 : 0.65))
    if (slim) {
      const nose: Point[] = [
        [snoutX, 0.071, snout - 0.113],
        [s * 0.081, 0.142, snout - 0.046],
        [s * 0.1, 0.197, snout + 0.009],
        [s * 0.152, 0.254, snout + 0.082],
        [s * 0.173, 0.289, snout + 0.138],
        [s * 0.183, 0.307, snout + 0.152],
      ]
      tube(
        m,
        nose,
        [0.022, 0.025, 0.024, 0.047, 0.076, 0.069],
        [base[k], accent[k], accent[k], accent[k], glint[k], accent[k]],
        0.48,
        13,
        0.67,
      )
      tube(m, [nose[3], nose[5]], [0.015, 0.046], 0x743e09, 0.17, 12, 0.6)
      thorn(
        j,
        [s * 0.031, -0.062, snout - 0.146],
        [s * 0.064, -0.116, snout - 0.024],
        [s * 0.126, -0.234, snout + 0.02],
        0.024,
        accent[k],
        glint[k],
      )
    } else {
      tube(
        m,
        [
          [snoutX, 0.064, snout - 0.133],
          [snoutX, 0.105, snout - 0.094],
          [snoutX, 0.128, snout - 0.045],
        ],
        [0.025, 0.023, 0.026],
        [base[k], base[k], accent[k]],
        0.28,
      )
      m.oval([snoutX, 0.127, snout - 0.045], [0.018, 0.018, 0.014], ink)
    }
    if (fierce) {
      for (const dir of sides) {
        const gum = list<Point>(17, (t) => [
          s * w * (dir === 1 ? 0.78 : 0.815) * (1 - 0.57 * t * t),
          dir === 1 ? -0.086 : 0.022 + 0.035 * t * t,
          hinge + 0.273 + t * (l - 0.298),
        ])
        tube(dir === 1 ? j : m, gum, 0.032, dir === 1 ? 0x64142b : 0x541329, 0.23, 8)
      }
      teeth(m, s, hinge + 0.301, l - 0.294, w * 0.82, -1, k)
      teeth(j, s, hinge + 0.278, l - 0.295, w * 0.79, 1, k)
      const brow = k === 4 ? 0x4941bc : 0xaa2013
      tube(
        m,
        [
          [x * 0.71, y + 0.006, z + 0.133],
          [x + s * 0.021, y + 0.043, z],
          [x * 0.95, y + 0.096, z - 0.14],
          [x * 0.54, y + 0.061, z - 0.38],
        ],
        [0.017, 0.042, 0.072, 0.013],
        [accent[k], brow, back[k], back[k]],
        0.39,
        10,
      )
      for (let i = 0; i < (k === 4 ? 4 : 2); i++) {
        const height = (k === 4 ? 0.47 : 0.245) - i * 0.09
        const origin: Point = [s * 0.126, 0.13 - 0.08 * i, 1.454 - i * 0.038]
        const mid: Point = [s * (0.251 + 0.03 * i), 0.13 + height * 0.55 - 0.085 * i, 1.29]
        const tip: Point = [s * (0.297 + 0.045 * i), 0.141 + height - 0.125 * i, 0.882 + i * 0.051]
        tube(m, [origin, mid, tip], [0.093, 0.055, 0.001], [back[k], brow, glint[k]], [0.18, 0.48, 2.14], 10)
        if (k === 4) {
          tube(
            m,
            [[s * 0.15, origin[1] + 0.069, origin[2]], [mid[0] + 0.04 * s, mid[1] + 0.031, mid[2]], tip],
            [0.018, 0.021, 0.002],
            [0xa587ff, accent[k], glint[k]],
            2.4,
          )
        }
      }
    } else {
      tube(
        m,
        [
          [s * r * 0.945, -0.04, 1.28],
          [s * r * 0.81, -0.049, z],
          [s * r * (slim ? 0.51 : 0.65), -0.028, snout - 0.076],
          [0, -0.024, snout - 0.021],
        ],
        [0.004, 0.011, 0.01, 0.005],
        ink,
      )
      for (let i = 0; i < 8; i++) {
        const a = 0.54 * sin(i * 4.38) + 0.3
        m.oval(
          [s * r * (1 - 0.012 * i) * cos(a), r * (0.07 + 0.87 * sin(a)), 1.177 + 0.026 * i],
          [0.013, 0.016, 0.018],
          accent[k],
          0.58,
          7,
        )
      }
    }
    for (let i = 0; i < 3; i++) {
      const bz = 1.11 - i * 0.078
      tube(
        m,
        [
          [s * 0.789 * r, 0.62 * r, bz],
          [s * r, 0.03, bz - 0.038],
          [s * 0.931 * r, -0.37 * r, bz],
        ],
        [0.008, 0.023, 0.002],
        [ink, k === 4 ? glint[k] : accent[k], ink],
        k === 4 ? 1.8 : 0.5,
      )
    }
  }
}

function rig(g: T.BufferGeometry) {
  const p = g.getAttribute('position')
  const indices = [],
    weights = []
  for (let i = 0; i < p.count; i++) {
    const t = T.MathUtils.clamp(((hinge - p.getZ(i)) / span) * count, 0, count - 0.00001)
    const a = Math.floor(t)
    indices.push(a, a + 1, 0, 0)
    weights.push(1 - (t - a), t - a, 0, 0)
  }
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  // Larger eels carry a pair of pale gold bands just behind the jaw.
  const color = g.getAttribute('color')
  const pigment = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
  const gold = new T.Color(0xffc46b)
  const tint = new T.Color()
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i) + 0.34 * p.getY(i)
    const distance = Math.min(Math.abs(z - 0.72), Math.abs(z - 0.89))
    tint.fromBufferAttribute(color, i).lerp(gold, 1 - T.MathUtils.smoothstep(distance, 0.033, 0.078))
    pigment.setXYZ(i, tint.r, tint.g, tint.b)
  }
  g.setAttribute('largePigment', pigment)
  return g
}
function build(k: Stage) {
  const m = new Surface(),
    jaw = new Surface()
  if (k === 3) {
    skeleton(m)
    skull(m, jaw)
  } else {
    trunk(m, k)
    face(m, jaw, k)
  }
  return {
    body: rig(m.mesh().geometry),
    jaw: jaw.mesh().geometry.translate(0, 0.075, -hinge),
  }
}
const boneMaterial = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x181411, shininess: 14 })
boneMaterial.onBeforeCompile = (shader) => {
  samplePigment(shader)
  shader.vertexShader =
    '#ifdef LARGE_PIGMENT\nattribute vec3 largePigment;\n#endif\nvarying vec3 bindP;\n' +
    shader.vertexShader
      .replace(
        '#include <color_vertex>',
        '#include <color_vertex>\n#ifdef LARGE_PIGMENT\nvColor.rgb=largePigment;\n#endif',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nbindP=position;')
  shader.fragmentShader =
    'varying vec3 bindP;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
   float grain = fract(sin(dot(floor(bindP*158.),vec3(11.37,37.51,14.43)))*2571.);
   float wear = sin(bindP.z*72.+sin(bindP.x*53.))*cos(bindP.y*49.);
   diffuseColor.rgb *= vColor.rgb*(.62+.16*grain+.115*wear);
   totalEmissiveRadiance += vColor.rgb*vColor.a;
 `,
    )
}
const largeBoneMaterial = boneMaterial.clone()
largeBoneMaterial.defines = { LARGE_PIGMENT: 1 }
largeBoneMaterial.onBeforeCompile = boneMaterial.onBeforeCompile

const cache = new Map<Stage, ReturnType<typeof build>>()
export function createEel(k: Stage, variant: Variant, formScale: number, enemy?: Enemy) {
  const id = enemy?.id ?? 0
  if (!cache.has(k)) {
    cache.set(k, build(k))
  }
  const shape = cache.get(k)!
  const root = new T.Group()
  const actor = new T.Group()
  root.add(actor)
  const size = variantScale(variant)
  const large = variant === 'large'
  const pigment = k === 3 ? (large ? largeBoneMaterial : boneMaterial) : large ? largeScales : scales
  const skin = new T.SkinnedMesh(shape.body, pigment)
  actor.add(skin)
  const bones = list(count + 1, (t) => {
    const b = new T.Bone()
    b.position.z = hinge - t * span
    skin.add(b)
    return b
  })
  actor.updateMatrixWorld(true)
  const frame = new T.Skeleton(bones)
  skin.bind(frame, new T.Matrix4())
  skin.frustumCulled = false
  actor.scale.setScalar(size * formScale)
  const jaw = new T.Mesh(shape.jaw, k === 3 ? boneMaterial : scales)
  bones[0].add(jaw)
  jaw.position.y = -0.075
  const charge = k === stormcoilStage ? stormcoilArcs(bones, hinge, span) : null
  if (charge) {
    actor.add(charge.mesh)
  }
  const speed = [5.65, 4.97, 4.72, 4.48, 5.42][k]
  const frequency = [1.11, 1.27, 1.045, 1.09, 1.215][k] * tau
  const restAngle = [0.037, 0.124, 0.26, 0.245, 0.196][k]
  const gape = [0.078, 0.185, 0.26, 0.31, 0.295][k]

  function animate(seconds: number) {
    const t = seconds + 0.726 * id
    const phase = t * speed
    let x = 0.065 * sin(phase),
      y = 0,
      z = hinge
    let prev = 0,
      prior = 0
    for (let j = 0; j <= count; j++) {
      const u = j / count
      const a = phase - frequency * u
      const angle = bendAmplitude[j] * cos(a) - 0.128 * sin(a)
      const pitch = 0.096 * sin(a - 0.71) + 0.067 * sin(t * 2.83 - u * 4)
      if (j) {
        const bend = (angle + prev) * 0.5
        const slope = (pitch + prior) * 0.5
        x -= (sin(bend) * cos(slope) * span) / count
        y += (sin(slope) * span) / count
        z -= (cos(bend) * cos(slope) * span) / count
      }
      bones[j].position.set(x, y, z)
      bones[j].rotation.set(pitch, angle, 0.17 * sin(a + 0.8), 'YXZ')
      prev = angle
      prior = pitch
    }
    if (charge) {
      charge.mesh.visible = enemy?.arcShield !== false
      if (charge.mesh.visible) {
        charge.animate(t)
      }
    }
    const breath = 0.5 - 0.5 * cos(t * 3.89 + 0.31 * sin(2 * t))
    jaw.rotation.x = restAngle + gape * breath
    actor.position.set(
      -0.06 * actor.scale.x * sin(phase),
      size * (0.81 + 0.045 * k + 0.046 * sin(2.37 * t)),
      -0.021 * actor.scale.z,
    )
    actor.rotation.z = 0.049 * cos(t * 3.4)
  }
  function dispose() {
    frame.dispose()
    charge?.mesh.geometry.dispose()
  }
  animate(0)
  return { root, animate, dispose }
}
