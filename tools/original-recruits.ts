// Retired recruit models remain available in the desktop comparison viewer only.
import * as THREE from 'three'
import { rooted, type Recruit } from '../src/species.ts'
import { rootedModel } from '../src/rootedModels.ts'
import {
  Surface, instance, wave, seeded, radial, offset, solid, tau,
  type Ring, type Finish, type Living,
} from '../src/marine.ts'
import { rigAnemone, rigPod, type Arm } from '../src/turretMotion.ts'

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
    body.oval(radial(a, r, 0.045), [size, size * (0.43 + random() * 0.57), size * 0.8], color, 0.045, 7, crag)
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

function anemone(level: number) {
  const body = colony(731)
  const random = seeded(4511)
  const crown = new Surface()
  const arms: Arm[] = []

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
    const sides = 7
    arms.push({ first: crown.vertexCount, path, sides, angle: a, row })
    crown.sweep(path, sides, (_p, c, a) => c.multiplyScalar(0.85 + 0.14 * cos(a * 2) + 0.17 * random()))
  }
  const tentacles = crown.mesh(solid, (x, y, z, phase) => {
    const t = Math.max(0, y - 0.58)
    const bend = phase - 5 * y + 4 * x - 3 * z
    return [t * 0.084 * sin(bend), t * 0.036 * cos(bend + 1.5), t * 0.066 * cos(bend)]
  })
  return [body.mesh(), rigAnemone(tentacles, arms)]
}

function spore(level: number) {
  const body = colony(311)
  const random = seeded(568)
  const lobes = new Surface()
  const tubes: number[] = []
  const sides = 36
  let rim = 0

  // Tubular ascidians with ribbed, flaring siphons and a deep, luminous aperture.
  for (let i = 0; i < 4 + level; i++) {
    tubes.push(lobes.vertexCount)
    const a = i * 2.39996
    const reach = i === 0 ? 0.05 : 0.51 + random() * 0.173
    const height = i === 0 ? 1.855 : 0.91 + 0.685 * random()
    const radius = i === 0 ? 0.288 : 0.143 + random() * 0.083
    const path: Ring[] = []
    const center = (t: number) =>
      radial(a + 0.24 * sin(t * 4), reach * t ** 0.76, 0.095 + t * (height - 0.095))
    const profile = [0.46, 0.53, 0.68, 0.72, 0.85, 0.98, 1, 0.96, 0.87, 0.69, 0.57, 0.62, 0.52, 0.39, 0.21, 0]
    const sections = [
      0, 0.12, 0.22, 0.34, 0.45, 0.57, 0.65, 0.71, 0.8, 0.875, 0.932, 0.981, 1, 0.976, 0.888, 0.83,
    ]
    if (i === 0) {
      rim = sections.indexOf(1) * sides
    }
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
      sides,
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
  return [body.mesh(), rigPod(pods, tubes, rim, sides)]
}

// The reef under a turning crown stays put. All six share a single static
// colony instead of baking rocks and tube sponges into every animated pose.
let reefFoot: THREE.Mesh | undefined

export function originalRecruit(kind: Recruit, level: number): Living {
  if (rooted(kind)) {
    const model = rootedModel(kind, level)
    reefFoot ??= colony(572).mesh()
    model.root.add(reefFoot.clone())
    return model
  }
  const { root, actor } = instance(kind + level, () => ({ anemone, spore })[kind](level))
  const height = 1 + (level - 1) * 0.043
  const breadth = { anemone: 0.995, spore: 1.108 }[kind]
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
