import { DataTexture, LinearFilter, MathUtils } from 'three'
import type { Turret } from './game.ts'
import { bounds } from './layout.ts'

// Linear RGB irradiance. Bake the overlapping pools in world space so the
// water pass only needs one texture sample regardless of the turret count.
const pigment = {
  sponge: [1, 0.62, 0.09],
  maw: [1, 0.12, 0.06],
  veil: [0.55, 0.94, 0.08],
  reed: [0.07, 0.76, 0.89],
  clam: [0.12, 0.98, 0.7],
  orchid: [0.9, 0.18, 0.67],
  coral: [1, 0.29, 0.055],
  drum: [0.035, 0.96, 0.66],
  urchin: [0.085, 0.42, 1],
  anemone: [0.68, 0.095, 1],
  spore: [0.35, 0.86, 0.08],
}

// Linear filtering gives the smooth 6.8-unit pools a 27-texel diameter.
const resolution = 4
const radius = 3.4 * resolution

export function turretLight(extent = bounds) {
  const width = extent.x * 2 * resolution
  const height = extent.z * 2 * resolution
  const pixels = new Uint8ClampedArray(width * height * 4)
  const texture = new DataTexture(new Uint8Array(pixels.buffer), width, height)
  texture.minFilter = texture.magFilter = LinearFilter
  texture.needsUpdate = true
  const planted = new Map<Turret, number>()
  let settling = false

  function paint(turret: Turret, strength: number) {
    const cx = (turret.x + extent.x) * resolution - 0.5
    const cy = (turret.z + extent.z) * resolution - 0.5
    const [r, g, b] = pigment[turret.kind]
    for (let y = Math.max(0, Math.ceil(cy - radius)); y <= Math.min(height - 1, cy + radius); y++) {
      for (let x = Math.max(0, Math.ceil(cx - radius)); x <= Math.min(width - 1, cx + radius); x++) {
        const d = ((x - cx) ** 2 + (y - cy) ** 2) / (radius * radius)
        if (d >= 1) {
          continue
        }
        const light = (128 * strength * (1 - d) ** 3) / (1 + 3 * d)
        const i = (y * width + x) * 4
        pixels[i] += light * r
        pixels[i + 1] += light * g
        pixels[i + 2] += light * b
      }
    }
  }

  function update(turrets: readonly Turret[] | null, time: number) {
    // The menu binds Three's empty sampler, preserving the expedition's baked light.
    // A new expedition passes an empty list and actually clears the map.
    if (turrets === null) {
      return null
    }

    if (!settling && turrets.length === planted.size && turrets.every((turret) => planted.has(turret))) {
      return texture
    }

    for (const turret of planted.keys()) {
      if (!turrets.includes(turret)) {
        planted.delete(turret)
      }
    }
    pixels.fill(0)
    settling = false
    for (const turret of turrets) {
      const start = planted.get(turret) ?? time
      planted.set(turret, start)
      const strength = MathUtils.smoothstep(time - start, 0, 0.65)
      settling ||= strength < 1
      paint(turret, strength)
    }
    texture.needsUpdate = true
    return texture
  }

  return { texture, update }
}
