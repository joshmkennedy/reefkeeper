import { DataTexture, LinearFilter, MathUtils } from 'three'
import type { Tower } from './game.ts'
import { bounds } from './layout.ts'

// Linear RGB irradiance. Bake the overlapping pools in world space so the
// water pass only needs one texture sample regardless of the tower count.
const pigment = {
  coral: [1, 0.29, 0.055],
  anemone: [0.68, 0.095, 1],
  spore: [0.35, 0.86, 0.08],
}

const resolution = 8
const width = bounds.x * 2 * resolution
const height = bounds.z * 2 * resolution
const radius = 3.4 * resolution

export function towerLight() {
  const pixels = new Uint8ClampedArray(width * height * 4)
  const texture = new DataTexture(new Uint8Array(pixels.buffer), width, height)
  texture.minFilter = texture.magFilter = LinearFilter
  texture.needsUpdate = true
  const planted = new Map<Tower, number>()
  let settling = false

  function paint(tower: Tower, strength: number) {
    const cx = (tower.x + bounds.x) * resolution - 0.5
    const cy = (tower.z + bounds.z) * resolution - 0.5
    const [r, g, b] = pigment[tower.kind]
    for (let y = Math.max(0, Math.ceil(cy - radius)); y <= Math.min(height - 1, cy + radius); y++) {
      for (let x = Math.max(0, Math.ceil(cx - radius)); x <= Math.min(width - 1, cx + radius); x++) {
        const d = ((x - cx) ** 2 + (y - cy) ** 2) / (radius * radius)
        const light = (128 * strength * Math.max(0, 1 - d) ** 3) / (1 + 3 * d)
        const i = (y * width + x) * 4
        pixels[i] += light * r
        pixels[i + 1] += light * g
        pixels[i + 2] += light * b
      }
    }
  }

  function update(towers: readonly Tower[], time: number) {
    if (!settling && towers.length === planted.size && towers.every((tower) => planted.has(tower))) {
      return
    }

    for (const tower of planted.keys()) {
      if (!towers.includes(tower)) {
        planted.delete(tower)
      }
    }
    pixels.fill(0)
    settling = false
    for (const tower of towers) {
      const start = planted.get(tower) ?? time
      planted.set(tower, start)
      const strength = MathUtils.smoothstep(time - start, 0, 0.65)
      settling ||= strength < 1
      paint(tower, strength)
    }
    texture.needsUpdate = true
  }

  return { texture, update }
}
