import { legacyShop } from './legacyShop.ts'
import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { reefEncounters } from '../src/encounters.ts'
import { Expedition } from '../src/expedition.ts'
import { combatCsv, summarizeCombat } from '../src/combatStats.ts'
import type { ExpeditionResult, ShopCurrency } from '../src/expeditionTypes.ts'
import { Game } from '../src/game.ts'
import { battleMap } from '../src/layout.ts'
import { advanceLineage, availableEssence, catalystIds, discover, emptyLineage } from '../src/lineage.ts'
import { mutations } from '../src/mutations.ts'
import { openShop } from '../src/offers.ts'
import { openSave, StaleSaveError } from '../src/save.ts'
import { openers, type Opener, type Species } from '../src/species.ts'

const key = 'reefkeeper.temporary.v1'

// The short route still has an Ember shop and an opening blessing.
function emberCheckpoint(combatVersion: 2 | 3 = 3, currency: ShopCurrency = 'shells') {
  const run = new Expedition({ seed: 822477, combatVersion, shopCurrency: currency })
  const { seed, colony } = run
  colony.roster.push('spore', 'anemone')
  colony.mutations.push('stowaway')
  colony.pearls = 220
  if (currency === 'shells') {
    colony.shells = 3
  }

  run.index = 2
  run.game = new Game(battleMap('ember', combatVersion), undefined, {
    colony, combatVersion, encounters: reefEncounters('ember', seed, combatVersion),
  })
  if (combatVersion === 2) {
    run.shop = openShop({ ...colony, seed, index: run.index, wave: 1, combatVersion })
  }
  return run.snapshot()!
}

function firstBlessing(seed = 106, kind: Opener = 'coral') {
  const run = new Expedition({ seed, combatVersion: 22 })
  assert.ok(run.chooseOpener(kind))
  assert.ok(run.game.plant({ x: -4, z: -1 }, kind))
  assert.ok(run.game.plant({ x: 8, z: 0 }, kind))
  assert.ok(run.start())
  assert.ok(run.update(180))
  assert.equal(run.game.phase, 'reward')
  return run
}

function firstEvolution(kind: Opener = 'coral') {
  const run = firstBlessing(106, kind)
  while (run.game.phase === 'reward' || run.game.phase === 'build') {
    if (run.game.phase === 'reward') {
      const choice = run.game.rewards.findIndex(r => r.id === 'power' || r.id === 'haste')
      assert.ok(run.chooseBlessing(choice < 0 ? run.game.rewards.findIndex(r => r.id === 'reach') : choice))
    }
    if (run.game.wave === 4 || run.game.wave === 7) {
      const x = run.game.wave === 4 ? -9 : 10
      assert.ok(run.game.plant({ x, z: x < 0 ? 4 : 1 }, kind))
    }
    for (const turret of run.game.turrets) {
      if (turret.level < 3 && run.colony.pearls >= run.game.upgradeCost(turret)) {
        assert.ok(run.game.upgrade(turret.id))
      }
    }
    assert.ok(run.start())
    assert.ok(run.update(180))
  }
  assert.ok(run.evolution)
  return run.snapshot()!
}

test('a checkpoint commits one opener even before the first planting', async t => {
  tab(t)
  const saves = await openSave(true)
  for (const kind of openers) {
    const fresh = new Expedition()
    const other = kind === 'coral' ? 'urchin' : 'coral'
    assert.ok(fresh.chooseOpener(kind))
    await saves.write(fresh.snapshot())
    const loaded = new Expedition({ saved: (await openSave()).current.active })
    assert.deepEqual(loaded.colony.roster, [kind])
    assert.equal(loaded.chooseOpener(other), false)
    assert.equal(saves.current.profile.lineage.entries[kind], 'integrated')
    const invalid: Species[][] = [[other], [kind, other], ['clam'], ['clam', kind]]
    for (const roster of invalid) {
      const edited = loaded.snapshot()!
      edited.colony.roster = roster
      await assert.rejects(saves.write(edited), /incomplete/i)
    }
    assert.deepEqual(saves.current.active?.colony.roster, [kind])
  }
})

test('Living Battery resumes mid-recovery and reports extra strikes separately from total charges', async t => {
  tab(t)
  const saves = await openSave(true)
  const run = new Expedition({ seed: 104, combatVersion: 21 })
  assert.ok(run.chooseOpener('coral'))
  run.trackCombat()
  assert.ok(run.game.plant({ x: 12, z: 5 }, 'coral'))
  assert.ok(run.game.plant({ x: 12, z: 3 }, 'coral'))
  assert.ok(run.start())
  run.update(180)
  assert.ok(run.chooseBlessing(0))
  assert.ok(run.start())
  while (run.game.phase === 'wave' && !run.game.turrets.some(turret => turret.dischargedAt)) {
    run.update(1 / 60)
  }
  assert.equal(run.game.phase, 'wave')
  assert.ok(run.game.turrets.some(turret => turret.battery))
  await saves.write(run.snapshot())
  const loaded = new Expedition({ saved: (await openSave()).current.active })
  loaded.trackCombat()

  const invalid = run.snapshot()!
  invalid.game.towers[0].battery = 1.01
  await assert.rejects(saves.write(invalid), /incomplete data/)
  for (const dt of [0.5, 2, 180]) {
    loaded.update(dt)
    run.update(dt)
    assert.deepEqual(loaded.snapshot(), run.snapshot())
  }
  assert.ok(loaded.game.turrets.every(t => t.battery === undefined && t.dischargedAt === undefined))
  const report = loaded.game.report!.waves
  const coral = summarizeCombat(report).species[0]
  assert.ok(coral.discharges && coral.charges > coral.discharges)
  assert.equal(coral.discharges, coral.plants.reduce((n, p) => n + p.discharges!, 0))
  assert.match(combatCsv(report), /"Charges","Living Battery"/)
})

test('the next beat or critical after a live shot is unchanged on resume', async t => {
  tab(t)
  const saves = await openSave(true)
  for (const kind of ['drum', 'urchin'] as const) {
    const run = new Expedition({ seed: 80 })
    assert.ok(run.chooseOpener(kind))
    assert.ok(run.game.plant({ x: -4, z: -1 }, kind))
    assert.ok(run.start())
    while (!run.game.shots.length && run.game.phase === 'wave') {
      run.update(1 / 60)
    }
    assert.equal(run.game.shots[0]?.kind, kind)
    await saves.write(run.snapshot())
    const loaded = new Expedition({ saved: (await openSave()).current.active })
    const invalid = run.snapshot()!
    if (kind === 'drum') {
      assert.equal(loaded.game.turrets[0].beats, 1)
      invalid.game.towers[0].lastBeat = invalid.game.elapsed + 1
    } else {
      assert.equal(loaded.game.turrets[0].charge, 1)
      invalid.game.towers[0].charge = 3
    }
    await assert.rejects(saves.write(invalid), /incomplete data/)
    for (const dt of [0.15, 2, 4, 180]) {
      loaded.update(dt)
      run.update(dt)
      assert.deepEqual(loaded.snapshot(), run.snapshot())
    }
  }
})

test('the opener, its mutation and the Kelp visit persist through Temple', async t => {
  tab(t)
  const saves = await openSave(true)
  const coralCard = firstEvolution().growth!.offers.find(card => card.type === 'mutation')!
  for (const kind of ['drum', 'urchin'] as const) {
    const cleared = firstEvolution(kind)
    const card = cleared.growth!.offers.find(o => o.type === 'mutation')!
    assert.equal(card.kind, kind)
    const mutation = card.id
    await saves.write(cleared)
    const run = new Expedition({ saved: (await openSave()).current.active })
    const edited = structuredClone(cleared)
    edited.growth!.offers[2] = coralCard
    await assert.rejects(saves.write(edited), /incomplete data/)
    assert.ok(run.choose(mutation))
    assert.equal(run.index, 1)
    assert.ok(run.shop)
    await saves.write(run.snapshot())
    const loaded = new Expedition({ saved: (await openSave()).current.active })
    assert.deepEqual(loaded.colony.roster, [kind])
    assert.deepEqual(loaded.colony.mutations, [mutation])
    assert.deepEqual(loaded.shop, run.shop)
    assert.equal(loaded.chooseOpener('coral'), false)
    assert.ok(loaded.buy(loaded.shop!.offers.find(card => card.type === 'recruit')!.id))
    assert.equal(loaded.colony.roster[0], kind)
  }
})

test('a crossing resumes with exactly the remaining drag and cannot damage the same plant twice', async t => {
  tab(t)
  const store = await openSave(true)
  const run = new Expedition({ seed: 80 })
  assert.ok(run.game.plant(run.game.map.routes[0][30], 'coral'))
  assert.ok(run.start())
  run.update(0.5)
  const checkpoint = run.snapshot()!
  const [leader] = checkpoint.game.enemies
  assert.ok(leader.crossingLeft! > 0 && leader.crossingLeft! < 0.8)
  assert.equal(checkpoint.game.towers[0].hp, 90)
  await store.write(checkpoint)
  for (const time of [-0.1, NaN, 0.81]) {
    const bad = run.snapshot()!
    bad.game.enemies[0].crossingLeft = time
    await assert.rejects(store.write(bad), /incomplete data/)
  }
  const impossible = run.snapshot()!
  impossible.game.enemies[0].crossed = []
  await assert.rejects(store.write(impossible), /incomplete data/)
  const old = run.snapshot()!
  delete old.game.crossingDrag
  await assert.rejects(store.write(old), /incomplete data/)

  const loaded = new Expedition({ saved: store.current.active })
  for (const seconds of [0.05, 1, 2]) {
    run.update(seconds)
    loaded.update(seconds)
    assert.deepEqual(loaded.snapshot(), run.snapshot())
  }
})

test('the rear tally belongs to the planted Veil, survives reload and stays off older saves', async t => {
  tab(t)
  const store = await openSave(true)
  const saved = emberCheckpoint()
  saved.colony.roster = ['coral', 'veil']
  saved.colony.mutations = ['mirrorFan']
  const run = new Expedition({ saved })
  assert.ok(run.game.plant({ x: -25, z: 0 }, 'veil'))
  assert.ok(run.game.plant({ x: -26, z: 1 }, 'veil'))
  const [front, back] = run.game.turrets
  front.effectCount = 18
  back.effectCount = 62
  back.mutationHits = 23
  assert.ok(run.game.upgrade(back.id))
  await store.write(run.snapshot())

  const resumed = new Expedition({ saved: store.current.active })
  assert.deepEqual(resumed.game.turrets.map(turret => turret.mutationHits), [undefined, 23])
  const invalid = resumed.snapshot()!
  invalid.game.towers[1].mutationHits = -1
  await assert.rejects(store.write(invalid), /incomplete data/)
  const unearned = resumed.snapshot()!
  unearned.colony.mutations = []
  await assert.rejects(store.write(unearned), /incomplete data/)
})

test('a spent mark, growing crest and fed volley retain their effects across combat checkpoints', async t => {
  tab(t)
  const store = await openSave(true)
  const saved = emberCheckpoint()
  saved.colony.roster = ['coral', 'sponge', 'reed', 'clam']
  const pending = new Set(['twinSuns', 'risingCrest', 'pearlFeast'] as const)
  saved.colony.mutations = [...pending]
  const run = new Expedition({ saved })
  assert.ok(run.game.plant({ x: -25, z: 0 }, 'sponge'))
  assert.ok(run.game.plant({ x: -27, z: 2 }, 'reed'))
  assert.ok(run.game.plant({ x: -28, z: 0 }, 'clam'))
  assert.ok(run.game.plant({ x: -26, z: 1 }, 'coral'))
  assert.ok(run.start())

  const checkpoints: Expedition[] = []
  for (let frame = 0; frame < 300 && pending.size; frame++) {
    run.update(0.05)
    for (const resumed of checkpoints) {
      resumed.update(0.05)
    }

    const inFlight = {
      twinSuns: run.game.enemies.some(e => e.mark?.spentOnce),
      risingCrest: run.game.shots.some(s => s.kind === 'reed' && s.charged && s.contacts?.length),
      pearlFeast: run.game.shots.some(s => s.kind === 'clam' && s.charged),
    }
    for (const id of pending) {
      if (!inFlight[id]) {
        continue
      }

      const invalid = run.snapshot()!
      invalid.colony.mutations = invalid.colony.mutations.filter(m => m !== id)
      await assert.rejects(store.write(invalid), /incomplete data/)

      await store.write(run.snapshot())
      checkpoints.push(new Expedition({ saved: store.current.active }))
      pending.delete(id)
    }
  }
  assert.deepEqual([...pending], [])
  assert.ok(run.update(180))
  for (const resumed of checkpoints) {
    assert.ok(resumed.update(180))
    assert.deepEqual(resumed.snapshot(), run.snapshot())
  }
})

test('Long Fronds covers the wider Ember rims and keeps its actual bonus across a checkpoint', async t => {
  tab(t)
  const store = await openSave(true)
  const temple = firstBlessing(0)
  const base = temple.game.range('coral', 1)
  assert.ok(temple.chooseBlessing(temple.game.rewards.findIndex(r => r.id === 'reach')))
  assert.equal(temple.game.range('coral', 1), base + 1.3)

  const ember = new Expedition({ saved: emberCheckpoint() })
  assert.equal(ember.chooseBlessing(1), false)
  for (const point of [{ x: -6.7, z: 0.3 }, { x: 29.5, z: -1.5 }]) {
    assert.ok(ember.game.plant(point, 'coral'))
    const turret = ember.game.turrets.at(-1)!
    assert.ok(ember.game.upgrade(turret.id))
    assert.ok(ember.game.upgrade(turret.id))
  }
  assert.ok(ember.start() && ember.update(180))
  assert.equal(ember.game.phase, 'reward')
  await store.write(ember.snapshot())
  const pending = new Expedition({ saved: store.current.active })
  assert.match(pending.game.rewards[1].description, /gains 3 range/)
  assert.ok(pending.chooseBlessing(1))
  assert.equal(pending.game.wave, 2)
  assert.equal(pending.game.range('coral', 1), base + 3)
  await store.write(pending.snapshot())

  const played = new Expedition({ saved: store.current.active })
  assert.equal(played.game.range('coral', 1), base + 3)
  assert.deepEqual(played.game.blessings, pending.game.blessings)
})

test('shell checkpoints enforce grants, prices and receipts after purchases and refreshes', async t => {
  tab(t)
  const store = await openSave(true)
  const cleared = firstEvolution()
  for (const shells of [-1, 0, 2, 3.5, 4, NaN]) {
    const bad = structuredClone(cleared)
    bad.colony.shells = shells
    await assert.rejects(store.write(bad), /incomplete data/)
  }
  await store.write(cleared)
  const run = new Expedition({ saved: store.current.active })
  assert.ok(run.choose(run.evolution!.offers.find(o => o.type === 'recruit')!.id))
  assert.ok(run.refresh())
  assert.ok(run.buy(run.shop!.offers.find(o => o.type === 'recruit')!.id))
  const paid = run.snapshot()!
  assert.equal(paid.colony.shells, 0)
  await store.write(paid)
  const loaded = new Expedition({ saved: (await openSave(true)).current.active })
  assert.equal(loaded.colony.shells, 0)
  assert.equal(loaded.refresh(), false)
  assert.equal(loaded.buy(loaded.shop!.offers[0].id), false)
  for (const shells of [undefined, 1, 3]) {
    const bad = structuredClone(paid)
    bad.colony.shells = shells
    await assert.rejects(store.write(bad), /incomplete data/)
  }
  const wrongPrice = structuredClone(paid)
  wrongPrice.shop!.offers[0].price = 10
  await assert.rejects(store.write(wrongPrice), /incomplete data/)
  assert.equal(store.current.active!.colony.shells, 0)
})

test('a Tidal Shift receipt leaves the free refresh out of shell expenses, including across reloads', async t => {
  tab(t)
  const store = await openSave(true)
  const earned = advanceLineage(emptyLineage(), { roster: ['coral', 'spore'], mutations: [] }, true)
  await store.write(null, null, earned)
  assert.ok(await store.unlock('tidalShift'))
  const catalysts = store.current.profile.lineage.catalysts
  const run = new Expedition({ saved: firstEvolution(), catalysts })
  assert.ok(run.choose(run.evolution!.offers.find(o => o.type === 'recruit')!.id))
  assert.ok(run.refresh())
  await store.write(run.snapshot())
  const loaded = new Expedition({ saved: store.current.active, catalysts })
  assert.equal(loaded.refreshPrice, 1)
  assert.equal(loaded.colony.shells, 3)
  assert.ok(loaded.refresh())
  assert.equal(loaded.colony.shells, 2)
  await store.write(loaded.snapshot())
  const altered = loaded.snapshot()!
  delete altered.freeRefreshShop
  await assert.rejects(store.write(altered), /incomplete data/)
})

test('a legacy Ember visit retains its opening pick, then pays each reward once', async t => {
  tab(t)
  const store = await openSave(true)
  const shop = new Expedition({ saved: emberCheckpoint(2) })
  const balance = shop.colony.pearls
  assert.ok(shop.buy('clam'))
  assert.equal(shop.chooseBlessing(2), false)
  await store.write(shop.snapshot())

  const entered = new Expedition({ saved: store.current.active })
  assert.equal(entered.colony.pearls, balance)
  assert.equal(entered.colony.shells, 1)
  entered.enterReef()
  assert.equal(entered.game.openingBlessing, true)
  assert.equal(entered.game.plant({ x: 29, z: -1 }, 'spore'), false)
  assert.equal(entered.start(), false)
  await store.write(entered.snapshot())

  const pending = new Expedition({ saved: store.current.active })
  assert.deepEqual(pending.game.rewards.map(r => r.id), ['power', 'reach', 'harvest'])
  assert.equal(pending.chooseBlessing(5), false)
  assert.ok(pending.chooseBlessing(2))
  assert.equal(pending.game.wave, 1)
  assert.equal(pending.colony.pearls, balance + 30)
  await store.write(pending.snapshot())
  const build = new Expedition({ saved: store.current.active })
  assert.equal(build.colony.pearls, balance + 30)
  assert.equal(build.chooseBlessing(2), false)

  for (const invalid of [[], ['power', 'reach'], ['restore']] as const) {
    const changed = build.snapshot()!
    changed.game.blessings = [...invalid]
    await assert.rejects(store.write(changed), /incomplete data/)
  }
  const replayed = build.snapshot()!
  replayed.game.phase = 'reward'
  await assert.rejects(store.write(replayed), /incomplete data/)

  assert.ok(build.game.plant({ x: 29, z: -1 }, 'spore'))
  assert.ok(build.game.upgrade(1) && build.game.upgrade(1))
  assert.ok(build.game.plant({ x: 31, z: -1 }, 'anemone'))
  assert.ok(build.game.upgrade(2))
  assert.ok(build.start())
  assert.equal(build.update(4), false)
  await store.write(build.snapshot())
  const midWave = new Expedition({ saved: store.current.active })
  assert.deepEqual(midWave.snapshot(), build.snapshot())

  let drops = 0
  midWave.game.observe = (event, fields) => {
    if (event === 'kill') {
      drops += Number(fields.earned)
    }
  }
  const before = midWave.colony.pearls
  assert.ok(midWave.update(180))
  assert.equal(midWave.game.wave, 2)
  assert.equal(midWave.game.phase, 'build')
  assert.equal(midWave.colony.pearls, before + drops + 30)
  assert.equal(midWave.chooseBlessing(0), false)
  await store.write(midWave.snapshot())
  const second = new Expedition({ saved: store.current.active })
  assert.ok(second.game.upgrade(2))
  assert.ok(second.start())
  assert.ok(second.update(180))
  await store.write(second.snapshot())
  const gift = new Expedition({ saved: store.current.active })
  assert.deepEqual(gift.game.rewards.map(r => r.id), ['haste', 'power', 'restore'])
  assert.ok(gift.chooseBlessing(0))
  await store.write(gift.snapshot())
  const last = new Expedition({ saved: store.current.active })
  assert.equal(last.game.wave, 3)
  assert.deepEqual(last.game.blessings.map(r => r.id), ['harvest', 'haste'])
})

test('a short expedition keeps its original prices and route after entering a new reef', async t => {
  tab(t)
  const store = await openSave(true)
  const temple = new Expedition({ seed: 106, combatVersion: 2 })
  assert.ok(temple.game.plant({ x: -9, z: 6 }, 'coral'))
  assert.ok(temple.game.plant({ x: 9, z: -3 }, 'coral'))
  assert.ok(temple.start())
  assert.ok(temple.update(180))
  assert.ok(temple.chooseBlessing(2))
  assert.ok(temple.game.upgrade(1))
  assert.equal(temple.colony.pearls, 42)
  await store.write(temple.snapshot())

  const loaded = new Expedition({ saved: store.current.active })
  assert.equal(loaded.game.upgradeCost(loaded.game.turrets[1]), 30)
  assert.equal(loaded.game.upgradeCost(loaded.game.turrets[0]), 42)
  assert.ok(loaded.game.upgrade(1))
  assert.equal(loaded.colony.pearls, 0)
  assert.ok(loaded.start())
  assert.ok(loaded.update(180))
  assert.ok(loaded.choose(loaded.evolution!.offers[0].id))
  await store.write(loaded.snapshot())

  const kelp = new Expedition({ saved: store.current.active })
  assert.equal(kelp.colony.shells, 3)
  assert.deepEqual(kelp.route, ['temple', 'kelp', 'ember'])
  assert.equal(kelp.game.map.routes.length, 1)
  assert.equal(kelp.game.waveCount, 3)
  assert.equal(kelp.game.upgradeCost({ kind: 'coral', level: 1 }), 30)
  assert.equal(kelp.game.upgradeCost({ kind: 'coral', level: 2 }), 42)
})

test('an existing Ember checkpoint keeps the original prices, speed and blessing timing', async t => {
  tab(t)
  const store = await openSave(true)
  const legacy = emberCheckpoint(2, 'pearls')
  delete legacy.game.combatVersion
  delete legacy.game.crossingDrag
  legacy.game.phase = 'build'
  legacy.shop = openShop({ seed: legacy.seed, index: legacy.index, wave: 1, combatVersion: 1,
    roster: legacy.colony.roster, mutations: legacy.colony.mutations })
  await store.write(legacy)
  const run = new Expedition({ saved: store.current.active })
  assert.equal(run.game.combatVersion, 1)
  assert.ok(run.buy('clam'))
  run.enterReef()
  assert.equal(run.game.stats('clam', 1).cooldown, 2.4)
  assert.equal(run.game.upgradeCost({ kind: 'clam', level: 1 }), 20)
  assert.ok(run.game.plant({ x: 29, z: -1 }, 'spore'))
  assert.ok(run.game.upgrade(1) && run.game.upgrade(1))
  assert.ok(run.game.plant({ x: 31, z: -1 }, 'anemone'))
  assert.ok(run.start())
  assert.ok(run.update(180))
  assert.equal(run.game.phase, 'reward')
  const before = run.game.range('coral', 1)
  assert.ok(run.chooseBlessing(1))
  assert.equal(run.game.wave, 2)
  assert.equal(run.game.range('coral', 1), before + 1.3)
})

test('a pending shell shop updates old support wording without rerolling or clearing receipts', async t => {
  tab(t)
  const store = await openSave(true)
  const run = new Expedition({ saved: emberCheckpoint(2) })
  assert.ok(run.buy('clam'))
  const before = run.snapshot()!
  const early = structuredClone(before)
  const support = early.shop!.offers.find(offer => offer.id === 'reach')!
  support.description = 'All turrets gain 1 unit of range next wave.'
  await store.write(early)
  const saved = (await openSave()).current.active
  assert.deepEqual(saved, before)
  assert.ok(new Expedition({ saved }).buy('reach'))

  support.description = 'All turrets gain 100 units of range next wave.'
  await assert.rejects(store.write(early), /incomplete data/)
})

test('a legacy final shop preserves both generations of pearl prices through purchase and refresh', async t => {
  tab(t)
  const store = await openSave(true)
  for (const old of [true, false]) {
    const snapshot = emberCheckpoint(2, 'pearls')
    if (old) {
      snapshot.shop = openShop({ seed: snapshot.seed, index: snapshot.index, wave: 1, combatVersion: 1,
        roster: snapshot.colony.roster, mutations: snapshot.colony.mutations })
    }
    const mutation = snapshot.shop!.offers.find(card => card.type === 'mutation')!
    const wrong = structuredClone(snapshot)
    wrong.shop!.offers.find(card => card.id === mutation.id)!.price = old ? 10 : 30
    await assert.rejects(store.write(wrong), /incomplete data/)

    await store.write(snapshot)
    const run = new Expedition({ saved: store.current.active })
    const pearls = run.colony.pearls
    const price = old ? 30 : 10
    assert.ok(run.buy(mutation.id))
    assert.equal(run.colony.pearls, pearls - price)
    assert.ok(run.refresh())
    await store.write(run.snapshot())
    const next = new Expedition({ saved: store.current.active })
    assert.equal(next.colony.pearls, pearls - price - 5)
    assert.equal(next.buy(mutation.id), false)
    assert.ok(next.shop!.offers.some(o => o.id === mutation.id && o.price === price))
    for (const card of next.shop!.offers) {
      if (card.type === 'support') {
        assert.equal(card.price, old ? 15 : 5)
      }
    }
  }
})

const victory: ExpeditionResult = {
  outcome: 'won', reason: 'victory', index: 2, wave: 3, pearls: 60, health: 10,
  roster: ['coral', 'anemone'], mutations: ['conductiveTide'],
}

function tab(t: TestContext) {
  const values = new Map<string, string>()
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  }
  for (const [key, value] of Object.entries({ sessionStorage: storage, localStorage: storage, history: { state: { defended: 2 } } })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => {
      if (original) {
        Object.defineProperty(globalThis, key, original)
      } else {
        Reflect.deleteProperty(globalThis, key)
      }
    })
  }
  return storage
}

test('old victories are recorded once and cannot grant direct access to later reefs', async t => {
  const storage = tab(t)
  storage.setItem('reefkeeper.defended', '7')
  const first = await openSave(true)
  assert.equal(first.current.profile.legacyDefended, 2)
  assert.equal(availableEssence(first.current.profile.lineage), 0)
  assert.equal(first.current.active, null)
  storage.setItem('reefkeeper.defended', '5')

  const reopened = await openSave()
  assert.equal(reopened.temporary, true)
  assert.equal(reopened.current.profile.legacyDefended, 2)
  assert.equal(storage.getItem('reefkeeper.defended'), '5')
  assert.equal(new Expedition({ saved: reopened.current.active ?? undefined }).game.map.id, 'temple')
})

test('a stale tab cannot resurrect a lost attempt, even at the same reef and wave', async t => {
  tab(t)
  const writer = await openSave(true)
  const expedition = new Expedition({ seed: 42 })
  const living = expedition.snapshot()!
  await writer.write(living)
  const other = await openSave()
  const outcome: ExpeditionResult = {
    outcome: 'lost', reason: 'seed', index: 0, wave: 1, pearls: 0,
    health: 0, roster: ['coral'], mutations: [],
  }
  await writer.write(null, outcome)
  await assert.rejects(other.check(), StaleSaveError)
  await assert.rejects(other.write(living), StaleSaveError)

  const restored = await openSave()
  assert.equal(restored.current.active, null)
  assert.deepEqual(restored.current.lastResult, outcome)
  assert.equal(restored.current.revision, 2)
})

test('queue captures immutable snapshots and keeps the previous checkpoint through failed writes', async t => {
  const storage = tab(t)
  const saves = await openSave(true)
  const initial = new Expedition({ seed: 7 }).snapshot()!
  const first = saves.write(initial)
  initial.colony.pearls = -1
  const rejected = saves.write(initial)
  await first
  await assert.rejects(rejected, /incomplete data/)
  assert.equal(saves.current.active?.colony.pearls, 60)
  assert.equal(saves.current.revision, 1)

  const normal = storage.setItem
  initial.colony.pearls = 30
  storage.setItem = () => { throw new Error('Storage quota') }
  await assert.rejects(saves.write(initial), /quota/)
  assert.equal((await openSave()).current.active?.colony.pearls, 60)
  storage.setItem = normal
  await Promise.all([saves.write(initial), saves.check()])
  assert.equal(saves.current.active?.colony.pearls, 30)
  assert.equal(saves.current.revision, 2)
})

test('invalid turret ownership and unknown save versions cannot replace a valid expedition', async t => {
  const storage = tab(t)
  const saves = await openSave(true)
  const expedition = new Expedition({ seed: 1 })
  assert.ok(expedition.game.plant({ x: -4, z: -1 }, 'coral'))
  const snapshot = expedition.snapshot()!
  await saves.write(snapshot)

  snapshot.colony.destroyed.push({ plantId: snapshot.game.towers[0].plantId!, paid: 30, kind: 'coral', level: 1, target: 'first' })
  await assert.rejects(saves.write(snapshot), /incomplete data/)
  assert.equal((await openSave()).current.active?.colony.destroyed.length, 0)

  const future = JSON.stringify({ ...saves.current, schema: 3 })
  storage.setItem(key, future)
  await assert.rejects(openSave(), /another version/)
  assert.equal(storage.getItem(key), future)
})

test('v1 shop wording and pending evolution survive the terminology change', async t => {
  const storage = tab(t)
  const expedition = new Expedition({ seed: 80, combatVersion: 2 })
  expedition.game.plant({ x: -4, z: -1 }, 'coral')
  expedition.game.plant({ x: 8, z: 0 }, 'coral')
  expedition.start()
  expedition.update(120)
  assert.ok(expedition.chooseBlessing(0))
  legacyShop(expedition)
  const serialized = JSON.stringify({
    schema: 1, rulesVersion: 1, revision: 9,
    profile: { legacyDefended: 4, discoveries: ['spore', 'power', 'eel'] },
    active: expedition.snapshot(), lastResult: null,
  })
  assert.match(serialized, /All turrets /)
  storage.setItem(key, serialized.replaceAll('All turrets ', 'All defenses '))
  const reopened = await openSave()
  assert.equal(reopened.current.schema, 2)
  assert.equal(reopened.current.profile.legacyDefended, 4)
  assert.deepEqual(reopened.current.profile.lineage.entries, { coral: 'integrated', spore: 'discovered' })
  assert.equal(reopened.current.revision, 10)
  assert.equal((await openSave()).current.revision, 10)
  const resumed = new Expedition({ saved: reopened.current.active })
  assert.deepEqual(resumed.shop, JSON.parse(serialized).active.shop)
  assert.equal(resumed.game.turrets.length, 2)
  resumed.game.upgrade(resumed.game.turrets[0].id)
  resumed.start()
  resumed.update(120)
  storage.setItem(key, JSON.stringify({ ...JSON.parse(serialized), active: resumed.snapshot() }))
  const pending = (await openSave()).current
  assert.deepEqual(pending.active?.growth?.offers.map(card => card.id), ['spore', 'reed', 'stormRelay'])
  assert.deepEqual(pending.profile.lineage, reopened.current.profile.lineage)
  const restored = new Expedition({ saved: pending.active })
  assert.ok(restored.choose('spore'))
  assert.equal(restored.game.map.id, 'kelp')
})

test('a legacy mid-wave reload preserves the simulation, shop purchases, pending evolution and next reef', async t => {
  tab(t)
  const saves = await openSave(true)
  const original = new Expedition({ seed: 120, combatVersion: 2 })
  assert.ok(original.game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(original.game.plant({ x: -1, z: 1 }, 'coral'))
  assert.ok(original.start())
  while (original.game.phase === 'wave' && !original.game.turrets.some(turret => turret.charge)) {
    original.update(0.067)
  }
  const wave = original.snapshot()!
  assert.ok(wave.game.shots.length && wave.game.towers.some(turret => turret.charge))
  await saves.write(wave)

  const resumed = new Expedition({ saved: (await openSave()).current.active })
  original.update(120)
  while (resumed.game.phase === 'wave') {
    resumed.update(0.3)
  }
  assert.deepEqual(resumed.snapshot(), original.snapshot())

  assert.ok(resumed.chooseBlessing(0))
  legacyShop(resumed)
  const support = resumed.shop!.offers.find(card => card.type === 'support')!
  assert.ok(resumed.buy(support.id))
  assert.ok(resumed.refresh())
  await saves.write(resumed.snapshot())
  const shopping = new Expedition({ saved: (await openSave()).current.active })
  assert.equal(shopping.shop?.roll, 1)
  assert.equal(shopping.buy(support.id), false)
  assert.equal(shopping.colony.pearls, resumed.colony.pearls)
  assert.ok(shopping.start())
  shopping.update(120)
  assert.ok(shopping.evolution)
  await saves.write(shopping.snapshot())

  const evolution = new Expedition({ saved: (await openSave()).current.active })
  assert.deepEqual(evolution.evolution, shopping.evolution)
  assert.equal(evolution.colony.pearls, shopping.colony.pearls)
  assert.ok(evolution.choose('spore'))
  await saves.write(evolution.snapshot())
  const next = new Expedition({ saved: (await openSave()).current.active })
  assert.equal(next.game.map.id, 'kelp')
  assert.deepEqual(next.colony.roster, ['coral', 'spore'])
  assert.deepEqual(next.colony.reserve, [])
  assert.equal(next.choose('spore'), false)
})

test('invalid live timers, altered prices and mismatched visits cannot replace the checkpoint', async t => {
  tab(t)
  const saves = await openSave(true)
  const expedition = new Expedition({ seed: 34, combatVersion: 2 })
  assert.ok(expedition.game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(expedition.start())
  await saves.write(expedition.snapshot())
  const wave = expedition.snapshot()!
  wave.game.queue[0].at = NaN
  await assert.rejects(saves.write(wave), /incomplete data/)
  expedition.update(120)
  assert.ok(expedition.chooseBlessing(0))
  legacyShop(expedition)
  const cheap = expedition.snapshot()!
  cheap.shop!.offers[0].price = 0
  await assert.rejects(saves.write(cheap), /incomplete data/)
  const wrongShop = expedition.snapshot()!
  wrongShop.shop!.id = '34:1:1'
  await assert.rejects(saves.write(wrongShop), /incomplete data/)
  assert.equal(saves.current.revision, 1)
})

test('a denied temporary read cannot initialize a fresh record over an existing expedition', async t => {
  const storage = tab(t)
  const saves = await openSave(true)
  const expedition = new Expedition({ seed: 7 })
  await saves.write(expedition.snapshot())
  const getItem = storage.getItem
  storage.getItem = () => { throw new Error('Read blocked') }
  await assert.rejects(openSave(true), /Read blocked/)
  storage.getItem = getItem
  const retry = await openSave()
  assert.equal(retry.current.active?.id, expedition.id)
  assert.equal(retry.current.revision, 1)
})

test('migration credits only a recorded victory and leaves an unreadable legacy record untouched', async t => {
  const storage = tab(t)
  const legacy = {
    schema: 1, rulesVersion: 1, revision: 3, active: null,
    profile: { legacyDefended: 5, discoveries: [] }, lastResult: victory,
  }
  const malformed = JSON.stringify({ ...legacy, lastResult: { ...victory, health: 11 } })
  storage.setItem(key, malformed)
  await assert.rejects(openSave(), /incomplete data/)
  assert.equal(storage.getItem(key), malformed)

  storage.setItem(key, JSON.stringify(legacy))
  const save = await openSave()
  assert.deepEqual(save.current.profile.lineage.entries, {
    coral: 'flourished', anemone: 'flourished', conductiveTide: 'flourished',
  })
  assert.equal(availableEssence(save.current.profile.lineage), 18)
  assert.equal(await save.unlock('resilience'), true)
  const resumed = await openSave()
  assert.deepEqual(resumed.current.lastResult, victory)
  assert.equal(availableEssence(resumed.current.profile.lineage), 4)
  assert.equal(await resumed.unlock('tidalShift'), false)
})

test('only the three recorded expedition finishes can award a recorded victory', async t => {
  tab(t)
  const saves = await openSave(true)
  const crown = { ...victory, index: 4, wave: 5 }
  for (const result of [victory, { ...crown, wave: 10 }, crown]) {
    await saves.write(null, result)
    assert.deepEqual((await openSave()).current.lastResult, result)
  }
  for (const [index, wave] of [[2, 5], [3, 5], [4, 4], [4, 6], [4, 9], [4, 11], [5, 5]]) {
    await assert.rejects(saves.write(null, { ...victory, index, wave }), /incomplete data/)
  }
  assert.deepEqual((await openSave()).current.lastResult, crown)
})

test('new sightings survive abandonment and a late checkpoint cannot undo milestones or spend Essence', async t => {
  tab(t)
  const saves = await openSave(true)
  const active = new Expedition({ seed: 14 }).snapshot()!
  await saves.write(active)
  const illegal = structuredClone(active)
  illegal.freeRefreshShop = '14:0:2'
  await assert.rejects(saves.write(illegal), /incomplete data/)
  const enhanced = new Expedition({ catalysts: ['resilience'] })
  await assert.rejects(saves.write(enhanced.snapshot()), /incomplete data/)
  const before = saves.current.profile.lineage
  const seen = discover(before, ['anemone', 'spore'])
  await saves.write(active, null, seen)
  await assert.rejects(saves.write(active, null, before))
  await saves.write(null)
  const reloaded = await openSave()
  assert.deepEqual(reloaded.current.profile.lineage, seen)
  assert.equal(availableEssence(seen), 5)

  await reloaded.write(null, victory)
  const lineage = reloaded.current.profile.lineage
  await assert.rejects(reloaded.write(null, null, { ...lineage, catalysts: ['tidalShift'] }))
  assert.equal(availableEssence((await openSave()).current.profile.lineage), 19)
})

test('Catalyst purchases serialize with checkpoints and cannot double-spend after a retry or stale write', async t => {
  const storage = tab(t)
  const saves = await openSave(true)
  assert.equal(await saves.unlock('tidalShift'), false)
  assert.equal(await saves.unlock('unknown'), false)
  await saves.write(null, victory)
  await saves.write(new Expedition().snapshot())
  assert.equal(await saves.unlock('tidalShift'), false)
  const stale = await openSave()
  const original = storage.setItem
  storage.setItem = () => { throw new Error('Storage quota') }
  await assert.rejects(saves.write(null, victory), /quota/)
  assert.equal(await saves.unlock('tidalShift'), false)
  storage.setItem = original
  await saves.write(null, victory)
  storage.setItem = () => { throw new Error('Storage quota') }
  await assert.rejects(saves.unlock('tidalShift'), /quota/)
  assert.equal(saves.current.revision, 3)
  storage.setItem = original
  const competing = await openSave()
  const results = await Promise.all([saves.unlock('tidalShift'), saves.unlock('tidalShift')])
  assert.deepEqual(results, [true, false])
  await assert.rejects(competing.unlock('nutrientUpwelling'), StaleSaveError)
  await assert.rejects(stale.write(null), StaleSaveError)

  const saved = (await openSave()).current
  assert.equal(saved.revision, 4)
  assert.equal(availableEssence(saved.profile.lineage), 8)
  assert.deepEqual(saved.profile.lineage.catalysts, ['tidalShift'])
})

test('all five Catalysts survive a reload with one free refresh, three health recovered and four offers', async t => {
  tab(t)
  const saves = await openSave(true)
  const roster = ['coral', 'anemone', 'spore']
  const earned = Object.entries(mutations).filter(([, ability]) => ability.requires.every(k => roster.includes(k)))
  // This version 2 save earned exactly enough to spend its last Essence.
  const original = earned.filter(([, ability]) => !('since' in ability))
  const complete = advanceLineage(emptyLineage(), { roster, mutations: original.map(([id]) => id) }, true)
  await saves.write(null, victory, complete)
  for (const id of catalystIds) {
    assert.equal(await saves.unlock(id), true)
  }
  const { lineage } = saves.current.profile
  assert.equal(availableEssence(lineage), 0)
  const expedition = new Expedition({ seed: 80, combatVersion: 2, catalysts: lineage.catalysts })
  assert.equal(expedition.colony.health, 11)
  assert.equal(expedition.colony.pearls, 70)
  expedition.game.plant({ x: -4, z: -1 }, 'coral')
  expedition.game.plant({ x: 8, z: 0 }, 'coral')
  expedition.start()
  expedition.update(120)
  assert.ok(expedition.chooseBlessing(0))
  legacyShop(expedition)
  assert.ok(expedition.refresh())
  await saves.write(expedition.snapshot())
  const malformed = expedition.snapshot()!
  malformed.freeRefreshShop = '80:1:1'
  await assert.rejects(saves.write(malformed), /incomplete data/)
  delete malformed.freeRefreshShop
  await assert.rejects(saves.write(malformed), /incomplete data/)

  const restored = (await openSave()).current
  const resumed = new Expedition({ saved: restored.active, catalysts: restored.profile.lineage.catalysts })
  assert.equal(resumed.refreshPrice, 5)
  resumed.game.upgrade(resumed.game.turrets[0].id)
  resumed.colony.health = 7
  resumed.start()
  resumed.update(120)
  await saves.write(resumed.snapshot())
  const pending = (await openSave()).current.active!
  assert.equal(pending.growth?.offers.length, 4)
  assert.equal(pending.growth?.healed, 3)
  assert.equal(pending.freeRefreshShop, '80:0:2')

  await saves.write(null, { ...victory, health: 11 })
  assert.equal((await openSave()).current.lastResult?.health, 11)
})

test('defeat keeps discoveries and integrations without awarding Flourished or carrying the roster forward', async t => {
  tab(t)
  const saves = await openSave(true)
  const seen = discover(emptyLineage(), ['spore', 'anemone', 'stormRelay'])
  const loss: ExpeditionResult = {
    outcome: 'lost', reason: 'seed', index: 1, wave: 3, pearls: 29, health: 0,
    roster: ['coral', 'spore'], mutations: ['stowaway'],
  }
  await saves.write(null, loss, seen)

  const resumed = await openSave()
  const lineage = resumed.current.profile.lineage
  assert.equal(availableEssence(lineage), 11)
  assert.deepEqual(lineage.entries, {
    coral: 'integrated', spore: 'integrated', stowaway: 'integrated',
    anemone: 'discovered', stormRelay: 'discovered',
  })
  assert.ok(await resumed.unlock('tidalShift'))
  const next = new Expedition({ catalysts: resumed.current.profile.lineage.catalysts })
  await resumed.write(next.snapshot())
  const saved = (await openSave()).current
  assert.equal(availableEssence(saved.profile.lineage), 1)
  assert.deepEqual(saved.active?.colony.roster, ['coral'])
  assert.deepEqual(saved.active?.colony.mutations, [])
  assert.deepEqual(saved.profile.lineage.entries, lineage.entries)
})

test('a pre-redesign checkpoint finishes its original chart and continues on the short route', async t => {
  tab(t)
  const saves = await openSave(true)
  const old = new Expedition({ seed: 80, combatVersion: 1 }).snapshot()!
  delete old.chartVersion
  old.game.encounters = [1, 2]
  const original = new Expedition({ saved: old })
  assert.ok(original.game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(original.game.plant({ x: 8, z: 0 }, 'coral'))
  assert.ok(original.start())
  original.update(2)
  await saves.write(original.snapshot())
  const loaded = new Expedition({ saved: (await openSave()).current.active })
  assert.equal(loaded.game.map.previous, true)
  assert.deepEqual(loaded.snapshot(), original.snapshot())
  loaded.update(180)
  assert.ok(loaded.chooseBlessing(0))
  assert.ok(loaded.game.upgrade(loaded.game.turrets[0].id))
  assert.ok(loaded.start())
  loaded.update(180)
  assert.ok(loaded.choose('spore'))
  assert.equal(loaded.snapshot()?.chartVersion, 2)
  assert.deepEqual(loaded.game.map.entries[0], { x: -25, z: -25 })
  await saves.write(loaded.snapshot())
  assert.deepEqual(new Expedition({ saved: (await openSave()).current.active }).snapshot(), loaded.snapshot())
})

test('pending blessings survive a save, apply once and expire at the reef boundary', async t => {
  tab(t)
  const saves = await openSave(true)
  const run = firstBlessing()
  assert.equal(run.start(), false)
  await saves.write(run.snapshot())

  const pending = new Expedition({ saved: (await openSave()).current.active })
  assert.deepEqual(pending.game.rewards, run.game.rewards)
  const balance = pending.colony.pearls
  const harvest = pending.game.rewards.findIndex(r => r.id === 'harvest')
  assert.ok(pending.chooseBlessing(harvest))
  assert.equal(pending.chooseBlessing(harvest), false)
  await saves.write(pending.snapshot())
  const paid = new Expedition({ saved: (await openSave()).current.active })
  assert.equal(paid.colony.pearls, balance + 30)
  assert.equal(paid.game.phase, 'build')
  assert.equal(paid.game.wave, 2)

  const invalid = paid.snapshot()!
  invalid.game.blessings = ['reach']
  await assert.rejects(saves.write(invalid), /incomplete data/)
  invalid.game.blessings = ['power', 'power']
  await assert.rejects(saves.write(invalid), /incomplete data/)

  assert.ok(run.chooseBlessing(run.game.rewards.findIndex(r => r.id === 'power')))
  await saves.write(run.snapshot())
  const empowered = new Expedition({ saved: (await openSave()).current.active })
  assert.equal(empowered.game.stats('coral', 1).damage, 8 * 1.2)
  assert.ok(empowered.start())
  assert.ok(empowered.update(180))
  assert.equal(empowered.game.phase, 'build')
  assert.equal(empowered.game.wave, 3)
  assert.equal(empowered.chooseBlessing(0), false)
  await saves.write(empowered.snapshot())
  const ready = new Expedition({ saved: (await openSave()).current.active })
  assert.deepEqual(ready.snapshot(), empowered.snapshot())

  const skipped = ready.snapshot()!
  skipped.game.wave = 2
  skipped.game.phase = 'reward'
  await assert.rejects(saves.write(skipped), /incomplete data/)

  const next = new Expedition({ saved: firstEvolution() })
  assert.ok(next.choose(next.evolution!.offers[0].id))
  assert.equal(next.game.stats('coral', 1).damage, 8)
  assert.deepEqual(next.game.blessings, [])
})

async function browserSession(t: TestContext) {
  const url = 'https://example.org/'
  const page = {
    location: new URL(url),
    document: { querySelector: () => ({}) },
  }
  Object.assign(history, { replaceState() {} })
  Object.assign(globalThis, page)
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'location')
    Reflect.deleteProperty(globalThis, 'document')
  })
  const session = await import('../src/session.ts')
  await session.prepareScene()
  return session
}

test('only the first committed expedition can resume the tutorial, including before the first planting', async t => {
  tab(t)
  history.state.defended = 0
  await openSave(true)
  const session = await browserSession(t)
  const first = new Expedition()
  assert.equal(session.tutorial, undefined)
  session.beginTutorial(first)
  assert.equal(await session.saveArrival(first), true)
  await session.prepareScene()
  assert.deepEqual(session.tutorial, { expeditionId: first.id, inspected: false })

  assert.ok(first.game.plant({ x: -4, z: -1 }, 'coral'))
  session.advanceTutorial(first, 'inspect')
  assert.equal(await session.saveArrival(first), true)
  await session.prepareScene()
  assert.deepEqual(session.tutorial, { expeditionId: first.id, inspected: true })

  session.advanceTutorial(first, 'skip')
  assert.equal(await session.saveArrival(first), true)
  await session.prepareScene()
  assert.equal(session.tutorial, undefined)
  assert.equal(session.savedExpedition()?.game.towers.length, 1)
  session.beginTutorial(new Expedition())
  assert.equal(session.tutorial, undefined)
})

test('a restart during the first write cannot claim the guide twice', async t => {
  tab(t)
  history.state.defended = 0
  await openSave(true)
  const session = await browserSession(t)
  const first = new Expedition()
  session.beginTutorial(first)
  assert.ok(session.tutorial)
  session.checkpoint(first)
  const restart = new Expedition()
  session.beginTutorial(restart)
  assert.equal(session.tutorial, undefined)
  assert.equal(await session.saveArrival(restart), true)
  await session.prepareScene()
  assert.equal(session.tutorial, undefined)
  assert.equal(session.savedExpedition()?.id, restart.id)
})

test('old victories and existing saves without guide progress never start a tutorial', async t => {
  tab(t)
  const save = await openSave(true)
  const session = await browserSession(t)
  session.beginTutorial(new Expedition())
  assert.equal(session.tutorial, undefined)
  await save.write(new Expedition().snapshot())
  await session.prepareScene()
  assert.equal(session.tutorial, undefined)
  session.beginTutorial(new Expedition())
  assert.equal(session.tutorial, undefined)
})

test('an evolution saves the new reef in place even with the previous checkpoint in flight', async t => {
  tab(t)
  const store = await openSave(true)
  const run = new Expedition({ saved: firstEvolution() })
  const session = await browserSession(t)
  session.checkpoint(run)
  const offer = run.evolution!.offers[0]
  const blocked = { x: -8, z: -5 }
  assert.ok(run.choose(offer.id, p => p.x === blocked.x && p.z === blocked.z))
  const arrival = session.saveArrival(run)
  assert.ok(session.changingReef)
  assert.ok(await arrival)
  assert.equal(session.changingReef, false)
  assert.equal(location.href, 'https://example.org/')
  assert.deepEqual(session.savedExpedition(), run.snapshot())
  assert.equal(run.game.map.id, 'kelp')
  assert.equal(run.game.placementError(blocked, 'coral'), 'Move off the rocks')
  assert.equal(run.game.placementError({ x: 10, z: 4 }, 'coral'), null)
  const reopened = await openSave()
  assert.deepEqual(reopened.current.active, run.snapshot())
  reopened.close()
  store.close()
})
