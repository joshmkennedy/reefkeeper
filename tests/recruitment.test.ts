import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Expedition } from '../src/expedition.ts'
import { discover } from '../src/lineage.ts'
import { species } from '../src/species.ts'
import { openSave } from '../src/save.ts'
import { openShop, refreshShop, type Context } from '../src/offers.ts'
import { currentCombatVersion } from '../src/expeditionTypes.ts'

test('a refreshed Kelp shelf can show any of the other six eligible recruits after each opener', () => {
  const ctx: Context = {
    seed: 106, index: 1, wave: 1, roster: ['coral', 'anemone'], mutations: [],
    pearls: 135, shells: 3, coralPair: true, combatVersion: currentCombatVersion,
  }
  const legacy = { ...ctx, combatVersion: 4 as const }
  assert.deepEqual(openShop({ ...ctx, combatVersion: 10 }), openShop(legacy))
  assert.deepEqual(openShop(ctx).offers.filter(c => c.type !== 'mutation'),
    openShop(legacy).offers.filter(c => c.type !== 'mutation'))
  const old = refreshShop({ ...legacy, shells: 2 }, openShop(legacy))
  assert.deepEqual(old?.offers.map(c => c.id), ['deepHold', 'reed', 'conductiveTide'])

  const transitions = new Map<string, Map<string, number>>()
  for (let seed = 0; seed < 10000; seed++) {
    const shelf = openShop({ ...ctx, seed })
    const next = refreshShop({ ...ctx, seed, shells: 2 }, shelf)
    const from = shelf.offers.find(c => c.type === 'recruit')!.id
    const to = next!.offers.find(c => c.type === 'recruit')!.id
    assert.notEqual(from, to)
    const counts = transitions.get(from) ?? new Map<string, number>()
    counts.set(to, (counts.get(to) ?? 0) + 1)
    transitions.set(from, counts)
  }
  assert.equal(transitions.size, 7)
  for (const [from, counts] of transitions) {
    assert.equal(counts.size, 6)
    const total = [...counts.values()].reduce((sum, n) => sum + n, 0)
    for (const [to, n] of counts) {
      // A wide margin around 1/6 catches the old 0% and 50% transitions.
      assert.ok(n / total > 0.10 && n / total < 0.24, from + ' to ' + to)
    }
  }
})

function reclaimTemple(shopCurrency: 'shells' | 'pearls' = 'shells') {
  const run = new Expedition({ seed: 48, shopCurrency, combatVersion: 2 })
  assert.ok(run.game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(run.game.plant({ x: 8, z: 0 }, 'coral'))
  assert.ok(run.start())
  assert.ok(run.update(180))
  assert.ok(run.chooseBlessing(0))
  assert.ok(!run.shop?.offers.some(card => card.type === 'recruit'))
  assert.ok(run.start())
  assert.ok(run.update(180))
  assert.ok(run.evolution)
  return run
}

test('a paid recruit joins the roster immediately and costs extra to plant', () => {
  const run = reclaimTemple()
  const free = run.evolution!.offers.find(card => card.type === 'recruit')!
  const balance = run.colony.pearls
  assert.ok(run.choose(free.id))
  assert.equal(run.colony.pearls, balance)

  const visit = run.shop!
  const slot = visit.offers.findIndex(card => card.type === 'recruit')
  const paid = visit.offers[slot]
  assert.ok(paid.kind)
  assert.notEqual(paid.id, free.id)
  const site = { x: -8, z: -5 }
  assert.equal(run.game.plant(site, paid.kind), false)
  assert.ok(run.buy(paid.id))
  assert.equal(run.buy(paid.id), false)
  assert.deepEqual(run.colony.roster, ['coral', free.kind, paid.kind])
  assert.equal(paid.price, 2)
  assert.equal(run.colony.shells, 1)
  assert.equal(run.colony.pearls, balance)
  assert.equal(run.game.turrets.length, 0)
  assert.ok(run.game.plant(site, paid.kind))
  assert.equal(run.colony.pearls, balance - species[paid.kind].cost)

  const resumed = new Expedition({ saved: run.snapshot() })
  assert.equal(run.refresh(), false)
  assert.equal(resumed.refresh(), false)
  assert.equal(resumed.colony.shells, 1)
  assert.deepEqual(run.shop, resumed.shop)
  assert.deepEqual(resumed.shop!.offers[slot], paid)
  assert.deepEqual(resumed.shop!.sold, [paid.id])
  assert.equal(resumed.buy(paid.id), false)
})

test('free and paid recruits share three slots and purchased cards survive a legacy full-roster refresh', () => {
  const run = reclaimTemple('pearls')
  assert.ok(run.choose('spore'))
  assert.ok(run.buy('veil'))
  assert.ok(run.refresh())
  assert.ok(run.buy('clam'))
  assert.deepEqual(run.colony.roster, ['coral', 'spore', 'veil', 'clam'])

  const resumed = new Expedition({ saved: run.snapshot() })
  assert.ok(resumed.refresh())
  const visit = resumed.shop!
  assert.deepEqual(visit.sold, ['veil', 'clam'])
  assert.ok(visit.offers.every(card => card.type !== 'recruit' || visit.sold.includes(card.id)))
  assert.ok(resumed.game.plant({ x: -8, z: -5 }, 'clam'))
  assert.ok(resumed.sell(resumed.game.turrets[0].id))
  assert.deepEqual(resumed.colony.roster, run.colony.roster)
})

test('old full shops keep paid slots and replace only the pending recruit without a refresh', () => {
  const run = reclaimTemple('pearls')
  assert.ok(run.choose('spore'))
  assert.ok(run.buy('veil'))
  assert.ok(run.refresh())
  const saved = run.snapshot()!
  saved.colony.roster.push('maw')
  const resumed = new Expedition({ saved })
  assert.deepEqual(resumed.colony, saved.colony)
  const visit = resumed.shop!
  assert.deepEqual(visit, new Expedition({ saved }).shop)
  assert.equal(visit.roll, saved.shop!.roll)
  assert.deepEqual(visit.sold, ['veil'])
  assert.deepEqual(visit.offers.slice(0, 2), saved.shop!.offers.slice(0, 2))
  assert.equal(saved.shop!.offers[2].id, 'clam')
  assert.notEqual(visit.offers[2].type, 'recruit')
  assert.ok(resumed.buy(visit.offers[2].id))
})

test('an older oversized roster keeps its species and can complete its free evolution', () => {
  const saved = reclaimTemple('pearls').snapshot()!
  saved.colony.roster.push('maw', 'sponge', 'veil', 'reed')
  const resumed = new Expedition({ saved })
  const offers = resumed.evolution!.offers
  assert.ok(offers.every(card => card.type === 'mutation'))
  assert.equal(new Set(offers.map(card => card.id)).size, 3)
  assert.equal(resumed.choose('spore'), false)
  assert.ok(resumed.choose('longArc'))
  assert.deepEqual(resumed.colony.roster, saved.colony.roster)
  assert.ok(resumed.shop!.offers.every(card => card.type !== 'recruit'))
})

test('a legacy recruit can lower the pearl reserve for planting the first turret, but cannot strand the player', () => {
  const run = reclaimTemple('pearls')
  run.colony.pearls = 15 + species.anemone.cost
  run.game.turrets.length = 0
  assert.ok(run.choose(run.evolution!.offers.find(card => card.type === 'mutation')!.id))
  const recruit = run.shop!.offers.find(card => card.type === 'recruit')!
  assert.ok(recruit.kind)
  const planting = species[recruit.kind].cost
  assert.ok(planting < species.coral.cost)

  run.colony.pearls = recruit.price + planting - 1
  assert.equal(run.buy(recruit.id), false)
  assert.deepEqual(run.colony.roster, ['coral'])
  run.colony.pearls++
  assert.ok(run.buy(recruit.id))
  assert.ok(run.game.plant({ x: -8, z: -5 }, recruit.kind))
  assert.equal(run.colony.pearls, 0)
})

test('pending legacy recruits, paid recruitment and Lineage survive save validation', async t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  const records = new Map<string, string>()
  const storage = {
    getItem: (key: string) => records.get(key) ?? null,
    setItem: (key: string, value: string) => records.set(key, value),
  }
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: storage })
  t.after(() => {
    if (original) {
      Object.defineProperty(globalThis, 'sessionStorage', original)
    } else {
      Reflect.deleteProperty(globalThis, 'sessionStorage')
    }
  })

  const saves = await openSave(true)
  const pending = reclaimTemple('pearls').snapshot()!
  pending.growth!.offers = [{
    id: 'spore', kind: 'spore', type: 'recruit', price: 0, name: 'Spore Pod',
    description: 'Launch delayed blasts into dense schools. Aim where routes meet.',
  }]
  await saves.write(pending)
  const run = new Expedition({ saved: (await openSave()).current.active })
  assert.ok(run.choose('spore'))
  const paid = run.shop!.offers.find(card => card.type === 'recruit')!
  assert.ok(paid.kind)
  await saves.write(run.snapshot())
  assert.equal(saves.current.profile.lineage.entries[paid.kind], undefined)
  const seen = discover(saves.current.profile.lineage, run.shop!.offers.map(card => card.id))
  await saves.write(run.snapshot(), null, seen)
  assert.equal(saves.current.profile.lineage.entries[paid.kind], 'discovered')

  const invalid = run.snapshot()!
  invalid.shop!.sold.push(paid.id)
  await assert.rejects(saves.write(invalid), /incomplete data/)
  assert.ok(run.buy(paid.id))
  assert.ok(run.refresh())
  await saves.write(run.snapshot())
  const unmarked = run.snapshot()!
  unmarked.shop!.sold = []
  await assert.rejects(saves.write(unmarked), /incomplete data/)

  const restored = (await openSave()).current
  assert.equal(restored.profile.lineage.entries[paid.kind], 'integrated')
  assert.deepEqual(restored.active!.shop!.sold, [paid.id])
  assert.equal(new Expedition({ saved: restored.active }).buy(paid.id), false)
})
