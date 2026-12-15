import assert from 'node:assert/strict'
import { test } from 'node:test'
import { InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Mesh, SkinnedMesh, type Group } from 'three'
import { createEnemy } from '../src/creatures.ts'
import { enemyForm } from '../src/enemies/progression.ts'
import { startsShielded, stormcoilWarning } from '../src/encounters.ts'
import { practiceRun } from '../src/practice.ts'
import { Game } from '../src/game.ts'
import { reefMaps } from '../src/layout.ts'
import { lightSwimmer, Surface, variantScale } from '../src/marine.ts'

const families = ['dart', 'crab', 'manta', 'jelly', 'puffer', 'eel'] as const

test('each reef has its own six forms in Counters', () => {
  const names = reefMaps.map((map) => families.map((kind) => enemyForm(kind, map).name))
  assert.deepEqual(names, [
    ['Reef Dart', 'Reef Crab', 'Reef Manta', 'Moon Jelly', 'Reef Puffer', 'Reef Eel'],
    ['Needlefin', 'Sunclaw', 'Moonveil', 'Sun Nettle', 'Tiger Burr', 'Ribbon Eel'],
    ['Rakejaw', 'Bell Thief', 'Basilisk Ray', 'Ember Crown', 'Blastcap', 'Emberjaw'],
    ['Cindermaw', 'Thornback', 'Omenwing', 'Glass Widow', 'Shardback', 'Bone Eel'],
    ['Veilfang', 'Caldera King', 'Night Choir', 'The Watcher', 'Blight Maw', 'Stormcoil'],
  ])
})

function hasLargeMarkings(part: Mesh) {
  return !Array.isArray(part.material) && part.material.defines?.LARGE_PIGMENT === 1
}

function meshes(root: Group) {
  const parts: Mesh[] = []
  root.traverse((part) => {
    if (part instanceof Mesh) {
      parts.push(part)
    }
  })
  return parts
}

for (const kind of families) {
  test(`${kind} models change per reef and share geometry across sizes without sharing animation`, () => {
    const bodies = new Set()
    for (const map of reefMaps) {
      const standard = createEnemy(kind, 'standard', map)
      const large = createEnemy(kind, 'large', map)
      const parts = meshes(standard.root)
      const adults = meshes(large.root)
      assert.equal(adults.length, parts.length)
      const scale = standard.root.children[0].scale.clone().multiplyScalar(variantScale('large'))
      assert.ok(large.root.children[0].scale.distanceTo(scale) < 1e-10)

      const before = parts.map((part) => part.morphTargetInfluences?.slice())
      large.animate(1.25)
      large.root.updateMatrixWorld(true)
      for (const [i, part] of adults.entries()) {
        if (part.name === 'discharge') {
          assert.notEqual(part.geometry, parts[i].geometry)
        } else {
          assert.equal(part.geometry, parts[i].geometry)
        }
        assert.ok(part.matrixWorld.elements.every(Number.isFinite))
        assert.ok(part.geometry.getAttribute('position').array.every(Number.isFinite))
        assert.deepEqual(parts[i].morphTargetInfluences, before[i])
        if (part instanceof SkinnedMesh) {
          assert.notEqual(part.skeleton, (parts[i] as SkinnedMesh).skeleton)
        }
      }

      const index = adults.findIndex(hasLargeMarkings)
      assert.ok(index >= 0, map.id)
      assert.ok(!hasLargeMarkings(parts[index]))
      const body = adults[index].geometry
      bodies.add(body)
      const pigment = body.getAttribute('largePigment')
      const base = body.getAttribute('color')
      assert.ok(pigment.array.some((value, i) => value !== base.array[Math.floor(i / 3) * 4 + (i % 3)]))
      standard.dispose?.()
      large.dispose?.()
    }
    assert.equal(bodies.size, reefMaps.length)
  })
}

test('a crab only advances its leg cycle as it travels along its route', () => {
  for (const map of reefMaps) {
    const game = new Game(map)
    game.wave = 3
    game.start()
    game.update(1)
    const crab = game.enemies[0]
    assert.equal(crab.kind, 'crab')
    const model = createEnemy(crab.kind, crab.variant, map, crab)
    const legs = meshes(model.root).find((part) => part instanceof SkinnedMesh)
    assert.ok(legs)
    const feet = meshes(model.root).find((part) => part instanceof InstancedMesh)!
    const initialUpload = feet.instanceMatrix.version
    const pose = () => legs.skeleton.bones.map((bone) => bone.quaternion.toArray())
    const planted = pose()
    model.animate(0.5)
    assert.deepEqual(pose(), planted)
    assert.equal(feet.instanceMatrix.version, initialUpload)
    game.update(0.05)
    model.animate(0.55)
    assert.notDeepEqual(pose(), planted)
    assert.ok(feet.instanceMatrix.version > initialUpload)
    assert.ok(pose().flat().every(Number.isFinite))

    const grounded = feet.instanceMatrix.version
    model.root.position.y = 1
    game.update(0.05)
    model.animate(0.6)
    assert.equal(feet.visible, false)
    assert.equal(feet.instanceMatrix.version, grounded)
    model.root.position.y = 0
    model.animate(0.65)
    assert.equal(feet.visible, true)
    assert.ok(feet.instanceMatrix.version > grounded)
    model.dispose?.()
  }
})

test('the four Watcher eyes share a single morph geometry across distinct poses', () => {
  const crown = reefMaps.find(map => map.id === 'crown')!
  const model = createEnemy('jelly', 'standard', crown)
  const eyes = meshes(model.root).filter(part => part.name === 'socket')
  assert.equal(eyes.length, 4)
  assert.equal(new Set(eyes.map(eye => eye.geometry)).size, 1)
  assert.equal(new Set(eyes.map(eye => eye.rotation.y)).size, 4)
  const before = eyes[0].morphTargetInfluences!.slice()
  model.animate(0.55)
  for (const eye of eyes) {
    assert.notDeepEqual(eye.morphTargetInfluences, before)
    assert.deepEqual(eye.morphTargetInfluences, eyes[0].morphTargetInfluences)
  }
})

test('the jelly bell contracts, refills and glides while the tentacles keep moving', () => {
  for (const map of reefMaps) {
    const jelly = createEnemy('jelly', 'standard', map)
    const bell = jelly.root.getObjectByName('bell') as Mesh
    const trains = meshes(jelly.root).filter((part) => part.morphTargetInfluences?.length === 6)
    assert.equal(trains.length, 1)
    const [train] = trains
    const poses = Array.from({ length: 121 }, (_, i) => {
      jelly.animate(i / 40)
      return { squeeze: bell.morphTargetInfluences![0], drift: train.morphTargetInfluences![4] }
    })
    assert.ok(poses.some(({ squeeze }) => squeeze > 0.95))
    assert.ok(
      poses.some(
        ({ squeeze, drift }, i) =>
          i > 0 && squeeze === 0 && poses[i - 1].squeeze === 0 && poses[i - 1].drift !== drift,
      ),
    )
  }
})

test('puffers inflate on the first hit and fold their spines back during the dash', () => {
  for (const map of reefMaps) {
    const game = new Game(map)
    game.wave = 2
    game.start()
    game.update(4.2)
    const target = game.enemies.find((enemy) => enemy.kind === 'puffer')!
    assert.ok(target)
    const model = createEnemy('puffer', target.variant, map, target)
    const body = model.root.getObjectByName('body') as Mesh
    const inflation = () => body.morphTargetInfluences![0]
    assert.equal(inflation(), 0)
    // On Ember, keep swimmers on the longer rim out of this Coral's reach.
    const sample = map.id === 'ember' ? 64 : 30
    assert.ok(game.plant(map.routes[target.routeIndex][sample], 'coral'))
    game.setTarget(game.turrets[0].id, 'last')
    game.update(0.5)
    model.animate(0.25)
    assert.equal(inflation(), 1, map.id)
    model.animate(0.75)
    assert.equal(inflation(), 1)
    game.update(0.75)
    model.animate(1.125)
    assert.ok(target.surge > 0)
    assert.equal(inflation(), 0)
    game.update(0.75)
    model.animate(1.5)
    assert.equal(inflation(), 0)
  }
})

test('the shield forecast names the expedition starter and respects the saved combat rules', () => {
  for (const kind of ['drum', 'urchin'] as const) {
    assert.equal(stormcoilWarning('crown', 13, undefined, [kind]), '')
    const warning = stormcoilWarning('crown', 14, undefined, [kind, 'clam'])
    assert.match(warning, kind === 'drum' ? /80% of Drum Kelp/ : /80% of Glass Urchin/)
    assert.equal(stormcoilWarning('ember', 14, undefined, [kind]), '')
  }
  assert.match(stormcoilWarning('mirror', 14, 79, ['coral']), /90% of Arc Coral/)
})

test('the Stormcoil form carries its lightning and resistance across reefs', () => {
  for (const map of reefMaps) {
    const { game } = practiceRun(map.id, () => false)
    for (let wave = 1; wave <= game.waveCount; wave++) {
      game.wave = wave
      const warning = stormcoilWarning(map.id, game.combatVersion, game.encounterId)
      const visits = map.id === 'mirror' && wave === 10
      assert.equal(!!warning, visits || map.id === 'crown')
      assert.doesNotMatch(warning, /wave 6/i)
      for (const variant of ['standard', 'large'] as const) {
        const stage = game.stageOf('eel', variant)
        const stormcoil = map.id === 'crown' || (visits && variant === 'large')
        assert.equal(enemyForm('eel', map, stage).name === 'Stormcoil', stormcoil)
        assert.equal(startsShielded('eel', stage, game.combatVersion, wave), stormcoil)
        assert.equal(startsShielded('dart', stage, game.combatVersion, wave), false)
        if (visits) {
          const model = createEnemy('eel', variant, map, undefined, stage)
          assert.equal(!!model.root.getObjectByName('discharge'), stormcoil)
          model.dispose?.()
        }
      }
    }
  }
})

test('Stormcoil arcs follow their own swimmer and release their buffers with the skeleton', () => {
  const crown = reefMaps.find((map) => map.id === 'crown')!
  const a = createEnemy('eel', 'standard', crown)
  const b = createEnemy('eel', 'standard', crown)
  const skin = meshes(a.root).find((m) => m instanceof SkinnedMesh)!
  const arc = (model: typeof a) => (model.root.getObjectByName('discharge') as Mesh).geometry
  const original = arc(b).getAttribute('start').array.slice()
  const pose = skin.skeleton.bones.at(-1)!.position.clone()
  a.animate(0.38)
  assert.notDeepEqual(skin.skeleton.bones.at(-1)!.position, pose)
  assert.notDeepEqual(arc(a).getAttribute('start').array, original)
  assert.deepEqual(arc(b).getAttribute('start').array, original)
  for (const key of ['start', 'finish', 'power']) {
    const geo = arc(a)
    assert.ok(geo instanceof InstancedBufferGeometry)
    const stream = geo.getAttribute(key)
    assert.ok(stream instanceof InstancedBufferAttribute)
    assert.ok(stream.array.every(Number.isFinite))
    assert.ok(geo.instanceCount > 0 && geo.instanceCount <= stream.count)
    assert.deepEqual(stream.updateRanges, [{ start: 0, count: geo.instanceCount * stream.itemSize }])
  }

  let disposed = false
  arc(a).addEventListener('dispose', () => {
    disposed = true
  })
  skin.skeleton.computeBoneTexture()
  a.dispose?.()
  assert.equal(disposed, true)
  assert.equal(skin.skeleton.boneTexture, null)
  b.dispose?.()
})

test('a transported tube frame keeps its radius through an abrupt turn toward vertical', () => {
  const surface = new Surface()
  surface.sweep([[[0, 0, 0], 1, 0], [[1, 0, 0], 1, 0], [[0, 1, 0], 1, 0]], 8)
  const positions = surface.mesh().geometry.getAttribute('position')
  for (let i = 8; i < 16; i++) {
    const radius = Math.hypot(positions.getX(i) - 1, positions.getZ(i))
    assert.ok(Math.abs(radius - 1) < 1e-6)
  }
})

test('the HUD keeps the original portraits when combat adds rim lighting to marked swimmers', () => {
  const mirror = reefMaps.find((map) => map.id === 'mirror')!
  for (const kind of ['jelly', 'eel'] as const) {
    const portrait = createEnemy(kind, 'large', mirror)
    const swimmer = createEnemy(kind, 'large', mirror)
    const original = meshes(portrait.root).find(hasLargeMarkings)!
    const moving = meshes(swimmer.root).find(hasLargeMarkings)!
    const material = original.material
    assert.equal(moving.material, material)
    lightSwimmer(swimmer.root)
    assert.notEqual(moving.material, material)
    assert.equal(original.material, material)
    assert.ok(hasLargeMarkings(moving))
    assert.equal(original.geometry, moving.geometry)
    portrait.dispose?.()
    swimmer.dispose?.()
  }
})
