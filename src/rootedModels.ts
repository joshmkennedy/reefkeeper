import * as T from 'three'
import { createCombatModel } from './organisms/models.js'
import { instance, skin } from './marine.ts'
import type { Rooted } from './species.ts'
import type { Point } from './layout.ts'

// The studio studies use hundreds of individually articulated pieces. Sample
// their poses once and draw each animal as a single shared, deformable mesh.
const forms = {
  sponge: { index: 4, size: 0.82, prep: 0.28, peak: 0.46, impact: 0.2, release: 0.72 },
  maw: { index: 1, size: 0.74, prep: 0.29, peak: 0.44, impact: 0.09, release: 1.12 },
  veil: { index: 2, size: 0.68, prep: 0.23, peak: 0.44, impact: 0.2, release: 0.8 },
  reed: { index: 3, size: 0.85, prep: 0.27, peak: 0.4, impact: 0.15, release: 0.62 },
  clam: { index: 0, size: 0.75, prep: 0.2, peak: 0.29, impact: 0.12, release: 0.85 },
  orchid: { index: 5, size: 0.77, prep: 0.29, peak: 0.68, impact: 0.48, release: 1 },
}
const tissue = skin()
tissue.side = T.DoubleSide
// Veil and Clam use softer emissive pigments in their studio materials.
const emissionGain = { sponge: 1.85, maw: 2.15, veil: 5, reed: 2.25, clam: 5, orchid: 2.1 }

function bake(kind: Rooted, level: number) {
  const form = forms[kind]
  const { root, pose } = createCombatModel(form.index, level)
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
    return { position, normals }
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
    const emission = 0.08 + Math.min(2.9, light * emissionGain[kind])
    for (let i = 0; i < geo.attributes.position.count; i++, offset++) {
      color.copy(material.color)
      if (geo.attributes.color) {
        color.fromBufferAttribute(geo.attributes.color as T.BufferAttribute, i)
      }
      color.r += glow.r * 0.34
      color.g += glow.g * 0.34
      color.b += glow.b * 0.34
      pigment.setXYZW(offset, color.r, color.g, color.b, emission)
    }
  }

  const base = sample(0, false)
  geometry.setIndex(indices)
  geometry.setAttribute('position', base.position)
  geometry.setAttribute('normal', base.normals)
  geometry.setAttribute('color', pigment)
  const poses = [sample(0.5, false), sample(form.prep, true), sample(form.peak, true)]
  geometry.morphAttributes.position = poses.map(p => p.position)
  geometry.morphAttributes.normal = poses.map(p => p.normals)
  return new T.Mesh(geometry, tissue)
}

export function rootedModel(kind: Rooted, level: number) {
  const { root, actor } = instance(kind + level, () => [bake(kind, level)])
  const mesh = actor.children[0] as T.Mesh
  const size = forms[kind].size
  actor.scale.setScalar(size)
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
  const { impact, release } = forms[kind]
  let started = -Infinity
  let turn = 0
  function fire(time: number, to: Point) {
    started = time
    const bearing = Math.atan2(to.x - root.position.x, to.z - root.position.z)
    const delta = bearing - actor.rotation.y
    turn = kind === 'sponge' ? 0 : Math.atan2(Math.sin(delta), Math.cos(delta))
    return [] as number[]
  }
  function update(time: number) {
    const age = time - started
    const aim = T.MathUtils.smoothstep(age, 0, impact * 0.65)
    actor.rotation.y += turn * aim
    turn *= 1 - aim
    const wind = T.MathUtils.smoothstep(age, 0, impact * 0.6)
    const snap = T.MathUtils.smoothstep(age, impact * 0.6, impact)
    const relax = T.MathUtils.smoothstep(age, kind === 'maw' ? 0.65 : impact + 0.08, release)
    weights[0] *= 1 - wind + relax
    weights[1] = wind - snap
    weights[2] = snap - relax
  }
  function tip(_index: number, out: T.Vector3) {
    return out.copy(root.position).setY(1.1)
  }
  return { fire, update, tip, chargeTips: [] as number[] }
}
