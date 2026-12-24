import { MathUtils } from 'three'
import { bounds, currentReef, sceneryBounds, type Point } from './layout.ts'

export const overheadTilt = 0.13
export const closestDistance = 7

export type HazeRange = { near: number; far: number; strength: number }

// The opening camera sits halfway through the ordinary zoom range. A fixed
// world distance would put Crown's opening view in Temple's deepest water.
export function hazeRange(openingDistance: number): HazeRange {
  const span = Math.max(1, openingDistance - closestDistance)
  return { near: closestDistance + 0.6 * span, far: closestDistance + 1.85 * span, strength: 0 }
}

// Leave a trace at the 1.46× mid-range view and clear the entire frame
// one zoom step closer. Some tall layouts reach the seed framing sooner.
export function hazeStrength(distance: number, openingDistance: number, pullback: number) {
  const clear = Math.min(1.4 * openingDistance, 0.88 * pullback)
  return 0.2 * MathUtils.smoothstep(distance, clear, pullback)
}

// Keep the same scale from the first gate to the resting view. The available
// zoom range changes with the reef and viewport, even at the same tilt.
export function openingPose(aspect: number, fov: number, map = currentReef) {
  const tilt = 0.44
  const limits = cameraBounds(aspect, fov, tilt, 0, sceneryBounds(map.bounds))
  const distance = Math.max(closestDistance, (closestDistance + limits.maxDistance) / 2)
  const frame = (point: Point) => limits.constrain(point, distance)
  return { distance, tilt, frame, target: frame({ x: 0, z: 0 }) }
}

export function reefIntro(aspect: number, fov: number, map = currentReef, tutorial = false) {
  const { frame, target, distance, tilt } = openingPose(aspect, fov, map)
  // Constrain before interpolating. Otherwise a pan toward a gate near the
  // map edge spends part of its easing time pinned against the boundary.
  const first = frame(map.entries[0])
  const last = frame(map.entries.at(-1)!)
  const seed = frame(map.seed)
  const guided = tutorial && map.id === 'temple'
  const hold = guided ? 1.8 : 0.45
  const sweep = map.entries.length === 3 ? 1.95 : map.entries.length === 2 ? 1.55 : 0
  const departure = hold + sweep + (sweep ? 0.15 : 0)
  const travel = Math.hypot((seed.x - last.x) / aspect, seed.z - last.z) / distance
  const arrival = departure + MathUtils.clamp(0.85 + travel, 1.4, 4.48 - departure)
  const settle = arrival + (guided ? hold : 0.38)
  const duration = settle + 1.1

  function pan(from: Point, to: Point, weight: number) {
    return { x: MathUtils.lerp(from.x, to.x, weight), z: MathUtils.lerp(from.z, to.z, weight) }
  }

  function cue(seconds: number) {
    if (!guided) {
      return
    }
    if (seconds < departure) {
      return 'shrine'
    }
    return seconds >= arrival && seconds < settle ? 'gate' : 'pan'
  }

  function at(seconds: number) {
    if (sweep && seconds < departure) {
      const progress = MathUtils.smoothstep(seconds, hold, hold + sweep)
      if (map.entries.length === 3) {
        // Ease past the central gate instead of racing through it at peak speed.
        return pan(first, last, progress + 0.085 * Math.sin(2 * Math.PI * progress))
      }
      return pan(first, last, progress)
    }
    if (seconds < arrival) {
      const progress = MathUtils.smoothstep(seconds, departure, arrival)
      return guided ? pan(seed, first, progress) : pan(last, seed, progress)
    }
    return pan(guided ? first : seed, target, MathUtils.smoothstep(seconds, settle, duration))
  }
  return { distance, tilt, at, duration, settle, guided, cue }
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

  // In the normal north-up view, pull back far enough to plan while
  // keeping the seed between the forecast and the deck. Mirror's northern
  // shrine can run into the forecast before we reach the full map width.
  function seedView(seed: Point, top: number, bottom: number) {
    const c = Math.cos(tilt)
    const s = Math.sin(tilt)
    const high = (1 - 2 * top) * slope
    const low = (1 - 2 * bottom) * slope
    const above = high / (c - high * s)
    const below = low / (c + low * s)
    // The seed rises three units from the seabed. Its upper edge projects
    // closer to the camera than the floor beneath the shrine.
    const rise = 3 * (s + high * c) / (c - high * s)
    const fall = Math.max(0, 3 * (low * c - s) / (c + low * s))
    const distance = Math.max(closestDistance, Math.min(
      maxDistance,
      (extent.z + seed.z - rise) / Math.max(0, -minZ - above),
      (extent.z - seed.z - fall) / Math.max(0, maxZ - below),
    ))
    const middle = constrain({ x: 0, z: seed.z / 2 }, distance)
    const z = MathUtils.clamp(middle.z, seed.z - below * distance + fall, seed.z + above * distance - rise)
    const halfWidth = 0.78 * aspect * slope * (distance + (z - seed.z) * s - 3 * c)
    const x = MathUtils.clamp(0, seed.x - halfWidth, seed.x + halfWidth)
    return { distance, target: constrain({ x, z }, distance) }
  }

  return { maxDistance, constrain, seedView }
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
