import * as THREE from 'three'
import type { Variant } from './game.ts'
import {
  Surface,
  instance,
  scales,
  seeded,
  solid,
  tau,
  type Living,
  type Point,
  type Ring,
} from './marine.ts'

const { sin, cos, PI } = Math
const ink = 0x172026
const ochre = 0xc57121
const honey = 0xffb332
const ivory = 0xffedbd

// The forehead is fuller than the tail. Pigment and spine roots follow the
// same elliptical cross sections, including the taper at the caudal peduncle.
function profile(u: number) {
  const girth = Math.sqrt(Math.max(0, 1 - u * u)) * (1 + 0.18 * u)
  return { z: 0.018 + 0.53 * u, width: 0.343 * girth, depth: 0.316 * girth }
}

function trunk(large: boolean) {
  const body = new Surface()
  const random = seeded(52891)
  const rings: Ring[] = []
  for (let i = 0; i <= 36; i++) {
    const { z, width, depth } = profile(-cos((PI * i) / 36))
    rings.push([[0, 0, z], width, ochre, 0.16, depth])
  }

  const back = new THREE.Color(0x684427)
  const throat = new THREE.Color(0xffdb99)
  const amber = new THREE.Color(honey)
  const outline = new THREE.Color(0x463630)
  const cream = new THREE.Color(ivory)
  body.sweep(rings, 52, (p, c, angle) => {
    const flank = sin(angle)
    const saddle = 0.5 + 0.5 * cos(18 * p.z + 0.48 * sin(12 * p.x))
    c.lerp(back, THREE.MathUtils.smoothstep(flank, -0.19, 0.94) * (0.66 + 0.34 * saddle))
    c.lerp(throat, 1 - THREE.MathUtils.smoothstep(flank, -0.65, -0.31))

    // Staggered, dark-edged orange ocelli on the back and upper flanks.
    const band = Math.round((p.z + 0.36) / 0.148)
    const theta = (angle * 10) / tau + 0.5 * (band % 2) + 0.09 * sin(27 * p.z)
    const d = Math.hypot((theta - Math.round(theta)) * 3.7, (p.z + 0.36 - band * 0.148) / 0.055)
    if (flank > -0.36 && p.z < 0.325 && p.z > -0.421) {
      c.lerp(outline, 1 - THREE.MathUtils.smoothstep(d, 1.06, 1.4))
      c.lerp(amber, 1 - THREE.MathUtils.smoothstep(d, 0.65, 1.03))
    }

    if (large && flank > -0.3) {
      // An ivory horseshoe arcs across the shoulders of the mature fish.
      const distance = Math.abs(p.z - 0.153 + 1.47 * p.x ** 2)
      c.lerp(outline, 1 - THREE.MathUtils.smoothstep(distance, 0.082, 0.114))
      c.lerp(cream, 1 - THREE.MathUtils.smoothstep(distance, 0.042, 0.077))
    }
    c.multiplyScalar(0.87 + 0.24 * random())
  })

  // Stagger the short, backwards-swept spines and leave the face bare.
  for (let row = 0; row < 8; row++) {
    const u = -0.78 + row * 0.18
    const { z, width, depth } = profile(u)
    const count = Math.round((13 * width) / 0.343)
    for (let i = 0; i < count; i++) {
      const angle = ((i + 0.5 * (row % 2) + 0.22 * random()) * tau) / count
      const top = sin(angle)
      if (top < -0.84 || (Math.abs(top) < 0.24 && Math.abs(z - 0.09) < 0.155)) {
        continue
      }
      const length = (0.054 + 0.047 * random()) * (0.84 + 0.16 * top)
      const at = (r: number): Point => [
        (width + r) * cos(angle),
        (depth + r) * top,
        z + r * (u * 0.54 - 0.48),
      ]
      body.sweep(
        [
          [at(-0.014), 0.025, 0x77452a],
          [at(0.013), 0.019, 0xf0a137, 0.18],
          [at(length), 0, ivory, 0.28],
        ],
        5,
      )
    }
  }

  // The narrow openings just in front of the pectoral fins are the gills.
  for (const side of [-1, 1]) {
    body.sweep(
      [
        [[side * 0.303, 0.105, 0.203], 0.002, ochre],
        [[side * 0.341, 0.035, 0.157], 0.012, 0x4f2d22],
        [[side * 0.339, -0.056, 0.153], 0.009, 0x522e24],
        [[side * 0.31, -0.107, 0.169], 0.002, ochre],
      ],
      5,
    )
    body.oval([side * 0.079, 0.083, 0.521], [0.014, 0.012, 0.012], 0x492d1f, 0.05, 6)
  }

  // An exposed split beak, with a narrow dark gap between the dental plates.
  body.oval([0, -0.026, 0.53], [0.099, 0.067, 0.046], 0x934221)
  body.oval([0, -0.031, 0.564], [0.077, 0.026, 0.033], 0x351c20, 0.02)
  for (const side of [-1, 1]) {
    body.oval([0.029 * side, -0.005, 0.565], [0.032, 0.026, 0.047], ivory, 0.18)
  }
  body.oval([0, -0.053, 0.565], [0.055, 0.022, 0.035], 0xeebd72, 0.16)

  // Small opposing dorsal and anal fins sit just ahead of the tail.
  for (const side of [-1, 1]) {
    const h = side > 0 ? 0.335 : -0.299
    body.sweep(
      [
        [[0, h * 0.39, -0.316], 0.022, 0x7d4425, 0.09, 0.087],
        [[0, h * 0.7, -0.338], 0.017, ochre, 0.12, 0.085],
        [[0, h * 0.9, -0.381], 0.012, honey, 0.19, 0.071],
        [[0, h * 0.97, -0.409], 0.009, 0x764423, 0.11, 0.053],
        [[0, h, -0.422], 0.003, 0xffda83, 0.21, 0.045],
      ],
      9,
      undefined,
      true,
    )
  }

  return body.mesh(scales)
}

// Keep the eyes spherical as the abdomen expands. The two glints are offset
// from the pupil so the direction of gaze reads from the overhead camera.
function eye() {
  const surface = new Surface()
  surface.oval([0, 0, -0.016], [0.093, 0.091, 0.075], 0x522e1a, 0.08, 14)
  surface.oval([0, 0, 0.012], [0.081, 0.08, 0.069], ink, 0.035, 14)
  surface.oval([0, 0, 0.041], [0.069, 0.068, 0.053], 0xe89d35, 0.22, 14)
  surface.oval([0, 0.003, 0.062], [0.046, 0.052, 0.039], 0x061322, 0.02, 14)
  surface.oval([-0.016, 0.025, 0.095], [0.014, 0.014, 0.008], 0xe1ffff, 0.69, 7)
  surface.oval([0.023, -0.014, 0.095], [0.006, 0.006, 0.005], 0x91e9ff, 0.47, 6)
  return surface.mesh(scales)
}

function fin(tail: boolean) {
  const surface = new Surface()
  const length = tail ? 0.395 : 0.234
  const span = tail ? 0.176 : 0.102
  const path: Ring[] = []
  for (const [t, breadth, thickness, pigment] of [
    [-0.05, 0.23, 0.025, 0x76411e],
    [0.21, 0.36, 0.021, 0xb9581a],
    [0.58, 0.81, 0.014, honey],
    [0.79, 1, 0.012, 0xf9c45f],
    [0.9, 0.92, 0.01, 0x674229],
    [0.97, 0.68, 0.006, 0xffc453],
    [1, 0, 0, ivory],
  ]) {
    path.push([[0, 0, -t * length], thickness, pigment, 0.19, span * breadth])
  }
  surface.sweep(path, 12)
  for (let i = -3; i <= 3; i++) {
    const f = i / 3
    const y = span * f
    surface.sweep(
      [
        [[0, y * 0.13, -0.08 * length], 0.007, ochre],
        [[0, y * 0.68, -0.57 * length], 0.006, 0xfeb643],
        [[0, y * 0.91, -(0.99 - 0.14 * f * f) * length], 0.002, ivory],
      ],
      4,
    )
  }
  return surface.mesh(solid)
}

function model(large: boolean) {
  const iris = eye()
  const paddle = fin(false)
  const tail = fin(true)
  tail.position.z = -0.445
  return [trunk(large), tail, iris, iris.clone(), paddle, paddle.clone()]
}

export function createPuffer(variant: Variant): Living {
  const large = variant === 'large'
  const size = large ? 1.22 : 1
  const { root, actor } = instance('puffer-' + variant, () => model(large))
  const [body, tail, leftEye, rightEye, leftFin, rightFin] = actor.children
  const eyes = [leftEye, rightEye]
  const fins = [leftFin, rightFin]
  actor.scale.setScalar(size)

  let puff = 0
  let previous = 0
  const animate = (time: number, active = false) => {
    const dt = Math.max(0, time - previous)
    previous = time
    puff = THREE.MathUtils.damp(puff, active ? 1 : 0, active ? 9 : 5, dt)
    const t = time + root.id * 0.43
    const breath = 0.016 * sin(t * 4.5)
    const width = 1 + puff * 0.46 + breath
    const depth = 1 + puff * 0.54 + breath
    body.scale.set(width, depth, 1)

    actor.position.y = size * (0.75 + 0.048 * sin(2.87 * t) + 0.04 * puff)
    actor.rotation.x = 0.048 * cos(2.87 * t)
    actor.rotation.y = 0.063 * sin(t * 9)
    actor.rotation.z = 0.083 * sin(t * 3.6)
    tail.rotation.y = (0.53 + 0.18 * puff) * sin(9 * t - 1.1)
    tail.rotation.z = 0.15 * cos(t * 5.3)

    for (let i = 0; i < 2; i++) {
      const side = i * 2 - 1
      const beat = t * 19 + 0.3 * side
      eyes[i].position.set(side * 0.221 * width, 0.123 * depth, 0.386)
      eyes[i].rotation.set(-0.36 + 0.043 * cos(1.9 * t), side * (0.69 + 0.065 * sin(t * 1.8)), 0, 'YXZ')
      fins[i].position.set(side * 0.326 * width, -0.012 * depth, 0.102)
      fins[i].rotation.set(
        0.29 * cos(beat),
        -side * (0.71 + 0.41 * sin(beat)),
        side * 0.38 * cos(beat),
        'YXZ',
      )
    }
  }

  animate(0)
  return { root, animate }
}
