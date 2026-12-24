import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { Bone, Group, InstancedMesh, Mesh, PerspectiveCamera, SkinnedMesh, Vector3 } from 'three'
import { cast, swimmerBound } from '../src/actors.ts'
import type { HazeRange } from '../src/cameraBounds.ts'
import { attackEffects } from '../src/attackEffects.ts'
import { createEnemy } from '../src/creatures.ts'
import { Game } from '../src/game.ts'
import { Expedition } from '../src/expedition.ts'
import { battleMap } from '../src/layout.ts'
import { directDamage } from '../src/rooted.ts'

function swimmerScene(t: TestContext, twin = false, reef?: Parameters<typeof battleMap>[0], haze?: HazeRange) {
  type Element = {
    className: string
    classes: Set<string>
    hidden: boolean
    writes: string[]
    toggles: [string, boolean][]
    hiddenReads: number
    hiddenWrites: number
    transformReads: number
    style: { transform: string; opacity?: string }
    children: Element[]
  }
  const bars: Element[] = []
  let layerQueries = 0
  let layer = {
    isConnected: true,
    append: (bar: Element) => bars.push(bar),
  }
  const context = new Proxy({}, {
    get: (_, name) => name === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {},
  })
  const document = {
    querySelector: () => {
      layerQueries++
      return layer
    },
    createElement() {
      const writes: string[] = []
      const toggles: [string, boolean][] = []
      const classes = new Set<string>()
      let isHidden = false
      const node: Element & {
        append(child: Element): void
        remove(): void
        getContext(): typeof context
        classList: { toggle(name: string, on: boolean): void }
      } = {
        writes,
        toggles,
        classes,
        hiddenReads: 0,
        hiddenWrites: 0,
        transformReads: 0,
        children: [] as Element[],
        className: '',
        get hidden() {
          node.hiddenReads++
          return isHidden
        },
        set hidden(value: boolean) {
          node.hiddenWrites++
          isHidden = value
        },
        append(child: Element) { this.children.push(child) },
        remove() {
          const index = bars.indexOf(this)
          if (index >= 0) {
            bars.splice(index, 1)
          }
        },
        getContext: () => context,
        classList: {
          toggle(name: string, on: boolean) {
            toggles.push([name, on])
            if (on) {
              classes.add(name)
            } else {
              classes.delete(name)
            }
          },
        },
        style: {
          set transform(value: string) { writes.push(value) },
          get transform() {
            node.transformReads++
            return writes.at(-1) ?? ''
          },
        },
      }
      return node
    },
  }
  const globals = { document, innerWidth: 900, innerHeight: 600 }
  Object.assign(globalThis, globals)
  t.after(() => {
    for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key)
  })

  const map = reef ? battleMap(reef) : undefined
  const { colony } = new Expedition({ seed: 106 })
  colony.mutations = twin ? ['twinSuns'] : []
  const game = new Game(map, undefined, twin ? { colony, encounters: [1] } : undefined)
  if (!reef) {
    assert.ok(game.plant({ x: -4, z: -1 }, 'coral'))
  }
  game.start()
  game.update(1 / 60)
  if (game.turrets[0]) {
    game.turrets[0].hp--
  }
  Object.assign(game.enemies[0], { x: 0, z: 0 })

  const scene = new Group()
  const camera = new PerspectiveCamera(35, 1.5, 0.1, 100)
  camera.position.set(0, 45, 28)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  const render = cast(scene, camera, haze && (() => haze))
  const replaceLayer = () => {
    layer.isConnected = false
    bars.length = 0
    layer = {
      isConnected: true,
      append: (bar: Element) => bars.push(bar),
    }
  }
  return {
    game,
    scene,
    camera,
    render,
    bars,
    get layerQueries() { return layerQueries },
    replaceLayer,
  }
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

test('panning hides turrets only for the gameplay camera and preserves current health', t => {
  const { scene, camera, render, bars, game } = swimmerScene(t)
  render(game, 0, 0, -1, false)
  const turret = game.turrets[0]
  const root = scene.children.find(node => node instanceof Group && node.position.x === turret.x && node.position.z === turret.z)
  assert.ok(root?.visible)
  camera.position.x += 100
  camera.updateMatrixWorld()
  render(game, 1, 1, -1, false)
  assert.ok(!root.visible && bars[0].hidden)

  // Victory uses a separate camera while navigation stays at the last pan.
  game.phase = 'won'
  render(game, 1.5, 1, -1, false)
  assert.ok(root.visible)

  game.phase = 'wave'
  turret.hp = turret.maxHp / 2
  camera.position.x -= 100
  camera.updateMatrixWorld()
  render(game, 2, 2, -1, false)
  assert.ok(root.visible && !bars[0].hidden)
  assert.equal(bars[0].children[0].writes.at(-1), 'scaleX(0.5)')
})

test('depth fades swimmer health, status and wake together while turret health stays legible', t => {
  const haze = { near: 40, far: 60, strength: 1 }
  const { camera, scene, render, game, bars } = swimmerScene(t, false, undefined, haze)
  const enemy = game.enemies[0]
  enemy.slow = 1
  function draw(distance: number) {
    camera.position.setLength(distance)
    camera.updateMatrixWorld()
    render(game, 0, 0, -1, true)
  }

  draw(35)
  const [turret, track, status] = bars
  const visible = new Set<Mesh>()
  scene.traverseVisible(object => {
    if (object instanceof Mesh) {
      visible.add(object)
    }
  })
  draw(50)
  assert.ok(Number(track.style.opacity) > 0 && Number(track.style.opacity) < 1)
  assert.equal(track.style.opacity, status.style.opacity)

  draw(65)
  assert.ok(track.hidden && status.hidden)
  assert.ok(!turret.hidden)
  assert.equal(turret.style.opacity, '0.5')
  assert.ok(turret.classes.has('submerged'))
  scene.traverseVisible(object => {
    if (object instanceof Mesh) {
      visible.delete(object)
    }
  })
  assert.equal(visible.size, 1)
  const [wake] = visible
  assert.equal(wake.geometry.index!.count, 2 * 48 * 6)

  haze.strength = 0.1
  draw(65)
  assert.ok(wake.visible && !track.hidden && !status.hidden)
  assert.equal(track.style.opacity, '0.9375')
  assert.ok(track.classes.has('submerged'))

  haze.strength = 1
  enemy.hp = enemy.maxHp / 2
  draw(35)
  assert.ok(wake.visible && !track.hidden && !status.hidden)
  assert.ok(!turret.classes.has('submerged') && !track.classes.has('submerged'))
  assert.equal(track.style.opacity, '1')
  assert.equal(status.style.opacity, '1')
  assert.equal(track.children[0].writes.at(-1), 'scaleX(0.5)')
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

test('health and status bars skip redundant class, hidden and transform DOM churn', t => {
  const ctx = swimmerScene(t, true)
  const { game, render, bars } = ctx
  const turret = game.turrets[0]
  const enemy = game.enemies[0]

  turret.hp = Math.floor(turret.maxHp * 0.25)
  enemy.hp = enemy.maxHp * 0.5
  enemy.slow = 1
  enemy.poison = { next: 0.1, damage: 1, left: 2 }
  enemy.mark = { left: 2.4, bonus: 16, fromId: 5 }
  enemy.surge = 0.1
  enemy.lured = true

  render(game, 0, 0, -1, true, 'orchid')
  const [turretBar, track, status] = bars
  assert.equal(ctx.layerQueries, 1)
  assert.deepEqual(turretBar.classes, new Set(['critical']))
  assert.deepEqual(track.classes, new Set(['slow']))
  assert.deepEqual(status.classes, new Set(['slowed', 'poisoned', 'lured', 'marked', 'twin', 'boosted']))
  assert.equal(track.transformReads, 0)
  assert.equal(status.hiddenWrites, 0)

  const turretToggles = turretBar.toggles.length
  const trackToggles = track.toggles.length
  const statusToggles = status.toggles.length
  const trackHiddenReads = track.hiddenReads
  const statusHiddenReads = status.hiddenReads

  // Unchanged frame performs zero class toggles, hidden reads/writes, or transform writes.
  render(game, 0.016, 0.016, -1, true, 'orchid')
  assert.equal(turretBar.toggles.length, turretToggles)
  assert.equal(track.toggles.length, trackToggles)
  assert.equal(status.toggles.length, statusToggles)
  assert.equal(track.hiddenReads, trackHiddenReads)
  assert.equal(status.hiddenReads, statusHiddenReads)
  assert.equal(track.hiddenWrites, 0)
  assert.equal(status.hiddenWrites, 0)
  assert.equal(track.writes.length, 1)
  assert.equal(status.writes.length, 1)

  // Moving onscreen updates only transforms without reading bar.style.transform or rewriting classes/hidden.
  enemy.x += 1.5
  render(game, 0.032, 0.032, -1, true, 'orchid')
  assert.equal(track.writes.length, 2)
  assert.equal(status.writes.length, 2)
  assert.equal(track.transformReads, 0)
  assert.equal(track.toggles.length, trackToggles)
  assert.equal(status.toggles.length, statusToggles)
  assert.equal(track.hiddenWrites, 0)
  assert.equal(status.hiddenWrites, 0)

  // Turning off slow toggles only slow/slowed, leaving the other status classes untouched.
  enemy.slow = 0
  turret.hp = Math.floor(turret.maxHp * 0.6)
  render(game, 0.048, 0.048, -1, true, 'orchid')
  assert.deepEqual(track.toggles.slice(trackToggles), [['slow', false]])
  assert.deepEqual(status.toggles.slice(statusToggles), [['slowed', false]])
  assert.deepEqual(turretBar.toggles.slice(turretToggles), [['critical', false]])
})

test('offscreen swimmers and undamaged turrets defer DOM bars and resync immediately on pan re-entry', t => {
  const ctx = swimmerScene(t)
  const { game, camera, render, bars } = ctx
  const turret = game.turrets[0]
  const enemy = game.enemies[0]

  turret.hp = turret.maxHp
  enemy.x = 60
  enemy.z = 0
  enemy.hp = enemy.maxHp * 0.4
  enemy.slow = 1
  enemy.poison = { next: 0.1, damage: 1, left: 2 }

  render(game, 0, 0, -1, true)
  render(game, 0.05, 0.05, -1, true)
  assert.equal(bars.length, 0)
  assert.equal(ctx.layerQueries, 0)

  // Pan camera onto the swimmer: bar and status appear immediately with exact offscreen changes.
  camera.position.set(60, 45, 28)
  camera.lookAt(60, 0, 0)
  camera.updateMatrixWorld()
  render(game, 0.1, 0.1, -1, true)
  assert.equal(bars.length, 2)
  const [track, status] = bars
  assert.equal(track.className, 'hp')
  assert.ok(track.classes.has('slow'))
  assert.deepEqual(track.children[0].writes, ['scaleX(0.4)'])
  assert.deepEqual(status.classes, new Set(['slowed', 'poisoned']))

  // Pan away: hide once, then stay silent across subsequent offscreen frames.
  camera.position.set(0, 45, 28)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  render(game, 0.2, 0.2, -1, true)
  assert.equal(track.hiddenWrites, 1)
  assert.equal(status.hiddenWrites, 1)
  const hiddenReadsAfterHide = track.hiddenReads

  enemy.slow = 0
  enemy.surge = 0.2
  enemy.hp = enemy.maxHp * 0.25
  render(game, 0.3, 0.3, -1, true)
  assert.equal(track.hiddenWrites, 1)
  assert.equal(status.hiddenWrites, 1)
  assert.equal(track.hiddenReads, hiddenReadsAfterHide)

  // Pan back: exact updated statuses and HP appear immediately on the first frame back in view.
  camera.position.set(60, 45, 28)
  camera.lookAt(60, 0, 0)
  camera.updateMatrixWorld()
  render(game, 0.4, 0.4, -1, true)
  assert.ok(!track.hidden)
  assert.ok(!status.hidden)
  assert.ok(!track.classes.has('slow'))
  assert.deepEqual(status.classes, new Set(['poisoned', 'boosted']))
  assert.deepEqual(track.children[0].writes, ['scaleX(0.4)', 'scaleX(0.25)'])

  // Replacing #bars on reef travel re-queries the connected container cleanly.
  ctx.replaceLayer()
  const nextGame = new Game()
  nextGame.start()
  nextGame.update(1 / 60)
  Object.assign(nextGame.enemies[0], { x: 60, z: 0 })
  render(nextGame, 0.5, 0.5, -1, true)
  assert.equal(bars.length, 1)
  assert.equal(ctx.layerQueries, 2)
})

test('offscreen swimmers skip animation and resume exact timing and rise decay on pan/zoom re-entry', t => {
  const { game, scene, camera, render } = swimmerScene(t, false, 'crown')
  Object.assign(globalThis, { innerWidth: 390, innerHeight: 844 })
  camera.aspect = 390 / 844
  camera.position.set(0, 22, 14)
  camera.lookAt(0, 0, 0)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()

  const base = game.enemies[0]
  const eel = { ...base, id: 101, kind: 'eel' as const, variant: 'large' as const, x: 40, z: 0, heading: 0.4, arcShield: true }
  const crab = { ...base, id: 102, kind: 'crab' as const, variant: 'large' as const, x: 42, z: 2, heading: -0.3, distance: 4 }
  game.enemies = [eel, crab]

  const beforeRoots = new Set(scene.children)
  render(game, 0.5, 0.5, -1, true)
  const spawned = scene.children.filter(child => !beforeRoots.has(child))
  assert.equal(spawned.length, 2)
  const [eelRoot, crabRoot] = spawned
  assert.equal(eelRoot.visible, false)
  assert.equal(crabRoot.visible, false)

  const eelBones: Bone[] = []
  eelRoot.traverse(o => {
    if (o instanceof Bone) {
      eelBones.push(o)
    }
  })
  const crabBones: Bone[] = []
  crabRoot.traverse(o => {
    if (o instanceof Bone) {
      crabBones.push(o)
    }
  })
  const initialEelPos = eelBones.map(b => b.position.clone())
  const initialCrabQuats = crabBones.map(b => b.quaternion.clone())

  // Advance time and movement while offscreen: animation stays skipped.
  crab.distance = 8.5
  crab.x = 43
  render(game, 1.5, 1.5, -1, true)
  render(game, 2.2, 2.2, -1, true)
  assert.equal(eelRoot.visible, false)
  assert.equal(crabRoot.visible, false)
  for (let i = 0; i < eelBones.length; i++) {
    assert.ok(eelBones[i].position.equals(initialEelPos[i]))
  }
  for (let i = 0; i < crabBones.length; i++) {
    assert.ok(crabBones[i].quaternion.equals(initialCrabQuats[i]))
  }

  // Pan directly onto the offscreen swimmers at t = 2.5: pose must match continuously animated references.
  camera.position.set(41, 22, 14)
  camera.lookAt(41, 0, 0)
  camera.updateMatrixWorld()
  render(game, 2.5, 2.5, -1, true)
  assert.equal(eelRoot.visible, true)
  assert.equal(crabRoot.visible, true)

  const refEel = createEnemy('eel', 'large', game.map, eel, game.stageOf('eel', 'large'))
  refEel.root.scale.setScalar(1.1)
  refEel.animate(2.5)
  const refEelBones: Bone[] = []
  refEel.root.traverse(o => {
    if (o instanceof Bone) {
      refEelBones.push(o)
    }
  })
  assert.equal(eelBones.length, refEelBones.length)
  for (let i = 0; i < eelBones.length; i++) {
    assert.ok(eelBones[i].position.distanceTo(refEelBones[i].position) < 1e-6)
    assert.ok(eelBones[i].quaternion.angleTo(refEelBones[i].quaternion) < 1e-6)
  }
  refEel.dispose?.()

  const refCrab = createEnemy('crab', 'large', game.map, crab, game.stageOf('crab', 'large'))
  refCrab.root.scale.setScalar(1.1)
  refCrab.root.position.set(crab.x, 0, crab.z)
  refCrab.animate(2.5)
  const refCrabBones: Bone[] = []
  refCrab.root.traverse(o => {
    if (o instanceof Bone) {
      refCrabBones.push(o)
    }
  })
  for (let i = 0; i < crabBones.length; i++) {
    assert.ok(crabBones[i].position.distanceTo(refCrabBones[i].position) < 1e-6)
    assert.ok(crabBones[i].quaternion.angleTo(refCrabBones[i].quaternion) < 1e-6)
  }
  refCrab.dispose?.()

  // Time-integrated rise decay over a removed turret must still run while offscreen.
  const riser = { ...base, id: 103, kind: 'dart' as const, variant: 'standard' as const, x: -30, z: 0 }
  game.enemies = [riser]
  game.turrets.push({
    id: 999,
    kind: 'coral',
    level: 1,
    x: -30,
    z: 0,
    hp: 50,
    maxHp: 50,
    disabledUntil: 0,
    target: 'first',
    charge: 0,
    exposed: true,
  })
  render(game, 3.0, 3.0, -1, true)
  const riserRoot = scene.children.at(-1)!
  assert.ok(riserRoot.position.y > 1.7)

  game.turrets.pop()
  render(game, 3.5, 3.5, -1, true)
  assert.equal(riserRoot.position.y, 0)
})

test('large models extending into view and offscreen ground shadows remain animated and visible', t => {
  const { game, scene, camera, render } = swimmerScene(t, false, 'crown')
  Object.assign(globalThis, { innerWidth: 390, innerHeight: 844 })
  camera.aspect = 390 / 844
  camera.position.set(0, 22, 14)
  camera.lookAt(0, 0, 0)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()

  // Compute the exact right frustum edge on the y = 0 plane at z = 0.
  const distance = Math.hypot(22, 14)
  const halfHeight = Math.tan((35 * Math.PI) / 360) * distance
  const rightEdgeX = halfHeight * camera.aspect

  const base = game.enemies[0]
  // Watcher and Night Choir centers sit outside the viewport edge while their trails/wings extend inside.
  const watcher = { ...base, id: 201, kind: 'jelly' as const, variant: 'large' as const, x: rightEdgeX + 2.8, z: 0 }
  const choir = { ...base, id: 202, kind: 'manta' as const, variant: 'large' as const, x: rightEdgeX + 2.6, z: 0 }
  // Ground shadow of a small swimmer just outside the right edge still enters view.
  const edgeDart = { ...base, id: 203, kind: 'dart' as const, variant: 'standard' as const, x: rightEdgeX + 1.2, z: 0 }
  // Far swimmer is safely outside even the largest conservative bound.
  const farDart = { ...base, id: 204, kind: 'dart' as const, variant: 'standard' as const, x: rightEdgeX + 10, z: 0 }
  game.enemies = [watcher, choir, edgeDart, farDart]

  const beforeRoots = new Set(scene.children)
  render(game, 1.0, 1.0, -1, true)
  const spawned = scene.children.filter(child => !beforeRoots.has(child))
  const [watcherRoot, choirRoot, edgeDartRoot, farDartRoot] = spawned
  assert.equal(watcherRoot.visible, true)
  assert.equal(choirRoot.visible, true)
  assert.equal(edgeDartRoot.visible, true)
  assert.equal(farDartRoot.visible, false)

  // Verify swimmerBound strictly covers the largest Crown models and ground shadows.
  const v = new Vector3()
  for (const kind of ['dart', 'crab', 'jelly', 'puffer', 'eel', 'manta'] as const) {
    const bound = swimmerBound(kind, 4, 'large')
    const enemy = { ...base, kind, variant: 'large' as const, x: 0, z: 0, heading: 0, distance: 5, surge: 1.5, arcShield: true }
    const model = createEnemy(kind, 'large', game.map, enemy, 4)
    const scale = kind === 'dart' ? 1.22 : 1.1
    model.root.scale.setScalar(scale)
    model.animate(0.7)
    model.root.updateMatrixWorld(true)
    const center = new Vector3(0, bound.topHeight * 0.5, 0)
    model.root.traverse(o => {
      if (!(o instanceof Mesh) || o.name === 'discharge') {
        return
      }
      const pos = o.geometry.getAttribute('position')
      if (!pos) {
        return
      }
      if (o instanceof SkinnedMesh) {
        o.skeleton.update()
      }
      const step = Math.max(1, Math.floor(pos.count / 120))
      for (let i = 0; i < pos.count; i += step) {
        o.getVertexPosition(i, v)
        v.applyMatrix4(o.matrixWorld)
        assert.ok(v.distanceTo(center) < bound.baseRadius, `${kind} vertex outside conservative bound`)
      }
    })
    const sh = 1.1 * scale
    for (const sx of [-sh, sh]) {
      for (const sz of [-sh, sh]) {
        assert.ok(v.set(sx, 0.09, sz).distanceTo(center) < bound.baseRadius, `${kind} shadow corner outside bound`)
      }
    }
    model.dispose?.()
  }
})

test('moving health bars share one viewport read per frame and follow a resize', t => {
  const { game, render, bars } = swimmerScene(t)
  let width = 900
  let widthReads = 0
  let heightReads = 0
  Object.defineProperties(globalThis, {
    innerWidth: { configurable: true, get() { widthReads++; return width } },
    innerHeight: { configurable: true, get() { heightReads++; return 600 } },
  })

  render(game, 0, 0, -1, true)
  assert.deepEqual([widthReads, heightReads], [1, 1])
  const before = bars[1].writes.at(-1)
  width = 1000
  render(game, 0, 0, -1, true)
  assert.deepEqual([widthReads, heightReads], [2, 2])
  assert.notEqual(bars[1].writes.at(-1), before)
})
