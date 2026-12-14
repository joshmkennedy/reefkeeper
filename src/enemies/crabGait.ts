import { shadow } from '../world.ts'
import * as T from 'three'
import type { Enemy } from '../game.ts'
import { segment } from '../game.ts'
import type { Point } from '../layout.ts'
import type { Stage } from './progression.ts'
import { Surface, solid, seeded, type Finish } from '../marine.ts'

const { sin, cos, PI } = Math
const tau = 2 * PI
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const Y = V(0, 1, 0)
const profiles = [
  [0x4a2124, 0xbc472c, 0xe57b41, 0xf0c99d],
  [0x193652, 0x24678a, 0xf58334, 0xffda71],
  [0x3d2525, 0x993e23, 0xe5642b, 0xffbf79],
  [0x37142a, 0x872740, 0xcf654f, 0xfbe5bd],
  [0x15101d, 0x341d30, 0x4c2d37, 0xfe6020],
]
export const heights = [0.295, 0.329, 0.329, 0.434, 0.334]
const cache = new Map<Stage, ReturnType<typeof template>>()
function template(k: Stage) {
  const bone = k === 3
  const [socket, plate, rust, tip] = profiles[k]
  const surface = new Surface()
  const color = bone ? tip : rust
  const gauge = [0.91, 1, 1, 0.84, 1.39][k]
  const random = seeded(685 + k)
  const index: number[] = [],
    weights: number[] = [],
    legs = []
  const finish: Finish = (p, c, a, n) => {
    c.multiplyScalar(0.81 + 0.29 * random() + 0.06 * cos(6 * a + n))
    if (sin(53 * p.y + cos(a * 5)) > 0.85 && random() < 0.4) c.lerp(new T.Color(tip), 0.22)
  }
  // Rigid links share one skin. The raised spurs travel with the knees.
  function segment(id: number, len: number, rings: number[][], spur = false) {
    const start = surface.vertexCount
    surface.sweep(
      rings.map(([y, r, c]) => [[0, y * len, 0], r * gauge, c, 0.13]),
      9,
      finish,
    )
    if (spur) {
      surface.sweep(
        [
          [[0, len * 0.898, 0], 0.045 * gauge, color, 0.14],
          [[0, len + 0.028, 0], 0.038 * gauge, bone ? tip : socket, 0.17],
          [[0, len + (bone ? 0.173 : 0.118), 0], 0, tip, 0.35],
        ],
        8,
        finish,
      )
    }
    for (let j = start; j < surface.vertexCount; j++) {
      index.push(id, 0, 0, 0)
      weights.push(1, 0, 0, 0)
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const hip = V(s * (k === 0 ? 0.246 : 0.254), -0.047, 0.108 - 0.098 * i)
      const reach = [0.68, 0.735, 0.731, 1.028, 0.877][k] * [0.987, 1.076, 1.022, 0.893][i]
      const z = (1.02 - i) * [0.336, 0.372, 0.367, 0.459, 0.405][k]
      const home = V(s * reach, -heights[k], z)
      const knee = V(s * reach * 0.737, [0.092, 0.178, 0.18, 0.404, 0.27][k], z * 0.695)
      const ankle = V(s * reach * 0.953, -heights[k] * 0.51, z * 0.921)
      const upper = hip.distanceTo(knee),
        lower = knee.distanceTo(ankle),
        foot = ankle.distanceTo(home)
      const id: number = legs.length * 3
      legs.push({ hip, home, s, i, id, upper, lower, foot })
      segment(
        id,
        upper,
        [
          [0, 0.056, socket],
          [0.155, 0.057, plate],
          [0.25, 0.064, plate],
          [0.4, 0.05, color],
          [0.87, 0.055, color],
          [0.957, 0.041, color],
          [1, 0.039, socket],
          [1.023, 0.009, socket],
        ],
        k >= 3,
      )
      segment(id + 1, lower, [
        [-0.039, 0.003, socket],
        [0, 0.042, socket],
        [0.086, 0.053, plate],
        [0.23, 0.048, plate],
        [0.82, 0.029, rust],
        [0.965, 0.024, rust],
        [1, 0.026, socket],
        [1.035, 0, socket],
      ])
      segment(id + 2, foot, [
        [-0.06, 0.003, socket],
        [0, 0.022, socket],
        [0.14, 0.026, bone ? plate : rust],
        [0.49, 0.018, bone ? socket : tip],
        [1, 0, bone ? tip : socket],
      ])
    }
  }
  const geo = surface.mesh().geometry
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(index, 4))
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  return { geo, legs }
}
const smooth = (x: number) => x * x * (3 - 2 * x)
export function walkingRig(root: T.Group, k: Stage, route: Point[], enemy?: Enemy) {
  const index = enemy?.id ?? 0
  if (!cache.has(k)) cache.set(k, template(k))
  const { geo, legs } = cache.get(k)!
  const bones = Array.from({ length: 24 }, () => new T.Bone())
  const skin = new T.SkinnedMesh(geo, solid)
  skin.add(...bones)
  skin.bind(new T.Skeleton(bones))
  skin.frustumCulled = false
  root.add(skin)

  const stride = [0.573, 0.66, 0.67, 0.965, 0.771][k]
  // Reef Crab and Sunclaw carry their weight low. Keep the contact
  // timing, but let the shins handle more of the reach under a quiet shell.
  const compact = k === 0 || k === 1
  const flex = compact ? 0.5 : 1
  const ankleBias = [2.29, 1.55, 0, 0, 0][k]
  const kneeBias = [2.05, 1.48, 0, 0, 0][k]
  const rise = [0.081, 0.098, 0.153, 0.261, 0.186][k]
  const stance = 0.568
  const shade = shadow(1, 1)
  const contacts = new T.InstancedMesh(shade.geometry, shade.material, 8)
  const matrix = new T.Matrix4()
  contacts.frustumCulled = false
  root.add(contacts)
  const hip = V(),
    knee = V(),
    ankle = V(),
    toe = V(),
    dir = V(),
    up = V(),
    other = V(),
    kick = V(),
    link = V()
  const phases = legs.map(
    ({ i, s }) => 0.5 * ((i + (s === 1 ? 1 : 0)) % 2) + i * 0.049 + 0.011 * sin(i * 2 + s),
  )
  function setLink(i: number, a: T.Vector3, b: T.Vector3) {
    bones[i].position.copy(a)
    bones[i].quaternion.setFromUnitVectors(Y, link.subVectors(b, a).normalize())
  }
  // A step is measured in world units. Slows, boosts and pauses change
  // the rate of the walk without shifting the feet during ground contact.
  function target(out: T.Vector3, rest: T.Vector3, offset: number, size: number) {
    out.copy(rest)
    if (!enemy) {
      return
    }
    const at = T.MathUtils.clamp((enemy.distance + offset) / segment, 0, route.length - 1)
    const i = Math.min(route.length - 2, Math.floor(at))
    const a = route[i],
      b = route[i + 1]
    const dx = a.x + (b.x - a.x) * (at - i) - enemy.x
    const dz = a.z + (b.z - a.z) * (at - i) - enemy.z
    const start = route[Math.max(0, i - 3)]
    const end = route[Math.min(route.length - 1, i + 4)]
    const yaw = enemy.heading
    const turn = Math.atan2(end.x - start.x, end.z - start.z) - yaw
    out.x = rest.x * cos(turn) + rest.z * sin(turn) + (dx * cos(yaw) - dz * sin(yaw)) / size
    out.z = rest.z * cos(turn) - rest.x * sin(turn) + (dz * cos(yaw) + dx * sin(yaw)) / size
  }

  let lastSize = 0
  let lastDistance: number | undefined
  let lastX: number | undefined
  let lastZ: number | undefined
  let lastHeading: number | undefined

  function walk(actor: T.Object3D) {
    // The HUD enlarges gameplay swimmers after the rig is created.
    const size = root.scale.x * (root.parent?.scale.x ?? 1)
    const step = stride * size
    const cycles = (enemy?.distance ?? 0) / step + index * 0.273
    const beat = tau * cycles
    const grounded = !!enemy && (root.parent?.position.y ?? 0) < 0.03
    if (grounded === contacts.visible && size === lastSize && enemy?.distance === lastDistance &&
        enemy?.x === lastX && enemy?.z === lastZ && enemy?.heading === lastHeading) {
      return beat
    }
    contacts.visible = grounded
    lastSize = size
    lastDistance = enemy?.distance
    lastX = enemy?.x
    lastZ = enemy?.z
    lastHeading = enemy?.heading

    actor.position.set(0.024 * sin(beat - 0.41), 0.014 * cos(beat * 2 - 0.61), 0.01 * sin(beat * 2))
    actor.rotation.set(0.016 * cos(beat * 2), 0.034 * sin(beat + 0.58), 0.031 * sin(beat))
    if (compact) {
      actor.position.multiplyScalar(0.53)
      actor.rotation.set(actor.rotation.x * 0.55, actor.rotation.y * 0.58, actor.rotation.z * 0.55)
    }
    for (let j = 0; j < legs.length; j++) {
      const { s, i, id, home, upper, lower, foot } = legs[j]
      const phase = (cycles + phases[j]) % 1
      const t0 = (stance * 0.5 - phase) * step
      target(toe, home, t0, size)
      const u = enemy ? Math.max(0, (phase - stance) / (1 - stance)) : 0
      const lift = sin(PI * u) ** 2
      if (u > 0) {
        target(other, home, t0 + step, size)
        toe.lerp(other, smooth(u))
        toe.y += rise * lift
        toe.x += s * lift * flex * (i % 2 ? 0.077 : 0.024)
      }
      hip.copy(legs[j].hip).applyQuaternion(actor.quaternion).add(actor.position)
      // The pointed last segment folds back on pickup and reaches on landing.
      const reach = ankleBias * (toe.z - home.z)
      const fold = 0.94 * sin(tau * u) * lift * flex
      kick.set(-s * (0.226 + 0.274 * lift * flex), 1, -home.z * 0.366 - reach + fold).normalize()
      ankle.copy(toe).addScaledVector(kick, foot)
      dir.subVectors(ankle, hip)
      const distance = T.MathUtils.clamp(dir.length(), Math.abs(upper - lower) + 0.001, upper + lower - 0.002)
      dir.normalize()
      ankle.copy(hip).addScaledVector(dir, distance)
      const along = (upper * upper - lower * lower + distance * distance) / (2 * distance)
      const height = Math.sqrt(Math.max(0, upper * upper - along * along))
      up.set(0, 1, 0.21 * home.z + 0.164 * lift * sin(tau * u) * flex)
      up.z -= kneeBias * (ankle.z - home.z * 0.921)
      up.addScaledVector(dir, -dir.dot(up)).normalize()
      knee.copy(hip).addScaledVector(dir, along).addScaledVector(up, height)
      setLink(id, hip, knee)
      setLink(id + 1, knee, ankle)
      setLink(id + 2, ankle, toe)
      if (!grounded) {
        continue
      }
      const radius = (k === 3 ? 0.207 : 0.155) * (1 - 0.94 * lift)
      matrix.makeScale(radius, 1, radius * 1.43).setPosition(toe.x, home.y + 0.013, toe.z)
      contacts.setMatrixAt(j, matrix)
    }
    if (grounded) {
      contacts.instanceMatrix.needsUpdate = true
    }
    return beat
  }
  function dispose() {
    skin.skeleton.dispose()
    contacts.dispose()
  }
  return { walk, dispose }
}
