import { Surface, radial, seeded, tau, type Point, type Ring } from '../marine.ts'
import { cos, sin, line, poses, tissue, type Stage } from './tissue.ts'

// Amber tissue has a cool reflection at the surface and refracted gold
// underneath. The lower edge stays brilliant as a branch turns away.
const amber = tissue.clone()
amber.onBeforeCompile = (shader, renderer) => {
  tissue.onBeforeCompile(shader, renderer)
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    if (vColor.g > .19) {
      float facing = clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float rim = pow(1. - facing, 1.45);
      float pool = smoothstep(.19, .85, -normal.y);
      float depth = .5 + .5*sin(7.*normal.y+cell*.42+normal.x*2.);
      vec3 honey = vec3(1., .32, .016) * (.12+.54*pool+.25*depth);
      float glint = max(0.,dot(normal,normalize(vec3(-.49,.76,.6)+.14*sin(q*.75))));
      vec3 reflection = vec3(.96,1.13,1.2) * pow(glint,26.) * 2.45;
      float glimmer = pow(max(0.,dot(normal,normalize(vec3(.34,-.8,.73)))),10.);
      outgoingLight = honey + vColor.a * (
        vec3(1.,.63,.084) * (.89*rim+.37*pool+.35*glimmer) + .085 * vec3(1.,.36,.02)) + reflection;
    } else {
      float pore = smoothstep(.82, .96, sin(q.x+q.y)*cos(q.z-q.y));
      outgoingLight *= 1. + detail*(-.24*ridge - .74*pore + .16*fibre);
      outgoingLight += vColor.rgb * vec3(.13,.09,.05)*detail*ridge;
    }
    #include <opaque_fragment>
  `,
  )
}

export function staghorn(level: Stage) {
  const foot = new Surface()
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    foot.sweep(
      [
        [[0, 0.55, 0], 0.065, 0xb1260a],
        [radial(a, 0.132, 0.31), 0.099, 0x902115],
        [radial(a + 0.14, 0.275, 0.195), 0.062, 0xb53819],
        [radial(a + 0.22, 0.36, 0.097), 0.01, 0x73442e],
      ],
      6,
    )
  }
  foot.sweep(
    [
      [[0, 0.12, 0], 0.205, 0x661930],
      [[0, 0.25, 0], 0.19, 0x8c2215],
      [[-0.04, 0.46, 0], 0.14, 0xaf2c12, 0.36],
      [[0, 0.68, 0], 0.11, 0xd3390c, 0.47],
      [[0, 0.8, 0], 0, 0xff5209],
    ],
    13,
  )

  // Keep the branches in different depth planes so they read from above.
  const leaders: Point[] = [
    [0.84, 0.97, 0.06],
    [-0.8, 1.12, 0.2],
    [-0.025, 1.57, -0.13],
    [-0.44, 1.28, -0.64],
    [0.47, 1.18, 0.61],
  ]
  const origins: Point[] = [
    [0, 0.44, 0],
    [-0.04, 0.49, 0],
    [0, 0.64, 0],
    [0, 0.51, 0],
    [0, 0.55, 0],
  ]
  const ends: number[] = []
  const meshes = [
    foot.mesh(tissue),
    ...leaders.map((end, i) =>
      poses((pose) => {
        const s = new Surface()
        const random = seeded(892 + i * 17)
        const base = origins[i]
        const bearing = Math.atan2(end[2], end[0])
        const main = i < 3
        const tip: Point = [end[0], end[1] + 0.09 * (level - 1), end[2]]
        // Four cardinal strikes let the branch tips reach a moving swimmer
        // without rotating the trunk or its roots. +X is the study pose.
        const energy = pose >= 2 ? 1 : pose === 1 ? 0.5 : 0
        const dx = pose === 2 ? 1 : pose === 4 ? -1 : 0
        const dz = pose === 3 ? 1 : pose === 5 ? -1 : 0
        const bend = (p: Point): Point => {
          const t = Math.min(1, Math.hypot(p[0] - base[0], p[1] - base[1], p[2] - base[2]) / 0.94)
          const gather = pose === 1 ? 0.35 * t * t : 0
          const snap = pose >= 2 ? t * t : 0
          const along = dx * p[0] + dz * p[2]
          const reach = snap * (0.46 + 0.18 * along)
          return [
            p[0] * (1 - gather - 0.32 * snap) + reach * dx,
            p[1] + 0.45 * gather - snap * 0.19 * along,
            p[2] * (1 - gather - 0.32 * snap) + reach * dz,
          ]
        }

        function branch(from: Point, to: Point, r: number, bulb: number) {
          const curve = (t: number) => {
            const p = line(from, to, t)
            p[1] -= 1.19 * r * sin(3.14 * t)
            p[2] += 0.63 * r * sin(6.28 * t)
            return bend(p)
          }
          const rings: Ring[] = []
          for (let j = 0; j <= 7; j++) {
            const t = j / 7
            rings.push([
              curve(t),
              r * (1 - 0.57 * t + 0.062 * sin(8 * t) + 0.21 * (1 - t) ** 3),
              j < 2 ? 0xcf310e : j < 6 ? 0xec3808 : 0xff6308,
              0.23 + t * (0.58 + energy * 0.25),
            ])
          }
          s.sweep(rings, r > 0.08 ? 20 : 10, (p, c, a, j) => {
            const fluting = cos(4 * a + (3 * j) / 7)
            const [x, y, z] = rings[j][0]
            p.set(
              x + (p.x - x) * (1 + 0.14 * fluting),
              y + (p.y - y) * (1 + 0.14 * fluting),
              z + (p.z - z) * (1 + 0.14 * fluting),
            )
            c.multiplyScalar(0.92 + 0.41 * fluting + 0.13 * random())
          })
          // Tiny open corallites interrupt the ridged skin.
          const n = r > 0.08 ? 10 : 3
          for (let j = 0; j < n; j++) {
            const t = (j + 0.5) / n
            const a = 2.4 * j + bearing
            const d = r * (1 - 0.54 * t)
            const socket = (depth: number): Point => {
              const p = curve(t)
              p[0] += d * cos(a) * depth
              p[1] += d * 0.48 * depth
              p[2] += d * sin(a) * depth
              return p
            }
            const b = 0.23 * r
            s.sweep(
              [
                [socket(0.59), b * 1.4, 0xc83614],
                [socket(1.11), b, 0xff5d0c, 0.53],
                [socket(1.14), b * 0.62, 0xff8a1a, 0.75],
                [socket(0.99), 0, 0x6d130a],
              ],
              7,
            )
          }
          const p = curve(1)
          if (r > 0.08 && pose === 0) {
            // Use the two poles of the amber bud to locate its living center.
            ends.push(s.vertexCount)
          }
          s.oval(
            p,
            [bulb, bulb * (0.93 + 0.22 * random()), bulb],
            0xffa709,
            main && r > 0.08 ? 1.85 + energy * 1.36 : 0.91 + energy * 0.51,
            11,
            (v, _c, _a, j) => {
              v.x += (bulb * 0.13 * cos(bearing) * (j - 3)) / 3
            },
          )
        }

        branch(base, tip, main ? 0.116 : 0.084, main ? 0.098 : 0.062)
        for (let j = 0; j < level + 1; j++) {
          const t = 0.37 + j * 0.137
          const p = line(base, tip, t)
          const radius = main ? 0.116 : 0.084
          p[1] -= 1.19 * radius * sin(3.14 * t)
          p[2] += 0.63 * radius * sin(6.28 * t)
          const a = bearing + (j % 2 ? -1 : 1) * (1.05 + 0.36 * random())
          const length = (main ? 0.34 : 0.22) * (0.79 + 0.43 * random())
          const q: Point = [
            p[0] + cos(a) * length,
            p[1] + length * (0.62 + random() * 0.75),
            p[2] + sin(a) * length,
          ]
          branch(p, q, 0.055, 0.053)
          if (main || j === 0) {
            const fork = line(p, q, 0.57)
            branch(
              fork,
              [fork[0] + 0.14 * cos(a + 1.6), fork[1] + 0.13, fork[2] + 0.14 * sin(a + 1.6)],
              0.033,
              0.032,
            )
            if (main && j === 1) {
              branch(
                fork,
                [fork[0] + 0.17 * cos(a - 1.3), fork[1] + 0.1, fork[2] + 0.17 * sin(a - 1.3)],
                0.028,
                0.029,
              )
            }
          }
        }
        return s
      }, 5),
    ),
  ]
  for (const [i, first] of ends.entries()) {
    meshes[i + 1].material = amber
    meshes[i + 1].geometry.userData.bud = [first, first + 6 * 11]
    meshes[i + 1].geometry.userData.axis = leaders[i]
  }
  return meshes
}
