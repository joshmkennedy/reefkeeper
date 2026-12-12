import { Color, Float32BufferAttribute, MathUtils } from 'three'
import type { Variant } from './game.ts'
import {
  Surface,
  scaledFish,
  scales,
  seeded,
  tau,
  wave,
  type Living,
  type Point,
  type Ring,
} from './marine.ts'

const { cos, sin, PI } = Math
const length = 2.25
const nose = 1.125

// t runs from the blunt muzzle to the narrow caudal tip.
function section(t: number) {
  const snout = Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - t / 0.13) ** 2))
  const taper = Math.max(0, 1 - t ** 1.63)
  const radius = snout * taper ** 0.71
  return {
    z: nose - length * t,
    y: 0.021 * sin(PI * t) - 0.022 * cos(PI * t * 2),
    width: radius * (0.181 - 0.061 * t),
    height: radius * (0.176 + 0.047 * sin(PI * t)),
  }
}

// The travelling wave grows towards the tail. Rotate each cross-section with
// the slope of its spine so the outside flank stretches while the inside folds.
function undulate(x: number, _y: number, z: number, phase: number): Point {
  const t = (nose - z) / length
  const amplitude = 0.026 + 0.272 * t ** 2
  const frequency = tau * 1.13
  const angle = phase - frequency * t
  const slope = (0.544 * t * sin(angle) - amplitude * frequency * cos(angle)) / length
  return [amplitude * sin(angle), 0.034 * t * sin(angle + 1.6), x * slope]
}

function eel() {
  const skin = new Surface()
  const random = seeded(817)
  const flank: Ring[] = []
  const fin: Ring[] = []
  const pearl = new Color(0xf3f0c7)
  const belly = new Color(0x85b9a3)
  const back = new Color(0x0a2937)
  const adult = new Color()

  // Sample the rounded tip of the snout more closely than the trunk.
  for (let i = 72; i >= 0; i--) {
    const t = (i / 72) ** 1.36
    const { width, height, y, z } = section(t)
    flank.push([[0, y, z], width, 0x127477, 0.19, height])
    if (t < 0.155) {
      continue
    }

    // The long, low dorsal membrane joins the caudal fin without a notch.
    const spread = Math.max(0, sin((PI * (t - 0.155)) / 0.845)) ** 0.47
    const crest = (0.082 + 0.096 * t) * spread * (1 + 0.044 * sin(157 * t))
    fin.push([[0, y + height * 0.86 + crest * 0.44, z], 0.023 * spread, 0x2a8581, 0.23, 0.66 * crest])
  }

  skin.sweep(flank, 32, (point, color, angle, row) => {
    const latitude = sin(angle)
    const t = (nose - point.z) / length
    color.lerp(back, MathUtils.smoothstep(latitude, 0.04, 0.87))
    color.lerp(belly, MathUtils.smoothstep(-latitude, 0.28, 0.93))

    const speck = sin(19 * angle + row * 2) * cos(67 * t - angle * 8)
    const brightness = 0.87 + 0.24 * random() + 0.12 * speck
    // Irregular, swept ivory bars appear only on the larger adults.
    if (t > 0.105 && t < 0.89) {
      const bar = Math.abs(sin(PI * (7.1 * t + 0.29 * latitude + 0.055 * sin(11 * angle + t * 14))))
      const shade = 1 - MathUtils.smoothstep(bar, 0.18, 0.52)
      adult.copy(color).lerp(pearl, shade * MathUtils.smoothstep(latitude, -0.59, 0.3))
      skin.mark(adult.multiplyScalar(brightness))
    }
    color.multiplyScalar(brightness)
  })

  skin.sweep(fin, 10, (_point, color, angle, row) => {
    color.lerp(back, 0.45 * (1 - sin(angle)))
    color.lerp(pearl, 0.51 * MathUtils.smoothstep(sin(angle), 0.73, 1))
    color.multiplyScalar(row % 2 ? 0.92 : 1.16)
  })

  for (const side of [-1, 1]) {
    // A luminous lateral line runs from just behind the eye to the tail.
    const stripe: Ring[] = []
    for (let i = 0; i <= 58; i++) {
      const t = 0.104 + 0.885 * (i / 58)
      const { width, height, y, z } = section(t)
      const angle = 0.52 + 0.11 * sin(13 * t) + 0.16 * sin(t * PI)
      const radius = 0.017 * (1 - t ** 5) * Math.min(1, i / 3)
      stripe.push([
        [side * width * cos(angle), y + height * sin(angle), z],
        radius,
        0xe6ff44,
        1.77 + 0.47 * cos(11 * t),
      ])
    }
    skin.sweep(stripe, 6)

    const head = section(0.085)
    const x = head.width * 0.925 * side
    const y = head.y + 0.059
    skin.oval([x, y, head.z], [0.021, 0.039, 0.043], 0xb2cf71, 0.45, 12)
    skin.oval([x + 0.011 * side, y, head.z + 0.006], [0.017, 0.028, 0.032], 0x02191d, 0.02, 12)
    skin.oval([x + 0.024 * side, y + 0.012, head.z + 0.013], [0.005, 0.008, 0.008], 0xeaffea, 0.91, 7)

    const jaw: Ring[] = []
    for (let i = 0; i <= 12; i++) {
      const t = i / 12
      const h = section(0.001 + 0.121 * t)
      const angle = -0.18 - 0.16 * sin(PI * t)
      jaw.push([[side * h.width * cos(angle), h.y + h.height * sin(angle), h.z], 0.0065, 0x092128])
    }
    skin.sweep(jaw, 5)

    // Short, raked pectoral fins behind the gill opening.
    skin.sweep(
      [
        [[side * 0.158, 0.012, 0.728], 0.012, 0x19505c, 0.12, 0.031],
        [[side * 0.207, -0.018, 0.658], 0.016, 0x367773, 0.13, 0.063],
        [[side * 0.245, -0.045, 0.545], 0.009, 0x5e9f88, 0.23, 0.048],
        [[side * 0.257, -0.078, 0.485], 0, 0xb8c97e],
      ],
      8,
    )
  }

  const mesh = skin.mesh(scales, undulate)
  // Tilt specular highlights with the same two wave phases as the skin.
  const position = mesh.geometry.getAttribute('position')
  const normal = mesh.geometry.getAttribute('normal')
  mesh.geometry.morphAttributes.normal = [0, PI / 2].map((phase) => {
    const delta = new Float32BufferAttribute(new Float32Array(position.count * 3), 3)
    for (let i = 0; i < position.count; i++) {
      const slope = undulate(1, 0, position.getZ(i), phase)[2]
      delta.setXYZ(i, -normal.getZ(i) * slope, 0, normal.getX(i) * slope)
    }
    return delta
  })
  return [mesh]
}

export function createEel(variant: Variant): Living {
  const { root, actor, size } = scaledFish('eel', variant, eel)

  const animate = (elapsedSeconds: number) => {
    const t = elapsedSeconds + root.id * 0.32
    actor.position.y = size * (0.6 + 0.044 * sin(t * 2.19))
    actor.rotation.x = 0.049 * cos(t * 2.19)
    actor.rotation.z = 0.088 * sin(t * 3.54)
    wave(actor.children[0], t * 6.63)
  }
  animate(0)
  return { root, animate }
}
