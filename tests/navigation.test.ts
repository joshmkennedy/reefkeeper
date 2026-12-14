import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from 'three'
import {
  cameraBounds,
  chartFrame,
  framedOverview,
  openingPose,
  overheadTilt,
  overviewPose,
} from '../src/cameraBounds.ts'
import { reefMaps } from '../src/layout.ts'

const fov = 35
const aspects = [390 / 844, 1, 1204 / 763, 16 / 9, 21 / 9]
const floor = new Plane(new Vector3(0, 1, 0), 0)
const signs = [-1, 1]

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

test('large maps open on the first gate with room to pan in both axes', () => {
  for (const map of reefMaps.slice(1)) {
    for (const aspect of aspects) {
      const camera = new PerspectiveCamera(fov, aspect)
      const { target, distance, tilt } = openingPose(aspect, map)
      const limits = cameraBounds(aspect, fov, tilt, 0, map.bounds)
      const start = limits.constrain(target, distance)
      const aim = new Vector3(start.x, 0, start.z)
      camera.position.setFromSphericalCoords(distance, tilt, 0).add(aim)
      camera.lookAt(aim)
      camera.updateMatrixWorld()
      const gate = map.entries[0]
      const projected = new Vector3(gate.x, 1.5, gate.z).project(camera)
      assert.ok(Math.abs(projected.x) < 0.65)
      assert.ok(Math.abs(projected.y) < 0.65)

      const low = limits.constrain({ x: -100, z: -100 }, distance)
      const high = limits.constrain({ x: 100, z: 100 }, distance)
      assert.ok(high.x - low.x > map.bounds.x)
      assert.ok(high.z - low.z > map.bounds.z)
    }
  }
})

test('the opening camera stops at the last sample of a short approach', () => {
  const map = reefMaps[1]
  const path = map.routes[0].slice(0, 8)
  assert.equal(openingPose(1, { ...map, routes: [path] }).target, path.at(-1))
})

test('the overview clears the wave preview and deck while keeping every reef in frame', () => {
  for (const map of reefMaps) {
    for (const [width, height, top, bottom] of [
      [960, 620, 76, 100],
      [1280, 800, 96, 132],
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
