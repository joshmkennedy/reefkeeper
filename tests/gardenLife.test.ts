import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { gardenLife, type GardenSite } from '../src/gardenLife.ts'
import { buildGardenData, createGarden } from '../src/garden.ts'
import { battleMap } from '../src/layout.ts'

function setup() {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(35, 1.6, .1, 100)
  camera.position.set(0, 10, 10)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  const life = gardenLife(scene, 'temple', () => .5)
  const polyp = scene.getObjectByName('Curious polyp')
  const bubbles = scene.getObjectByName('Reef bubbles')
  assert.ok(polyp instanceof T.InstancedMesh && bubbles instanceof T.Group)
  return { life, camera, polyp, bubbles }
}

const sponge: GardenSite = {
  x: 0, y: 0, z: 0, kind: 'sponge', size: .25, germination: -1, first: 0, count: 0, angle: 0,
}

test('arriving at another reef starts quiet even after a long expedition', () => {
  const map = battleMap('temple')
  const data = buildGardenData(map)
  for (const tile of data.tiles) {
    tile.sites = []
  }
  data.tiles[0].sites.push(sponge)
  const scene = new T.Scene()
  const garden = createGarden(scene, map, data)
  const camera = new T.PerspectiveCamera()
  camera.position.z = 10
  camera.updateMatrixWorld()
  const polyp = scene.getObjectByName('Curious polyp')!
  garden.update(900, 1, camera)
  garden.update(902, 1, camera)
  assert.equal(polyp.visible, false)
  garden.update(1000, 1, camera)
  garden.update(1002, 1, camera)
  assert.equal(polyp.visible, true)
})

test('a polyp waits for a visible grown tube, freezes on pause and ducks away on approach', () => {
  const { life, camera, polyp, bubbles } = setup()
  life.register(new T.BufferGeometry(), [{ ...sponge, x: 50 }, { ...sponge, germination: .4 }])
  life.update(70, .5, camera)
  life.update(1, .5, camera)
  assert.ok(!polyp.visible && !bubbles.visible)
  life.update(3, 1, camera)
  life.update(2, 1, camera)
  assert.ok(polyp.visible && !bubbles.visible)
  assert.equal(polyp.position.x, 0)
  const pose = polyp.instanceMatrix.version
  life.update(0, 1, camera)
  assert.equal(polyp.instanceMatrix.version, pose)

  camera.position.multiplyScalar(.75)
  life.update(.1, 1, camera)
  assert.ok(polyp.visible)
  life.update(.7, 1, camera)
  assert.ok(!polyp.visible)
  life.update(20, 1, camera)
  life.update(1, 1, camera)
  assert.ok(!polyp.visible && bubbles.visible)
  life.update(1, 1)
  assert.ok(!polyp.visible && !bubbles.visible)
})

test('a shrinking tube cannot leave a polyp or bubbles floating above it', () => {
  for (const kind of ['sponge', 'vent'] as const) {
    const { life, camera, polyp, bubbles } = setup()
    life.register(new T.BufferGeometry(), [{ ...sponge, kind, germination: .4 }])
    life.update(70, 1, camera)
    life.update(1, 1, camera)
    assert.ok(kind === 'sponge' ? polyp.visible : bubbles.visible)
    life.update(.1, .4, camera)
    assert.ok(!polyp.visible && !bubbles.visible)
    life.update(.1, 1, camera)
    assert.ok(!polyp.visible && !bubbles.visible)
  }
})

test('panning hides a visitor and stops matrix writes without restarting its visit', () => {
  const { life, camera, polyp, bubbles } = setup()
  assert.equal(life.polyp, undefined)
  life.register(new T.BufferGeometry(), [sponge])
  assert.equal(life.polyp, polyp)
  life.update(70, 1, camera)
  life.update(1.1, 1, camera)
  const version = polyp.instanceMatrix.version
  camera.position.x = 60
  camera.updateMatrixWorld()
  life.update(1, 1, camera)
  assert.ok(!polyp.visible)
  assert.equal(polyp.instanceMatrix.version, version)
  camera.position.x = 0
  camera.updateMatrixWorld()
  life.update(2, 1, camera)
  assert.ok(polyp.visible)
  life.update(1, 1, camera)
  assert.ok(!polyp.visible)

  life.update(20, 1, camera)
  life.update(.4, 1, camera)
  assert.ok(bubbles.visible)
  const first = bubbles.children[0]
  const position = first.position.clone()
  camera.position.x = 60
  camera.updateMatrixWorld()
  life.update(1, 1, camera)
  assert.ok(!bubbles.visible)
  assert.deepEqual(first.position, position)
  camera.position.x = 0
  camera.updateMatrixWorld()
  life.update(.1, 1, camera)
  assert.ok(bubbles.visible && first.position.y > position.y)
})

test('a hidden colony skips edits, preserves pending uploads and restores its pose once', () => {
  const { life, camera } = setup()
  const positions = new T.Float32BufferAttribute([0, 0, 0, 0, 1, 0], 3)
  const geometry = new T.BufferGeometry().setAttribute('position', positions)
  const rest = positions.array.slice()
  life.register(geometry, [{ ...sponge, size: 1, kind: 'fronds', first: 1, count: 1 }])
  positions.addUpdateRange(0, 3)
  life.update(23, 1, camera)
  life.update(1, 1, camera)
  life.update(1, 1, camera)
  const posed = positions.array.slice()
  assert.notDeepEqual(posed, rest)
  const version = positions.version
  camera.position.x = 60
  camera.updateMatrixWorld()
  life.update(1, 1, camera)
  life.update(1, 1, camera)
  assert.equal(positions.version, version)
  assert.deepEqual(positions.array, posed)
  life.update(2, 1, camera)
  assert.equal(positions.version, version + 1)
  assert.deepEqual(positions.array, rest)
  assert.deepEqual(positions.updateRanges, [{ start: 0, count: 3 }, { start: 3, count: 3 }])
})

test('a passing surge touches only its own span and restores the original tile on interruption or completion', () => {
  const { life, camera } = setup()
  const geometry = new T.BufferGeometry()
  const rest = [1, 1, 0, 0, 0, 0, 0, 1, 0, 2, 2, 0]
  const positions = new T.Float32BufferAttribute(rest, 3)
  geometry.setAttribute('position', positions)
  life.register(geometry, [{ ...sponge, size: 1, kind: 'fronds', first: 1, count: 2 }])
  life.update(60, 1)
  life.update(22, 1, camera)
  assert.equal(positions.version, 0)
  life.update(.5, 1, camera)
  life.update(2, 1, camera)
  assert.notEqual(positions.getX(2), 0)
  assert.equal(positions.getX(1), 0)
  assert.deepEqual(positions.updateRanges, [{ start: 3, count: 6 }])
  life.update(1, 1)
  assert.deepEqual([...positions.array], rest)
  life.update(20.5, 1, camera)
  life.update(2, 1, camera)
  assert.notEqual(positions.getX(2), 0)
  life.update(4, 1, camera)
  assert.deepEqual([...positions.array], rest)
})

test('continuous movement keeps hard coral and tendril roots fixed without streaming new poses', () => {
  const map = battleMap('temple')
  const prepared = buildGardenData(map)
  const camera = new T.PerspectiveCamera()

  for (const data of [undefined, prepared]) {
    const scene = new T.Scene()
    const garden = createGarden(scene, map, data)
    const tiles = scene.children.filter((c): c is T.Mesh => c instanceof T.Mesh && c.name === 'Living reef')
    garden.update(0, 1, camera)
    garden.update(3, 1, camera)
    garden.update(6, 1)

    let tendrils = 0
    let corals = 0
    let rigid = 0
    for (const [i, tile] of prepared.tiles.entries()) {
      const pose = tiles[i].geometry.getAttribute('flex') as T.BufferAttribute
      if (!tile.flex) {
        assert.equal(pose, undefined)
        assert.ok(!tile.sites.some(site => site.kind === 'anemone'))
        rigid++
        continue
      }
      assert.equal(pose.normalized, true)
      assert.equal(pose.count, tile.position.length / 3)
      assert.equal(pose.version, 0)
      assert.deepEqual(pose.array, tile.flex)
      for (const { kind, first, count } of tile.sites) {
        if (kind === 'coral') {
          assert.ok(!tile.flex.subarray(first * 4, (first + count) * 4).some(Boolean))
          corals++
        }
        if (kind === 'anemone') {
          const phases = new Set<number>()
          for (let j = first; j < first + count; j++) {
            if (pose.getY(j) > 0) {
              phases.add(pose.getW(j))
            }
          }
          assert.ok(phases.size > 1)
          assert.equal(pose.getX(first), 0)
          assert.equal(pose.getY(first), 0)
          assert.equal(pose.getZ(first), 0)
          tendrils++
        }
      }
    }
    assert.ok(tendrils > 0 && corals > 0 && rigid > 0)
  }
})

test('the prepared garden keeps every gesture inside the tile and returns to its exact rest pose', () => {
  const kinds = new Set<string>()
  for (const id of ['temple', 'kelp', 'ember', 'mirror', 'crown'] as const) {
    const map = battleMap(id)
    const data = buildGardenData(map)
    const scene = new T.Scene()
    const garden = createGarden(scene, map, data)
    const tiles = scene.children.filter((c): c is T.Mesh => c instanceof T.Mesh && c.name === 'Living reef')
    for (const [i, tile] of data.tiles.entries()) {
      for (const site of tile.sites) {
        assert.ok(site.first >= 0 && site.first + site.count <= tile.position.length / 3)
        if (kinds.has(site.kind)) {
          continue
        }
        kinds.add(site.kind)
        const { life, camera, bubbles, polyp } = setup()
        camera.position.set(site.x, site.y + 10, site.z + 10)
        camera.lookAt(site.x, site.y, site.z)
        camera.updateMatrixWorld()
        const geometry = tiles[i].geometry
        const attribute = geometry.getAttribute(['coral', 'fan'].includes(site.kind) ? 'current' : 'position')
        const before = attribute.array.slice()
        life.register(geometry, [structuredClone(site)])
        life.update(70, 1, camera)
        life.update(1.7, 1, camera)
        if (site.kind === 'sponge' || site.kind === 'vent') {
          assert.ok(site.kind === 'sponge' ? polyp.visible : bubbles.visible)
        } else {
          assert.ok(!before.every((value, j) => value === attribute.array[j]), site.kind)
          assert.ok(attribute.array.every(Number.isFinite))
        }
        life.update(4, 1, camera)
        assert.deepEqual(attribute.array, before)
        assert.ok(!polyp.visible && !bubbles.visible)
      }
    }
  }
  assert.deepEqual(kinds, new Set(['coral', 'fan', 'sponge', 'clam', 'vent', 'rose', 'fronds', 'anemone', 'pen']))
})
