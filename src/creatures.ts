import * as THREE from 'three'
import type { Kind as Plant, EnemyKind as Swimmer, Variant } from './game.ts'

import {
  Surface,
  instance,
  variantScale,
  wave,
  seeded,
  radial,
  offset,
  solid,
  scales,
  membrane,
  tau,
  type Ring,
  type Point,
  type Finish,
  type Living,
} from './marine.ts'
import { createManta } from './manta.ts'
import { createEel } from './eel.ts'
import { createPuffer } from './puffer.ts'
export type { Living } from './marine.ts'

const { sin, cos } = Math

function colony(seed: number) {
  const body = new Surface()
  const random = seeded(seed)
  const crag: Finish = (p, c) => {
    const n = sin(28 * p.x + 26 * p.z + 14 * p.y) * cos(18 * p.z + p.y * 13)
    p.y += n * 0.048
    p.x += n * 0.026
    p.z += n * 0.021
    if (n > 0.28) {
      c.lerp(new THREE.Color(0x869362), 0.5)
    }
    c.multiplyScalar(0.72 + n * 0.46 + random() * 0.3)
  }

  body.oval([0, 0.105, 0], [0.4, 0.218, 0.36], 0x675c55, 0.04, 13, crag)
  for (let i = 0; i < 25; i++) {
    const a = i * 2.399
    const r = 0.1 + random() * 0.405
    const size = 0.046 + random() * 0.155
    const color = [0x3f5654, 0x725958, 0x586756, 0x96776b, 0x5b4758][i % 5]
    body.oval(
      radial(a, r, 0.045),
      [size, size * (0.43 + random() * 0.57), size * 0.8],
      color,
      0.045,
      7,
      crag,
    )
  }

  // Crustose coralline algae and clustered small tube sponges at the foot.
  for (let i = 0; i < 20; i++) {
    const a = i * 2.38 + 0.24 * random()
    const base = radial(a, 0.09 + random() * 0.29, 0.005)
    const rim = offset(base, a, 0.066, 0.14 + random() * 0.17)
    const r = 0.019 + random() * 0.03
    body.sweep(
      [
        [base, r * 0.8, 0x4d3340],
        [offset(rim, a, -0.02, -0.076), r, 0x73364e],
        [rim, r * 0.9, 0xc9796e],
        [offset(rim, a, 0, 0.008), r * 0.66, 0xedb39a],
        [offset(rim, a, 0, -0.04), r * 0.54, 0x421d38],
      ],
      7,
      undefined,
      true,
    )
  }
  return body
}

function coral(level: number) {
  const body = colony(121)
  const random = seeded(335)
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4
    const r = 0.235 + 0.19 * (0.5 + 0.5 * sin(25 * a))
    body.sweep(
      [
        [radial(a, 0.026, 0.482), 0.067, 0x9b3c2e, 0.14],
        [radial(a, 0.163, 0.277), 0.086, 0x983827, 0.15],
        [radial(a + 0.19, r * 0.82, 0.184), 0.057, 0xc1593c, 0.17],
        [radial(a + 0.29, r, 0.083), 0.045, 0x9c5340, 0.11],
        [radial(a + 0.32, r, 0.032), 0, 0x64343a, 0.07],
      ],
      6,
    )
  }
  const rough: Finish = (p, c, angle, i) => {
    const ridges = sin(3 * angle + 6 * p.y)
    c.multiplyScalar(0.87 + 0.24 * random() + 0.16 * ridges)
    if (i > 0) {
      p.y += 0.003 * ridges
    }
  }

  // Several offset fans branch from a common holdfast. Secondary branches grow
  // back toward the light, with short corallites along their exposed margins.
  function branch(start: Point, a: number, reach: number, rise: number, radius: number, order: number) {
    const path: Ring[] = []
    const count = order === 0 ? 10 : order === 1 ? 6 : 4
    const curl = random() - 0.5
    const pigment = random() > 0.55 ? 0xff1731 : 0xff4816
    for (let j = 0; j <= count; j++) {
      const t = j / count
      const d = reach * (1 - (1 - t) ** 1.42)
      const center = offset(start, a + curl * sin(t * 3.8) + 0.06 * sin(t * 9), d, rise * t)
      const tip = j === count
      const color = tip
        ? 0xffb02a
        : j === count - 1
          ? 0xff761e
          : order === 0 && t < 0.45
            ? 0xb44433
            : pigment
      const width = radius * (1 - 0.7 * t) * (0.91 + 0.22 * random())
      path.push([center, tip ? width * 0.65 : width, color, tip ? 3.9 : 0.26 + 0.76 * t ** 2])
    }
    const end = path[count][0]
    path.push([offset(end, a, 0, radius * 0.3), 0, 0xffc439, 3.9])
    body.sweep(path, order === 0 ? 10 : 7, rough)

    if (order < 2) {
      for (let j = order === 0 ? 3 : 2; j < count; j += 2) {
        const sign = j % 4 < 2 ? 1 : -1
        const direction = a + sign * (0.8 + random() * 1.57)
        const spread = order === 0 ? 0.16 + 0.176 * random() : 0.073 + 0.076 * random()
        const height = order === 0 ? 0.26 + random() * 0.22 : 0.086 + 0.125 * random()
        const p = path[j][0]
        if (p[1] > 1.82) {
          continue
        }
        const distance = Math.hypot(p[0], p[2])
        const reach = Math.min(spread, 0.94 - distance * 0.88)
        branch(
          p,
          direction,
          reach,
          Math.min(height, 1.89 - p[1]),
          radius * (0.537 + random() * 0.085),
          order + 1,
        )
      }
    }

    if (order === 1) {
      for (let j = 1; j < count; j++) {
        const p = path[j][0]
        const angle = a + j * 2.39
        body.sweep(
          [
            [p, 0.02, 0xbc492d],
            [offset(p, angle, 0.054, 0.026), 0.015, 0xf88c61, 0.3],
            [offset(p, angle, 0.065, 0.041), 0, 0xffdaac, 0.43],
          ],
          5,
        )
      }
    }
  }

  body.sweep(
    [
      [[0, 0, 0], 0.31, 0x463133],
      [[0.04, 0.32, -0.04], 0.193, 0x91392c],
      [[0, 0.61, 0], 0.115, 0xb43924],
      [[0.01, 0.84, 0], 0.07, 0xc94325],
    ],
    12,
    rough,
  )
  branch([0, 0.55, 0], 1.79, 0.186, 1.265, 0.095, 0)

  for (let i = 0; i < 5 + level; i++) {
    const a = 0.16 + i * 2.399
    const h = 0.32 + 0.042 * i
    branch([0, h, 0], a, 0.66 + 0.123 * cos(a * 3.1), 0.71 + random() * 0.395, 0.081 + random() * 0.02, 0)
  }

  return [body.mesh()]
}

function anemone(level: number) {
  const body = colony(731)
  const random = seeded(4511)
  const crown = new Surface()

  // Fluted column and the radially striped oral disc.
  body.sweep(
    [
      [[0, 0.096, 0], 0.36, 0x39273c],
      [[0, 0.31, 0], 0.3, 0x674265],
      [[0, 0.52, 0], 0.395, 0x804477],
      [[0, 0.65, 0], 0.46, 0xa56b93],
      [[0, 0.695, 0], 0.362, 0xb5708e],
      [[0, 0.66, 0], 0.2, 0xe9ae9c, 0.28],
      [[0, 0.686, 0], 0.129, 0xe6c397, 0.34],
      [[0, 0.597, 0], 0.051, 0x49193d],
      [[0, 0.57, 0], 0, 0x301b2b],
    ],
    72,
    (p, c, a) => {
      const ridge = cos(a * 24)
      p.x *= 1 + 0.024 * ridge
      p.z *= 1 + 0.024 * ridge
      c.multiplyScalar(0.89 + 0.26 * ridge)
    },
    true,
  )

  const count = 53 + level * 5
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996
    const row = i % 3
    const reach = 0.757 - row * 0.19 + random() * 0.095
    const h = 0.39 + row * 0.326 + random() * 0.245
    const curl = 0.24 + random() * 0.63
    const r = 0.03 + random() * 0.029
    const phase = random() * tau
    const path: Ring[] = []
    for (let j = 0; j <= 14; j++) {
      const t = j / 14
      const angle = a + curl * t + 0.2 * sin(t * 7 + phase) * t
      const d = (0.41 - 0.101 * row) * (1 - t) + reach * t + 0.079 * sin(t * 7.5 + phase) * t
      const p = radial(angle, d, 0.57 + h * (1 - (1 - t) ** 1.32) + 0.067 * sin(phase + t * 7) * t)
      p[0] += 0.075 * sin(4.8 * t + a) * t
      const width = r * (1 - 0.698 * t) * (0.97 + 0.09 * sin(phase + 11 * t))
      const pigment =
        t < 0.22 ? 0x5329ac : t < 0.55 ? 0xb22fd8 : t < 0.76 ? 0xeb32f7 : t < 0.93 ? 0xff47d8 : 0xff84ee
      path.push([p, j === 14 ? 0 : width, pigment, 0.16 + t ** 3 * 2.7])
    }
    crown.sweep(path, 7, (_p, c, a) => c.multiplyScalar(0.85 + 0.14 * cos(a * 2) + 0.17 * random()))
  }
  const tentacles = crown.mesh(solid, (x, y, z, phase) => {
    const t = Math.max(0, y - 0.58)
    const bend = phase - 5 * y + 4 * x - 3 * z
    return [t * 0.084 * sin(bend), t * 0.036 * cos(bend + 1.5), t * 0.066 * cos(bend)]
  })
  return [body.mesh(), tentacles]
}

function spore(level: number) {
  const body = colony(311)
  const random = seeded(568)
  const lobes = new Surface()

  // Tubular ascidians with ribbed, flaring siphons and a deep, luminous aperture.
  for (let i = 0; i < 4 + level; i++) {
    const a = i * 2.39996
    const reach = i === 0 ? 0.05 : 0.51 + random() * 0.173
    const height = i === 0 ? 1.855 : 0.91 + 0.685 * random()
    const radius = i === 0 ? 0.288 : 0.143 + random() * 0.083
    const path: Ring[] = []
    const center = (t: number) =>
      radial(a + 0.24 * sin(t * 4), reach * t ** 0.76, 0.095 + t * (height - 0.095))
    const profile = [
      0.46, 0.53, 0.68, 0.72, 0.85, 0.98, 1, 0.96, 0.87, 0.69, 0.57, 0.62, 0.52, 0.39, 0.21, 0,
    ]
    const sections = [
      0, 0.12, 0.22, 0.34, 0.45, 0.57, 0.65, 0.71, 0.8, 0.875, 0.932, 0.981, 1, 0.976, 0.888, 0.83,
    ]
    const colors = [
      0x18493f, 0x17574b, 0x206451, 0x34785b, 0x599657, 0x37d64d, 0x67ed36, 0x85fc2e, 0x47d82d, 0x219e38,
      0x90bc3d, 0xe3ed75, 0xf8eda4, 0x97af32, 0x688023, 0xc2dd5c,
    ]
    for (let j = 0; j < sections.length; j++) {
      path.push([
        center(sections[j]),
        profile[j] * radius,
        colors[j],
        j < 5 ? 0.08 : j < 10 ? 0.44 : j < 13 ? 2.1 : 0.16,
      ])
    }

    lobes.sweep(
      path,
      36,
      (p, c, theta, j) => {
        const base = path[j][0]
        const rib = cos(theta * 9 + j * 0.35)
        const k = 1 + 0.069 * rib
        p.x = base[0] + (p.x - base[0]) * k
        p.z = base[2] + (p.z - base[2]) * k
        p.y += 0.011 * sin(p.x * 21 + p.z * 19)
        c.multiplyScalar(0.71 + 0.25 * random() + 0.235 * rib)
      },
      true,
    )

    // Amber pores follow the growth ribs, with a tighter pattern near the rim.
    for (let j = 0; j < 18; j++) {
      const section = 6 + (j % 5)
      const side = j * 2.399 + section * 0.2
      const ridge = 1 + 0.069 * cos(-side * 9 + section * 0.35)
      const p = offset(path[section][0], side, radius * profile[section] * ridge * 0.972, 0)
      const s = radius * (0.045 + 0.022 * sin(side * 3))
      lobes.oval(p, [s, s * 1.28, s], j % 3 ? 0x9dff27 : 0xe7ff46, 3.6, 5)
    }

    for (let j = 0; j < 9; j++) {
      const side = (tau * j) / 9
      const leaf: Ring[] = []
      const stop = 0.51 + random() * 0.33
      for (let k = 0; k <= 9; k++) {
        const t = k / 9
        const p = offset(center(0.11 + stop * t), side + 0.52 * t, radius * (0.43 + 0.86 * t), 0)
        leaf.push([
          p,
          k === 9 ? 0 : radius * (0.13 + 0.16 * sin(t * 3.1)),
          k < 4 ? 0x125746 : k < 8 ? 0x3a8f5a : 0x9bcb67,
          0.12 + 0.19 * t,
          radius * 0.106,
        ])
      }
      lobes.sweep(leaf, 6)
    }
  }

  const pods = lobes.mesh(solid, (x, y, z, phase) => {
    const f = Math.max(0, y - 0.39)
    return [
      0.041 * f * cos(phase - y + 2 * z),
      0.016 * f * sin(phase + 3 * x),
      0.029 * f * sin(phase - y + 5 * x),
    ]
  })
  return [body.mesh(), pods]
}

// Compressed fusiform body. Chromatophores run in narrow, offset bands
// along the lateral line, fading to pearl on the belly.
function dart() {
  const body = new Surface()
  const tail = new Surface()
  const random = seeded(292)
  const path: Ring[] = []
  const cobalt = 0x067aca
  const brass = 0xffb126
  const silver = 0xc7dacc
  const iris = 0xc18a45
  const charcoal = 0x101a21
  for (let i = 0; i <= 34; i++) {
    const t = i / 34
    const z = -0.46 + 1.02 * t
    const k = Math.max(0, sin(Math.PI * t)) ** 0.72 * (0.48 + 0.79 * t)
    const width = 0.142 * k + 0.032 * (1 - t)
    const depth = 0.238 * k + 0.047 * (1 - t)
    path.push([[0, 0.027 * sin(4 * t), z], width, cobalt, 0.128, depth])
  }
  body.sweep(path, 36, (p, c, theta, row) => {
    const latitude = sin(theta)
    const bar = latitude + 0.055 * sin(p.z * 7)
    const spine = latitude > 0.65
    if (latitude < -0.29) {
      c.setHex(silver)
    } else if (Math.abs(bar - 0.15) < 0.16) {
      c.setHex(0xf1b649)
    } else if (bar < 0) {
      c.setHex(0x1affea)
    } else if (spine) {
      c.setHex(0x205d76)
    } else {
      c.setHex(0x3ea2b0)
    }

    if (row < 4) {
      c.lerp(new THREE.Color(brass), 1 - row * 0.24)
    }
    if (row > 26) {
      c.lerp(new THREE.Color(0x619b9a), 0.56)
    }
    const scale = cos(row * Math.PI + theta * 18)
    c.multiplyScalar(0.77 + 0.14 * scale + 0.41 * random())
    p.x *= 1 + scale * 0.011
    p.y += 0.002 * scale
  })

  for (const sign of [-1, 1]) {
    body.oval([sign * 0.096, 0.047, 0.386], [0.018, 0.04, 0.039], iris, 0.16, 12)
    body.oval([sign * 0.106, 0.048, 0.392], [0.015, 0.029, 0.028], charcoal, 0.01, 10)

    // Gill cover and tapering pectoral fins.
    body.sweep(
      [
        [[0.086 * sign, 0.148, 0.235], 0.009, 0x406e77],
        [[0.132 * sign, 0.064, 0.205], 0.012, 0x215059],
        [[0.141 * sign, -0.057, 0.211], 0.011, 0x1a586e],
        [[0.1 * sign, -0.153, 0.24], 0.004, 0x99beb3],
      ],
      5,
    )
    body.sweep(
      [
        [[0.12 * sign, -0.008, 0.187], 0.013, 0x62877b, 0.1, 0.054],
        [[0.19 * sign, -0.023, 0.101], 0.016, 0xb99a52, 0.12, 0.07],
        [[0.284 * sign, -0.039, -0.05], 0.01, 0xd7af54, 0.12, 0.042],
        [[0.327 * sign, -0.055, -0.176], 0, 0xf5cf87],
      ],
      7,
    )

    const crest = sign > 0 ? 1 : 0.73
    body.sweep(
      [
        [[0, sign * 0.16, 0.227], 0.016, cobalt, 0.12, 0.044],
        [[0, sign * 0.21 * crest, 0.121], 0.018, 0x1f5362, 0.11, 0.081],
        [[0, sign * 0.244 * crest, -0.063], 0.013, 0x297782, 0.12, 0.083],
        [[0, sign * 0.213 * crest, -0.175], 0.008, brass, 0.19, 0.052],
        [[0, sign * 0.145 * crest, -0.336], 0, 0xffb34a],
      ],
      8,
    )
    for (let j = 0; j < 8; j++) {
      const t = j / 8
      body.sweep(
        [
          [[0, sign * crest * (0.192 - 0.05 * t), 0.151 - 0.33 * t], 0.009, 0x416972],
          [[0, sign * crest * (0.313 - 0.097 * t), 0.1 - 0.377 * t], 0.006, 0xd5913a],
          [[0, sign * crest * (0.356 - 0.14 * t), 0.057 - 0.367 * t], 0, 0xefad45],
        ],
        5,
      )
    }

    tail.sweep([
      [[0, 0, 0.05], 0.031, 0x8c8a5d, 0.12, 0.045],
      [[0, sign * 0.037, -0.072], 0.026, brass, 0.24, 0.054],
      [[0, sign * 0.124, -0.165], 0.018, 0xf3a02e, 0.22, 0.061],
      [[0, sign * 0.201, -0.216], 0.012, 0xf2b449, 0.23, 0.037],
      [[0, sign * 0.276, -0.287], 0, 0xffda71, 0.25],
    ])
  }

  const fin = tail.mesh()
  fin.position.z = -0.445
  return [body.mesh(scales), fin]
}

function crab() {
  const shell = new Surface()
  const claws = new Surface()
  const legs = new Surface()
  const random = seeded(193)
  const rust = 0xbc472c
  const ochre = 0xec9253
  const bone = 0xf0c99d
  const edge = 0x4a2124
  const mottled: Finish = (p, c, a) => {
    const spot = sin(47 * p.x + sin(26 * p.y)) * cos(48 * p.z + 2 * sin(34 * p.x))
    if (spot > 0.65 && Math.hypot(p.x, p.z) > 0.093) {
      c.lerp(new THREE.Color(bone), 0.62)
    }
    c.multiplyScalar(0.77 + 0.36 * random() + 0.095 * cos(7 * a))
  }

  for (let i = 0; i < 45; i++) {
    const a = i * 2.399
    const t = 0.12 + 0.78 * random()
    const r = 0.009 + 0.015 * random()
    shell.oval(
      [0.333 * cos(a) * t, 0.184 - 0.061 * t * t, 0.244 * sin(a) * t - 0.024],
      [r, r * 0.64, 0.87 * r],
      i % 4 === 0 ? bone : 0x943620,
      0.116,
      6,
    )
  }
  shell.sweep(
    [
      [[0, -0.117, 0], 0, 0x663b30],
      [[0, -0.069, 0], 0.266, 0x985544, 0.1, 0.22],
      [[0, -0.017, 0], 0.405, 0x6b392f, 0.11, 0.277],
      [[0, 0.046, 0], 0.435, ochre, 0.17, 0.31],
      [[0, 0.066, 0], 0.417, 0x963821, 0.16, 0.304],
      [[0, 0.106, 0], 0.353, rust, 0.17, 0.259],
      [[0, 0.154, -0.019], 0.259, 0xc4502f, 0.18, 0.183],
      [[0, 0.171, -0.027], 0.128, 0xad482a, 0.13, 0.096],
      [[0, 0.184, -0.028], 0.077, 0x883929, 0.11],
      [[0, 0.191, -0.028], 0, 0xa04c2c, 0.13],
    ],
    48,
    (p, c, a, row) => {
      p.x *= 1 + p.z * 0.48
      p.y += 0.006 * cos(8 * a) * sin(row * 0.42) * Math.min(1, Math.hypot(p.x, p.z) * 7)
      mottled(p, c, a, row)
    },
  )

  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const a = -0.16 + i * 0.271
      const x = side * 0.4 * cos(a)
      const z = 0.286 * sin(a)
      shell.sweep(
        [
          [[x * 0.88, 0.058, z * 0.86], 0.051, rust],
          [[x, 0.064, z], 0.039, ochre],
          [[x * 1.25, 0.092, z * 1.18 - 0.051], 0, bone],
        ],
        6,
        mottled,
      )
    }

    shell.sweep(
      [
        [[side * 0.195, 0.039, 0.211], 0.045, rust],
        [[side * 0.218, 0.106, 0.271], 0.026, ochre],
        [[side * 0.23, 0.116, 0.313], 0.017, edge],
      ],
      6,
    )
    shell.oval([side * 0.23, 0.116, 0.313], [0.029, 0.027, 0.036], 0x171c1c, 0.015)
    shell.sweep(
      [
        [[side * 0.054, 0, 0.224], 0.016, edge],
        [[side * 0.083, 0.046, 0.33], 0.011, rust],
        [[side * 0.119, 0.079, 0.421], 0.007, ochre],
        [[side * 0.198, 0.113, 0.508], 0, bone],
      ],
      5,
    )

    for (let i = 0; i < 4; i++) {
      const z = 0.14 - 0.108 * i
      const reach = 0.61 - 0.023 * i
      legs.sweep(
        [
          [[side * 0.2, -0.045, z], 0.05, edge],
          [[side * 0.368, -0.079, z * 1.46], 0.057, rust],
          [[side * (reach - 0.116), -0.018, z * 1.83], 0.043, ochre],
          [[side * (reach - 0.088), -0.004, z * 1.9], 0.036, edge],
          [[side * (reach - 0.075), -0.037, z * 2.08], 0.044, rust],
          [[side * (reach - 0.024), -0.169, z * 2.32], 0.024, ochre],
          [[side * reach, -0.183, z * 2.42], 0.021, edge],
          [[side * (reach + 0.048), -0.291, z * 2.69], 0, bone],
        ],
        7,
        mottled,
      )
    }

    claws.sweep(
      [
        [[side * 0.188, -0.026, 0.087], 0.064, edge],
        [[side * 0.339, -0.043, 0.189], 0.076, 0xb45028],
        [[side * 0.506, 0.003, 0.231], 0.069, ochre],
        [[side * 0.526, 0.039, 0.274], 0.062, edge],
        [[side * 0.485, 0.052, 0.344], 0.11, rust],
        [[side * 0.435, 0.066, 0.417], 0.122, 0xd95c33],
        [[side * 0.374, 0.079, 0.471], 0.089, 0xbf4223],
        [[side * 0.32, 0.086, 0.498], 0.052, 0xf29253],
        [[side * 0.212, 0.092, 0.56], 0.027, edge],
        [[side * 0.183, 0.093, 0.531], 0, 0x2d1b20],
      ],
      10,
      mottled,
    )

    claws.sweep(
      [
        [[side * 0.421, 0.075, 0.394], 0.067, rust],
        [[side * 0.352, 0.13, 0.413], 0.054, 0xda5e31],
        [[side * 0.292, 0.148, 0.411], 0.043, ochre],
        [[side * 0.209, 0.143, 0.452], 0.023, edge],
        [[side * 0.17, 0.113, 0.493], 0, 0x24141b],
      ],
      8,
      mottled,
    )
  }

  const gait = legs.mesh(solid, (x, y, z, phase) => {
    const lift = Math.max(0, -y * 2.69 + 0.09)
    const cycle = phase + Math.sign(x) * 1.57 + z * 8
    return [0.018 * lift * cos(cycle), 0.034 * lift * sin(cycle), 0.076 * lift * cos(cycle)]
  })
  return [shell.mesh(), claws.mesh(), gait]
}

function jelly() {
  const veins = new Surface()
  const veil = new Surface()
  const filaments = new Surface()
  const random = seeded(2298)

  // Fluted translucent bell. Thin radial canals converge on four folded gonads.
  const bell: Ring[] = []
  for (let i = 0; i <= 14; i++) {
    const t = i / 14
    const r = 0.464 * cos(1.571 * t)
    const tint = i === 0 ? 0xffcbe2 : i === 1 ? 0xcc89ba : i < 5 ? 0x8e37e5 : 0x9b83fa
    bell.push([[0, -0.061 + 0.398 * sin(t * 1.571), 0], r, tint, 0.36 + 0.41 * t])
  }

  veil.sweep(bell, 72, (p, c, a, j) => {
    const edge = cos(a * 18) * (1 - j / 14) ** 3
    p.y += 0.029 * edge
    p.x *= 1 + 0.042 * edge
    p.z *= 1 + 0.042 * edge
    c.multiplyScalar(0.84 + 0.158 * cos(18 * a) + 0.12 * random())
  })

  for (let i = 0; i < 4; i++) {
    const a = (tau * i) / 4
    const loop: Ring[] = []
    for (let j = 0; j <= 16; j++) {
      const t = 0.43 + j * 0.337
      loop.push([
        radial(a + 0.439 * sin(t), 0.157 + 0.073 * cos(t), 0.153 + 0.053 * cos(t)),
        0.025 + 0.013 * sin(j * 2),
        0xe394af,
        0.43,
      ])
    }
    veins.sweep(loop, 6)
  }

  for (let i = 0; i < 18; i++) {
    const a = (tau * i) / 18
    const path: Ring[] = []
    const canal: Ring[] = []
    const length = 0.53 + random() * 0.396
    for (let j = 0; j <= 16; j++) {
      const t = j / 16
      const p = radial(
        a + 0.166 * sin(t * 6 + a),
        0.41 - 0.3 * t + 0.032 * sin(11 * t + a),
        -0.042 - length * t,
      )
      p[2] -= 0.525 * t * t + 0.045 * sin(i + 7 * t) * t
      path.push([p, 0.0098 * (1 - t) + 0.003, 0xff5ced, 2.1])
      canal.push([
        radial(a + 0.056 * sin(t * 8), 0.449 * cos(t * 1.4), -0.052 + 0.382 * sin(t * 1.4)),
        0.0056 * (1 - t * 0.87),
        0xcd97b7,
        0.21,
      ])
    }
    veins.sweep(canal, 5)
    filaments.sweep(path, 5)
  }

  for (let i = 0; i < 5; i++) {
    const frill: Ring[] = []
    const a = i * 2.4
    for (let j = 0; j <= 22; j++) {
      const t = j / 22
      const p = radial(a + t * 2.97, 0.114 + 0.038 * sin(28 * t), 0.18 - 0.91 * t)
      p[2] -= 0.38 * t * t
      const width = (1.16 - t) * (0.05 + 0.019 * cos(37 * t))
      frill.push([p, width, j % 3 ? 0xb66998 : 0xe798bd, 0.28, width * 0.47])
    }
    filaments.sweep(frill, 7)
  }

  const train = filaments.mesh(solid, (x, y, z, phase) => {
    const t = Math.max(0, -y)
    return [
      0.119 * t * sin(phase + 6 * y + 2 * z),
      0.049 * t * cos(phase + 4 * z),
      0.093 * t * cos(phase + 5 * y + 3 * x),
    ]
  })

  return [veins.mesh(), train, veil.mesh(membrane)]
}

export function createTower(kind: Plant, level: number): Living {
  const { root, actor } = instance(kind + level, () => ({ coral, anemone, spore })[kind](level))
  const height = 1 + (level - 1) * 0.043
  const breadth = { coral: 1, anemone: 0.995, spore: 1.108 }[kind]
  actor.scale.set(breadth, height, breadth)

  const animate = (elapsedSeconds: number) => {
    const t = elapsedSeconds + root.position.x * 0.63 + root.position.z
    const vari = sin(root.position.x * 7 + root.position.z * 15)
    actor.rotation.y = 0.36 * vari
    if (kind === 'anemone') {
      wave(actor.children[1], t * 1.835)
    } else if (kind === 'spore') {
      wave(actor.children[1], t * 1.09)
    }
  }
  animate(0)
  return { root, animate }
}

// Distance from an ivory stripe in units of its half-width.
function marking(kind: Swimmer, x: number, y: number, z: number) {
  if (kind === 'dart') {
    // Three swept bars across the back, tapering down the flanks.
    const s = z + 0.39 * y - 0.06 * sin(9 * y)
    const distance = Math.min(Math.abs(s + 0.195), Math.abs(s - 0.03), Math.abs(s - 0.257))
    return distance / Math.max(0.01, 0.041 + 0.057 * y)
  }

  if (kind === 'crab') {
    // A pair of pale crescents follows the curve of the carapace.
    if (y < 0.064 || Math.abs(z) > 0.261) {
      return Infinity
    }
    return Math.abs(Math.abs(x) - 0.205 + 2.85 * (z + 0.018) ** 2) / 0.058
  }

  // Six petals radiate from the crown, leaving the bell translucent between them.
  const angle = Math.atan2(z, x) + 0.26 * sin(y * 9)
  return Math.abs(sin(angle * 3)) / (0.27 + 0.28 * sin(8 * y))
}

// One additional pigment buffer per species. All geometry data except color
// is shared between sizes, as are materials and the moving appendages.
const largeBodies = new Map<Swimmer, THREE.BufferGeometry>()

function largeBody(kind: Swimmer, original: THREE.BufferGeometry) {
  const cached = largeBodies.get(kind)
  if (cached) {
    return cached
  }

  const body = new THREE.BufferGeometry()
  const position = original.getAttribute('position')
  const pigment = original.getAttribute('color').clone()
  const ivory = new THREE.Color(0xffe8b7)
  const outline = new THREE.Color(0x38293f)
  const color = new THREE.Color()

  for (let i = 0; i < position.count; i++) {
    const d = marking(kind, position.getX(i), position.getY(i), position.getZ(i))
    if (d >= 1.64) {
      continue
    }
    color
      .fromBufferAttribute(pigment, i)
      .lerp(outline, 0.84 * (1 - THREE.MathUtils.smoothstep(d, 1.16, 1.64)))
      .lerp(ivory, 1 - THREE.MathUtils.smoothstep(d, 0.69, 1.11))
    pigment.setXYZ(i, color.r, color.g, color.b)
  }

  body.setIndex(original.index)
  body.setAttribute('position', position)
  body.setAttribute('normal', original.getAttribute('normal'))
  body.setAttribute('color', pigment)
  largeBodies.set(kind, body)
  return body
}

export function createEnemy(kind: Swimmer, variant: Variant = 'standard'): Living {
  if (kind === 'puffer') {
    return createPuffer(variant)
  }
  if (kind === 'eel') {
    return createEel(variant)
  }
  if (kind === 'manta') {
    return createManta(variant)
  }

  const { root, actor } = instance(kind, { dart, crab, jelly }[kind])
  const appendage = actor.children[1]
  const size = variantScale(variant)

  if (variant === 'large') {
    const body = actor.children[kind === 'jelly' ? 2 : 0] as THREE.Mesh
    body.geometry = largeBody(kind, body.geometry)
    actor.scale.setScalar(size)
  }

  const animate = (elapsedSeconds: number) => {
    const t = elapsedSeconds + root.id * 0.43
    if (kind === 'dart') {
      actor.position.y = size * (0.54 + 0.067 * sin(t * 3.08))
      actor.rotation.x = 0.055 * cos(t * 3.08)
      actor.rotation.y = 0.079 * sin(t * 13)
      actor.rotation.z = 0.119 * sin(t * 4.1)
      appendage.rotation.y = 0.712 * sin(t * 13 - 1.2)
      appendage.rotation.z = 0.16 * cos(t * 13 - 1.2)
    } else if (kind === 'crab') {
      actor.position.y = size * (0.38 + 0.009 * sin(t * 16))
      actor.rotation.z = 0.021 * cos(t * 8)
      actor.rotation.y = 0.026 * sin(t * 8)
      appendage.rotation.x = 0.063 * sin(t * 3.61)
      wave(actor.children[2], t * 9.31)
    } else {
      const pulse = sin(t * 3.52)
      actor.position.y = size * (1.075 + 0.087 * cos(t * 3.52))
      actor.scale.set(1 + 0.116 * pulse, 1 - 0.093 * pulse, 1 + 0.116 * pulse).multiplyScalar(size)
      actor.rotation.z = 0.083 * sin(t * 2.13)
      actor.rotation.x = 0.213 + 0.084 * cos(t * 3.52)
      wave(appendage, t * 3.52)
    }
  }
  animate(0)
  return { root, animate }
}
