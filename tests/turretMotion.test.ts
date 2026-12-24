import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, Vector3 } from 'three'
import { attackEffects } from '../src/attackEffects.ts'
import { attackPreview } from '../src/attackPreview.ts'
import { attackWake } from '../src/attackWake.ts'
import { Expedition } from '../src/expedition.ts'
import { rootedEffects } from '../src/rootedEffects.ts'
import { crestHalfWidth } from '../src/rooted.ts'
import { createTurret } from '../src/creatures.ts'
import { Game, type Shot, type Species } from '../src/game.ts'
import { route } from '../src/layout.ts'
import { rooted, speciesIds } from '../src/species.ts'
import { turretMotion } from '../src/turretMotion.ts'

function planted(kind: Species, level = 1) {
  const model = createTurret(kind, level)
  const mesh = model.root.children[0].children[1] as Mesh
  const motion = turretMotion(kind, model.root)
  model.root.position.set(-2, 0, 1)
  model.animate(0)
  return { ...model, mesh, motion }
}

test('attacking turrets share template geometry but never drive another turret or portrait', () => {
  for (const kind of ['anemone', 'coral', 'spore', 'drum', 'urchin'] as const) {
    for (const level of [1, 2, 3]) {
      const a = planted(kind, level)
      const b = planted(kind, level)
      const rest = [...b.mesh.morphTargetInfluences!]
      assert.equal(a.mesh.geometry, b.mesh.geometry)
      a.motion.fire(0, { x: 3, z: 1 })
      a.motion.update(kind === 'anemone' ? 0.24 : 0.08)
      assert.notDeepEqual(a.mesh.morphTargetInfluences, rest)
      assert.deepEqual(b.mesh.morphTargetInfluences, rest)
      a.animate(1)
      b.animate(1)
      a.motion.update(1)
      assert.deepEqual(a.mesh.morphTargetInfluences, b.mesh.morphTargetInfluences)
    }
  }
})

test('coral flexes toward the target and leaves the base and opposite branches still', () => {
  const { root, motion } = planted('coral')
  const [base, opposite, mesh] = root.children[0].children as Mesh[]
  const rest = mesh.geometry.attributes.position
  const tips = motion.fire(0, { x: -7, z: 1 })
  motion.update(0.02)
  assert.equal(root.children[0].rotation.y, 0)
  assert.equal(base.morphTargetInfluences, undefined)
  assert.ok(opposite.morphTargetInfluences!.slice(1).every(weight => weight === 0))
  const delta = new Vector3()
  let moving = 0
  for (let i = 0; i < rest.count; i++) {
    mesh.getVertexPosition(i, delta).sub(new Vector3().fromBufferAttribute(rest, i))
    if (delta.length() > 0.1) {
      moving++
    }
  }
  assert.ok(moving > 100)
  assert.ok(motion.tip(tips[0], delta).x < -3)
})

test('Coral samples only requested buds, once per pose, including offscreen effects', t => {
  const a = planted('coral')
  const reference = planted('coral')
  const buds = a.root.children[0].children.slice(1) as Mesh[]
  const calls = buds.map(mesh => t.mock.method(mesh, 'getVertexPosition'))
  const reads = () => calls.reduce((n, call) => n + call.mock.callCount(), 0)
  a.motion.update(1)
  a.motion.update(2)
  assert.equal(reads(), 0)

  a.root.visible = false
  const weights = [...a.mesh.morphTargetInfluences!]
  a.motion.update(3)
  reference.motion.update(3)
  assert.deepEqual(a.mesh.morphTargetInfluences, weights)
  const tip = reference.motion.tip(0, new Vector3())
  assert.deepEqual(a.motion.tip(0, new Vector3()), tip)
  assert.deepEqual(a.motion.tip(0, new Vector3()), tip)
  assert.equal(reads(), 2)

  for (const turret of [a, reference]) {
    turret.motion.fire(4, { x: -7, z: 1 }, true)
    turret.motion.update(4.02)
  }
  for (const i of [0, 1, 2]) {
    assert.deepEqual(a.motion.tip(i, new Vector3()), reference.motion.tip(i, new Vector3()))
  }
  assert.equal(reads(), 8)
  a.root.visible = true
  a.motion.update(5.5)
  reference.motion.update(5.5)
  assert.deepEqual(a.mesh.morphTargetInfluences, reference.mesh.morphTargetInfluences)
})

test('opener attacks aim through every quadrant without turning the reef underneath', () => {
  for (const kind of ['coral', 'drum', 'urchin'] as const) {
    const { root, motion } = planted(kind, 3)
    root.updateMatrixWorld()
    const bed = root.children[1].matrixWorld.clone()
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8
      const direction = new Vector3(Math.cos(angle), 0, Math.sin(angle))
      const target = root.position.clone().addScaledVector(direction, 5)
      const tips = motion.fire(i, target, true)
      motion.update(i)
      root.updateMatrixWorld()
      assert.deepEqual(root.children[1].matrixWorld, bed)
      const origin = motion.tip(tips[0], new Vector3())
      assert.ok(origin.sub(root.position).dot(direction) > 0.3, kind + ' faces the swimmer')
      if (kind !== 'drum') {
        const [a, b] = motion.chargeTips.map(id => motion.tip(id, new Vector3()))
        assert.ok(a.distanceTo(b) > 0.3)
      }
    }
  }
})

test('the Urchin prepares on approach and cancels a lost target without a false release', () => {
  const game = new Game()
  const { root, motion, mesh } = planted('urchin')
  assert.ok(game.plant(route[400], 'urchin'))
  const turret = game.turrets[0]
  root.position.set(turret.x, 0, turret.z)
  game.start()
  game.update(1 / 60)
  const swimmer = game.enemies[0]
  Object.assign(swimmer, { x: turret.x + 9.8, z: turret.z, speed: 2, heading: -Math.PI / 2 })
  motion.update(0, 0, game, turret)
  assert.ok(mesh.morphTargetInfluences![0] > 0.9)
  game.enemies.length = 0
  motion.update(0.15, 0, game, turret)
  assert.ok(mesh.morphTargetInfluences![0] < 0.1)
  assert.equal(mesh.morphTargetInfluences![1], 0)
})

test('recruit crowns breathe and cast from their moving anatomy above a stationary reef', () => {
  const tip = new Vector3()
  const bases = new Set()
  for (const kind of speciesIds.filter(rooted)) {
    for (const level of [1, 2, 3]) {
      const { root, animate } = createTurret(kind, level)
      const [actor, foot] = root.children
      const mesh = actor.children[0] as Mesh
      const bed = (foot.children[0] as Mesh).geometry
      bases.add(bed)
      assert.equal(bed, (createTurret(kind, level).root.children[1].children[0] as Mesh).geometry)
      root.position.set(2, 0, -3)
      root.updateMatrixWorld()
      const still = foot.matrixWorld.clone()
      const idle = mesh.geometry.morphAttributes.position![0]
      const { color, position } = mesh.geometry.attributes
      let movement = 0
      let luminous = 0
      for (let i = 0; i < position.count; i++) {
        const shift = Math.hypot(position.getX(i) - idle.getX(i), position.getY(i) - idle.getY(i),
          position.getZ(i) - idle.getZ(i))
        movement = Math.max(movement, shift)
        const radiance = Math.max(color.getX(i), color.getY(i), color.getZ(i)) * color.getW(i)
        if (radiance > 1.35) {
          luminous++
        }
      }
      assert.ok(movement > 0.02, kind + ' has two distinct idle poses')
      assert.ok(luminous > 0.04 * color.count && luminous < 0.65 * color.count, kind + ' has localized glow')
      const motion = turretMotion(kind, root)
      motion.fire(0, { x: 1, z: -6 })
      for (const time of [0, 0.07, 0.15, 0.3, 0.6, 1.25]) {
        animate(time)
        motion.update(time)
        motion.tip(0, tip)
        assert.ok(tip.y > 0.24 && tip.y < 3)
        assert.ok(tip.distanceTo(root.position) < 3.5)
        root.updateMatrixWorld()
        assert.deepEqual(foot.matrixWorld, still)
      }
    }
  }
  assert.equal(bases.size, 6 * 3)
})

test('a Clam eases open as cuttings grow, even when a kill shortens the timer', () => {
  const { root, animate } = createTurret('clam', 1)
  const motion = turretMotion('clam', root)
  const mesh = root.children[0].children[0] as Mesh
  const weights = mesh.morphTargetInfluences!
  animate(1)
  motion.update(1, 3)
  const resting = weights[2]
  assert.ok(resting > 0.45 && resting < 0.85)
  animate(1.016)
  motion.update(1.016, 1)
  assert.ok(weights[2] < resting && weights[2] > resting * 0.75)
  animate(2.1)
  motion.update(2.1, 0)
  assert.ok(weights[2] < 0.001)
})

test('the mirrored Veil uses the nearer side and opens back out after a sweep', () => {
  const { root, animate } = createTurret('veil', 2)
  const motion = turretMotion('veil', root)
  const fan = root.children[0]
  const rest = fan.rotation.y
  motion.fire(0, { x: -2, z: -4 }, true)
  animate(0.2)
  motion.update(0.2)
  assert.ok(Math.abs(fan.rotation.y - Math.atan2(2, 4)) < 1e-6)
  animate(1)
  motion.update(1)
  assert.ok(Math.abs(fan.rotation.y - rest) < 1e-6)
})

function forecast(kind: Species, mutations: string[] = []) {
  const { game, colony } = new Expedition({ seed: 106 })
  colony.mutations = mutations
  if (kind !== 'coral') {
    colony.roster.push(kind)
  }
  assert.ok(game.plant({ x: -4, z: -1 }, kind))
  const scene = new Group()
  const turret = game.turrets[0]
  const point = { x: -1, z: -1 }
  const dots = new BufferAttribute(new Float32Array([point.x, 0.12, point.z]), 3)
  const preview = attackPreview(scene)
  const mesh = scene.children[0] as Mesh
  const { index, attributes, drawRange } = mesh.geometry
  const before = game.snapshot()
  preview(game, turret, point, 1, dots)
  assert.ok(mesh.visible)
  assert.deepEqual(game.snapshot(), before)
  const vertices = Array.from({ length: drawRange.count }, (_, i) => {
    const j = index!.getX(i)
    return { x: attributes.position.getX(j) - turret.x, z: attributes.position.getZ(j) - turret.z }
  })
  return { preview, game, turret, mesh, point, vertices, dots }
}

test('shot previews match the Veil fans, Snapreed width and attack reach after mutations', () => {
  const front = forecast('veil')
  const both = forecast('veil', ['mirrorFan'])
  const reach = both.game.range('veil', 1)
  assert.ok(front.vertices.every(p => p.x >= 0))
  assert.ok(Math.abs(Math.min(...both.vertices.map(p => p.x)) + reach) < 1e-5)
  assert.ok(Math.abs(Math.max(...both.vertices.map(p => p.x)) - reach) < 1e-5)

  const reed = forecast('reed')
  assert.ok(Math.abs(Math.max(...reed.vertices.map(p => p.x)) - reed.game.range('reed', 1)) < 1e-5)
  assert.ok(Math.abs(Math.max(...reed.vertices.map(p => Math.abs(p.z))) - crestHalfWidth(2)) < 0.04)
  for (const [kind, mutation, radius] of [['spore', 'giantBloom', 4.8], ['coral', 'longArc', 6.2]] as const) {
    const { vertices } = forecast(kind, [mutation])
    const distances = vertices.map(p => Math.hypot(p.x - 3, p.z))
    assert.ok(Math.abs(Math.max(...distances) - radius) < 1e-5)
    assert.ok(distances.some(r => Math.abs(r - 0.21) < 1e-5), 'the aim marker fits after the outer ring')
  }
})

test('a stationary preview reuses GPU data and clears on missed dots, deselection and wave start', () => {
  const { preview, game, turret, mesh, point, dots } = forecast('veil')
  const positions = mesh.geometry.attributes.position as BufferAttribute
  const version = positions.version
  preview(game, turret, point, 1, dots)
  assert.equal(positions.version, version)
  preview(game, turret, point, 0, dots)
  assert.equal(mesh.visible, false)
  preview(game, turret, point, 1, dots)
  preview(game, undefined, point, 1, dots)
  assert.equal(mesh.visible, false)
  preview(game, turret, point, 1, dots)
  assert.ok(game.start())
  preview(game, turret, point, 1, dots)
  assert.equal(mesh.visible, false)
})

test('Snapreed points the same valve down the firing line at different frame rates', () => {
  for (const hz of [24, 60, 120]) {
    const { root, animate } = createTurret('reed', 2)
    const motion = turretMotion('reed', root)
    const aim = { x: -3, z: 4 }
    motion.fire(0, aim)
    for (let i = 0; i <= hz; i++) {
      animate(i / hz)
      motion.update(i / hz)
    }
    const bearing = new Vector3(1, 0, 0).applyQuaternion(root.children[0].quaternion)
    assert.ok(bearing.distanceTo(new Vector3(-0.6, 0, 0.8)) < 1e-6)
  }
})

test('Rising Crest grows with real contacts without suggesting a wider damage area', () => {
  const scene = new Group()
  const wake = attackWake(scene)
  let height = 0
  let width = 0
  const effects = rootedEffects(wake, (_a, b) => {
    height = Math.max(height, b.y)
    width = Math.max(width, Math.abs(b.z))
  }, () => {})
  const shot: Shot = {
    kind: 'reed', id: 42, fromTower: true, fromId: 4, toId: 7,
    age: 0.42, duration: 0.7, from: { x: 0, z: 0 }, to: { x: 6, z: 0 },
    radius: 9.2, charged: true, contacts: [],
  }
  const origin = new Vector3(0, 1, 0)
  const crest = () => {
    height = width = 0
    effects.crest(shot, origin, 0, shot.age, 2)
    wake.flush()
    assert.equal(width, crestHalfWidth(2))
    return height
  }
  const initial = crest()
  let last = initial
  for (let i = 1; i <= 4; i++) {
    shot.contacts!.push(i)
    const raised = crest()
    assert.ok(raised > last)
    last = raised
  }
  shot.contacts!.push(5)
  assert.equal(crest(), last)
  shot.charged = false
  assert.equal(crest(), initial)
  assert.equal(scene.children.length, 1)
  wake.flush()
  assert.equal(scene.children[0].visible, false)
})

test('one pulse reaches multiple bearings independently, including across the angle seam', () => {
  const { motion } = planted('anemone', 3)
  for (let i = 0; i < 20; i++) {
    const angle = (Math.PI * i) / 10
    const to = { x: -2 + 4 * Math.cos(angle), z: 1 + 4 * Math.sin(angle) }
    const tips = motion.fire(1, to)
    motion.update(1.25)
    for (const index of tips) {
      const tip = motion.tip(index, new Vector3())
      const along = (tip.x + 2) * Math.cos(angle) + (tip.z - 1) * Math.sin(angle)
      assert.ok(along > 1 && along < 2.1)
    }
  }
  const left = motion.fire(2, { x: -6, z: 1 })
  const right = motion.fire(2, { x: 2, z: 1 })
  motion.update(2.25)
  assert.ok(motion.tip(left[0], new Vector3()).x < -3)
  assert.ok(motion.tip(right[0], new Vector3()).x > -1)
})

function launch(kind: Species) {
  const game = new Game()
  assert.ok(game.plant(route[45], kind))
  const turret = game.turrets[0]
  const model = planted(kind)
  model.root.position.set(turret.x, 0, turret.z)
  const models = new Map([[turret.id, model]])
  const scene = new Group()
  const update = attackEffects(scene)
  const [beams, particles] = scene.children as InstancedMesh[]
  game.start()
  game.update(1 / 60)
  const [shot] = game.fired
  assert.equal(shot.fromId, turret.id)
  assert.equal(shot.toId, game.enemies[0].id)
  const render = (time: number) => {
    model.animate(time)
    update(game, time, models, new Map())
  }
  render(0)
  return { game, shot, model, models, render, beams, particles }
}

test('selling the emitter ends its arc even if the same spot is immediately reused', () => {
  const { game, shot, models, render, beams } = launch('anemone')
  render(0.23)
  assert.ok(beams.count > 0)
  assert.ok(game.sell(shot.fromId))
  models.clear()
  assert.ok(game.plant(shot.from, 'coral'))
  models.set(game.turrets[0].id, planted('coral'))
  render(0.26)
  assert.equal(beams.count, 0)
})

test('the seed starts at the moving rim, survives sale and bursts at the recorded point', () => {
  const { game, shot, model, models, render, particles } = launch('spore')
  const matrix = new Matrix4()
  render(0.14)
  particles.getMatrixAt(0, matrix)
  const seed = new Vector3().setFromMatrixPosition(matrix)
  assert.ok(seed.y > 1.8 && seed.distanceTo(model.root.position) > 1.85)
  assert.ok(seed.x < model.root.position.x - 0.45)
  assert.ok(game.sell(shot.fromId))
  models.clear()
  render(0.28)
  particles.getMatrixAt(0, matrix)
  const halfway = new Vector3().setFromMatrixPosition(matrix)
  assert.ok(halfway.x < seed.x && halfway.x > shot.to.x)
  assert.ok(halfway.y > 1)
  game.update(0.4)
  assert.equal(game.shots.length, 0)
  render(0.5)
  assert.ok(particles.count > 50)
  render(1.1)
  assert.equal(particles.count, 0)
})
