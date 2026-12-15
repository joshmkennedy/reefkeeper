import { Surface, offset, radial, seeded, tau, type Ring } from '../marine.ts'
import { rigAnemone, rigPod, type Arm } from '../turretMotion.ts'
import { cos, sin, PI, tissue, type Stage } from './tissue.ts'

// Each strand retains the ring layout expected by the existing directional
// rig. The bulbs gather and stretch with their own tentacles during a shot.
export function tideAnemone(stage: Stage) {
  const crown = new Surface()
  const arms: Arm[] = []
  const random = seeded(4511)
  const sides = 8
  const count = 34 + stage * 7
  for (let i = 0; i < count; i++) {
    const row = i % 3
    const a = i * 2.39996
    const curl = 0.37 + 0.53 * random()
    const reach = 0.85 - row * 0.23 + 0.12 * random()
    const height = 0.35 + row * 0.31 + 0.22 * random() + 0.034 * stage
    const phase = random() * tau
    const width = 0.043 + 0.023 * random()
    const path: Ring[] = []
    for (let j = 0; j <= 20; j++) {
      const t = j / 20
      const kink = sin(7 * t + phase)
      const d = (0.38 - 0.088 * row) * (1 - t) + reach * t + t * kink * 0.067
      const p = radial(
        a + curl * t + 0.096 * kink,
        d,
        0.548 + height * t + 0.096 * sin(PI * t * 1.4) + 0.092 * t * cos(phase + t * 6),
      )
      const bulb = Math.exp(-(((t - 0.9) / 0.072) ** 2))
      const r = width * (1 - 0.68 * t + 0.24 * bulb)
      const pigment =
        t < 0.23 ? 0x411454 : t < 0.54 ? 0x9424b8 : t < 0.8 ? 0xe32ab7 : t < 0.93 ? 0xff4eb2 : 0xffbada
      path.push([p, j === 20 ? 0 : r, pigment, 0.19 + 1.28 * t * t + 1.76 * bulb])
    }
    arms.push({ first: crown.vertexCount, path, sides, angle: a, row })
    crown.sweep(path, sides, (_, c, theta, j) => {
      c.multiplyScalar(0.82 + 0.26 * cos(3 * theta + j * 0.23) + 0.11 * cos(1.6 * j + phase))
    })
  }
  return rigAnemone(
    crown.mesh(tissue, (x, y, z, phase) => {
      const t = Math.max(0, y - 0.58)
      const bend = phase - 5 * y + 4 * x - 3 * z
      return [t * 0.084 * sin(bend), t * 0.036 * cos(bend + 1.5), t * 0.066 * cos(bend)]
    }),
    arms,
  )
}

// A raised collar around a recessed siphon. The inner fold, ribs and spore
// blisters are part of the moving tube so they follow inflation and recoil.
export function sporePod(stage: Stage) {
  const pods = new Surface()
  const tubes: number[] = []
  const sides = 32
  const random = seeded(568)
  const profile = [0.45, 0.63, 0.88, 1, 0.98, 0.85, 0.62, 0.48, 0.52, 0.59, 0.53, 0.39, 0.34, 0.26, 0]
  const heights = [0, 0.23, 0.39, 0.55, 0.63, 0.74, 0.82, 0.9, 0.94, 0.98, 1, 0.984, 0.94, 0.86, 0.85]
  const colors = [
    0x092f38, 0x16594c, 0x228443, 0x4ca62b, 0x77d72b, 0x66c32d, 0x20843c, 0x368633, 0x81bf2a, 0xc4ed47,
    0xffed89, 0xadce29, 0x4a6e0b, 0x0d381d, 0x061d22,
  ]
  for (let i = 0; i < 3 + stage; i++) {
    tubes.push(pods.vertexCount)
    const a = i * 2.39996
    const reach = i === 0 ? 0.04 : 0.51 + random() * 0.19
    const height = i === 0 ? 1.69 + 0.074 * stage : 0.88 + 0.55 * random()
    const radius = i === 0 ? 0.343 : 0.155 + 0.079 * random()
    const center = (u: number) =>
      radial(a + 0.21 * sin(4 * u), reach * u ** 0.83, 0.119 + u * (height - 0.119))
    const rings: Ring[] = heights.map((u, j) => [
      center(u),
      radius * profile[j],
      colors[j],
      j < 8 ? 0.19 + 0.42 * u : j < 10 ? 0.72 : j === 10 ? 2.04 : 0.08,
    ])
    pods.sweep(
      rings,
      sides,
      (p, c, theta, j) => {
        const [x, , z] = rings[j][0]
        const ridge = cos(8 * theta + 0.54 * j)
        p.x += (p.x - x) * 0.105 * ridge
        p.z += (p.z - z) * 0.105 * ridge
        p.y += 0.015 * sin(8 * theta + 0.5 * j)
        c.multiplyScalar(0.83 + 0.22 * ridge + 0.09 * random())
      },
      true,
    )
    for (let k = 0; k < 8; k++) {
      const a0 = (k * tau) / 8
      const fin: Ring[] = []
      for (let j = 0; j <= 10; j++) {
        const t = j / 10
        const u = 0.11 + 0.69 * t
        const p = center(u)
        const r = radius * (0.49 + 0.61 * sin(t * 2.5))
        const angle = a0 + t * 0.57
        p[0] += r * cos(angle)
        p[2] += r * sin(angle)
        fin.push([
          p,
          radius * (0.065 + 0.14 * sin(PI * t)) * (1 - t ** 7),
          t < 0.38 ? 0x0d4b3c : t < 0.75 ? 0x308455 : 0x9acf42,
          0.18 + t * 0.18,
          radius * 0.075,
        ])
      }
      pods.sweep(fin, 6)
      for (let j = 0; j < 3; j++) {
        const [origin, w] = fin[5 + j]
        const a = a0 + (5 + j) * 0.057
        const p = offset(origin, a, w * 0.64, 0)
        const b = radius * (0.077 - 0.015 * j)
        pods.oval(p, [b, b * 1.48, b], 0xd1ff51, 2.38, 6)
      }
    }
  }
  return rigPod(
    pods.mesh(tissue, (x, y, z, phase) => {
      const u = Math.max(0, y - 0.39)
      return [
        0.041 * u * cos(phase - y + 2 * z),
        0.016 * u * sin(phase + 3 * x),
        0.029 * u * sin(phase - y + 5 * x),
      ]
    }),
    tubes,
    heights.indexOf(1) * sides,
    sides,
  )
}
