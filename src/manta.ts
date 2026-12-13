import * as THREE from 'three'
import type { Variant } from './game.ts'
import { Surface, scaledFish, scales, seeded, wave, type Living, type Ring } from './marine.ts'

const { abs, cos, sin } = Math
const { smoothstep } = THREE.MathUtils
const halfSpan = 1.225
const midnight = 0x111634
const indigo = 0x3444a0
const turquoise = 0x37e9fb
const pearl = 0xffebc9
const belly = 0xabcbd3

// One continuous airfoil from tip to tip. The thick, rounded center flattens
// into swept pectoral fins, with a small notch just behind each eye.
function disc(body: Surface) {
  const rings: Ring[] = []
  const random = seeded(572)
  const ink = new THREE.Color(midnight)
  const blue = new THREE.Color(0x247fcb)
  const cream = new THREE.Color(pearl)
  const adult = new THREE.Color()
  const cyan = new THREE.Color(turquoise)
  const underside = new THREE.Color(belly)
  const steps = 32

  for (let i = -steps; i <= steps; i++) {
    const x = (halfSpan * i) / steps
    rings.push([[x, 0, 0], 1, indigo, 0.22 + 0.47 * (i / steps) ** 4])
  }

  body.sweep(rings, 56, (p, color, angle) => {
    const span = abs(p.x) / halfSpan
    const chord = (1 + sin(angle)) * 0.5
    const notch = 0.054 * Math.exp(-(((span - 0.239) / 0.067) ** 2))
    const leading = 0.554 - 0.69 * span ** 1.49 - notch
    const trailing = -0.136 - 0.453 * (1 - span) ** 2.83 - 0.096 * sin(Math.PI * span) ** 2
    const shoulder = Math.exp(-((span * 4.33) ** 2))
    const thickness = (0.046 + 0.093 * shoulder) * (1 - span ** 1.62) ** 0.69
    const camber = 0.031 * sin(Math.PI * chord) * (1 - span ** 4) + 0.068 * span ** 3

    p.z = trailing + (leading - trailing) * chord
    p.y = camber + cos(angle) * thickness * (0.46 + chord)

    const rim = Math.max(smoothstep(chord, 0.938, 0.994), 1 - smoothstep(chord, 0.018, 0.084))
    const edge = Math.max(rim * (0.2 + 0.8 * span), smoothstep(span, 0.842, 1))
    const brightness = 0.91 + random() * 0.18
    if (cos(angle) < 0) {
      color.copy(underside).lerp(blue, 0.83 * span ** 1.7)
      // Five pairs of gill openings on the underside.
      if (span > 0.035 && span < 0.167 && chord > 0.36 && chord < 0.65) {
        color.lerp(ink, 0.58 * Math.max(0, cos(112 * chord + span * 8)))
      }
    } else {
      color.lerp(ink, 0.24 + 0.54 * shoulder).lerp(blue, 0.44 * span)
      const saddle = abs(chord - 0.685 + 0.17 * sin(4.7 * span))
      const patch = (width: number) =>
        (1 - smoothstep(saddle, width * 0.45, width)) *
        smoothstep(span, 0.034, 0.159) *
        (1 - smoothstep(span, 0.22, 0.6))
      adult.copy(color).lerp(cream, patch(0.165))
      color.lerp(cyan, patch(0.094) * 0.79)

      const dots = cos(53 * span + 3 * chord) * sin(28 * chord - 7 * span)
      if (span > 0.23 && span < 0.86 && chord > 0.19 && chord < 0.83) {
        adult.lerp(cream, smoothstep(dots, 0.59, 0.966))
        color.lerp(cyan, smoothstep(dots, 0.78, 0.966))
      }
      body.mark(adult.lerp(cyan, edge).multiplyScalar(brightness))
    }

    color.lerp(cyan, edge).multiplyScalar(brightness)
  })
}

function head(body: Surface) {
  const cream = new THREE.Color(pearl)
  // Wide horizontal mouth tucked between the two rolled cephalic lobes.
  body.oval([0, 0.009, 0.529], [0.179, 0.05, 0.036], 0x0a1028, 0.025, 20)
  body.oval([0, -0.033, 0.523], [0.178, 0.023, 0.056], belly, 0.11, 18)

  for (const side of [-1, 1]) {
    body.oval([side * 0.221, 0.029, 0.439], [0.068, 0.078, 0.089], midnight, 0.1)
    body.oval([side * 0.274, 0.043, 0.462], [0.024, 0.031, 0.031], turquoise, 0.36)
    body.oval([side * 0.283, 0.047, 0.471], [0.021, 0.025, 0.023], 0x050b22, 0.035)

    const lobes: Ring[] = []
    for (let j = 0; j <= 13; j++) {
      const t = j / 13
      const x = side * (0.181 + 0.074 * sin(2.84 * t))
      const y = 0.012 - 0.062 * sin(t * 4.5) + 0.039 * t
      const width = 0.089 * (1 - t ** 2.61)
      lobes.push([[x, y, 0.407 + 0.403 * t], width, indigo, 0.17 + 0.41 * t, width * 0.55])
    }
    body.sweep(lobes, 14, (p, color, a, row) => {
      const curl = cos(a) * side
      p.y += (1 - row / 13) * (0.061 * curl ** 2 + 0.054 * curl)
      if (sin(a) < 0) {
        color.setHex(belly)
      } else if (curl > 0.52 || row > 10) {
        color.setHex(turquoise)
        body.mark(cream)
      }
    })
  }
}

function tail(body: Surface) {
  body.sweep([
    [[0, 0, -0.344], 0.046, midnight, 0.13, 0.152],
    [[0, 0.098, -0.424], 0.034, indigo, 0.18, 0.116],
    [[0, 0.17, -0.492], 0.017, 0x2573ca, 0.31, 0.064],
    [[0, 0.208, -0.576], 0, turquoise, 0.63],
  ])

  const whip: Ring[] = []
  for (let i = 0; i <= 24; i++) {
    const t = i / 24
    const spread = 0.082 * sin(5.46 * t) * t
    const r = 0.043 * (1 - t) ** 4 + 0.012 * (1 - t ** 4)
    whip.push([
      [spread, 0.033 - 0.16 * t, -0.42 - 0.916 * t],
      r,
      t < 0.34 ? midnight : t < 0.67 ? indigo : turquoise,
      t,
    ])
  }
  body.sweep(whip, 8)
}

function model() {
  const body = new Surface()
  disc(body)
  head(body)
  tail(body)

  const ray = body.mesh(scales, (x, _y, z, phase) => {
    const span = abs(x) / halfSpan
    const bend = phase - 2.03 * span + 1.38 * z
    const trail = smoothstep(-z, 0.45, 1.39)
    return [
      0.149 * trail * sin(phase + 4.8 * z),
      0.438 * span ** 1.76 * sin(bend) + 0.071 * trail * cos(phase + 5 * z),
      0.063 * span ** 2 * cos(bend),
    ]
  })

  // Draw the tips inward on both halves of the stroke to keep the wing
  // from visibly stretching as it rises. The central disc barely moves.
  const geometry = ray.geometry
  const base = geometry.getAttribute('position')
  const tuck = new THREE.BufferAttribute(new Float32Array(base.count * 3), 3)
  for (let i = 0; i < base.count; i++) {
    const x = base.getX(i)
    tuck.setX(i, -0.142 * Math.sign(x) * (abs(x) / halfSpan) ** 3.16)
  }

  const deformations = geometry.morphAttributes.position!
  deformations.push(tuck)

  // Bake matching normal deltas so the wet highlights follow the wing.
  geometry.morphAttributes.normal = deformations.map((delta) => {
    const pose = new THREE.BufferGeometry()
    const positions = base.clone()
    for (let i = 0; i < base.count; i++) {
      positions.setXYZ(
        i,
        base.getX(i) + delta.getX(i),
        base.getY(i) + delta.getY(i),
        base.getZ(i) + delta.getZ(i),
      )
    }

    pose.setAttribute('position', positions)
    pose.setIndex(geometry.index)
    pose.computeVertexNormals()
    const normals = pose.getAttribute('normal')
    const rest = geometry.getAttribute('normal')
    for (let i = 0; i < normals.array.length; i++) {
      normals.array[i] -= rest.array[i]
    }
    return normals
  })

  ray.updateMorphTargets()
  return [ray]
}

export function createManta(variant: Variant, formScale = 1, id = 0): Living {
  const { root, actor, size } = scaledFish('manta', variant, model)
  actor.scale.multiplyScalar(formScale)
  const ray = actor.children[0] as THREE.Mesh

  const animate = (elapsedSeconds: number) => {
    const t = elapsedSeconds * 2.92 + id * 0.53
    actor.position.y = size * (0.8 + 0.057 * sin(t + 0.51))
    actor.rotation.x = 0.067 * cos(t + 0.23)
    actor.rotation.z = 0.048 * sin(0.5 * t)
    wave(ray, t)
    ray.morphTargetInfluences![2] = sin(t - 2.09) ** 2
  }

  animate(0)
  return { root, animate }
}
