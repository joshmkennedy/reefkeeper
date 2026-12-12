import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector3 } from 'three'
import { seed } from '../src/layout.ts'
import { titleCamera } from '../src/menu/backdrop.ts'

test('the drifting shrine stays clear of the menu through rotation and resizing', () => {
  const view = titleCamera()
  for (const [width, height] of [[1440, 900], [390, 844], [844, 390], [768, 768]]) {
    view.resize(width, height)
    const portrait = width <= height
    for (let time = 0; time < 60; time += 0.5) {
      view.update(0.5)
      view.camera.updateMatrixWorld()
      for (const offset of [-0.65, 0.65]) {
        const point = new Vector3(seed.x + offset, 2 + offset, seed.z).project(view.camera)
        const x = (1 + point.x) / 2
        const y = (1 - point.y) / 2
        assert.ok(portrait ? x > 0 && x < 1 : x > 0.55 && x < 1)
        assert.ok(y > 0.24 && y < 0.58)
        assert.ok(point.z > -1 && point.z < 1)
      }
    }
  }
})
