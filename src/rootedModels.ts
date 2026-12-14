import * as T from 'three'
import { createCombatModel } from './organisms/models.js'
import { instance, skin } from './marine.ts'
import { clamRegrowth } from './rooted.ts'
import type { Rooted } from './species.ts'
import type { Point } from './layout.ts'

// The studio studies use hundreds of individually articulated pieces. Sample
// their poses once and draw each animal as a single shared, deformable mesh.
const forms = {
  sponge: { index: 4, size: [1.02, 0.83, 0.76], prep: 0.28, peak: 0.46, impact: 0.2, release: 0.72 },
  maw: { index: 1, size: [0.94, 0.78, 0.76], prep: 0.29, peak: 0.44, impact: 0.09, release: 1.12 },
  veil: { index: 2, size: [0.83, 0.76, 0.72], prep: 0.23, peak: 0.44, impact: 0.2, release: 0.8 },
  reed: { index: 3, size: [0.84, 0.9, 0.81], prep: 0.27, peak: 0.4, impact: 0.15, release: 0.62 },
  clam: { index: 0, size: [0.83, 0.76, 0.78], prep: 0.2, peak: 0.29, impact: 0.12, release: 0.85 },
  orchid: { index: 5, size: [0.88, 0.84, 0.81], prep: 0.29, peak: 0.68, impact: 0.48, release: 1 },
}
const tissue = skin()
tissue.side = T.DoubleSide

function bake(kind: Rooted, level: number) {
  const form = forms[kind]
  const { root, pose } = createCombatModel(form.index, level)
  const emitter = root.getObjectByName('Emitter')!
  const parts: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = []
  root.traverse(node => {
    if (node instanceof T.Mesh) {
      parts.push(node)
    }
  })
  const count = parts.reduce((n, m) => n + m.geometry.attributes.position.count, 0)
  const vertex = new T.Vector3()
  const normal = new T.Matrix3()
  function sample(phase: number, active: boolean) {
    pose(phase, active)
    root.updateMatrixWorld()
    const position = new T.BufferAttribute(new Float32Array(count * 3), 3)
    const normals = new T.BufferAttribute(new Float32Array(count * 3), 3)
    let offset = 0
    for (const part of parts) {
      const attributes = part.geometry.attributes
      normal.getNormalMatrix(part.matrixWorld)
      for (let i = 0; i < attributes.position.count; i++, offset++) {
        vertex.fromBufferAttribute(attributes.position, i).applyMatrix4(part.matrixWorld)
        position.setXYZ(offset, vertex.x, vertex.y, vertex.z)
        vertex.fromBufferAttribute(attributes.normal, i).applyNormalMatrix(normal)
        normals.setXYZ(offset, vertex.x, vertex.y, vertex.z)
      }
    }
    return { position, normals, tip: new T.Vector3().setFromMatrixPosition(emitter.matrixWorld) }
  }

  const geometry = new T.BufferGeometry()
  const color = new T.Color()
  const pigment = new T.BufferAttribute(new Float32Array(count * 4), 4)
  const indices: number[] = []
  let offset = 0
  for (const { geometry: geo, material } of parts) {
    for (const index of geo.index!.array) {
      indices.push(offset + index)
    }
    const glow = material.emissive
    const light = Math.max(glow.r, glow.g, glow.b) * material.emissiveIntensity
    const emission = 0.07 + Math.min(2.45, light * 2.2)
    for (let i = 0; i < geo.attributes.position.count; i++, offset++) {
      color.copy(material.color)
      if (geo.attributes.color) {
        color.fromBufferAttribute(geo.attributes.color as T.BufferAttribute, i)
      }
      const intensity = geo.attributes.radiance?.getX(i) ?? emission
      pigment.setXYZW(offset, color.r, color.g, color.b, intensity)
    }
  }

  // Opposite ends of the breathing cycle. Sampling at zero and one half
  // missed the motion of every piece driven by a sine wave.
  const base = sample(0.82, false)
  geometry.setIndex(indices)
  geometry.setAttribute('position', base.position)
  geometry.setAttribute('normal', base.normals)
  geometry.setAttribute('color', pigment)
  const poses = [sample(0.32, false), sample(form.prep, true), sample(form.peak, true)]
  geometry.morphAttributes.position = poses.map(p => p.position)
  geometry.morphAttributes.normal = poses.map(p => p.normals)
  geometry.userData.tips = [base, ...poses].map(p => p.tip)
  return new T.Mesh(geometry, tissue)
}

export function rootedModel(kind: Rooted, level: number) {
  const { root, actor } = instance(kind + level, () => [bake(kind, level)])
  const mesh = actor.children[0] as T.Mesh
  const size = forms[kind].size[level - 1]
  actor.scale.setScalar(size)
  actor.position.y = 0.16
  actor.rotation.y = 0.23
  const animate = (time: number) => {
    mesh.morphTargetInfluences![0] = 0.5 - 0.5 * Math.cos(time * 1.97 + root.position.x + root.position.z)
  }
  return { root, animate }
}

export function rootedMotion(kind: Rooted, root: T.Group) {
  const actor = root.children[0]
  const mesh = actor.children[0] as T.Mesh
  const weights = mesh.morphTargetInfluences!
  const tips = mesh.geometry.userData.tips as T.Vector3[]
  const { impact, release } = forms[kind]
  const rest = actor.rotation.y
  let started = -Infinity
  let yaw = actor.rotation.y
  let turn = 0
  let previous = -Infinity
  let folded = 0
  let biteUntil = 0.65

  function fire(time: number, to: Point, charged = false, duration = 0.65) {
    if (time === started) {
      return []
    }
    started = time
    biteUntil = duration
    yaw = actor.rotation.y
    const bearing = Math.atan2(to.x - root.position.x, to.z - root.position.z)
    const forward = kind === 'reed' || kind === 'orchid' ? Math.PI / 2 : 0
    const delta = bearing - forward - yaw
    turn = Math.atan2(Math.sin(delta), Math.cos(delta))
    // The shell and well can cast in any direction. Both ends of the
    // symmetric trap can bite, so its crown never spins through a half turn.
    if (kind === 'sponge' || kind === 'clam') {
      turn = 0
    } else if ((kind === 'maw' || (kind === 'veil' && charged)) && Math.abs(turn) > Math.PI / 2) {
      turn -= Math.sign(turn) * Math.PI
    }
    return []
  }
  function update(time: number, cuttingWait = 0) {
    const age = time - started
    const aim = T.MathUtils.smoothstep(age, 0, Math.max(0.14, impact * 0.87))
    actor.rotation.y = yaw + turn * aim
    const wind = T.MathUtils.smoothstep(age, 0, impact * 0.6)
    const snap = T.MathUtils.smoothstep(age, impact * 0.6, impact)
    let relax = kind === 'maw'
      ? T.MathUtils.smoothstep(age, biteUntil, Math.min(release, biteUntil + 0.4))
      : T.MathUtils.smoothstep(age, impact + 0.08, release)
    if (kind === 'veil') {
      // The broad fan opens back toward the player between sweeps.
      actor.rotation.y = T.MathUtils.lerp(actor.rotation.y, rest, relax)
    }
    if (kind === 'clam') {
      // The mantle unfolds with the fresh cuttings. Ease the two seconds
      // gained by a nearby kill so the hinge never jumps between poses.
      const closing = 0.72 * T.MathUtils.smoothstep(cuttingWait, 0, clamRegrowth)
      folded = T.MathUtils.damp(folded, closing, 11, Math.max(0, time - previous))
      previous = time
      relax *= 1 - folded
    }
    weights[0] *= 1 - wind + relax
    weights[1] = wind - snap
    weights[2] = snap - relax
  }
  function tip(_index: number, out: T.Vector3) {
    // Interpolate the attachment with exactly the weights used by the skin.
    out.copy(tips[0]).multiplyScalar(1 - weights[0] - weights[1] - weights[2])
    for (let i = 0; i < weights.length; i++) {
      out.addScaledVector(tips[i + 1], weights[i])
    }
    return actor.localToWorld(out)
  }
  return { fire, update, tip, chargeTips: [] as number[] }
}
