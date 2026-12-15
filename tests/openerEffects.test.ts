import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BufferAttribute, Group, InstancedMesh, Mesh, Vector3 } from 'three'
import { attackEffects } from '../src/attackEffects.ts'
import { attackPreview } from '../src/attackPreview.ts'
import { createTurret } from '../src/creatures.ts'
import { Expedition } from '../src/expedition.ts'
import { Game, urchinThreshold } from '../src/game.ts'
import { route } from '../src/layout.ts'
import type { Opener } from '../src/species.ts'
import { turretMotion } from '../src/turretMotion.ts'

test('the Urchin placement band starts at the crit threshold, follows upgrades and clears on deselect', () => {
  const scene = new Group()
  const game = new Game()
  const preview = attackPreview(scene)
  const dots = new BufferAttribute(new Float32Array(), 3)
  const mesh = scene.children[0] as Mesh
  const positions = mesh.geometry.attributes.position as BufferAttribute
  const point = route[45]

  function checkBand(reach: number) {
    assert.ok(mesh.visible)
    const radii = Array.from({ length: mesh.geometry.drawRange.count }, (_, i) => {
      const vertex = mesh.geometry.index!.getX(i)
      return Math.hypot(positions.getX(vertex) - point.x, positions.getZ(vertex) - point.z)
    })
    assert.ok(Math.abs(Math.min(...radii) - urchinThreshold) < 1e-5)
    assert.ok(Math.abs(Math.max(...radii) - reach) < 1e-5)
  }

  preview(game, undefined, undefined, 0, dots, point)
  checkBand(game.range('urchin', 1))
  const first = positions.version
  assert.ok(game.plant(point, 'urchin'))
  const [turret] = game.turrets
  preview(game, turret, undefined, 0, dots)
  assert.equal(positions.version, first)
  turret.level = 3
  preview(game, turret, undefined, 0, dots)
  checkBand(game.range('urchin', 3))
  preview(game, undefined, undefined, 0, dots)
  assert.equal(mesh.visible, false)
})

test('the 4.8-unit placement ring changes color as neighbors arrive and leave', () => {
  const expedition = new Expedition({ seed: 1 })
  assert.ok(expedition.chooseOpener('urchin'))
  const game = expedition.game
  const scene = new Group()
  const preview = attackPreview(scene)
  const dots = new BufferAttribute(new Float32Array(), 3)
  const mesh = scene.children[0] as Mesh
  const point = route[45]

  function ringIsCyan() {
    preview(game, undefined, undefined, 0, dots, point)
    const { position, color } = mesh.geometry.attributes
    for (let i = 0; i < mesh.geometry.drawRange.count; i++) {
      const v = mesh.geometry.index!.getX(i)
      const radius = Math.hypot(position.getX(v) - point.x, position.getZ(v) - point.z)
      if (Math.abs(radius - 4.8) < 1e-5) {
        return color.getZ(v) > color.getX(v)
      }
    }
    assert.fail('Missing Solitude ring')
  }

  assert.equal(ringIsCyan(), true)
  assert.ok(game.plant(route[55], 'urchin'))
  assert.equal(ringIsCyan(), false)
  assert.ok(game.sell(game.turrets[0].id))
  assert.equal(ringIsCyan(), true)
})

function volley(kind: Opener, charged: boolean) {
  const game = new Game()
  assert.ok(game.plant(route[45], kind))
  const [turret] = game.turrets
  const { root, animate } = createTurret(kind, 1)
  root.position.set(turret.x, 0, turret.z)
  const motion = turretMotion(kind, root)
  const scene = new Group()
  const update = attackEffects(scene)
  const models = new Map([[turret.id, { motion }]])
  const [arcs, , , water, motes] = scene.children as [InstancedMesh, Mesh, Mesh, Mesh, InstancedMesh]

  game.start()
  game.update(1 / 60)
  const [shot] = game.fired
  assert.equal(shot.kind, kind)
  shot.charged = charged
  const render = (u: number) => {
    const time = u * shot.duration - shot.age
    animate(time)
    update(game, time, models, new Map())
  }
  render(0)
  render(0.4)
  return { arcs, motes, water, motion, models, render }
}

test('the Drum jet launches at the siphon and clears after impact even when the plant disappears', () => {
  const { arcs, motes, water, motion, models, render } = volley('drum', true)
  assert.equal(arcs.count, 0)
  assert.ok(motes.count > 0 && water.visible)
  const start = new Vector3().fromBufferAttribute(water.geometry.attributes.position, 0)
  assert.ok(start.distanceTo(motion.tip(0, new Vector3())) < 1e-4)
  models.clear()
  render(0.8)
  assert.ok(water.visible && motes.count > 0)
  render(1.1)
  assert.ok(!water.visible && motes.count === 0)
})

test('critical needles have a thicker shaft and a larger impact spray, with no lingering arc', () => {
  const regular = volley('urchin', false)
  const critical = volley('urchin', true)
  for (const shot of [regular, critical]) {
    assert.ok(shot.arcs.count > 0 && !shot.water.visible)
    assert.equal(shot.motes.count, 0)
    shot.render(0.8)
    assert.ok(shot.motes.count > 0)
  }
  const width = (mesh: InstancedMesh) =>
    Math.hypot(mesh.instanceMatrix.getX(0), mesh.instanceMatrix.getY(0), mesh.instanceMatrix.getZ(0))
  assert.ok(width(critical.arcs) > width(regular.arcs))
  assert.ok(critical.motes.count > regular.motes.count)
  critical.render(1.1)
  assert.equal(critical.motes.count + critical.arcs.count, 0)
})

test('charged Coral gathers three branches into one strike', () => {
  const regular = volley('coral', false)
  const charged = volley('coral', true)
  assert.ok(regular.arcs.count > 0)
  assert.equal(charged.arcs.count, regular.arcs.count * 4)
})
