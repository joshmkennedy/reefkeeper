import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mobileLandscape } from '../src/landscape.ts'

function device(mobile: boolean, portrait: boolean, lock?: (mode: string) => Promise<void>) {
  const events: string[] = []
  const button = new EventTarget()
  const lockButton = Object.assign(new EventTarget(), { hidden: true })
  const page = new EventTarget()
  const media = Object.assign(new EventTarget(), { matches: portrait })
  const dialog = Object.assign(new EventTarget(), {
    open: false,
    querySelector: (selector: string) => selector === '[data-lock]' ? lockButton : button,
    setAttribute() {},
    showModal() {
      this.open = true
    },
    close() {
      this.open = false
    },
  })

  Object.assign(globalThis, {
    matchMedia: (query: string) => query.includes('coarse') ? { matches: mobile } : media,
    screen: { orientation: { lock } },
    document: {
      addEventListener: page.addEventListener.bind(page),
      createElement: () => dialog,
      body: { append() {} },
      fullscreenEnabled: true,
      documentElement: {
        requestFullscreen: async () => {
          events.push('fullscreen')
        },
      },
    },
  })
  return { controller: mobileLandscape(), events, button, media, lockButton, page }
}

test('desktop windows keep their orientation and fullscreen state', async () => {
  const { controller, events } = device(false, true, async () => assert.fail())
  await controller.enter()
  assert.deepEqual(events, [])
  assert.equal(controller.waiting, false)
})

test('fullscreen precedes landscape lock and a turn clears the prompt', async () => {
  const { controller, events, media } = device(true, true, async (mode) => {
    events.push(mode)
  })
  await controller.enter()
  assert.deepEqual(events, ['fullscreen', 'landscape'])
  assert.equal(controller.waiting, true)
  media.matches = false
  media.dispatchEvent(new Event('change'))
  assert.equal(controller.waiting, false)
  controller.leave()
  media.matches = true
  media.dispatchEvent(new Event('change'))
  assert.equal(controller.waiting, false)
})

test('an unavailable or denied lock leaves a playable escape hatch', async () => {
  for (const lock of [undefined, async () => { throw new Error('Unsupported orientation') }]) {
    const { controller, button } = device(true, true, lock)
    await controller.enter()
    assert.equal(controller.waiting, true)
    button.dispatchEvent(new Event('click'))
    assert.equal(controller.waiting, false)
    await controller.enter()
    assert.equal(controller.waiting, false)
  }
})

test('reef navigation defers fullscreen until a fresh gesture', async () => {
  const { controller, events, page, lockButton } = device(true, false, async mode => {
    events.push(mode)
  })
  await controller.enter(true)
  assert.deepEqual(events, [])
  assert.equal(lockButton.hidden, false)
  page.dispatchEvent(new Event('click'))
  await Promise.resolve()
  assert.deepEqual(events, ['fullscreen', 'landscape'])
  assert.equal(lockButton.hidden, true)
})

test('a denied orientation lock allows a second gesture', async () => {
  let attempts = 0
  const { controller, lockButton } = device(true, true, async () => {
    if (++attempts === 1) throw new Error('Gesture required')
  })
  await controller.enter()
  assert.equal(lockButton.hidden, false)
  lockButton.dispatchEvent(new Event('click'))
  await Promise.resolve()
  assert.equal(attempts, 2)
  assert.equal(lockButton.hidden, true)
})
