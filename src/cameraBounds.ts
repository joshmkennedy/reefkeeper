import { MathUtils } from 'three'
import { bounds, currentReef, type Point } from './layout.ts'

export const overheadTilt = 0.13

export function openingPose(aspect: number, map = currentReef) {
  if (map.id === 'temple') {
    return { target: { x: -12.7, z: 0.35 }, distance: MathUtils.clamp(37 / aspect, 23.5, 36), tilt: 0.72 }
  }
  // Look just beyond the first gate. Limiting the horizontal span keeps gates
  // near a side wall visible above the minimap, even on an ultrawide display.
  const wide = map.id === 'kelp' || map.id === 'ember'
  const distance = wide ? Math.min(31, 41 / aspect) : Math.min(24, 29 / aspect)
  const path = map.routes[0]
  const lead = Math.min(path.length - 1, Math.round(distance * Math.min(1, aspect)))
  return { target: path[lead], distance, tilt: wide ? 0.48 : 0.56 }
}

// Fit the near corners too, where the perspective view is narrowest.
export function overviewPose(aspect: number, fov: number, extent = bounds) {
  // Keep the longer side of the map along the longer side of the screen.
  const portrait = aspect < 1
  const turn = portrait ? extent.x > extent.z : extent.z > extent.x
  const width = turn ? extent.z : extent.x
  const height = turn ? extent.x : extent.z
  const slope = Math.tan(MathUtils.degToRad(fov / 2))
  const distance =
    height * Math.sin(overheadTilt) + Math.max(width / aspect, height * Math.cos(overheadTilt)) / slope

  return { distance, yaw: turn ? -Math.PI / 2 : 0 }
}

// Leave room for the HUD around gates and the seed without shrinking all the
// decorative reef into the gap between the controls. Insets are screen fractions.
export function framedOverview(aspect: number, fov: number, top: number, bottom: number, map = currentReef) {
  const pose = overviewPose(aspect, fov, map.bounds)

  const turned = pose.yaw !== 0
  const halfHeight = turned ? map.bounds.x : map.bounds.z
  const points = [...map.lanes.flat(), map.seed].map((p) => (turned ? -p.x : p.z))
  const slope = Math.tan(MathUtils.degToRad(fov / 2))
  const sin = Math.sin(overheadTilt)
  const cos = Math.cos(overheadTilt)
  // Project the unobscured top and bottom screen edges onto the seabed
  // at unit camera distance. The near edge is narrower under perspective.
  const farEdge = (1 - 2 * top) * slope
  const nearEdge = (1 - 2 * bottom) * slope
  const above = farEdge / (cos - farEdge * sin)
  const below = nearEdge / (cos + nearEdge * sin)
  const far = Math.min(...points) - 2.5
  const near = Math.max(...points) + 2.5

  // Shift the reef up only as far as the far corners allow.
  const fullAbove = slope / (cos - slope * sin)
  const distance = Math.max(
    pose.distance,
    -far / above,
    (near - far) / (above + below),
    (near + halfHeight) / (fullAbove + below),
  )
  const offset = Math.max(0, near - below * distance)
  return { distance, yaw: pose.yaw, target: turned ? { x: -offset, z: 0 } : { x: 0, z: offset } }
}

export function cameraBounds(aspect: number, fov: number, tilt: number, yaw: number, extent = bounds) {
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

  const maxDistance = Math.min((2 * extent.x) / (maxX - minX), (2 * extent.z) / (maxZ - minZ))

  function constrain(p: Point, distance: number) {
    function axis(value: number, extent: number, min: number, max: number) {
      const low = -extent - min * distance
      const high = extent - max * distance
      if (low > high) {
        return (low + high) / 2
      }
      return MathUtils.clamp(value, low, high)
    }

    return { x: axis(p.x, extent.x, minX, maxX), z: axis(p.z, extent.z, minZ, maxZ) }
  }

  return { maxDistance, constrain }
}

// The chart always occupies the same HUD box. Give both axes one scale, including
// on tall maps, and invert that same transform for pointer input.
export function chartFrame(width: number, height: number, extent = bounds) {
  const halfX = extent.x + 1
  const halfZ = extent.z + 1
  const scale = Math.min(width / (2 * halfX), height / (2 * halfZ))
  function pointAt(u: number, v: number) {
    return { x: ((u - 0.5) * width) / scale, z: ((v - 0.5) * height) / scale }
  }
  return { halfX, halfZ, scale, pointAt }
}
