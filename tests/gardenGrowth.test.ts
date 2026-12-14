import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Mesh, Scene } from 'three'
import { createGarden } from '../src/garden.ts'

test('only tiles with growing colonies carry roots and use the growth shadow pass', () => {
  const scene = new Scene()
  createGarden(scene)
  let staticTiles = 0
  let growingTiles = 0

  for (const tile of scene.children) {
    if (!(tile instanceof Mesh) || tile.name !== 'Living reef') continue

    const roots = tile.geometry.getAttribute('colony')
    assert.equal(tile.castShadow, true)
    assert.equal(tile.receiveShadow, true)
    assert.equal(!!tile.material.defines?.REEF_GROWTH, !!roots)
    assert.equal(!!tile.customDepthMaterial, !!roots)
    if (!roots) {
      staticTiles++
      continue
    }

    growingTiles++
    assert.equal(roots.count, tile.geometry.getAttribute('position').count)
    let growing = 0
    for (let i = 0; i < roots.count; i++) {
      if (roots.getW(i) >= 0) growing++
    }
    assert.ok(growing > 0 && growing < roots.count)
  }

  assert.ok(staticTiles > 0 && growingTiles > 0)
})
