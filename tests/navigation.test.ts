import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from 'three'
import {
  cameraBounds,
  chartFrame,
  closestDistance,
  framedOverview,
  hazeRange,
  hazeStrength,
  openingPose,
  overheadTilt,
  overviewPose,
  reefIntro,
} from '../src/cameraBounds.ts'
import { reefMaps, sceneryBounds } from '../src/layout.ts'

const fov = 35
const aspects = [390 / 844, 1, 1204 / 763, 16 / 9, 21 / 9]
const floor = new Plane(new Vector3(0, 1, 0), 0)
const signs = [-1, 1]

test('water stays clear up close and caps haze at one fifth on pullback across reefs and viewports', () => {
  for (const reef of reefMaps) {
    for (const aspect of aspects) {
      const { distance, tilt } = openingPose(aspect, fov, reef)
      const { near, far } = hazeRange(distance)
      const limits = cameraBounds(aspect, fov, tilt, 0, sceneryBounds(reef.bounds))
      assert.ok(near > closestDistance && near < distance)
      assert.ok(distance < far && far <= limits.maxDistance)
      const overview = framedOverview(aspect, fov, 0.15, 0.26, reef)
      assert.ok(overview.distance >= far)
      assert.equal(hazeStrength(distance, distance, far), 0)
      assert.equal(hazeStrength(overview.distance, distance, far), 0.2)
    }
  }
  const narrow = hazeRange(closestDistance)
  assert.ok(narrow.far > narrow.near)
})

test('panning to any corner keeps the inner viewport on every reef across zoom, tilt and rotation', () => {
  const ray = new Raycaster()
  for (const { bounds } of reefMaps) {
    for (const aspect of aspects) {
      const camera = new PerspectiveCamera(fov, aspect)
      for (const tilt of [overheadTilt, 0.72, 1.08]) {
        for (const yaw of [-2.8, -Math.PI / 2, 0, 0.5, Math.PI]) {
          const limits = cameraBounds(aspect, fov, tilt, yaw, bounds)
          for (const distance of [7, limits.maxDistance]) {
            for (const x of signs) {
              for (const z of signs) {
                const p = limits.constrain({ x: x * 100, z: z * 100 }, distance)
                const target = new Vector3(p.x, 0, p.z)
                camera.position.setFromSphericalCoords(distance, tilt, yaw).add(target)
                camera.lookAt(target)
                camera.updateMatrixWorld()

                for (const u of signs) {
                  for (const v of signs) {
                    ray.setFromCamera(new Vector2(u * 0.9, v * 0.92), camera)
                    const corner = ray.ray.intersectPlane(floor, new Vector3())!
                    assert.ok(Math.abs(corner.x) <= bounds.x + 1e-6)
                    assert.ok(Math.abs(corner.z) <= bounds.z + 1e-6)
                  }
                }
              }
            }
          }
        }
      }
    }
  }
})

test('zooming in restores room to pan to the entrance and seed', () => {
  const limits = cameraBounds(1.6, fov, 0.72, 0)
  for (const p of [
    { x: -22, z: -6 },
    { x: 22, z: 5 },
  ]) {
    assert.deepEqual(limits.constrain(p, 7), p)
    assert.ok(Math.abs(limits.constrain(p, limits.maxDistance).x) < 5)
  }
})

test('the overview frames every corner in landscape and portrait', () => {
  for (const { bounds } of reefMaps) {
    for (const aspect of aspects) {
      const camera = new PerspectiveCamera(fov, aspect)
      const { distance, yaw } = overviewPose(aspect, fov, bounds)
      camera.position.setFromSphericalCoords(distance, overheadTilt, yaw)
      camera.lookAt(0, 0, 0)
      camera.updateMatrixWorld()

      for (const x of signs) {
        for (const z of signs) {
          const point = new Vector3(x * bounds.x, 0, z * bounds.z).project(camera)
          assert.ok(Math.abs(point.x) <= 1 + 1e-6)
          assert.ok(Math.abs(point.y) <= 1 + 1e-6)
        }
      }
    }
  }
})

test('a minimap click returns the gate or seed position including the chart margins', () => {
  for (const { bounds, entries, seed } of reefMaps) {
    const frame = chartFrame(560, 340, bounds)
    const { scale, pointAt } = frame
    assert.ok(scale * (bounds.x + 1) <= 280 + 1e-6)
    assert.ok(scale * (bounds.z + 1) <= 170 + 1e-6)
    assert.deepEqual(pointAt(0.5, 0.5), { x: 0, z: 0 })
    for (const { x, z } of [...entries, seed]) {
      const clicked = pointAt((280 + x * scale) / 560, (170 + z * scale) / 340)
      assert.ok(Math.abs(clicked.x - x) < 1e-6)
      assert.ok(Math.abs(clicked.z - z) < 1e-6)
    }
  }
})

test('every gate and seed is visible at the camera focus distance on desktop and mobile', () => {
  for (const { bounds, entries, seed } of reefMaps) {
    for (const aspect of aspects) {
      const camera = new PerspectiveCamera(fov, aspect)
      const limits = cameraBounds(aspect, fov, 0.56, 0, bounds)
      const distance = Math.min(17, 22 / aspect)
      for (const p of [...entries, seed]) {
        const center = limits.constrain(p, distance)
        const target = new Vector3(center.x, 0, center.z)
        camera.position.setFromSphericalCoords(distance, 0.56, 0).add(target)
        camera.lookAt(target)
        camera.updateMatrixWorld()
        const projected = new Vector3(p.x, 1.5, p.z).project(camera)
        assert.ok(Math.abs(projected.x) < 0.85)
        assert.ok(Math.abs(projected.y) < 0.85)
      }
    }
  }
})

test('reef intros and reset settle over the center at half zoom with room to pan', () => {
  for (const map of reefMaps) {
    for (const aspect of aspects) {
      const { target, distance, tilt } = openingPose(aspect, fov, map)
      const limits = cameraBounds(aspect, fov, tilt, 0, sceneryBounds(map.bounds))
      assert.deepEqual(target, { x: 0, z: 0 })
      assert.equal(distance, (limits.maxDistance + closestDistance) / 2)
      const tour = reefIntro(aspect, fov, map)
      assert.equal(tour.distance, distance)
      assert.equal(tour.tilt, tilt)
      assert.deepEqual(tour.at(tour.duration), target)
      assert.deepEqual(tour.at(tour.duration + 1), target)

      const low = limits.constrain({ x: -100, z: -100 }, distance)
      const high = limits.constrain({ x: 100, z: 100 }, distance)
      assert.ok(high.x - low.x > 0.75 * map.bounds.x)
      assert.ok(high.z - low.z > 0.75 * map.bounds.z)
    }
  }
})

test('the intro passes every gate and the seed in order without panning past the reef', () => {
  for (const map of reefMaps) {
    for (const aspect of aspects) {
      const camera = new PerspectiveCamera(fov, aspect)
      const { at, tilt, distance, duration } = reefIntro(aspect, fov, map)
      const limits = cameraBounds(aspect, fov, tilt, 0, sceneryBounds(map.bounds))
      const stops = [...map.entries, map.seed]
      assert.deepEqual(at(0), limits.constrain(stops[0], distance))
      assert.ok(duration > 0 && duration < 6)
      let visible = 0
      for (let time = 0; time <= duration; time += 1 / 60) {
        const target = at(time)
        const constrained = limits.constrain(target, distance)
        assert.ok(Math.hypot(constrained.x - target.x, constrained.z - target.z) < 1e-6)

        const p = stops[0]
        if (!p) {
          continue
        }
        const aim = new Vector3(target.x, 0, target.z)
        camera.position.setFromSphericalCoords(distance, tilt, 0).add(aim)
        camera.lookAt(aim)
        camera.updateMatrixWorld()
        const projected = new Vector3(p.x, 1.5, p.z).project(camera)
        visible = Math.abs(projected.x) < 0.85 && Math.abs(projected.y) < 0.8 ? visible + 1 : 0
        if (visible >= 8) {
          stops.shift()
          visible = 0
        }
      }
      assert.equal(stops.length, 0, map.name + ' at aspect ' + aspect)
    }
  }
})

test('normal pullback frames the seed between the deck and forecast without revealing empty space', () => {
  const ray = new Raycaster()
  for (const map of reefMaps) {
    const edge = sceneryBounds(map.bounds)
    for (const [width, height, forecast, deck] of [
      [1024, 768, 181, 147],
      [1280, 800, 149, 147],
      [1366, 768, 158, 153],
      [1440, 900, 174, 168],
      [1920, 1080, 190, 184],
      [1600, 680, 152, 127],
    ]) {
      const aspect = width / height
      const camera = new PerspectiveCamera(fov, aspect)
      for (const tilt of [openingPose(aspect, fov, map).tilt, 0.56, overheadTilt]) {
        const limits = cameraBounds(aspect, fov, tilt, 0, edge)
        const margin = Math.min(54, height * 0.055)
        const { target, distance } = limits.seedView(map.seed, (forecast + margin) / height, (deck + margin) / height)
        assert.ok(distance > closestDistance && distance <= limits.maxDistance)
        const aim = new Vector3(target.x, 0, target.z)
        camera.position.setFromSphericalCoords(distance, tilt, 0).add(aim)
        camera.lookAt(aim)
        camera.updateMatrixWorld()
        for (const y of [0, 3]) {
          const p = new Vector3(map.seed.x, y, map.seed.z).project(camera)
          const screenY = (1 - p.y) * height / 2
          // The side rail is fixed in pixels even on an ultrawide display.
          assert.ok((1 - Math.abs(p.x)) * width / 2 >= 96, map.name)
          assert.ok(screenY > forecast + margin - 1 && screenY < height - deck - margin + 1, map.name)
        }

        for (const u of signs) {
          for (const v of signs) {
            ray.setFromCamera(new Vector2(u * 0.9, v * 0.92), camera)
            const p = ray.ray.intersectPlane(floor, new Vector3())!
            assert.ok(Math.abs(p.x) <= edge.x + 1e-6 && Math.abs(p.z) <= edge.z + 1e-6)
          }
        }
      }
    }
  }
})

test('the overview clears the wave preview and deck while keeping every reef in frame', () => {
  for (const map of reefMaps) {
    for (const [width, height, top, bottom] of [
      [960, 620, 76, 100],
      [1280, 800, 96, 132],
      [1280, 800, 169, 167],
      [1366, 768, 178, 173],
      [390, 844, 110, 296],
      [320, 568, 110, 266],
      [844, 390, 75, 107],
      [667, 375, 74, 108],
    ]) {
      const aspect = width / height
      const camera = new PerspectiveCamera(fov, aspect)
      const { distance, target, yaw } = framedOverview(aspect, fov, top / height, bottom / height, map)
      const aim = new Vector3(target.x, 0, target.z)
      camera.position.setFromSphericalCoords(distance, overheadTilt, yaw).add(aim)
      camera.lookAt(aim)
      camera.updateMatrixWorld()

      for (const p of [...map.lanes.flat(), map.seed]) {
        for (const y of [0, 3]) {
          const v = new Vector3(p.x, y, p.z).project(camera)
          const screenY = ((1 - v.y) * height) / 2
          assert.ok(screenY >= top && screenY <= height - bottom)
        }
      }
      for (const x of signs) {
        for (const z of signs) {
          const corner = new Vector3(x * map.bounds.x, 0, z * map.bounds.z).project(camera)
          assert.ok(Math.abs(corner.x) <= 1 + 1e-6)
          assert.ok(Math.abs(corner.y) <= 1 + 1e-6)
        }
      }
    }
  }
})

test('only guided Temple visits hold on the seed, cross to the gate and settle over the planting area', () => {
  for (const map of reefMaps) {
    for (const aspect of aspects) {
      const standard = reefIntro(aspect, fov, map)
      const tour = reefIntro(aspect, fov, map, true)
      assert.equal(standard.cue(0), undefined)
      if (map.id !== 'temple') {
        assert.equal(tour.cue(0), undefined)
        assert.equal(tour.duration, standard.duration)
        continue
      }

      const { frame, target } = openingPose(aspect, fov, map)
      const seed = frame(map.seed)
      const gate = frame(map.entries[0])
      assert.equal(tour.cue(0), 'shrine')
      assert.deepEqual(tour.at(0), seed)
      assert.equal(tour.cue(1.5), 'shrine')
      assert.deepEqual(tour.at(1.5), seed)
      assert.equal(tour.cue(2), 'pan')
      assert.equal(tour.cue(tour.settle - 1.5), 'gate')
      assert.deepEqual(tour.at(tour.settle - 1.5), gate)
      assert.deepEqual(tour.at(tour.settle), gate)
      assert.equal(tour.cue(tour.settle), 'pan')
      assert.deepEqual(tour.at(tour.duration), target)
    }
  }
})
