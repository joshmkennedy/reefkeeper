import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Mesh } from 'three'
import { createEnemy } from '../src/creatures.ts'
import { variantScale } from '../src/marine.ts'

test('adult markings share body geometry, moving parts and morph targets across sizes', () => {
  for (const kind of ['puffer', 'eel', 'manta'] as const) {
    const large = createEnemy(kind, 'large')
    const standard = createEnemy(kind, 'standard')
    const original = standard.root.children[0].children as Mesh[]
    const adult = large.root.children[0].children as Mesh[]
    assert.equal(adult.length, original.length)
    for (const [i, part] of adult.entries()) {
      assert.notEqual(part, original[i])
      assert.equal(part.geometry, original[i].geometry)
      if (part.morphTargetInfluences) {
        assert.notEqual(part.morphTargetInfluences, original[i].morphTargetInfluences)
        const before = [...original[i].morphTargetInfluences!]
        large.animate(1)
        assert.deepEqual(original[i].morphTargetInfluences, before)
      }
    }

    const body = adult[0]
    assert.notEqual(body.material, original[0].material)
    const pigment = body.geometry.getAttribute('largePigment')
    const base = body.geometry.getAttribute('color')
    assert.equal(pigment.count, base.count)
    assert.ok(pigment.array.every(Number.isFinite))
    assert.ok(pigment.array.some((v, i) => v !== base.array[Math.floor(i / 3) * 4 + (i % 3)]))
  }
})

test('all six species use the same size ratio, including a pulsing jellyfish', () => {
  assert.equal(variantScale('standard'), 1)
  assert.equal(variantScale('large'), 1.22)
  for (const kind of ['dart', 'crab', 'jelly', 'puffer', 'eel', 'manta'] as const) {
    const a = createEnemy(kind, 'standard')
    const b = createEnemy(kind, 'large')
    a.animate(0.35)
    b.animate(0.35)
    const expected = a.root.children[0].scale.clone().multiplyScalar(variantScale('large'))
    assert.ok(b.root.children[0].scale.distanceTo(expected) < 1e-10, kind)
  }
})
