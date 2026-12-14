import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Game, surgeDuration } from '../src/game.ts'
import { route } from '../src/layout.ts'
import { createEnemy } from '../src/creatures.ts'

function encounter(wave: number, seconds: number) {
  const game = new Game()
  game.wave = wave
  game.start()
  game.update(seconds)
  return game
}

test('puffers inflate once, dash and then return to cruising speed', () => {
  const game = encounter(2, 4.2)
  const puffer = game.enemies.find((e) => e.kind === 'puffer')!
  assert.ok(game.plant(route[30], 'coral'))
  game.setTarget(game.turrets[0].id, 'last')
  game.update(1 / 60)
  assert.ok(puffer.surge > surgeDuration)
  const before = puffer.distance
  game.update(0.5)
  assert.ok(puffer.distance - before < puffer.speed * 0.5)
  game.update(0.15)
  const sprint = puffer.distance
  assert.ok(puffer.surge <= surgeDuration)
  game.update(0.5)
  assert.ok(puffer.distance - sprint > puffer.speed * 0.5)
  game.update(0.8)
  assert.equal(puffer.surge, 0)
  assert.ok(puffer.hp > 0)
  const cruise = puffer.distance
  game.update(0.1)
  assert.ok(Math.abs(puffer.distance - cruise - puffer.speed * 0.1) < 1e-8)
})

test('an eel disables an exposed turret on contact, and the turret resumes firing automatically', () => {
  const game = encounter(3, 9.2)
  const eel = game.enemies.at(-1)!
  assert.equal(eel.kind, 'eel')
  assert.ok(game.plant(eel, 'spore'))
  const [turret] = game.turrets
  game.update(1.5)
  assert.equal(turret.hp, 90)
  assert.ok(game.disabled(turret))
  assert.equal(game.shots.length, 0)
  game.update(0.2)
  assert.equal(game.disabled(turret), false)
  assert.equal(game.shots[0].kind, 'spore')
})

test('canopy coverage does not change swimming speed and ends when the mantas leave', () => {
  const game = encounter(4, 12.6)
  const jelly = game.enemies.find((e) => e.kind === 'jelly' && e.shelteredBy)!
  assert.ok(jelly)
  const mantas = game.enemies.filter((e) => e.kind === 'manta')
  assert.ok(mantas.length >= 2)
  for (const manta of mantas) {
    Object.assign(manta, { x: jelly.x, z: jelly.z, distance: jelly.distance })
  }
  const before = jelly.distance
  game.update(0.2)
  assert.ok(mantas.every((manta) => !manta.shelteredBy))
  assert.ok(Math.abs(jelly.distance - before - jelly.speed * 0.2) < 1e-8)
  game.enemies = game.enemies.filter((e) => e.kind !== 'manta')
  game.update(1 / 60)
  assert.equal(jelly.shelteredBy, undefined)
})

test('all new creatures share templates and animate independently in both sizes', () => {
  for (const kind of ['puffer', 'manta', 'eel'] as const) {
    for (const variant of ['standard', 'large'] as const) {
      const a = createEnemy(kind, variant)
      const b = createEnemy(kind, variant)
      const actor = a.root.children[0]
      const twin = b.root.children[0]
      const initial = twin.position.clone()
      assert.notEqual(actor, twin)
      assert.ok(actor.children.length > 0)
      assert.equal(
        (actor.children[0] as import('three').Mesh).geometry,
        (twin.children[0] as import('three').Mesh).geometry,
      )
      for (let frame = 0; frame < 60; frame++) {
        a.animate(frame / 30)
        a.root.updateMatrixWorld()
        a.root.traverse((node) => assert.ok(node.matrixWorld.elements.every(Number.isFinite)))
      }
      assert.deepEqual(twin.position, initial)
    }
  }
})
