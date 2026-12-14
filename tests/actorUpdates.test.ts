import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Group, Mesh, PerspectiveCamera, Sprite } from 'three'
import { cast } from '../src/actors.ts'
import { attackEffects } from '../src/attackEffects.ts'
import { Game } from '../src/game.ts'

test('each swimmer toggles a single paired wake and stationary bars skip position writes', t => {
  const bars: { writes: string[] }[] = []
  const context = new Proxy({}, {
    get: (_, name) => name === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {},
  })
  const document = {
    querySelector: () => ({ append: (bar: typeof bars[number]) => bars.push(bar) }),
    createElement() {
      const writes: string[] = []
      return {
        writes, append() {}, getContext: () => context, classList: { toggle() {} },
        style: { set transform(value: string) { writes.push(value) } },
      }
    },
  }
  const globals = { document, innerWidth: 900, innerHeight: 600 }
  Object.assign(globalThis, globals)
  t.after(() => {
    for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key)
  })

  const game = new Game()
  assert.ok(game.plant({ x: -4, z: -1 }, 'coral'))
  game.start()
  game.update(1 / 60)
  game.turrets[0].hp--
  Object.assign(game.enemies[0], { x: 0, z: 0 })

  const scene = new Group()
  const camera = new PerspectiveCamera(35, 1.5, 0.1, 100)
  camera.position.set(0, 45, 28)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  const render = cast(scene, camera)
  render(game, 0, 0, -1, true)
  const visible = new Set<Mesh>()
  scene.traverseVisible(object => {
    if (object instanceof Mesh) visible.add(object)
  })

  game.turrets[0].hp--
  render(game, 0, 0, -1, false)
  scene.traverseVisible(object => {
    if (object instanceof Mesh) visible.delete(object)
  })
  assert.equal(visible.size, 1)
  const [wake] = visible
  assert.equal(wake.geometry.index!.count, 2 * 48 * 6)
  assert.deepEqual(bars.map(bar => bar.writes.length), [1, 1])

  camera.position.x++
  camera.updateMatrixWorld()
  render(game, 0, 0, -1, true)
  assert.ok(wake.visible)
  assert.deepEqual(bars.map(bar => bar.writes.length), [2, 2])
})

test('reused attack glints disappear between volleys and reappear without growing the pool', () => {
  const scene = new Group()
  const update = attackEffects(scene)
  const game = new Game()
  game.start()
  game.update(1 / 60)
  const enemy = game.enemies[0]
  for (const count of [4, 1, 0, 0, 3]) {
    game.enemies = Array.from({ length: count }, (_, id) => ({ ...enemy, id, bud: 1 }))
    update(game, 0, new Map(), new Map())
    const glints = scene.children.filter(o => o instanceof Sprite)
    assert.equal(glints.length, 4)
    assert.equal(glints.filter(o => o.visible).length, count)
  }
})
