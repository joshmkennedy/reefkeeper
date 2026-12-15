import { Surface, radial, tau, type Point, type Ring } from '../marine.ts'
import { cos, sin, PI, pow, poses, type Stage } from './tissue.ts'
import { Color } from 'three'

const rim = new Color(0x9ff868)
const vein = new Color(0x11efa9)
const waterLine = new Color(0xa7fff5)

// Closed blades with a concave centre, scalloped lip and paired lines
// of bioluminescent pores. Outside leaves curl away from the drum.
function blade(s: Surface, a: number, lift: number, outside: boolean, level: Stage) {
  const at = (u: number, v: number, face: number): Point => {
    const arch = sin(PI * u)
    const width =
      (0.004 + (outside ? 0.26 : 0.153) * pow(arch, 0.72)) *
      (1 - (outside ? 0.64 : 0.28) * u) *
      (1 + 0.083 * sin(43 * u + 3 * a))
    const hook = Math.max(0, (u - 0.65) / 0.35)
    const curl = hook * 4.3
    const x = outside
      ? 0.23 + (0.91 + 0.054 * cos(5 * a)) * Math.min(u, 0.65) + 0.133 * sin(curl)
      : 0.43 - 0.31 * u + 0.141 * sin(PI * u * 1.14)
    const y = outside
      ? 0.152 +
        (0.45 + 0.081 * sin(4 * a) + 0.052 * (level - 1)) * sin(Math.min(u, 0.65) * 2.417) ** 1.76 -
        0.112 * (1 - cos(curl))
      : 0.29 + 0.47 * u + 0.256 * arch + 0.06 * lift * arch
    const z = v * width + 0.046 * arch
    const lip = (-0.083 + 0.014 * sin(47 * u)) * v * v * arch
    const angle = lift * (0.24 + 0.76 * u)
    const dx = x - 0.43
    const dy = y - 0.29 + lip + face * (0.006 + 0.013 * arch + 0.013 * pow(Math.abs(face), 12))
    const r = outside ? x : 0.43 + dx * cos(angle) + dy * sin(angle)
    const h = outside
      ? dy + 0.29
      : 0.29 +
        dy * cos(angle) -
        dx * sin(angle) +
        0.41 * Math.max(lift, 0) * u ** 1.6 +
        0.18 * Math.min(lift, 0) * u * u
    const twist = outside ? 0.45 * u : -0.38 * u - 0.48 * lift * u
    const dir = a + twist
    return [r * cos(dir) - z * sin(dir), h, r * sin(dir) + z * cos(dir)]
  }

  const rings: Ring[] = []
  const rows = outside ? 32 : 20
  for (let j = 0; j <= rows; j++) {
    rings.push([[0, j, 0], 1, 0x00594a, 0.25 + (j / rows) ** 3 * 0.84 + Math.max(0, lift) * 0.45])
  }
  s.sweep(rings, 16, (p, c, theta, j) => {
    const u = j / rows
    const v = sin(theta)
    p.set(...at(u, v, cos(theta) * (outside ? 1 : -1)))
    c.multiplyScalar(0.46 + 0.5 * u + 0.24 * sin(30 * u - 7 * Math.abs(v)))
    c.lerp(vein, 0.53 * pow(Math.abs(cos(theta)), 18) * u)
    c.lerp(rim, (0.12 + 0.74 * u) * pow(Math.abs(v), 11))
    if (j === rows) {
      c.lerp(rim, 0.88)
    }
  })
  if (outside) {
    for (let i = 0; i < 3; i++) {
      const p = at(0.22 + i * 0.125, 0, 1)
      const b = 0.016 + 0.012 * sin(0.51 + i * 1.13)
      s.oval(p, [b, b * 1.53, b], 0x00fac6, 1.85, 7)
    }
  }
}

export function tideDrum(level: Stage) {
  const body = poses((pressed) => {
    const s = new Surface()
    for (let i = 0; i < 6; i++) {
      blade(s, ((i + 0.5) * tau) / 6, 0, true, level)
    }
    s.oval([0, 0.31, 0], [0.47, 0.15, 0.47], 0x035d53, 0.3, 31, (p, c, a) => {
      c.multiplyScalar(0.67 + 0.25 * sin(a * 12) + 0.2 * sin(p.y * 26))
    })

    const rings: Ring[] = []
    for (let j = 0; j <= 14; j++) {
      const u = j / 14
      const h = 0.43 + 0.39 * sin(PI * 0.5 * u) + pressed * (0.066 * sin(u * PI) - 0.37 * u ** 2)
      rings.push([
        [0, h, 0],
        (0.432 + 0.049 * pressed) * cos(PI * 0.5 * u),
        j < 3 ? 0x027679 : 0x02dfcc,
        0.42 + 0.52 * u + pressed * (1.39 * sin(PI * u) - 0.9 * u),
      ])
    }
    s.sweep(
      rings,
      48,
      (p, c, a, j) => {
        const f = sin(25 * p.x + cos(19 * p.z)) * cos(18 * p.z + sin(23 * p.x))
        c.multiplyScalar(0.69 + 0.12 * sin(a * 12) + 0.2 * f)
        if (j > 3) {
          c.lerp(waterLine, pow(1 - Math.abs(f), 9) * 0.87)
        }
      },
      true,
    )

    // Flexible siphon opens under pressure, between the two forward leaves.
    const aperture = 0.045 + 0.028 * pressed
    s.sweep(
      [
        [[0.29, 0.31, 0], 0.114, 0x005c47],
        [[0.42, 0.324, 0], 0.102, 0x00875c],
        [[0.54, 0.331, 0], aperture, 0x0ca282],
        [[0.58, 0.34, 0], aperture * 1.19, 0x3dffd5, 0.66 + pressed],
        [[0.593, 0.343, 0], aperture * 0.78, 0x048979],
        [[0.517, 0.332, 0], 0.004, 0x001a24],
      ],
      18,
    )

    // A scalloped collar becomes more pronounced as the colony grows.
    for (let i = 0; i < level * 6; i++) {
      const a = (i * tau) / (level * 6)
      const r = 0.064 + 0.02 * cos(5 * a)
      s.oval(radial(a, 0.391, 0.234), [r, 0.144, r], 0x075747, 0.32, 8)
      s.oval(radial(a, 0.453, 0.263), [r * 0.48, r * 0.76, r * 0.48], 0x14edca, 1.5, 6)
    }
    return s
  }, 1)

  const petal = poses((pose) => {
    const s = new Surface()
    blade(s, 0, [0, 1.12, -0.3][pose], false, level)
    return s
  }, 2)
  const parts = [body]
  for (let i = 0; i < 6; i++) {
    const paddle = petal.clone()
    paddle.scale.set(1 + 0.04 * cos(5 * i), 1 + 0.041 * sin(4 * i), 1 + 0.051 * sin(i * 7))
    paddle.rotation.y = (-i * tau) / 6
    parts.push(paddle)
  }
  return parts
}
