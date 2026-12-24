import { isOpener, rooted, type Opener } from './species.ts'
import { rootedMotion } from './rootedModels.ts'
import * as T from 'three'
import { openerRigs, type Strike } from './openers/model.ts'
import type { Game, Species, Turret } from './game.ts'
import type { Point as Location } from './layout.ts'
import type { Ring } from './marine.ts'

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
  if (isOpener(kind)) {
    return openerMotion(kind, root)
  }
  if (rooted(kind)) {
    return rootedMotion(kind, root)
  }
  const actor = root.children[0]
  const mesh = actor.children[1] as T.Mesh
  const weights = mesh.morphTargetInfluences!
  const groups = fans.get(mesh.geometry) ?? []
  const strengths = new Float32Array(groups.length)
  let bearing = 0
  let started = -Infinity

  function fire(time: number, to: Location) {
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
    const { index } = ranked[0]
    strengths[index] = 1
    const tips = groups[index].tips
    return [tips[0], tips[1], tips[tips.length - 1]]
  }

  function update(time: number) {
    if (started === -Infinity) {
      return
    }
    const t = time - started
    // The game fires immediately. Compress the preview anticipation into
    // the start of the shot, leaving time for recovery before the next one.
    if (t >= 0.85) {
      weights.fill(0, 2)
      started = -Infinity
      return
    }
    if (kind === 'anemone') {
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

  const chargeTips: number[] = []
  return { fire, update, tip, chargeTips }
}

// The first tap after a gap can fire on the same tick a swimmer enters range.
// Estimate approach only for the pose. No predicted hit is ever emitted.
function approaching(game: Game, turret: Turret, horizon: number, aim: { lead: number }) {
  const range = game.range(turret.kind, turret.level)
  let earliest = horizon
  let target
  for (const swimmer of game.enemies) {
    const x = swimmer.x - turret.x, z = swimmer.z - turret.z
    const distanceSquared = x * x + z * z
    const farthest = range + earliest * swimmer.speed
    if (distanceSquared <= range * range || distanceSquared >= farthest * farthest) {
      continue
    }
    const distance = Math.sqrt(distanceSquared)
    const gap = distance - range
    const closing = -swimmer.speed * (x * sin(swimmer.heading) + z * cos(swimmer.heading)) / distance
    if (closing > 0 && gap < closing * earliest) {
      earliest = gap / closing
      target = swimmer
    }
  }
  aim.lead = earliest
  return target
}

function openerMotion(kind: Opener, root: T.Group) {
  const rig = openerRigs.get(root)!
  const preparation = kind === 'urchin' ? 0.75 : kind === 'drum' ? 0.139 : 0.25
  const single = [0]
  const crown = [0, 1, 2]
  const chargeTips = kind === 'drum' ? [] : [1, 2]
  const last: Strike = { at: -Infinity, beat: -1 }
  const next: Strike = { at: 0, beat: 0 }
  const aim = { lead: 0 }
  let angle = 0
  let previous = -Infinity
  let deferredIdle = false

  function bearing(to: Location) {
    return Math.atan2(to.z - root.position.z, to.x - root.position.x)
  }

  function fire(time: number, to: Location, charged = false) {
    deferredIdle = false
    angle = bearing(to)
    if (last.at !== time) {
      last.beat = (last.beat + 1) % 6
    }
    last.at = time
    last.charged = charged
    return charged && kind === 'coral' ? crown : single
  }

  function update(time: number, _wait = 0, game?: Game, turret?: Turret) {
    rig.driven = true
    let windup: Strike | undefined
    if (game && turret && game.phase === 'wave' && !game.disabled(turret)) {
      const remaining = game.cooldownLeft(turret)
      if (remaining < preparation) {
        const current = remaining > 0 ? game.openerTarget(turret) : undefined
        const target = current ?? approaching(game, turret, preparation, aim)
        if (target) {
          next.beat = last.beat + 1
          next.charged = turret.battery === 1 || (turret.charge === 2 && turret.primaryId === target.id)
          // Hold short of the lash until there is a real target in reach.
          const hold = kind === 'urchin' ? 0.047 : 0.055
          next.at = time + (current ? remaining : Math.max(remaining, aim.lead, hold))
          windup = next
          if (time > last.at + (kind === 'drum' ? 0.04 : 0.19)) {
            const delta = bearing(target) - angle
            const turn = Math.atan2(sin(delta), cos(delta))
            angle += turn * Math.min(1, Math.max(0, time - previous) * 19)
          }
        }
      }
    }
    previous = time
    // Track aim and releases even outside the view. A quiet crown only
    // needs its actual pose if an effect reaches across the screen edge.
    deferredIdle = !root.visible && !windup && time - last.at > 1
    if (deferredIdle) {
      return
    }
    rig.update(time, last, windup, angle)
  }

  function tip(index: number, out: T.Vector3) {
    if (deferredIdle) {
      rig.update(previous, last, undefined, angle)
      deferredIdle = false
    }
    return root.localToWorld(out.copy(rig.tip(index)))
  }

  return { fire, update, tip, chargeTips }
}
