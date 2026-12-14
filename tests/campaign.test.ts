import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { createCampaign } from '../src/campaign.ts'
import { reefMaps } from '../src/layout.ts'

function save(t: TestContext, initial: string | null = null) {
  let value = initial
  const storage = {
    getItem: () => value,
    setItem: (key: string, next: string) => {
      assert.equal(key, 'reefkeeper.defended')
      value = next
    },
  }
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'localStorage')
  })
  return storage
}

test('a new campaign denies locked links and cannot skip ahead', (t) => {
  save(t)
  const campaign = createCampaign(reefMaps)
  assert.equal(campaign.current, reefMaps[0])
  assert.equal(campaign.destination('temple'), reefMaps[0])
  assert.equal(campaign.destination('missing'), undefined)
  assert.equal(campaign.destination('crown'), undefined)
  campaign.win(reefMaps[2])
  assert.equal(campaign.defended, 0)
  assert.equal(campaign.takeReveal(), undefined)
})

test('each first victory reveals just the next reef once and persists through scene changes', (t) => {
  save(t)
  for (const [i, map] of reefMaps.entries()) {
    const campaign = createCampaign(reefMaps)
    assert.equal(campaign.current, map)
    assert.equal(campaign.takeReveal(), undefined)
    assert.deepEqual(reefMaps.filter(campaign.unlocked), reefMaps.slice(0, i + 1))

    campaign.win(map)
    assert.equal(campaign.defended, i + 1)
    assert.equal(campaign.takeReveal(), reefMaps[i + 1])
    assert.equal(campaign.takeReveal(), undefined)
    campaign.win(map)
    assert.equal(campaign.defended, i + 1)
    assert.equal(campaign.takeReveal(), undefined)
  }
  const completed = createCampaign(reefMaps)
  assert.equal(completed.current, reefMaps.at(-1))
  assert.equal(completed.defended, reefMaps.length)
  assert.deepEqual(reefMaps.filter(completed.unlocked), reefMaps)
})

test('winning in an older tab cannot overwrite later progress', (t) => {
  const storage = save(t)
  const campaign = createCampaign(reefMaps)
  storage.setItem('reefkeeper.defended', '3')
  campaign.win(reefMaps[0])
  assert.equal(storage.getItem(), '3')
  assert.equal(campaign.current, reefMaps[3])
})

test('invalid save data leaves the first reef playable', (t) => {
  const storage = save(t)
  for (const value of ['bad', '-1', '2.5', '6', 'Infinity']) {
    storage.setItem('reefkeeper.defended', value)
    const campaign = createCampaign(reefMaps)
    assert.deepEqual(reefMaps.filter(campaign.unlocked), [reefMaps[0]])
  }
})

test('when storage is read-only, scene reloads can still advance via history', (t) => {
  const storage = save(t, '1')
  storage.setItem = () => {
    throw new Error('No quota')
  }
  const history = {
    state: {},
    replaceState(state: object) {
      this.state = state
    },
  }
  Object.assign(globalThis, { history })
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'history')
  })

  createCampaign(reefMaps).win(reefMaps[1])
  assert.equal(createCampaign(reefMaps).current, reefMaps[2])
})
