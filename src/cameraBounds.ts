import { MathUtils } from 'three'
import { bounds, type Point } from './layout.ts'

export const overheadTilt = 0.13

// Fit the near corners too, where the perspective view is narrowest.
export function overviewPose(aspect: number, fov: number) {
  const portrait = aspect < 1
  const width = portrait ? bounds.z : bounds.x
  const height = portrait ? bounds.x : bounds.z
  const slope = Math.tan(MathUtils.degToRad(fov / 2))
  const distance =
    height * Math.sin(overheadTilt) + Math.max(width / aspect, height * Math.cos(overheadTilt)) / slope

  return { distance, yaw: portrait ? -Math.PI / 2 : 0 }
}

export function cameraBounds(aspect: number, fov: number, tilt: number, yaw: number) {
  // Project a slightly inset viewport onto the seabed at unit camera distance.
  // The outer few percent of the screen can still show the fog at the edges.
  const slope = Math.tan(MathUtils.degToRad(fov / 2))
  const sin = Math.sin(yaw)
  const cos = Math.cos(yaw)
  let minX = Infinity,
    maxX = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity
  for (const y of [-0.92, 0.92]) {
    const depth = Math.cos(tilt) - y * slope * Math.sin(tilt)
    const forward = (y * slope) / depth
    const halfWidth = (0.9 * aspect * slope * Math.cos(tilt)) / depth
    for (const right of [-halfWidth, halfWidth]) {
      const x = right * cos - forward * sin
      const z = -right * sin - forward * cos
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x)
      minZ = Math.min(minZ, z)
      maxZ = Math.max(maxZ, z)
    }
  }

  const maxDistance = Math.min((2 * bounds.x) / (maxX - minX), (2 * bounds.z) / (maxZ - minZ))

  function constrain(p: Point, distance: number) {
    function axis(value: number, extent: number, min: number, max: number) {
      const low = -extent - min * distance
      const high = extent - max * distance
      if (low > high) {
        return (low + high) / 2
      }
      return MathUtils.clamp(value, low, high)
    }

    return { x: axis(p.x, bounds.x, minX, maxX), z: axis(p.z, bounds.z, minZ, maxZ) }
  }

  return { maxDistance, constrain }
}
