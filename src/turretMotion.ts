import { rooted } from './species.ts'
import { rootedMotion } from './rootedModels.ts'
import * as T from 'three'
import type { Species } from './game.ts'
import type { Point as Location } from './layout.ts'
import type { Point, Ring } from './marine.ts'

export type Branch = { first: number; last: number; start: Point; end: Point; tip: number }
export type Arm = { first: number; path: Ring[]; sides: number; angle: number; row: number }

const { sin, cos, PI } = Math
const smooth = T.MathUtils.smoothstep
function pulse(t: number, start: number, peak: number, release: number, end: number) {
  return smooth(t, start, peak) * (1 - smooth(t, release, end))
}

// Bake the bend into the template once. Instances only animate their own
// weights, and the renderer can sample the very same moving tips for the arcs.
type Fan = { angle: number; tips: number[] }
const fans = new WeakMap<T.BufferGeometry, Fan[]>()

function addPose(mesh: T.Mesh) {
  const geometry = mesh.geometry
  geometry.morphTargetsRelative = true
  const pose = new T.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3)
  const poses = (geometry.morphAttributes.position ??= [])
  poses.push(pose)
  return pose
}

export function rigCoral(mesh: T.Mesh, branches: Branch[]) {
  const position = mesh.geometry.attributes.position
  const groups: Fan[] = []
  for (const { first, last, start, end, tip } of branches) {
    const pose = addPose(mesh)
    const base = new T.Vector3(...start)
    const stem = new T.Vector3(...end).sub(base)
    const angle = Math.atan2(stem.z, stem.x)
    const x = cos(angle),
      z = sin(angle)
    const point = new T.Vector3()
    // Rotate the distal part of this branch toward its own bearing. Its
    // offshoots inherit the curve, including at their attachment points.
    for (let i = first; i < last; i++) {
      point.fromBufferAttribute(position, i).sub(base)
      const u = smooth(point.dot(stem) / stem.lengthSq(), 0.18, 1.09)
      const d = point.x * x + point.z * z
      const bend = 0.27 * u
      const reach = 0.32 * u + point.y * sin(bend) + d * (cos(bend) - 1)
      pose.setXYZ(i, reach * x, point.y * (cos(bend) - 1) - d * sin(bend) - 0.04 * u, reach * z)
    }
    groups.push({ angle, tips: [tip] })
  }
  fans.set(mesh.geometry, groups)
  mesh.updateMorphTargets()
  return mesh
}

export function rigAnemone(mesh: T.Mesh, arms: Arm[]) {
  const rest = mesh.geometry.attributes.position
  const gather = addPose(mesh)
  const sectors = Array.from({ length: 10 }, (_, i) => ({
    angle: (2 * PI * i) / 10,
    tips: [] as number[],
    pose: addPose(mesh),
  }))
  const radial = new T.Vector3()
  const rotation = new T.Quaternion()
  const tangent = (path: T.Vector3[], i: number) =>
    path[Math.min(path.length - 1, i + 1)]
      .clone()
      .sub(path[Math.max(i - 1, 0)])
      .normalize()

  for (const { first, path, sides, angle, row } of arms) {
    const group = sectors[Math.round((angle * sectors.length) / (2 * PI)) % sectors.length]
    const original = path.map(([p]) => new T.Vector3(...p))
    const last = path.length - 1
    const side = sin(angle - group.angle)
    const reach = 1.33 + 0.21 * row + 0.09 * cos(angle * 3)
    const extended = original.map((_, j) => {
      const u = j / last
      const d = reach * u
      const lateral = side * sin(u * PI * 0.86)
      const height =
        0.57 + (0.56 + row * 0.17) * u + (0.24 + 0.23 * row) * sin(u * PI) + 0.06 * sin(9 * u + angle) * u
      return new T.Vector3(
        (1 - u) * original[0].x + d * cos(group.angle) - lateral * sin(group.angle),
        height,
        (1 - u) * original[0].z + d * sin(group.angle) + lateral * cos(group.angle),
      )
    })
    // Transport each ring onto the extended curve so the curled tips keep
    // their round cross-section when they turn from vertical to horizontal.
    for (let j = 0; j <= last; j++) {
      const u = j / last
      rotation.setFromUnitVectors(tangent(original, j), tangent(extended, j))
      for (let k = 0; k < sides; k++) {
        const n = first + j * sides + k
        radial.fromBufferAttribute(rest, n).sub(original[j])
        radial
          .applyQuaternion(rotation)
          .multiplyScalar(1 + 0.32 * u)
          .add(extended[j])
        group.pose.setXYZ(n, radial.x - rest.getX(n), radial.y - rest.getY(n), radial.z - rest.getZ(n))
        gather.setXYZ(n, -original[j].x * u * 0.25, -0.27 * u, -original[j].z * u * 0.25)
      }
    }
    group.tips.push(first + last * sides)
  }
  for (const sector of sectors) {
    sector.tips.sort((a, b) => rest.getY(b) - rest.getY(a))
  }
  fans.set(mesh.geometry, sectors)
  mesh.updateMorphTargets()
  return mesh
}

export function rigPod(mesh: T.Mesh, tubes: number[], rim: number, sides: number) {
  fans.set(mesh.geometry, [{ angle: 0, tips: [rim, rim + sides / 2] }])
  const rest = mesh.geometry.attributes.position
  const fill = addPose(mesh),
    launch = addPose(mesh),
    recoil = addPose(mesh)
  const leanX = addPose(mesh),
    leanZ = addPose(mesh)
  for (const [tube, first] of tubes.entries()) {
    const angle = tube * 2.39996
    for (let i = first; i < (tubes[tube + 1] ?? rest.count); i++) {
      const x = rest.getX(i),
        y = rest.getY(i),
        z = rest.getZ(i)
      const u = smooth(y, 0.16, 1.88)
      if (tube === 0) {
        const lip = smooth(y, 1.48, 1.82)
        const belly = smooth(y, 0.21, 0.88)
        const swell = 0.58 * belly - 0.29 * lip
        const open = 0.65 * lip - 0.23 * belly
        fill.setXYZ(i, (x - 0.04) * swell, -0.3 * u, z * swell)
        launch.setXYZ(i, (x - 0.04) * open, 0.105 * u, z * open)
        recoil.setY(i, -0.38 * u)
        leanX.setXYZ(i, u, -x * lip, 0)
        leanZ.setXYZ(i, 0, -z * lip, u)
      } else {
        const spread = smooth(y, 0.22, 1.3)
        const dx = cos(angle) * spread,
          dz = sin(angle) * spread
        fill.setXYZ(i, 0.42 * dx, -0.294 * spread, 0.42 * dz)
        launch.setXYZ(i, 0.24 * dx, -0.168 * spread - 0.1 * u, 0.24 * dz)
        recoil.setXYZ(i, -0.14 * dx, 0.098 * spread, -0.14 * dz)
        leanX.setX(i, 0.4 * u)
        leanZ.setZ(i, 0.4 * u)
      }
    }
  }
  mesh.updateMorphTargets()
  return mesh
}

export function turretMotion(kind: Species, root: T.Group) {
  if (rooted(kind)) {
    return rootedMotion(kind, root)
  }
  const actor = root.children[0]
  const mesh = actor.children[kind === 'coral' ? 0 : 1] as T.Mesh
  const weights = mesh.morphTargetInfluences!
  const groups = fans.get(mesh.geometry) ?? []
  const idle = kind === 'coral' ? 0 : 2
  const strengths = new Float32Array(groups.length)
  let bearing = 0
  let started = -Infinity

  function fire(time: number, to: Location, charged = false) {
    if (started !== time) {
      strengths.fill(0)
      started = time
    }
    bearing = Math.atan2(to.z - root.position.z, to.x - root.position.x) + actor.rotation.y
    if (kind === 'spore') {
      return groups[0].tips
    }
    const ranked = groups
      .map(({ angle }, index) => ({ index, dot: cos(angle - bearing) }))
      .sort((a, b) => b.dot - a.dot)
    if (kind === 'anemone') {
      const { index } = ranked[0]
      strengths[index] = 1
      const tips = groups[index].tips
      return [tips[0], tips[1], tips[tips.length - 1]]
    }
    if (charged) {
      // A charged strike opens the whole crown, even on the side away from the target.
      strengths.fill(0.85)
    }
    return ranked
      .filter(({ dot }) => dot > 0)
      .slice(0, 3)
      .map(({ index, dot }, i) => {
        strengths[index] = i === 0 ? 1 : Math.max(0.28, dot)
        return groups[index].tips[0]
      })
  }

  function update(time: number) {
    if (started === -Infinity) {
      return
    }
    const t = time - started
    // The game fires immediately. Compress the preview anticipation into
    // the start of the shot, leaving time for recovery before the next one.
    if (t >= (kind === 'coral' ? 0.44 : 0.85)) {
      weights.fill(0, idle)
      started = -Infinity
      return
    }
    if (kind === 'coral') {
      for (let i = 0; i < groups.length; i++) {
        const v = t - (i % 3) * 0.014
        const load = pulse(v, 0, 0.042, 0.042, 0.091)
        const strike = pulse(v, 0.04, 0.126, 0.165, 0.33)
        const recover = pulse(v, 0.26, 0.33, 0.33, 0.41)
        weights[i] = strengths[i] * (strike - 0.44 * load - 0.09 * recover)
      }
    } else if (kind === 'anemone') {
      weights[2] = pulse(t, 0, 0.095, 0.095, 0.195)
      const reach = pulse(t, 0.084, 0.22, 0.34, 0.69)
      weights[0] *= 1 - 0.89 * reach
      weights[1] *= 1 - 0.89 * reach
      for (let i = 0; i < groups.length; i++) {
        weights[3 + i] = strengths[i] * reach
      }
    } else {
      const fill = pulse(t, 0, 0.091, 0.091, 0.16)
      const launch = pulse(t, 0.087, 0.14, 0.14, 0.28)
      const recoil = pulse(t, 0.14, 0.24, 0.24, 0.47)
      const wave = t > 0.24 ? sin((t - 0.24) * 16) * Math.exp(-6 * (t - 0.24)) : 0
      const lean = 0.22 * fill + 0.61 * launch - 0.21 * recoil + 0.14 * wave
      // Retain the approved 10% reduction in travel, including the outer lobes.
      weights[2] = 0.9 * (fill + 0.17 * wave)
      weights[3] = 0.9 * launch
      weights[4] = 0.9 * (recoil - 0.31 * wave)
      weights[5] = 0.9 * lean * cos(bearing)
      weights[6] = 0.9 * lean * sin(bearing)
    }
    mesh.updateWorldMatrix(true, false)
  }

  function tip(index: number, out: T.Vector3) {
    return mesh.getVertexPosition(index, out).applyMatrix4(mesh.matrixWorld)
  }

  // Adjacent fan indices spiral around the stem, keeping the two charge cues apart.
  const chargeTips = kind === 'coral' ? groups.slice(-2).map((group) => group.tips[0]) : []
  return { fire, update, tip, chargeTips }
}
