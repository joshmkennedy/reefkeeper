import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from 'three'
import { cameraBounds, overheadTilt, overviewPose } from '../src/cameraBounds.ts'
import { bounds } from '../src/layout.ts'

const fov = 35
const aspects = [390 / 844, 1, 1204 / 763, 16 / 9, 21 / 9]
const floor = new Plane(new Vector3(0, 1, 0), 0)
const signs = [-1, 1]

test('panning to any corner keeps the inner viewport on the reef across zoom, tilt and rotation', () => {
  const ray = new Raycaster()
  for (const aspect of aspects) {
    const camera = new PerspectiveCamera(fov, aspect)
    for (const tilt of [overheadTilt, 0.72, 1.08]) {
      for (const yaw of [-2.8, -Math.PI / 2, 0, 0.5, Math.PI]) {
        const limits = cameraBounds(aspect, fov, tilt, yaw)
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
  for (const aspect of aspects) {
    const camera = new PerspectiveCamera(fov, aspect)
    const { distance, yaw } = overviewPose(aspect, fov)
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
})
