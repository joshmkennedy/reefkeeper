import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { Group, InstancedMesh, Mesh, PerspectiveCamera } from 'three'
import { cast } from '../src/actors.ts'
import { attackEffects } from '../src/attackEffects.ts'
import { Game } from '../src/game.ts'
import { Expedition } from '../src/expedition.ts'
import { directDamage } from '../src/rooted.ts'

function swimmerScene(t: TestContext, twin = false) {
  type Element = {
    className: string
    classes: Set<string>
    hidden: boolean
    writes: string[]
    children: Element[]
  }
  const bars: Element[] = []
  const context = new Proxy({}, {
    get: (_, name) => name === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {},
  })
  const document = {
    querySelector: () => ({ append: (bar: typeof bars[number]) => bars.push(bar) }),
    createElement() {
      const writes: string[] = []
      const classes = new Set<string>()
      return {
        writes, classes, children: [] as Element[], hidden: false, className: '',
        append(child: Element) { this.children.push(child) },
        remove() { bars.splice(bars.indexOf(this), 1) },
        getContext: () => context,
        classList: { toggle(name: string, on: boolean) { on ? classes.add(name) : classes.delete(name) } },
        style: {
          set transform(value: string) { writes.push(value) },
          get transform() { return writes.at(-1) ?? '' },
        },
      }
    },
  }
  const globals = { document, innerWidth: 900, innerHeight: 600 }
  Object.assign(globalThis, globals)
  t.after(() => {
    for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key)
  })

  const { colony } = new Expedition({ seed: 106 })
  colony.mutations = twin ? ['twinSuns'] : []
  const game = new Game(undefined, undefined, twin ? { colony, encounters: [1] } : undefined)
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
  return { game, scene, camera, render, bars }
}

test('each swimmer toggles a single paired wake and stationary bars skip position writes', t => {
  const { game, scene, camera, render, bars } = swimmerScene(t)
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

test('slow, poison and pull share one marker while boost and the health fraction stay intact', t => {
  const { game, render, bars } = swimmerScene(t)
  const enemy = game.enemies[0]
  enemy.hp = enemy.maxHp / 2
  enemy.slow = 1
  render(game, 0, 0, -1, true)
  const [, track] = bars
  assert.ok(track.classes.has('slow'))
  const marker = bars[2]
  assert.equal(marker.className, 'hp-status')
  assert.deepEqual(marker.classes, new Set(['slowed']))
  assert.deepEqual(marker.children.map(icon => icon.className), ['effect-icon slow', 'effect-icon poison', 'effect-icon pull', 'effect-icon sun'])

  enemy.poison = { next: 0.1, damage: 1, left: 2 }
  enemy.surge = 0.1
  enemy.lured = true
  render(game, 0, 0, -1, true, 'orchid')
  assert.deepEqual(marker.classes, new Set(['slowed', 'poisoned', 'lured', 'boosted']))
  assert.deepEqual(marker.writes, track.writes)
  assert.deepEqual(track.children[0].writes, ['scaleX(0.5)'])

  enemy.slow = 0
  enemy.surge = 0
  render(game, 0, 0, -1, true)
  assert.deepEqual(marker.classes, new Set(['poisoned']))
  assert.ok(!track.classes.has('slow'))
  assert.deepEqual(track.children[0].writes, ['scaleX(0.5)'])

  delete enemy.poison
  render(game, 0, 0, -1, true)
  assert.ok(marker.hidden)
  assert.ok(!track.hidden)
  game.enemies = []
  render(game, 0, 0, -1, true)
  assert.deepEqual(bars.map(b => b.className), ['hp turret'])
})

test('only an Orchid inspection or placement identifies previously pulled swimmers', t => {
  const { game, render, bars } = swimmerScene(t)
  const enemy = game.enemies[0]
  render(game, 0, 0, -1, true, 'orchid')
  const track = bars[1]
  assert.equal(bars.length, 2)

  enemy.lured = true
  render(game, 0, 0, -1, true, 'orchid')
  const marker = bars[2]
  assert.ok(marker.classes.has('lured') && !marker.hidden)
  render(game, 0, 0, -1, true, 'veil')
  assert.ok(marker.hidden)

  const turret = game.turrets[0]
  turret.kind = 'orchid'
  render(game, 0, 0, turret.id, true)
  assert.ok(marker.classes.has('lured') && !marker.hidden)
  render(game, 0, 0, -1, true)
  assert.ok(marker.hidden)
  assert.equal(track.writes.length, 1)
})

test('reused attack glints disappear between volleys and reappear without growing the pool', () => {
  const scene = new Group()
  const update = attackEffects(scene)
  const game = new Game()
  game.start()
  game.update(1 / 60)
  const enemy = game.enemies[0]
  const glints = scene.children.find(o => o instanceof InstancedMesh && o.material.map)
  assert.ok(glints instanceof InstancedMesh)
  const matrix = glints.instanceMatrix
  const batchCount = scene.children.length
  for (const count of [4, 1, 0, 0, 3]) {
    game.enemies = Array.from({ length: count }, (_, id) => ({ ...enemy, id, bud: 1 }))
    update(game, 0, new Map(), new Map())
    assert.equal(scene.children.length, batchCount)
    assert.equal(glints.instanceMatrix, matrix)
    assert.equal(glints.count, count)
    assert.equal(glints.visible, count > 0)
  }
})

test('one sun per available Sponge hit shares the status row through spending, transfer and expiry', t => {
  const { game, render, bars } = swimmerScene(t, true)
  const [enemy] = game.enemies
  const mark = { left: 2.4, bonus: 16, fromId: 5 }
  enemy.mark = { ...mark }
  enemy.slow = 1
  enemy.poison = { next: 0.1, damage: 1, left: 2 }
  render(game, 0, 0, -1, true)
  const marker = bars[2]
  assert.deepEqual(marker.classes, new Set(['slowed', 'poisoned', 'marked', 'twin']))

  directDamage(enemy, 8, true)
  render(game, 0, 0, -1, true)
  assert.deepEqual(marker.classes, new Set(['slowed', 'poisoned', 'marked']))
  directDamage(enemy, 8, true)
  render(game, 0, 0, -1, true)
  assert.deepEqual(marker.classes, new Set(['slowed', 'poisoned']))

  enemy.slow = 0
  delete enemy.poison
  enemy.mark = { ...mark, passed: true }
  render(game, 0, 0, -1, true)
  assert.deepEqual(marker.classes, new Set(['marked']))
  delete enemy.mark
  render(game, 0, 0, -1, true)
  assert.ok(marker.hidden)
  assert.equal(bars.length, 3)
})

test('Sponge shows one sun without Twin Suns and hides it on death', t => {
  const { game, render, bars } = swimmerScene(t)
  const [enemy] = game.enemies
  enemy.mark = { left: 2.4, bonus: 16, fromId: 5 }
  render(game, 0, 0, -1, true)
  assert.deepEqual(bars[2].classes, new Set(['marked']))
  enemy.hp = 0
  render(game, 0, 0, -1, true)
  assert.ok(bars[2].hidden)
})

test('only spent suns animate in the water and a new board clears the impact', () => {
  const scene = new Group()
  const update = attackEffects(scene)
  const { colony } = new Expedition({ seed: 106 })
  colony.mutations = ['twinSuns']
  const game = new Game(undefined, undefined, { colony, encounters: [1] })
  game.start()
  game.update(1 / 60)
  const [enemy] = game.enemies
  const root = new Group()
  root.position.set(enemy.x, 0, enemy.z)
  const swimmers = new Map([[enemy.id, { root, height: 2 }]])
  const [, motes] = scene.children as InstancedMesh[]
  enemy.mark = { left: 2.4, bonus: 16, fromId: 5 }
  update(game, 0, new Map(), swimmers)
  assert.equal(motes.count, 0)

  enemy.mark.spentOnce = true
  game.spentMarks.push({ victim: enemy.id, x: enemy.x, z: enemy.z, use: 1 })
  update(game, 0.1, new Map(), swimmers)
  assert.equal(game.spentMarks.length, 0)
  assert.equal(motes.count, 1)
  update(game, 0.6, new Map(), swimmers)
  assert.equal(motes.count, 0)

  delete enemy.mark
  game.spentMarks.push({ victim: enemy.id, x: enemy.x, z: enemy.z, use: 2 })
  update(game, 0.7, new Map(), swimmers)
  assert.equal(motes.count, 1)
  update(new Game(), 0, new Map(), new Map())
  assert.equal(motes.count, 0)
})
