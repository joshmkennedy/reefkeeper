import { Surface, seeded, skin, tau, type Point, type Ring } from '../marine.ts'
import { cos, sin, PI, pow, line, poses, tissue, type Stage, type Tint } from './tissue.ts'

// Single-sided wet glass with soft transmission between overlapping filaments.
const glass = skin(0.65, 0xafdfff, 92)
const finish = glass.onBeforeCompile
glass.onBeforeCompile = (shader, renderer) => {
  finish.call(glass, shader, renderer)
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
    outgoingLight += vColor.rgb*(.22+.59*fresnel) + .18*fresnel*vec3(.35,.73,1.);
    float attenuation = smoothstep(.47,1.,vColor.b) * smoothstep(.08,.64,vColor.g);
    outgoingLight *= 1. - .39 * attenuation;
    diffuseColor.a = min(1.,opacity+.17*fresnel-.13*attenuation);
    #include <opaque_fragment>
  `,
  )
}

const colours = {
  sapphire: [0x07143c, 0x123785, 0x2264ff, 0x59bcff, 0xa7eaff],
  violet: [0x180d3c, 0x45217b, 0x9447ec, 0xca80ff, 0xffcaff],
}

export function comet(level: Stage, tint: Tint) {
  const [shell, base, blue, rim, ice] = colours[tint]
  const body = new Surface()
  const chargeSpines: number[] = []
  const random = seeded(211)
  body.oval([0, 0.384, 0], [0.536, 0.353, 0.444], shell, 0.39, 36, (p, c, a) => {
    c.multiplyScalar(0.79 + 0.19 * sin(10 * a) + 0.29 * random())
  })

  function surface(a: number, lat: number, r: number): Point {
    return [0.53 * cos(a) * cos(lat) * r, 0.384 + 0.35 * sin(lat) * r, 0.44 * sin(a) * cos(lat) * r]
  }
  for (let i = 0; i < 206; i++) {
    const a = i * 2.39996
    const lat = -0.54 + i * 0.009
    const p = surface(a, lat, 0.92)
    const q = surface(a, lat, 1.28 + 0.32 * random())
    q[0] -= 0.095 + lat * 0.089
    q[1] += 0.09 + lat * 0.06
    const barb: Ring[] = []
    for (let j = 0; j <= 6; j++) {
      const u = j / 6
      const point = line(p, q, u)
      point[0] += 0.036 * sin(PI * u)
      point[1] -= 0.041 * sin(PI * u)
      const pigment = j === 0 ? shell : j < 3 ? base : j < 6 ? blue : i % 3 ? rim : ice
      barb.push([point, 0.03 * (1 - u) ** 1.6 + 0.0007, pigment, 0.23 + u * u * 0.77])
    }
    // Opposite sides of the shell, clear of the lashing plume.
    if (i === 108 || i === 125) {
      chargeSpines.push(body.vertexCount + (barb.length - 1) * 6)
    }
    body.sweep(barb, 6, (_, c, theta) => c.multiplyScalar(0.94 + 0.54 * cos(3 * theta)))
  }
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32 + 0.044 * sin(i * 1.63)
    const sway = 0.042 * cos(2.52 * i)
    const reach = 1.34 + 0.38 * random()
    const q = surface(a + sway, -0.68, reach)
    q[1] = 0.011
    const foot = tint === 'sapphire' ? 0x37e7fd : rim
    body.sweep(
      [
        [surface(a, -0.46, 0.92), 0.034, shell],
        [surface(a, -0.53, 1.18), 0.021, blue],
        [surface(a + sway * 0.7, -0.57, 1.23 + (reach - 1.34) * 0.42), 0.016, blue, 0.54],
        [surface(a + sway, -0.65, 1.28 + (reach - 1.34) * 0.77), 0.012, rim, 0.42],
        [q, 0.008, foot, 0.62],
      ],
      6,
    )
    const pad = 0.021 + 0.006 * sin(i * 3.38)
    body.oval(q, [pad, 0.016, pad], foot, 0.79, 7)
    for (let j = 0; j < 3; j++) {
      const b = 0.014 + 0.007 * (j === 1 ? 1 : 0) + 0.004 * cos(3 * a)
      const p = surface(a + 0.045 * j, -0.2 + 0.246 * j + 0.095 * cos(a * 5), 1.012)
      body.oval(p, [b, b, b], j === 1 ? rim : blue, 1.22, 6, (_, c, angle, k) => {
        c.multiplyScalar(0.24 + 1.09 * sin((PI * k) / 6) ** 3 + 0.11 * cos(angle))
      })
    }
  }

  const tail = poses((pose) => {
    const s = new Surface()
    const rng = seeded(7171)
    const n = 24 + level * 8
    for (let i = 0; i < n; i++) {
      const a = i * 2.4
      const d = Math.sqrt((i + 0.5) / n)
      const z = 0.32 * d * sin(a)
      const x = 0.335 * d * cos(a)
      const start: Point = [x, 0.595 - 0.115 * d * d, z]
      const len = (1.02 + 0.075 * level) * (0.71 + 0.58 * rng())
      const thick = i % 5 === 0
      const w = thick ? 0.021 : 0.0055 + 0.008 * rng()
      const path: Ring[] = []
      for (let j = 0; j <= 17; j++) {
        const u = j / 17
        const arc = sin(PI * u)
        const curl = 0.117 * sin(6.1 * u + a + pose * 0.85) * u
        let px = x * (1 - u) + len * (-0.68 * u - 0.18 * arc + 0.09 * sin(a * 3 + u * 5) * arc)
        let py = start[1] + len * (0.81 * u + 0.19 * arc) + 0.52 * x * u + curl
        let pz = z * (1 + 1.27 * u) + 0.112 * sin(8 * u + 2 * a + pose) * u
        if (pose === 1) {
          // Draw past rest, away from the target. The ends hook down and
          // the bundle narrows so the pull also reads from directly above.
          px = x * (1 - u) - (1.34 + 0.55 * (len - 0.9)) * u - 0.1 * arc
          py = start[1] + 0.12 * u + arc * (0.49 + x * 0.36) + 0.095 * sin(7 * u + a) * u
          pz = z * (1 - 0.32 * u) + 0.064 * sin(9 * u + a) * u
        } else if (pose === 4) {
          // A whip passes above its root instead of collapsing through it.
          px = x * (1 - u) + 0.29 * arc - 0.14 * u
          py = start[1] + (1.18 + 0.32 * (len - 1)) * u
          pz = z * (1 - 0.48 * u)
        } else if (pose >= 2) {
          const spread = pose === 2 ? 0 : 1
          px = x * (1 - u) + (1.09 + spread * (len - 1)) * u - 0.12 * arc
          py = start[1] * (1 - u) + (0.89 + spread * (x + 0.2)) * u + arc * (0.33 + 0.19 * x) + spread * curl
          pz = z * (1 - u + spread * u * 1.9) + 0.088 * sin(a * 2) * arc
        }
        const width = w * (0.58 + 0.72 * pow(1 - u, 8) + 0.56 * arc) * (1 - pow(u, 4)) + 0.0008
        const pigment = j < 3 ? base : j < 11 ? blue : j < 16 ? rim : ice
        const light =
          0.27 + 1.36 * u + (thick ? 0.74 : 0) + (pose === 2 ? 0.42 * u : pose === 1 ? 1.14 * u * u : 0)
        path.push([[px, py, pz], width, pigment, light, width * (thick ? 0.36 : 0.66)])
      }
      s.sweep(path, thick ? 7 : 4, (_, c, angle, j) => {
        c.multiplyScalar(0.72 + 0.31 * cos(2 * angle) + 0.22 * sin(j * 0.75 + a))
        if (thick && cos(angle) > 0.98) {
          c.multiplyScalar(2.6)
        }
      })
      if (i % 3 === 0) {
        for (let j = 4; j < 14; j += 3) {
          const [p, r] = path[j]
          const b = 0.014 * (1 - j / 23)
          s.oval([p[0], p[1], p[2] + r], [b, b, b], ice, 1.8, 5)
        }
      }
    }
    return s
  }, 4)
  tail.material = glass
  const shellMesh = body.mesh(tissue)
  shellMesh.geometry.userData.chargeSpines = chargeSpines
  return [shellMesh, tail]
}
