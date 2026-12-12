import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'

// Exercise the real orbit controls and minimap without a renderer.
async function setup(t: TestContext) {
  const state = { dialog: false, explore: false }
  const context = new Proxy({}, {
    get: (_, name) => name === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {},
  })
  const map = Object.assign(new EventTarget(), { getContext: () => context })
  const document = Object.assign(new EventTarget(), {
    createElement: () => map,
    querySelectorAll: () => [],
    querySelector(selector: string) {
      if (selector === '#map') {
        return map
      }
      if (selector === 'dialog[open]') {
        return state.dialog
      }
      const rects = state.explore
        ? { '#back': { height: 44, top: 552 } }
        : { '.wave': { bottom: 70 }, '#deck': { top: 526 } }
      return { getBoundingClientRect: () => Reflect.get(rects, selector) ?? { height: 0, top: 0, bottom: 0 } }
    },
  })
  const window = new EventTarget()
  const globals = { window, document, innerWidth: 960, innerHeight: 620, location: { search: '?level=crown' } }
  Object.assign(globalThis, globals)
  t.after(() => {
    for (const key of Object.keys(globals)) {
      Reflect.deleteProperty(globalThis, key)
    }
  })

  const { navigation } = await import('../src/navigation.ts')
  const { Game } = await import('../src/game.ts')
  const canvas = Object.assign(new EventTarget(), { style: {}, ownerDocument: document })
  const camera = new PerspectiveCamera(35)
  const nav = navigation(canvas as unknown as HTMLCanvasElement, camera)
  const key = (type: string, key: string, ctrlKey = false) =>
    window.dispatchEvent(Object.assign(new Event(type), { key, ctrlKey }))
  return { nav, camera, state, key, game: new Game() }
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
