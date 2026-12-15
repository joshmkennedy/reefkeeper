import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Mesh, Vector3 } from 'three'
import { createTurret } from '../src/creatures.ts'
import { originalRecruit } from '../tools/original-recruits.ts'
import { speciesIds, rooted, isOpener } from '../src/species.ts'
import { turretMotion } from '../src/turretMotion.ts'

test('all revised recruit stages keep their moving attack origins and independent pose weights', () => {
  for (const kind of speciesIds) {
    if (isOpener(kind)) {
      continue
    }
    for (const stage of [1, 2, 3] as const) {
      const reference = originalRecruit(kind, stage)
      const moving = rooted(kind) ? 0 : 1
      const original = reference.root.children[0].children[moving] as Mesh
      const material = original.material
      const study = createTurret(kind, stage)
      const crown = study.root.children[0].children[moving] as Mesh
      const twin = createTurret(kind, stage).root.children[0].children[moving] as Mesh

      assert.equal(original.material, material)
      assert.notEqual(crown.material, material)
      assert.equal(crown.geometry, twin.geometry)
      assert.equal(crown.material, twin.material)
      assert.notEqual(crown.morphTargetInfluences, twin.morphTargetInfluences)
      const initial = twin.morphTargetInfluences!.slice()
      const motion = turretMotion(kind, study.root)

      for (let i = 0; i < 10; i++) {
        const heading = (i * Math.PI) / 5
        const tips = motion.fire(i * 2, { x: Math.cos(heading), z: Math.sin(heading) })
        const points = rooted(kind) ? [0] : tips
        assert.ok(points.length > 0)
        for (const dt of [0, 0.1, 0.21, 0.43, 0.68, 1.45]) {
          const t = i * 2 + dt
          study.animate(t)
          motion.update(t)
          assert.ok(crown.morphTargetInfluences!.every(Number.isFinite))
          for (const tip of points) {
            assert.ok(Number.isInteger(tip))
            assert.ok(motion.tip(tip, new Vector3()).toArray().every(Number.isFinite))
          }
        }
      }
      assert.deepEqual(twin.morphTargetInfluences, initial)
    }
  }
})
