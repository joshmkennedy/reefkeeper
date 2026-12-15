import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Turret } from '../src/game.ts'
import { turretLight } from '../src/turretLight.ts'
import { bounds } from '../src/layout.ts'

const coral: Turret = {
  id: 1,
  kind: 'coral',
  level: 1,
  target: 'first',
  hp: 100,
  maxHp: 100,
  disabledUntil: 0,
  exposed: false,
  x: -4,
  z: 3,
}

function sample(light: ReturnType<typeof turretLight>, x: number, z: number) {
  const { data, width, height } = light.texture.image
  assert.ok(data)
  const col = Math.floor(((x / bounds.x + 1) * width) / 2)
  const row = Math.floor(((z / bounds.z + 1) * height) / 2)
  const index = 4 * (row * width + col)
  return [data[index], data[index + 1], data[index + 2]]
}

test('turret light grows gently, falls off locally and then stays steady', () => {
  const light = turretLight()
  light.update([coral], 0)
  assert.deepEqual(sample(light, -4, 3), [0, 0, 0])
  light.update([coral], 0.3)
  const rising = sample(light, -4, 3)[0]
  light.update([coral], 1)
  const [r, g, b] = sample(light, -4, 3)
  assert.ok(r > rising && rising > 0)
  assert.ok(r > g && g > b)
  const nearby = sample(light, -2, 3)[0]
  assert.ok(nearby > 0 && nearby < r)
  assert.deepEqual(sample(light, -4, -3), [0, 0, 0])

  const version = light.texture.version
  light.update([coral], 12)
  assert.equal(light.texture.version, version)
})

test('the menu hides turret light without resetting its fade or re-uploading it on resume', () => {
  const light = turretLight()
  light.update([coral], 0)
  light.update([coral], 1)
  const before = sample(light, coral.x, coral.z)
  const version = light.texture.version

  assert.equal(light.update(null, 2), null)
  assert.equal(light.update([coral], 5), light.texture)
  assert.equal(light.texture.version, version)
  assert.deepEqual(sample(light, coral.x, coral.z), before)

  light.update(null, 6)
  light.update([], 7)
  assert.deepEqual(sample(light, coral.x, coral.z), [0, 0, 0])
  light.update([coral], 8)
  assert.deepEqual(sample(light, coral.x, coral.z), [0, 0, 0])
})

test('nearby turrets blend their colors, and selling or restarting clears their light', () => {
  const light = turretLight()
  const anemone: Turret = { ...coral, id: 2, x: -2, kind: 'anemone' }
  light.update([coral, anemone], 0)
  light.update([coral, anemone], 1)
  const blended = sample(light, -3, 3)
  light.update([anemone], 2)
  const purple = sample(light, -3, 3)
  assert.ok(blended[0] > purple[0] && purple[2] > purple[0])

  const spore: Turret = { ...coral, kind: 'spore' }
  light.update([spore], 3)
  light.update([spore], 4)
  const [r, g, b] = sample(light, -4, 3)
  assert.ok(g > r && g > b)
  light.update([], 5)
  assert.deepEqual(sample(light, -4, 3), [0, 0, 0])
})

test('Drum Kelp casts sea green light and Glass Urchin casts sapphire', () => {
  const light = turretLight()
  const drum: Turret = { ...coral, kind: 'drum' }
  const crown: Turret = { ...coral, id: 2, x: 4, kind: 'urchin' }
  light.update([drum, crown], 0)
  light.update([drum, crown], 1)
  const [r, g, b] = sample(light, drum.x, drum.z)
  assert.ok(g > b && b > r)
  const [red, green, blue] = sample(light, crown.x, crown.z)
  assert.ok(blue > green && green > red)
})
