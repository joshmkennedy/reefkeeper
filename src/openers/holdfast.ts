import { radial, offset, Surface, seeded, tau, type Ring } from '../marine.ts'
import { cos, sin, tissue, type Form } from './tissue.ts'

// The rock and encrusting life form one continuous skirt under the animal.
// Keep the edge irregular, with a few tall outcrops against the root.
export function holdfast(kind: Form) {
  const s = new Surface()
  const coral = kind === 'staghorn'
  const bare = kind === 'comet'
  const rng = seeded(coral ? 572 : bare ? 946 : 172)
  const root = coral ? 0xb33418 : 0x167759
  const algae = [0x364751, 0x624353, 0x254548, 0x735055, 0x486663]
  const bed: Ring[] = []
  for (let j = 0; j < 10; j++) {
    const u = j / 9
    const radius = bare ? 0.29 : coral ? 0.545 : 0.43
    bed.push([[0, 0.005 + (bare ? 0.11 : 0.27) * u, 0], radius * (1 - u ** 2) ** 0.44, algae[j % 5], 0.09])
  }
  s.sweep(
    bed,
    57,
    (p, c, a) => {
      const wave = sin(5 * a) + 0.42 * sin(13 * a) + 0.28 * cos(23 * a)
      const w = 1 + wave * 0.087
      p.x *= w
      p.z *= w
      p.y += rng() * 0.046 - 0.031 + 0.03 * wave
      c.multiplyScalar(0.4 + rng() * 0.57)
    },
    true,
  )
  for (let i = 0; !bare && i < 19; i++) {
    const a = (tau * i) / 19
    const r = 0.43 + rng() * (coral ? 0.13 : 0.18)
    const w = (coral ? 0.033 : 0.046) + rng() * 0.031
    s.sweep(
      [
        [radial(a, 0.12, 0.28), w * 1.5, root],
        [radial(a + 0.13, 0.27, 0.215 + rng() * 0.09), w * 1.73, root],
        [radial(a - 0.03, 0.39, 0.145), w * 1.23, coral ? algae[i % 5] : 0x2c8652],
        [radial(a + 0.08, r - 0.06, 0.049), w * 0.96, coral ? algae[i % 5] : 0x426c3d],
        [radial(a, r, 0.01), w * 0.74, algae[i % 5]],
        [radial(a + 0.08, r + 0.044, -0.014), 0, algae[i % 5]],
      ],
      7,
    )
  }
  for (let i = 0; coral && i < 8; i++) {
    const a = 2.399 * i
    const p = radial(a, 0.34 + rng() * 0.14, 0.078)
    for (let j = 0; j < 3; j++) {
      const w = 0.018 + 0.035 * rng()
      const h = 0.051 + rng() * 0.113
      const base = offset(p, a + 2.1 * j, 0.062, 0)
      const lip = offset(base, a, 0.067, h)
      const ochre = i % 4 === 0
      s.sweep(
        [
          [base, w * 1.4, 0x21343b],
          [offset(lip, a, -0.016, -0.037), w, ochre ? 0xb4533a : 0x356968],
          [lip, w * 0.93, ochre ? 0xe28e58 : 0x83ac9c, 0.33],
          [offset(lip, a, 0.002, 0.003), w * 0.6, 0xa68360],
          [offset(lip, a, 0, -0.026), w * 0.43, 0x17152b],
        ],
        7,
        undefined,
        true,
      )
    }
  }
  // Cushions of red algae spread up the coral in asymmetric clusters.
  for (let i = 0; coral && i < 10; i++) {
    const a = 2.4 * i
    const height = 0.07 + rng() * 0.18
    for (let j = 0; j < 11; j++) {
      const t = j / 10
      const r = 0.59 - t * 0.28 + rng() * 0.083
      const w = 0.024 + rng() * 0.057
      const p = radial(a + 0.37 * rng(), r, 0.031 + t * height)
      s.oval(p, [w, w * 1.25, w], [0xa84462, 0x633961, 0x396c5d, 0x80245d][i % 4], 0.23, 7)
    }
  }

  for (let i = 0; !bare && i < 79; i++) {
    const a = i * 2.4
    const r = 0.34 + 0.39 * rng()
    const w = 0.018 + (coral ? 0.074 : 0.103) * rng() ** 2
    const p = radial(a, r, Math.max(0, (0.491 - r) * 0.91))
    s.oval(p, [w, w * 0.79, w * 0.84], algae[i % 5], 0.13, 6, (pt, c) => {
      pt.y += w * (rng() - 0.5) * 0.38
      c.multiplyScalar(0.44 + 0.85 * rng())
    })
  }
  return s.mesh(tissue)
}
