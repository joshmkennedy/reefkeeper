import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Mesh, Vector3 } from 'three'
import { opener } from '../src/openers/model.ts'
import { effects } from '../tools/opener-effects.ts'
import type { InstancedMesh } from 'three'

// Measure the actual filament tips relative to the stationary shell. Testing
// the curve value alone would miss a windup that moves toward the target.
test('Comet pulls behind rest, holds, snaps forward, then floats back', () => {
  const model = opener('comet', 2)
  const plume = model.root.children[0].children[1] as Mesh
  const point = new Vector3()
  const shot = { at: 1, beat: 0 }

  function extent(time: number) {
    model.pose(time, time >= 1 ? shot : undefined, time < 1 ? shot : undefined)
    let min = Infinity
    let max = -Infinity
    for (let i = 0; i < plume.geometry.attributes.position.count; i++) {
      plume.getVertexPosition(i, point)
      min = Math.min(min, point.x)
      max = Math.max(max, point.x)
    }
    return { min, max }
  }

  const rest = extent(0)
  const wound = extent(0.85)
  assert.ok(wound.min < rest.min - 0.4)
  assert.deepEqual(extent(0.95), wound)
  assert.ok(extent(1).max > 1)
  assert.ok(extent(1.1).max > 1.1)
  assert.ok(extent(1.85).min < -0.8)
  assert.deepEqual(extent(0.85), wound)
})

test('charged Staghorn arcs track three distinct moving branch tips at every level', () => {
  const shot = { at: 1, beat: 2, charged: true }
  for (const stage of [1, 2, 3] as const) {
    const model = opener('staghorn', stage)
    model.pose(0.945, undefined, shot)
    const gathered = model.tips.map((p) => p.clone())
    model.pose(1, shot)
    for (const [i, tip] of model.tips.entries()) {
      assert.ok(tip.distanceTo(gathered[i]) > 0.2)
      assert.ok(tip.distanceTo(model.tips[(i + 1) % 3]) > 0.3)
      assert.ok(tip.y > 0.65)
    }
    model.pose(0.945, undefined, shot)
    assert.deepEqual(model.tips, gathered)
  }
})

test('opener poses stay finite and share buffers without sharing motion', () => {
  for (const kind of ['comet', 'drum', 'staghorn'] as const) {
    for (const stage of [1, 2, 3] as const) {
      const model = opener(kind, stage)
      const twin = opener(kind, stage)
      const meshes = model.root.children[0].children as Mesh[]
      const siblings = twin.root.children[0].children as Mesh[]
      for (const [i, mesh] of meshes.entries()) {
        assert.equal(mesh.geometry, siblings[i].geometry)
        if (mesh.morphTargetInfluences) {
          assert.notEqual(mesh.morphTargetInfluences, siblings[i].morphTargetInfluences)
        }
        for (const attr of Object.values(mesh.geometry.morphAttributes).flat()) {
          assert.ok(attr.array.every(Number.isFinite))
        }
      }

      const interval = { drum: 0.145, staghorn: 0.56, comet: 1.58 }[kind]
      for (let frame = 0; frame < 120; frame++) {
        const point = model.pose(
          (interval * frame) / 120,
          { at: 0, beat: 0 },
          { at: interval, beat: 1, charged: true },
        )
        assert.ok(point.toArray().every(Number.isFinite))
        for (const mesh of meshes) {
          const weights = mesh.morphTargetInfluences ?? []
          assert.ok(weights.every((v) => v >= -1e-6))
          assert.ok(weights.reduce((sum, v) => sum + v, 0) <= 1.000001)
        }
      }
    }
  }
})

test('even charged attacks fit the effect buffer and leave no light on the next idle frame', () => {
  const target = new Vector3(2.5, 0.87, -0.42)
  for (const kind of ['staghorn', 'drum', 'comet'] as const) {
    const { root, pose, tips } = opener(kind, 3)
    const paint = effects(root, kind, 'sapphire')
    const stream = root.children.at(-1) as InstancedMesh
    const shot = { at: 0, beat: 2, charged: true }
    let peak = 0
    for (let i = 0; i <= 200; i++) {
      const age = i / 1000
      paint(pose(age, shot), target, age, true, tips)
      if (stream.visible) {
        peak = Math.max(peak, stream.count)
      }
    }
    assert.ok(peak > 0 && peak <= stream.instanceMatrix.count)
    assert.ok(stream.instanceMatrix.array.every(Number.isFinite))
    assert.equal(stream.visible, false)
  }
})
