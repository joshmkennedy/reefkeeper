import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { Scene } from 'three'
import { battleMap, type Reef } from '../src/layout.ts'
import { buildGardenData, createGarden, gardenCollision } from '../src/garden.ts'
import { sceneryPreparer } from '../src/sceneryPrep.ts'

function mockWorker(t: TestContext) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'Worker')
  const messages: { id: number; map: Reef }[] = []
  const events = new EventTarget()
  let terminated = false
  let rejectPost = false

  class TestWorker {
    addEventListener = events.addEventListener.bind(events)

    postMessage(data: typeof messages[number]) {
      if (rejectPost) {
        throw new Error('Could not send map')
      }
      messages.push(structuredClone(data))
    }

    terminate() {
      terminated = true
    }
  }

  Object.defineProperty(globalThis, 'Worker', { configurable: true, value: TestWorker })
  t.after(() => {
    if (original) {
      Object.defineProperty(globalThis, 'Worker', original)
    } else {
      Reflect.deleteProperty(globalThis, 'Worker')
    }
  })

  return {
    messages, events,
    rejectPost() { rejectPost = true },
    terminated() { return terminated },
  }
}

test('map arrival and Defend share work and only the requested Crown chart can consume it once', async t => {
  const worker = mockWorker(t)
  const old = battleMap('crown', 3)
  const current = battleMap('crown')
  const prep = sceneryPreparer()
  const previous = prep.prepare(old)
  const arrival = prep.prepare(current)
  assert.equal(prep.prepare(current), arrival)
  await previous
  assert.equal(worker.messages.length, 2)
  const [first, second] = worker.messages
  assert.deepEqual(second.map.routes, current.routes)
  const reply = (id: number) => worker.events.dispatchEvent(new MessageEvent('message', { data: { id, prepared: { id } } }))
  reply(first.id)
  assert.equal(prep.take(old), undefined)
  reply(second.id)
  await arrival
  await prep.prepare(current)
  assert.equal(worker.messages.length, 2)
  assert.equal(prep.take(old), undefined)
  assert.deepEqual(prep.take(current), { id: second.id })
  assert.equal(prep.take(current), undefined)
})

for (const failure of ['error', 'messageerror', 'post']) {
  test('reef launch falls back to local scenery on worker ' + failure, async t => {
    const worker = mockWorker(t)
    const prep = sceneryPreparer()
    const map = battleMap('kelp')
    if (failure === 'post') {
      worker.rejectPost()
    }
    const launch = prep.prepare(map)
    if (failure !== 'post') {
      worker.events.dispatchEvent(new Event(failure))
    }
    await launch
    assert.ok(worker.terminated())
    assert.equal(prep.take(map), undefined)
    const sent = worker.messages.length
    await prep.prepare(battleMap('ember'))
    assert.equal(worker.messages.length, sent)
  })
}

test('prepared Kelp rock footprints agree with the simulation at every half-unit planting site', () => {
  const map = battleMap('kelp')
  const data = buildGardenData(structuredClone(map))
  const prepared = createGarden(new Scene(), map, data)
  const expected = gardenCollision(map)
  for (let x = -map.bounds.x; x <= map.bounds.x; x += 0.5) {
    for (let z = -map.bounds.z; z <= map.bounds.z; z += 0.5) {
      assert.equal(prepared.onRock({ x, z }), expected({ x, z }), 'Site ' + x + ', ' + z)
    }
  }
})
