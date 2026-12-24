import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'

// Exercise the real orbit controls and minimap without a renderer.
async function setup(t: TestContext) {
  const state = { dialog: false, explore: false, reduceMotion: false, panel: new Set<string>(), deckTop: 526 }
  const seed = { style: { left: '', top: '' } }
  const routes = {
    path: '',
    setAttribute(name: string, value: string) {
      assert.equal(name, 'd')
      this.path = value
    },
  }
  const focusRoute = { ...routes }
  const overview = {
    hidden: true,
    querySelector: (selector: string) => selector === 'img' ? seed : selector === 'path' ? routes : focusRoute,
  }
  const context = new Proxy({}, {
    get: (_, name) => name === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {},
  })
  const captured = new Set<number>()
  const map = Object.assign(new EventTarget(), {
    getContext: () => context,
    clientWidth: 560,
    clientHeight: 340,
    clientLeft: 0,
    clientTop: 0,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 560, height: 340 }),
    setPointerCapture: (id: number) => captured.add(id),
    hasPointerCapture: (id: number) => captured.has(id),
  })
  const document = Object.assign(new EventTarget(), {
    createElement: () => map,
    querySelectorAll: () => [],
    querySelector(selector: string) {
      if (selector === '#hud .wave') {
        return { classList: {
          add: (name: string) => state.panel.add(name),
          remove: (name: string) => state.panel.delete(name),
        } }
      }
      if (selector === '#overview') {
        return overview
      }
      if (selector === '#map') {
        return map
      }
      if (selector === 'dialog[open]') {
        return state.dialog
      }
      const rects = state.explore
        ? { '#back': { height: 44, top: 552 } }
        : { '.wave': { bottom: 70 }, '#deck': { top: state.deckTop } }
      return { getBoundingClientRect: () => Reflect.get(rects, selector) ?? { height: 0, top: 0, bottom: 0 } }
    },
  })
  const window = Object.assign(new EventTarget(), {
    matchMedia: (query: string) => ({
      get matches() {
        return query.includes('prefers-reduced-motion') && state.reduceMotion
      },
    }),
  })
  const globals = { window, document, innerWidth: 960, innerHeight: 620, location: { search: '?level=crown' }, history: { state: { defended: 4 } } }
  Object.assign(globalThis, globals)
  t.after(() => {
    for (const key of Object.keys(globals)) {
      Reflect.deleteProperty(globalThis, key)
    }
  })

  const { navigation } = await import('../src/navigation.ts')
  const { Game } = await import('../src/game.ts')
  const canvas = Object.assign(new EventTarget(), {
    style: {},
    ownerDocument: document,
    clientHeight: innerHeight,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: innerWidth, height: innerHeight }),
    setPointerCapture() {},
    releasePointerCapture() {},
  })
  const camera = new PerspectiveCamera(35)
  let interacts = 0
  const nav = navigation(canvas as unknown as HTMLCanvasElement, camera, undefined, () => {
    interacts++
  })
  const key = (type: string, key: string, ctrlKey = false) =>
    window.dispatchEvent(Object.assign(new Event(type), { key, ctrlKey }))
  const pointer = (
    target: EventTarget,
    type: string,
    x: number,
    y: number,
    extra: Record<string, unknown> = {},
  ) => {
    target.dispatchEvent(Object.assign(new Event(type), {
      clientX: x,
      clientY: y,
      pageX: x,
      pageY: y,
      pointerId: 1,
      pointerType: 'mouse',
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
      ...extra,
    }))
  }

  return {
    nav, camera, canvas, map, document, state, key, pointer, overview, seed, routes, focusRoute,
    game: new Game(),
    interacts: () => interacts,
  }
}

test('floor picks stay independent and invalid rays or a collapsed viewport give no pick', async (t) => {
  const { nav, camera, game } = await setup(t)
  const point = nav.unproject(480, 310)
  assert.ok(point)
  const original = { ...point }
  assert.notDeepEqual(nav.unproject(100, 80), point)
  assert.deepEqual(point, original)
  assert.equal(nav.unproject(NaN, 100), undefined)
  camera.lookAt(camera.position.clone().add(new Vector3(0, 1, -1)))
  camera.updateMatrixWorld()
  assert.equal(nav.unproject(480, 310), undefined)

  Object.assign(globalThis, { innerHeight: 0 })
  nav.resize()
  assert.equal(camera.aspect, 960 / 620)
  assert.equal(nav.unproject(480, 310), undefined)
  assert.ok(Number.isFinite(nav.update(0, game)))
})

test('only held pan keys keep the camera active, without relying on key repeat', async (t) => {
  const { nav, camera, state, key, game } = await setup(t)
  key('keydown', 'm')
  key('keydown', 'w', true)
  assert.equal(nav.panning(), false)
  key('keydown', 'D')
  key('keydown', 'ArrowDown')
  key('keyup', 'd')
  const start = camera.position.z
  for (let i = 0; i < 30; i++) {
    nav.update(1 / 60, game)
  }
  assert.equal(nav.panning(), true)
  assert.ok(camera.position.z > start)
  state.dialog = true
  assert.equal(nav.panning(), false)
  key('keyup', 'ArrowDown')
  key('keydown', 'ArrowLeft')
  state.dialog = false
  assert.equal(nav.panning(), false)
  key('keydown', 'a')
  assert.equal(nav.panning(), true)
  window.dispatchEvent(new Event('blur'))
  assert.equal(nav.panning(), false)
})

test('whole reef leaves room for Back in Explore and reframes for the deck on return', async (t) => {
  const { nav, camera, state, game } = await setup(t)
  const y = (z: number) => (1 - new Vector3(0, 0, z).project(camera).y) * 310
  state.explore = true
  nav.reset(true)
  const explore = nav.update(0, game)
  assert.ok(y(23) < 552)
  state.explore = false
  nav.resize()
  assert.ok(nav.update(0, game) > explore)
  assert.ok(y(-27) > 70)
  assert.ok(y(23) < 526)
})

test('overview projects every lane and the seed, then clears when returning to the center', async (t) => {
  const { nav, camera, game, overview, seed, routes, focusRoute } = await setup(t)
  nav.locateEntry(1)
  nav.reset(true)
  nav.update(0, game)
  assert.equal(overview.hidden, false)
  assert.equal(routes.path.match(/M/g)?.length, game.map.lanes.length)
  assert.doesNotMatch(routes.path, /NaN|Infinity/)
  assert.ok(focusRoute.path.startsWith('M'))
  assert.ok(routes.path.includes(focusRoute.path))

  const target = new Vector3(game.map.seed.x, 0, game.map.seed.z).project(camera)
  assert.ok(Math.abs(parseFloat(seed.style.left) - (1 + target.x) * 50) < 0.01)
  assert.ok(Math.abs(parseFloat(seed.style.top) - (1 - target.y) * 50) < 0.01)
  nav.reset()
  nav.update(0, game)
  assert.equal(overview.hidden, true)
})

test('haze clears just inside mid-range and returns smoothly at full pullback', async t => {
  const { nav } = await setup(t)
  nav.resize()
  nav.reset()
  assert.equal(nav.haze.strength, 0)
  nav.zoom(1.46)
  const mid = nav.haze.strength
  assert.ok(mid > 0 && mid < 0.04)
  nav.zoom(0.94)
  assert.equal(nav.haze.strength, 0)

  nav.zoom(1.16)
  assert.ok(nav.haze.strength > mid && nav.haze.strength < 0.2)
  nav.zoom(100)
  assert.equal(nav.haze.strength, 0.2)
  nav.move(0, -1)
  assert.equal(nav.haze.strength, 0.2)
  nav.reset(true)
  assert.equal(nav.haze.strength, 0.2)
})

test('pulling back from a gate shows the seed and still permits manual pan and zoom', async t => {
  const { nav, camera, game, overview, canvas, state } = await setup(t)
  const visible = () => {
    const { x, z } = game.map.seed
    const p = new Vector3(x, 2, z).project(camera)
    assert.ok(Math.abs(p.x) < 0.85)
    assert.ok((1 - p.y) * 310 > 70 && (1 - p.y) * 310 < state.deckTop)
  }
  for (const i of game.map.entries.keys()) {
    nav.locateEntry(i)
    nav.zoom(100)
    const wide = nav.update(0, game)
    assert.equal(overview.hidden, true)
    visible()
    const start = camera.position.z
    nav.move(0, -5)
    assert.ok(camera.position.z < start)
    nav.zoom(0.6)
    assert.ok(nav.update(0, game) < wide)
  }
  nav.reset()
  const wheelOut = () => {
    canvas.dispatchEvent(Object.assign(new Event('wheel'), { clientX: 150, clientY: 520, deltaY: 150 }))
    nav.update(1 / 60, game)
  }
  for (let i = 0; i < 24; i++) {
    wheelOut()
  }
  visible()
  nav.move(0, -100)
  const panned = camera.position.clone()
  wheelOut()
  nav.zoom(1.35)
  assert.ok(camera.position.distanceTo(panned) < 1e-5)

  nav.zoom(0.5)
  nav.zoom(100)
  visible()
  state.deckTop = 420
  nav.resize()
  nav.update(0, game)
  visible()
})

test('dragging near full pullback keeps the chosen view through stray scroll and further zoom', async t => {
  const { nav, camera, canvas, document, pointer, game } = await setup(t)
  for (const pointerType of ['mouse', 'touch']) {
    nav.reset()
    nav.zoom(100)
    nav.zoom(0.96)
    const start = camera.position.z
    pointer(canvas, 'pointerdown', 480, 310, { pointerType })
    pointer(document, 'pointermove', 480, 420, { pointerType })
    canvas.dispatchEvent(Object.assign(new Event('wheel'), { clientX: 480, clientY: 310, deltaY: 2 }))
    pointer(document, 'pointerup', 480, 420, { pointerType })
    if (pointerType === 'mouse') {
      canvas.dispatchEvent(Object.assign(new Event('wheel'), { clientX: 480, clientY: 310, deltaY: 2 }))
    }
    nav.update(1 / 60, game)
    assert.ok(camera.position.z < start - 2)

    const panned = nav.unproject(480, 310)!
    canvas.dispatchEvent(Object.assign(new Event('wheel'), { clientX: 480, clientY: 310, deltaY: 2 }))
    nav.update(1 / 60, game)
    nav.zoom(1.1)
    assert.ok(Math.abs(nav.unproject(480, 310)!.z - panned.z) < 1e-5)
  }
})

test('a fresh arrival tours once and reduced motion goes straight to the resting view', async t => {
  const { nav, camera, state, game } = await setup(t)
  const resting = camera.position.clone()
  assert.equal(nav.touring, false)
  nav.arrive()
  assert.ok(state.panel.has('touring'))
  const first = camera.position.clone()
  assert.ok(first.distanceTo(resting) > 1)
  Object.assign(globalThis, { innerWidth: 1280 })
  nav.resize()
  assert.ok(nav.touring)
  Object.assign(globalThis, { innerWidth: 960 })
  nav.resize()
  assert.ok(camera.position.distanceTo(first) < 1e-6)
  nav.update(1, game)
  assert.ok(camera.position.distanceTo(first) > 1)
  assert.ok(nav.touring)
  for (let i = 0; i < 360; i++) {
    nav.update(1 / 60, game)
  }
  assert.equal(nav.touring, false)
  assert.ok(!state.panel.has('touring'))
  assert.ok(camera.position.distanceTo(resting) < 1e-6)

  state.reduceMotion = true
  nav.locateSeed()
  nav.arrive()
  assert.equal(nav.touring, false)
  assert.ok(!state.panel.has('touring'))
  assert.ok(camera.position.distanceTo(resting) < 1e-6)
})

test('input interrupts the intro in place before aiming a turret or moving the camera', async t => {
  const { nav, camera, key, game, state } = await setup(t)
  for (const type of ['pointerdown', 'wheel', 'click', 'keydown']) {
    nav.arrive()
    nav.update(1, game)
    const before = camera.position.clone()
    if (type === 'keydown') {
      key(type, '1')
    } else {
      window.dispatchEvent(new Event(type))
    }
    assert.equal(nav.touring, false)
    assert.ok(!state.panel.has('touring'))
    nav.update(1, game)
    assert.deepEqual(camera.position, before)
  }

  nav.arrive()
  nav.zoom(0.8)
  assert.equal(nav.touring, false)
  nav.arrive()
  nav.reset(true)
  assert.equal(nav.touring, false)
  nav.arrive()
  assert.ok(game.start())
  nav.update(1, game)
  assert.equal(nav.touring, false)
})

test('a stationary view leaves bounds and matrices alone until camera input', async t => {
  const { nav, camera, game } = await setup(t)
  nav.update(0, game)
  const update = camera.updateMatrixWorld.bind(camera)
  let writes = 0
  camera.updateMatrixWorld = force => {
    writes++
    update(force)
  }
  const distance = nav.update(0, game)
  for (let frame = 0; frame < 60; frame++) nav.update(1 / 60, game)
  assert.equal(writes, 0)

  nav.zoom(0.8)
  assert.ok(nav.update(0, game) < distance)
  assert.ok(writes > 0)
  camera.position.x += 1000
  nav.update(0, game)
  assert.ok(camera.position.x < 200)
})

test('replacing the reef detaches the previous camera and follows the new map', async t => {
  const { nav, camera, canvas, key, game } = await setup(t)
  const { battleMap } = await import('../src/layout.ts')
  const { navigation } = await import('../src/navigation.ts')
  const { openingPose } = await import('../src/cameraBounds.ts')
  const next = battleMap('kelp')
  assert.notEqual(game.map, next)
  nav.dispose()

  const current = navigation(canvas as unknown as HTMLCanvasElement, camera, next)
  const { distance, tilt, target } = openingPose(camera.aspect, camera.fov, next)
  const start = new Vector3().setFromSphericalCoords(distance, tilt, 0).add(new Vector3(target.x, 0, target.z))
  assert.ok(camera.position.distanceTo(start) < 1e-5)
  key('keydown', 'w')
  assert.equal(current.panning(), true)
  assert.equal(nav.panning(), false)
  current.dispose()
  assert.equal(current.panning(), false)
})

test('camera pan, touch, wheel, minimap and HUD controls notify interaction without waking idle frames', async t => {
  const { nav, camera, canvas, map, document, key, pointer, game, interacts } = await setup(t)
  assert.equal(interacts(), 0)
  for (let i = 0; i < 30; i++) {
    nav.update(1 / 60, game)
  }
  nav.resize()
  assert.equal(interacts(), 0)

  // Mouse pan on canvas.
  let before = interacts()
  const startX = camera.position.x
  pointer(canvas, 'pointerdown', 480, 310)
  pointer(document, 'pointermove', 380, 310)
  pointer(document, 'pointerup', 380, 310)
  assert.ok(interacts() > before)
  assert.notEqual(camera.position.x, startX)

  // Touch one-finger pan even when a browser reports buttons === 0.
  before = interacts()
  const touchX = camera.position.x
  pointer(canvas, 'pointerdown', 400, 300, { pointerId: 2, pointerType: 'touch', buttons: 0 })
  pointer(document, 'pointermove', 500, 300, { pointerId: 2, pointerType: 'touch', buttons: 0 })
  pointer(document, 'pointerup', 500, 300, { pointerId: 2, pointerType: 'touch', buttons: 0 })
  assert.ok(interacts() > before)
  assert.notEqual(camera.position.x, touchX)

  // Touch two-finger pinch zoom.
  before = interacts()
  const beforePinch = nav.update(0, game)
  pointer(canvas, 'pointerdown', 400, 300, { pointerId: 3, pointerType: 'touch', buttons: 0 })
  pointer(canvas, 'pointerdown', 500, 300, { pointerId: 4, pointerType: 'touch', buttons: 0 })
  pointer(document, 'pointermove', 320, 300, { pointerId: 3, pointerType: 'touch', buttons: 0 })
  pointer(document, 'pointermove', 580, 300, { pointerId: 4, pointerType: 'touch', buttons: 0 })
  pointer(document, 'pointerup', 320, 300, { pointerId: 3, pointerType: 'touch', buttons: 0 })
  pointer(document, 'pointerup', 580, 300, { pointerId: 4, pointerType: 'touch', buttons: 0 })
  assert.ok(interacts() > before)
  assert.ok(nav.update(0, game) < beforePinch)

  // Canvas wheel zoom.
  before = interacts()
  canvas.dispatchEvent(Object.assign(new Event('wheel'), { clientX: 480, clientY: 310, deltaY: 120 }))
  assert.ok(interacts() > before)

  // Minimap click, drag and wheel.
  before = interacts()
  const mapStart = camera.position.clone()
  pointer(map, 'pointerdown', 180, 120, { pointerId: 5 })
  assert.ok(interacts() > before)
  assert.ok(camera.position.distanceTo(mapStart) > 0.1)

  before = interacts()
  pointer(map, 'pointermove', 240, 150, { pointerId: 5, pointerType: 'touch', buttons: 0 })
  assert.ok(interacts() > before)

  before = interacts()
  map.dispatchEvent(Object.assign(new Event('wheel'), { deltaY: -120 }))
  assert.ok(interacts() > before)

  // HUD camera controls and keyboard pan.
  for (const run of [
    () => nav.zoom(0.74),
    () => nav.reset(true),
    () => nav.reset(),
    () => nav.locateSeed(),
    () => nav.locateEntry(0),
    () => nav.move(2, 0),
    () => key('keydown', 'w'),
  ]) {
    before = interacts()
    run()
    assert.ok(interacts() > before)
  }

  nav.dispose()
  before = interacts()
  canvas.dispatchEvent(Object.assign(new Event('wheel'), { clientX: 480, clientY: 310, deltaY: 120 }))
  pointer(map, 'pointerdown', 280, 170, { pointerId: 6 })
  key('keydown', 'a')
  assert.equal(interacts(), before)
})
