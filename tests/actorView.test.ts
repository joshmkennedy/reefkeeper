import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera } from 'three'
import { project } from '../src/actors.ts'
import { enabled, remember } from '../src/menu/preferences.ts'

test('projection excludes targets behind the eye and outside the camera depth range', (t) => {
  Object.assign(globalThis, { innerWidth: 900, innerHeight: 600 })
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'innerWidth')
    Reflect.deleteProperty(globalThis, 'innerHeight')
  })

  const camera = new PerspectiveCamera(35, 1.5, 0.1, 100)
  camera.updateMatrixWorld()
  const pixel = { x: 0, y: 0 }
  assert.equal(project({ x: 0, z: -10 }, 0, camera, pixel), pixel)
  assert.deepEqual(pixel, { x: 450, y: 300 })
  for (const z of [10, 0, -0.01, -102]) {
    assert.equal(project({ x: 0, z }, 0, camera), undefined)
  }
})

test('blocked session storage leaves sound and camera controls available', (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    get() {
      throw new DOMException('Storage disabled', 'SecurityError')
    },
  })
  t.after(() => {
    if (original) {
      Object.defineProperty(globalThis, 'sessionStorage', original)
    } else {
      Reflect.deleteProperty(globalThis, 'sessionStorage')
    }
  })

  assert.equal(enabled('sound'), true)
  assert.equal(enabled('drift'), true)
  assert.doesNotThrow(() => remember('sound', false))
})
