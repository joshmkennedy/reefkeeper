import { legacyShop } from './legacyShop.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Expedition } from '../src/expedition.ts'
import { combatCsv, summarizeCombat } from '../src/combatStats.ts'
import type { Species } from '../src/game.ts'
import { catalystIds, type CatalystId } from '../src/lineage.ts'
import { reviewSeed } from '../tools/ui-review.ts'

function resume(expedition: Expedition, catalysts?: readonly CatalystId[]) {
  const saved = expedition.snapshot()
  assert.ok(saved)
  const loaded = new Expedition({ saved, catalysts })
  assert.deepEqual(loaded.snapshot(), saved)
  return loaded
}

function play(expedition: Expedition) {
  assert.ok(expedition.start())
  assert.equal(expedition.shop, null)
  assert.ok(expedition.update(180))
  if (expedition.game.phase === 'reward') {
    assert.ok(expedition.chooseBlessing(expedition.game.wave === 1 ? 0 : 1))
  }
  // Duplicate ticks must not pay another bounty or start another wave.
  const { pearls, shells } = expedition.colony
  assert.equal(expedition.update(180), false)
  assert.equal(expedition.colony.pearls, pearls)
  assert.equal(expedition.colony.shells, shells)
}

// These short-route fixtures replay the previous release's shop draws and prices.
function prepareTemple(seed = reviewSeed, shopCurrency: 'pearls' | 'shells' = 'shells') {
  const expedition = new Expedition({ seed, shopCurrency, combatVersion: 2 })
  assert.equal(expedition.start(), false)
  assert.equal(expedition.shop, null)
  assert.equal(expedition.game.plant({ x: -4, z: -1 }, 'spore'), false)
  assert.ok(expedition.game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(expedition.game.plant({ x: 8, z: 0 }, 'coral'))
  play(expedition)
  assert.equal(expedition.game.phase, 'build')
  assert.equal(expedition.game.wave, 2)
  assert.equal(expedition.colony.pearls, 42)
  assert.equal(expedition.shop, null)
  return expedition
}

test('the browser report survives a mid-wave reload, upgrades and a reef change without altering play', () => {
  const run = new Expedition({ seed: 106, combatVersion: 2 })
  run.trackCombat()
  assert.ok(run.game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(run.game.plant({ x: 8, z: 0 }, 'coral'))
  assert.ok(run.start())
  run.update(9)
  const loaded = resume(run)
  const id = loaded.game.turrets[0].id
  const live = loaded.game.report!.placement(id)!
  const atResume = live.damage
  const uninterrupted = run.snapshot()!
  delete uninterrupted.combatReport
  const control = new Expedition({ saved: uninterrupted })
  for (const playing of [run, loaded, control]) {
    assert.ok(playing.update(180))
    assert.ok(playing.chooseBlessing(0))
    assert.ok(playing.game.upgrade(playing.game.turrets[0].id))
    play(playing)
  }
  assert.deepEqual(loaded.snapshot(), run.snapshot())
  const { combatReport, ...tracked } = loaded.snapshot()!
  assert.deepEqual(tracked, control.snapshot())
  assert.ok(combatReport)
  const first = summarizeCombat(combatReport, 'temple', 1)
  const second = summarizeCombat(combatReport, 'temple', 2)
  const temple = summarizeCombat(combatReport, 'temple')
  assert.equal(temple.totals.kills, 27)
  assert.equal(temple.totals.attacks, first.totals.attacks + second.totals.attacks)
  assert.equal(first.species[0].plants[0].level, 1)
  assert.equal(temple.species[0].plants[0].level, 2)
  assert.equal(temple.species[0].plants.length, 2)
  assert.ok(temple.totals.effects > 0 && temple.totals.charges > 0)
  assert.ok(live.damage > atResume)
  assert.equal(live.damage, first.species[0].plants[0].damage)
  const updated = loaded.game.report!.placement(id)!
  assert.equal(updated.damage, temple.species[0].plants[0].damage)
  assert.equal(updated.kills, temple.species[0].plants[0].kills)

  assert.ok(loaded.choose('spore'))
  const kelp = resume(loaded)
  kelp.enterReef()
  assert.ok(kelp.game.plant({ x: -8, z: -5 }, 'spore'))
  play(kelp)
  const waves = kelp.game.report!.waves
  assert.deepEqual(summarizeCombat(waves, 'temple'), temple)
  const pod = summarizeCombat(waves, 'kelp')
  assert.equal(pod.species[0].kind, 'spore')
  assert.ok(pod.totals.damage > 0)
  assert.equal(kelp.game.report!.placement(kelp.game.turrets[0].id)!.damage, pod.totals.damage)
  assert.equal(summarizeCombat(waves).totals.kills, temple.totals.kills + pod.totals.kills)
  assert.equal(combatReport.length, 2)
})

test('local CSV keeps placement numbers, per-wave levels and zero mutation hits for owned abilities', () => {
  const run = new Expedition({ seed: 106, combatVersion: 2 })
  run.trackCombat()
  run.colony.mutations = ['longArc']
  assert.ok(run.game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(run.game.plant({ x: 8, z: 0 }, 'coral'))
  play(run)
  assert.ok(run.game.sell(run.game.turrets[0].id))
  assert.ok(run.game.upgrade(run.game.turrets[0].id))
  assert.ok(run.start())

  const report = run.game.report!.waves
  const lines = combatCsv(report).trim().split('\r\n')
  assert.equal(lines.length, 4)
  assert.match(lines[0], /"Charges","Long Arc"$/)
  assert.match(lines[1], /"temple",1,"no","Arc Coral",1,1,-4,-1,"sold"/)
  assert.match(lines[3], /"temple",2,"no","Arc Coral",2,2,8,0,"",0,0,0,"Jumps",0,0,0$/)
  assert.deepEqual(combatCsv(report, 'temple', 2).trim().split('\r\n'), [lines[0], lines[3]])
})

test('older battles and unreadable optional stats resume with a partial report', () => {
  const run = new Expedition({ seed: 106 })
  assert.ok(run.game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(run.start())
  run.update(3)
  const loaded = resume(run)
  loaded.trackCombat()
  const snapshot = loaded.snapshot()!
  assert.ok(snapshot.combatReport![0].partial)
  snapshot.combatReport![0].plants[0].damage = NaN
  const repaired = new Expedition({ saved: snapshot })
  repaired.trackCombat()
  assert.deepEqual(repaired.snapshot(), loaded.snapshot())
})

test('on a saved short expedition, three reefs, two free recruits and two shops can reach victory on the normal budget', () => {
  const temple = prepareTemple()
  assert.ok(temple.game.upgrade(temple.game.turrets[0].id))
  play(temple)
  assert.equal(temple.colony.pearls, 133) // 42 - 30 upgrade + 13 standard + 4 large × 2 + 100 clear
  assert.equal(temple.evolution?.bounty, 100)
  assert.equal(temple.evolution?.healed, 0)
  assert.equal(temple.nextGame?.map.id, 'kelp')
  assert.equal(temple.index, 0)
  assert.equal(temple.start(), false)
  assert.equal(temple.choose('pearls'), false)

  const evolution = resume(temple)
  assert.ok(evolution.choose('spore'))
  assert.equal(evolution.choose('anemone'), false)
  const kelp = resume(evolution)
  assert.equal(kelp.game.map.id, 'kelp')
  assert.equal(kelp.game.wave, 1)
  assert.equal(kelp.game.turrets.length, 0)
  assert.deepEqual(kelp.colony.roster, ['coral', 'spore'])
  assert.deepEqual(kelp.colony.reserve, [])
  assert.deepEqual(kelp.game.blessings, [])
  assert.equal(kelp.game.stats('coral', 1).damage, 8)
  assert.equal(kelp.deploy(1, { x: -23, z: -20 }), false)
  assert.equal(kelp.colony.pearls, 133)
  assert.ok(kelp.buy('stowaway'))
  assert.equal(kelp.colony.shells, 1)
  assert.equal(kelp.buy('stowaway'), false)
  kelp.enterReef()
  assert.equal(resume(kelp).shop, null)
  assert.equal(kelp.refresh(), false)
  assert.ok(kelp.game.plant({ x: -8, z: -5 }, 'spore'))
  assert.equal(kelp.game.turrets[0].level, 1)
  assert.equal(kelp.colony.pearls, 98)
  play(kelp)
  assert.ok(kelp.game.upgrade(kelp.game.turrets[0].id))
  play(kelp)
  assert.ok(kelp.game.upgrade(kelp.game.turrets[0].id))
  play(kelp)
  assert.equal(kelp.evolution?.next, 'ember')
  assert.equal(kelp.evolution?.bounty, 135)
  const paid = kelp.colony.pearls
  assert.equal(resume(kelp).colony.pearls, paid)
  const health = kelp.colony.health
  assert.ok(kelp.choose('anemone'))

  const ember = resume(kelp)
  assert.equal(ember.game.map.id, 'ember')
  assert.ok(ember.shop)
  assert.equal(ember.colony.pearls, paid)
  assert.equal(ember.colony.shells, 3)
  assert.equal(ember.colony.health, health)
  assert.deepEqual(ember.colony.mutations, ['stowaway'])
  assert.deepEqual(ember.colony.reserve, [])
  assert.deepEqual(ember.game.blessings, [])
  ember.enterReef()
  assert.ok(ember.chooseBlessing(0))
  assert.ok(ember.game.plant({ x: 29, z: -1 }, 'spore'))
  assert.equal(ember.game.turrets[0].level, 1)
  assert.ok(ember.game.upgrade(ember.game.turrets[0].id))
  assert.ok(ember.game.upgrade(ember.game.turrets[0].id))
  // Cover the blast center from the opening wave.
  assert.ok(ember.game.plant({ x: 31, z: -1 }, 'anemone'))
  assert.ok(ember.game.upgrade(ember.game.turrets[1].id))
  play(ember)
  assert.ok(ember.game.upgrade(ember.game.turrets[1].id))
  play(ember)
  assert.ok(ember.game.plant({ x: -23, z: 16 }, 'coral'))
  const balance = ember.colony.pearls
  play(ember)
  assert.equal(ember.result?.reason, 'victory')
  assert.equal(ember.result?.pearls, balance + 23 + 13 * 2 + 100) // One standard crab gets through.
  assert.equal(ember.evolution, null)
  assert.equal(ember.snapshot(), null)
  assert.equal(ember.start(), false)
})

function clearKelpWithSpore(run: Expedition) {
  const banked = run.colony.shells!
  run.enterReef()
  assert.ok(run.game.plant({ x: -8, z: -5 }, 'spore'))
  assert.ok(run.game.upgrade(run.game.turrets[0].id))
  play(run)
  assert.ok(run.game.upgrade(run.game.turrets[0].id))
  play(run)
  assert.equal(run.colony.shells, banked)
  play(run)
  assert.equal(run.colony.shells, banked + 2)
}

test('banking one shell can pay for a later mutation after a refresh, but cannot force it to appear', () => {
  function tryRecruit(seed: number, support: boolean) {
    const run = prepareTemple(seed)
    play(run)
    assert.ok(run.choose('spore'))
    assert.ok(run.buy('reed'))
    if (support) {
      assert.ok(run.buy('haste'))
    }
    clearKelpWithSpore(run)
    assert.ok(!run.evolution!.offers.some(card => card.id === 'risingCrest'))
    assert.ok(run.choose('anemone'))
    assert.ok(!run.shop!.offers.some(card => card.id === 'risingCrest'))
    assert.ok(run.refresh())
    return resume(run)
  }

  const saved = tryRecruit(80, false)
  const spent = tryRecruit(80, true)
  assert.deepEqual(saved.shop!.offers, spent.shop!.offers)
  assert.equal(saved.colony.pearls, spent.colony.pearls)
  assert.equal(saved.colony.shells, 2)
  assert.equal(spent.colony.shells, 1)
  assert.ok(saved.buy('risingCrest'))
  assert.equal(spent.buyError('risingCrest'), 'Not enough shells.')
  assert.equal(spent.buy('risingCrest'), false)

  const missed = tryRecruit(313, false)
  assert.equal(missed.colony.shells, 2)
  assert.equal(missed.buyError('risingCrest'), 'This offer is unavailable.')
  assert.ok(missed.buy('deepHold'))
})

test('skipping the first shop carries all five shells into the last one without changing planting money', () => {
  const temple = prepareTemple()
  assert.equal(temple.colony.shells, 0)
  play(temple)
  const run = resume(temple)
  assert.equal(run.colony.shells, 3)
  assert.ok(run.choose('spore'))
  clearKelpWithSpore(run)
  assert.equal(run.colony.shells, 5)

  const ember = resume(run)
  assert.ok(ember.choose('anemone'))
  const pearls = ember.colony.pearls
  const cards = ember.shop!.offers
  assert.deepEqual(cards.map(card => card.price), [2, 2, 1])
  for (const offer of cards) {
    assert.ok(ember.buy(offer.id))
    assert.equal(ember.buy(offer.id), false)
  }
  assert.equal(ember.colony.pearls, pearls)
  assert.equal(ember.colony.shells, 0)
  assert.equal(ember.refresh(), false)
  assert.equal(resume(ember).shopCurrency, 'shells')
  assert.equal(new Expedition().colony.shells, 0)
})

test('an unused free refresh carries to Ember and cannot be charged again after a reload', () => {
  const catalysts = ['tidalShift'] as const
  const temple = prepareTemple()
  play(temple)
  const run = resume(temple, catalysts)
  assert.ok(run.choose('spore'))
  assert.ok(run.buy('stowaway'))
  clearKelpWithSpore(run)
  assert.ok(run.choose('anemone'))

  const pearls = run.colony.pearls
  assert.equal(run.refreshPrice, 0)
  assert.ok(run.refresh())
  assert.equal(run.colony.shells, 3)
  const loaded = resume(run, catalysts)
  assert.equal(loaded.refreshPrice, 1)
  assert.ok(loaded.refresh())
  assert.equal(loaded.colony.shells, 2)
  assert.ok(loaded.refresh())
  assert.equal(loaded.colony.shells, 1)
  const pending = loaded.snapshot()
  assert.equal(loaded.refresh(), false)
  assert.deepEqual(loaded.snapshot(), pending)
  const cards = loaded.shop!.offers
  assert.equal(loaded.buyError(cards.find(c => c.price === 2)!.id), 'Not enough shells.')
  assert.ok(loaded.buy(cards.find(c => c.type === 'support')!.id))
  assert.equal(loaded.colony.pearls, pearls)
  assert.equal(loaded.colony.shells, 0)
})

test('legacy shop purchases, refresh cost, support expiry and free specialization survive reloads', () => {
  const expedition = prepareTemple(80)
  legacyShop(expedition)
  assert.equal(expedition.repair(), false)
  const support = expedition.shop!.offers.find(offer => offer.type === 'support')!
  assert.ok(expedition.buy(support.id))
  assert.deepEqual(expedition.colony.supports, [support.id])
  assert.equal(expedition.refreshPrice, 5)
  assert.ok(expedition.refresh())
  const loaded = resume(expedition)
  assert.equal(loaded.refreshPrice, 10)
  assert.equal(loaded.colony.pearls, 22)
  assert.equal(loaded.buy(support.id), false)
  assert.equal(loaded.buy('stowaway'), false)
  assert.equal(loaded.colony.pearls, 22)
  assert.ok(loaded.start())
  assert.equal(loaded.refresh(), false)
  assert.equal(loaded.start(), false)
  assert.equal(loaded.update(2.5), false)

  const battle = resume(loaded)
  assert.ok(battle.update(180))
  assert.ok(loaded.update(180))
  assert.deepEqual(battle.snapshot(), loaded.snapshot())
  assert.deepEqual(battle.colony.supports, [])
  const mutation = battle.evolution!.offers.find(offer => offer.type === 'mutation')!
  assert.ok(battle.choose(mutation.id))
  assert.deepEqual(battle.colony.roster, ['coral'])
  assert.deepEqual(battle.colony.mutations, [mutation.id])
  assert.ok(!battle.shop!.offers.some(card => card.id === mutation.id))
})

// Both Corals were lost in this opening before crossing drag. Keep the
// original shop, restoration and repair scenarios on those movement rules.
function originalWrecks() {
  const saved = new Expedition({ seed: 80, combatVersion: 5 }).snapshot()!
  delete saved.game.crossingDrag
  const expedition = new Expedition({ saved })
  for (const index of [25, 40]) {
    assert.ok(expedition.game.plant(expedition.game.map.routes[0][index], 'coral'))
  }
  play(expedition)
  return expedition
}

test('both Corals lost on the lane require paid restoration and undeployed wrecks expire', () => {
  const expedition = originalWrecks()
  assert.equal(expedition.colony.pearls, 40)
  assert.equal(expedition.colony.health, 9)
  assert.equal(expedition.game.turrets.length, 0)
  assert.equal(expedition.colony.destroyed.length, 2)
  const both = resume(expedition)
  assert.ok(both.restore(1))
  assert.ok(both.restore(2))
  assert.equal(both.colony.pearls, 10)

  // A legacy save one pearl short must still protect the last restoration.
  expedition.colony.pearls = 29
  legacyShop(expedition)
  const support = expedition.shop!.offers.find(offer => offer.type === 'support')!
  assert.match(expedition.buyError(support.id)!, /15 pearls to restore/)
  assert.equal(expedition.buy(support.id), false)
  assert.equal(expedition.start(), false)
  assert.equal(expedition.sellReserve(1), false)
  assert.equal(expedition.deploy(1, { x: -4, z: -1 }), false)
  assert.ok(expedition.restore(1))
  assert.equal(expedition.restore(1), false)
  assert.equal(expedition.restore(2), false)

  const loaded = resume(expedition)
  assert.equal(loaded.colony.pearls, 14)
  assert.equal(loaded.colony.reserve[0].paid, 15)
  assert.equal(loaded.deploy(1, loaded.game.map.seed), false)
  assert.ok(loaded.deploy(1, { x: -4, z: -1 }))
  assert.equal(loaded.game.sellValue(loaded.game.turrets[0]), 14)
  assert.ok(loaded.start())
  assert.equal(loaded.colony.destroyed.length, 0)
  assert.equal(loaded.restore(2), false)
  assert.ok(loaded.update(180))
  assert.equal(loaded.result?.reason, 'seed')
  assert.equal(loaded.result?.health, 0)
  assert.equal(loaded.snapshot(), null)
  assert.equal(loaded.repair(), false)
  const fresh = new Expedition()
  assert.notEqual(fresh.id, loaded.id)
  assert.equal(fresh.game.map.id, 'temple')
  assert.equal(fresh.colony.pearls, 60)
  assert.equal(fresh.colony.health, 10)
  assert.deepEqual(fresh.colony.roster, ['coral'])
  assert.deepEqual(fresh.colony.destroyed, [])
})

test('last-wave losses and upgraded survivors stay behind without a sale or restoration', () => {
  const expedition = prepareTemple(80)
  assert.ok(expedition.sell(expedition.game.turrets[1].id))
  assert.ok(expedition.game.plant(expedition.game.map.routes[0][25], 'coral'))
  const target = expedition.game.turrets[1]
  assert.ok(expedition.game.setTarget(target.id, 'strong'))
  assert.ok(expedition.game.upgrade(expedition.game.turrets[0].id))
  play(expedition)
  assert.equal(expedition.evolution?.healed, 2)
  assert.equal(expedition.restore(3), false)
  const loaded = resume(expedition)
  assert.ok(loaded.choose('spore'))
  assert.deepEqual(loaded.colony.destroyed, [])
  assert.deepEqual(loaded.colony.reserve, [])
  assert.equal(loaded.restore(3), false)
  assert.equal(loaded.sellReserve(1), false)
  assert.equal(loaded.deploy(1, { x: -23, z: -20 }), false)
  assert.equal(loaded.colony.pearls, expedition.colony.pearls)
})

test('repair charges for actual missing health and leaves a restoration affordable', () => {
  const expedition = originalWrecks()
  legacyShop(expedition)
  expedition.colony.pearls = 30 // A legacy balance just covering repair, refresh and restoration.
  assert.equal(expedition.repairHP, 1)
  assert.equal(expedition.repairPrice, 10)
  assert.ok(expedition.repair())
  assert.equal(expedition.colony.pearls, 20)
  assert.equal(expedition.colony.health, 10)
  assert.ok(expedition.refresh()) // Exactly enough left for restoration.
  assert.equal(expedition.refresh(), false)
  assert.ok(expedition.restore(1))
  assert.equal(expedition.canSellReserve(1), true)
  assert.ok(expedition.sellReserve(1))
  assert.equal(expedition.colony.pearls, 15)
  assert.equal(expedition.repair(), false)
})

test('a two-point repair remains spent after refreshing and loading the next reef shop', () => {
  const expedition = new Expedition({ seed: 1, combatVersion: 2 })
  assert.ok(expedition.game.plant({ x: -18, z: -4 }, 'coral'))
  assert.ok(expedition.game.plant({ x: -16, z: -4 }, 'coral'))
  play(expedition)
  play(expedition)
  assert.ok(expedition.choose('anemone'))
  const { pearls, health } = expedition.colony
  assert.ok(expedition.repair())
  assert.equal(expedition.colony.pearls, pearls)
  assert.equal(expedition.colony.shells, 2)
  assert.equal(expedition.colony.health, health + 2)
  assert.ok(expedition.refresh())

  const loaded = resume(expedition)
  assert.ok(loaded.colony.health < loaded.colony.maxHealth)
  assert.equal(loaded.repair(), false)
  assert.equal(loaded.colony.pearls, pearls)
  assert.equal(loaded.colony.shells, 1)
})

test('a wave funds replanting and an instant blessing can still rescue a legacy save', () => {
  const kelp = prepareTemple(329, 'pearls')
  play(kelp)
  assert.ok(kelp.choose('spore'))
  assert.ok(kelp.refresh())
  kelp.enterReef()
  assert.equal(kelp.colony.pearls, 156)

  // The same exposed Pod earns more at the bend when crossings cost speed.
  for (const [version, drag, bank, pearls, health] of [
    [1, false, 19, 89, 1], [2, false, 25, 91, 3], [2, true, 25, 93, 5],
  ] as const) {
    const saved = kelp.snapshot()!
    if (version === 1) {
      delete saved.game.combatVersion
    }
    if (!drag) {
      delete saved.game.crossingDrag
    }
    const expedition = new Expedition({ saved })
    const game = expedition.game
    assert.ok(game.plant(game.map.routes[0][bank], 'spore'))
    assert.ok(game.upgrade(1))
    assert.ok(game.upgrade(1))
    assert.ok(game.setTarget(1, 'strong'))
    assert.ok(expedition.start())
    assert.ok(expedition.update(180))
    assert.equal(game.phase, 'reward')
    assert.equal(game.turrets.length, 0)
    assert.equal(expedition.colony.pearls, pearls)
    expedition.colony.pearls = 29 // Pending blessing saved on the previous economy.
    const rescued = resume(expedition)
    assert.ok(rescued.chooseBlessing(2))
    assert.equal(rescued.colony.pearls, 59)
    assert.ok(rescued.game.plant({ x: -23, z: -20 }, 'coral'))

    assert.ok(expedition.chooseBlessing(0))
    assert.equal(expedition.result?.reason, 'stranded')
    assert.deepEqual(expedition.result?.lastDamage, game.lastDamage)
    assert.equal(expedition.result?.health, health)
    assert.equal(expedition.result?.pearls, 29)
    assert.equal(expedition.snapshot(), null)
    assert.equal(game.plant({ x: -23, z: -20 }, 'coral'), false)
  }
})

test('restoration halves ordinary cost at each level and rounds up once', () => {
  const { game } = new Expedition({ seed: 80 })
  function costs(kind: Species) {
    return [1, 2, 3].map(level => game.restoreCost({ level, kind }))
  }
  assert.deepEqual(costs('coral'), [15, 27, 48])
  assert.deepEqual(costs('anemone'), [10, 18, 30])
  assert.deepEqual(costs('spore'), [18, 32, 53])
})

test('repositioning between waves costs a pearl on a basic Coral and full refunds survive on short routes', () => {
  for (const combatVersion of [1, 2, 3] as const) {
    const run = new Expedition({ seed: 106, combatVersion })
    assert.ok(run.game.plant({ x: -4, z: -1 }, 'coral'))
    assert.ok(run.game.plant({ x: 8, z: 0 }, 'coral'))
    play(run)
    const saved = resume(run)
    const { game, colony } = saved
    assert.equal(game.wave, 2)
    const before = colony.pearls
    const refund = game.sellValue(game.turrets[0])
    assert.equal(refund, combatVersion === 3 ? 29 : 30)
    assert.ok(saved.sell(1))
    assert.equal(saved.sell(1), false)
    assert.equal(colony.pearls, before + refund)
    assert.ok(game.plant({ x: -9, z: 6 }, 'coral'))
    assert.equal(colony.pearls, before + refund - 30)

    assert.ok(saved.start())
    const live = resume(saved)
    const tower = live.game.turrets[0]
    assert.equal(live.game.sellValue(tower), 21)
    assert.ok(live.sell(tower.id))
    assert.equal(live.colony.pearls, colony.pearls + 21)
  }
})

test('the last turret cannot be sold if the fee would leave no affordable replacement', () => {
  const run = new Expedition({ seed: 106 })
  run.colony.pearls = 30
  assert.ok(run.game.plant({ x: -4, z: -1 }, 'coral'))
  assert.equal(run.canSell(1), false)
  assert.equal(run.sell(1), false)
  assert.equal(run.colony.pearls, 0)
  run.colony.pearls++
  assert.ok(run.sell(1))
  assert.equal(run.colony.pearls, 30)
  assert.ok(run.game.plant({ x: 8, z: 0 }, 'coral'))
  assert.equal(run.canSell(2), false)
})

test('canceling a restoration returns its price, but selling a planted Anemone costs at least one pearl', () => {
  const run = originalWrecks()
  run.colony.roster.push('anemone')
  run.colony.destroyed[0].kind = 'anemone'
  run.colony.destroyed[0].paid = 20
  const before = run.colony.pearls
  assert.ok(run.restore(1))
  assert.equal(run.colony.pearls, before - 10)
  const loaded = resume(run)
  assert.ok(run.sellReserve(1))
  assert.equal(run.colony.pearls, before)

  assert.ok(loaded.deploy(1, { x: -4, z: -1 }))
  const saved = resume(loaded)
  const tower = saved.game.turrets[0]
  assert.equal(saved.game.sellValue(tower), 9)
  assert.ok(saved.sell(tower.id))
  assert.equal(saved.colony.pearls, before - 1)
})

test('each species gets two ordinary upgrades per level and a sale frees that price', () => {
  const run = new Expedition({ seed: 80 })
  run.colony.pearls = 500
  for (const [x, z] of [[-4, -1], [8, 0], [-9, 6]]) {
    assert.ok(run.game.plant({ x, z }, 'coral'))
  }

  assert.ok(run.game.upgrade(1))
  assert.ok(run.game.upgrade(1))
  assert.equal(run.game.upgradeCost(run.game.turrets[1]), 24)
  assert.ok(run.game.upgrade(2))
  const loaded = resume(run)
  const { game, colony } = loaded
  const third = game.turrets[2]
  assert.equal(game.upgradeCost(third), 42)
  assert.equal(game.upgradeCost({ kind: 'spore', level: 1 }), 28)
  assert.equal(game.upgradeCost({ kind: 'sponge', level: 1 }), 13)
  assert.equal(game.restoreCost({ kind: 'coral', level: 2 }), 36)

  colony.pearls = 41
  assert.equal(game.upgrade(third.id), false)
  assert.equal(colony.pearls, 41)
  colony.pearls = 144
  assert.ok(game.upgrade(third.id))
  assert.equal(third.paid, 72)
  assert.equal(game.sellValue(third), 68)
  assert.equal(game.upgradeCost(third), 42)
  assert.ok(game.upgrade(2))
  assert.equal(game.upgradeCost(third), 60)
  assert.ok(game.upgrade(third.id))
  assert.equal(colony.pearls, 0)
  assert.ok(loaded.sell(1))
  assert.equal(colony.pearls, 91)
  const saved = resume(loaded)
  const surcharged = saved.game.turrets.find(t => t.id === third.id)!
  assert.equal(surcharged.paid, 132)
  assert.equal(saved.game.sellValue(surcharged), 125)
  assert.ok(saved.sell(third.id))
  assert.equal(saved.colony.pearls, 216)
  assert.equal(saved.game.upgradeCost({ kind: 'coral', level: 1 }), 24)
  assert.equal(saved.game.upgradeCost({ kind: 'coral', level: 2 }), 42)
})

test('wrecks only count toward repeat prices once restored, including in reserve', () => {
  const run = originalWrecks()
  run.colony.pearls = 300
  for (const wreck of run.colony.destroyed) {
    wreck.level = 2
    wreck.paid = 54
  }
  assert.ok(run.game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(run.game.upgrade(run.game.turrets[0].id))
  assert.equal(run.game.restoreCost(run.colony.destroyed[0]), 27)
  assert.ok(run.restore(1))
  const saved = resume(run)
  assert.equal(saved.game.restoreCost(saved.colony.destroyed[0]), 36)
  assert.ok(saved.restore(2))
  assert.equal(saved.colony.reserve[1].paid, 36)
  assert.equal(saved.colony.pearls, 183)
  assert.ok(saved.sellReserve(2))
  assert.equal(saved.colony.pearls, 219)
  assert.equal(saved.game.upgradeCost({ kind: 'coral', level: 1 }), 42)
  assert.ok(saved.sellReserve(1))
  assert.equal(saved.game.upgradeCost({ kind: 'coral', level: 1 }), 24)
})

test('a Pearl Cache can still fully upgrade one of two opening Corals', () => {
  const run = new Expedition({ seed: 106 })
  assert.ok(run.game.plant({ x: -9, z: 6 }, 'coral'))
  assert.ok(run.game.plant({ x: 9, z: -3 }, 'coral'))
  assert.ok(run.start())
  run.update(180)
  assert.ok(run.chooseBlessing(2))
  assert.equal(run.colony.pearls, 72)
  assert.ok(run.game.upgrade(1))
  assert.equal(run.colony.pearls, 48)
  const saved = resume(run)
  assert.ok(saved.game.upgrade(1))
  assert.equal(saved.colony.pearls, 6)
  assert.equal(saved.game.sellValue(saved.game.turrets[0]), 91)
  assert.equal(saved.game.upgrade(2), false)
})

test('pre-shell expeditions keep their original Coral costs and Kelp payout on the short route', () => {
  const old = resume(prepareTemple(reviewSeed, 'pearls'))
  assert.equal(old.game.combatVersion, 2)
  assert.deepEqual([1, 2, 3].map(level => old.game.restoreCost({ level, kind: 'coral' })), [15, 27, 45])
  assert.ok(old.game.upgrade(1))
  play(old)
  assert.equal(old.colony.pearls, 139)
  assert.ok(old.choose('spore'))
  const run = resume(old)
  run.enterReef()
  assert.ok(run.game.plant({ x: -8, z: -5 }, 'spore'))
  assert.ok(run.game.upgrade(1))
  assert.ok(run.game.upgrade(1))
  play(run)
  play(run)
  play(run)
  assert.equal(run.evolution?.bounty, 125)
  assert.equal(run.colony.shells, undefined)
})

test('one shell buys support throughout the next reef, including after a reload', () => {
  const run = prepareTemple(80)
  play(run)
  assert.ok(run.choose('spore'))
  const spring = run.shop!.offers.find(offer => offer.id === 'haste')!
  assert.match(spring.description, /15% faster this reef/)
  assert.ok(run.buy('haste'))
  assert.ok(run.buy('reed'))
  assert.equal(run.colony.shells, 0)
  run.enterReef()
  assert.ok(run.game.plant({ x: -8, z: -5 }, 'spore'))
  assert.ok(run.game.upgrade(1))
  play(run)
  const loaded = resume(run)
  assert.equal(loaded.game.stats('coral', 1).cooldown, 0.56 / 1.15)
  assert.ok(loaded.game.upgrade(1))
  play(loaded)
  assert.deepEqual(loaded.colony.supports, ['haste'])
  play(loaded)
  assert.ok(loaded.evolution)
  assert.deepEqual(loaded.colony.supports, [])
  assert.ok(loaded.choose('anemone'))
  assert.equal(loaded.game.stats('coral', 1).cooldown, 0.56)
})

test('all Catalysts apply together across reloads without raising the shop repair limit', () => {
  const catalysts = catalystIds
  const temple = new Expedition({ seed: 80, catalysts, combatVersion: 2 })
  assert.equal(temple.colony.pearls, 70)
  assert.equal(temple.colony.health, 11)
  assert.equal(temple.colony.maxHealth, 11)
  assert.ok(temple.game.plant({ x: -18, z: -4 }, 'coral'))
  assert.ok(temple.game.plant({ x: -16, z: -4 }, 'coral'))
  assert.equal(temple.game.plant({ x: -4, z: -1 }, 'coral'), false)
  play(temple)
  legacyShop(temple)
  assert.equal(temple.refreshPrice, 0)
  assert.equal(temple.refreshError(), null)
  const balance = temple.colony.pearls
  assert.ok(temple.refresh())
  assert.equal(temple.colony.pearls, balance)
  assert.equal(temple.snapshot()?.freeRefreshShop, temple.shop!.id)

  const loaded = resume(temple, catalysts)
  assert.equal(loaded.refreshPrice, 5)
  assert.ok(loaded.refresh())
  assert.equal(loaded.colony.pearls, balance - 5)
  assert.equal(loaded.refreshPrice, 10)
  play(loaded)
  assert.equal(loaded.evolution?.healed, 3)
  assert.equal(loaded.evolution?.offers.length, 4)

  const kelp = resume(loaded, catalysts)
  assert.ok(kelp.choose(kelp.evolution!.offers[3].id))
  assert.equal(kelp.choose('anemone'), false)
  assert.equal(kelp.refreshPrice, 5)
  const { pearls, health, maxHealth } = kelp.colony
  assert.ok(maxHealth - health > 2)
  assert.ok(kelp.repair())
  assert.equal(kelp.colony.health, health + 2)
  assert.equal(kelp.colony.pearls, pearls - 20)
  assert.ok(kelp.refresh())
  assert.equal(kelp.refreshPrice, 10)
})

test('Tidal Shift carries an unused refresh to a later shop', () => {
  const catalysts = ['tidalShift'] as const
  const temple = new Expedition({ seed: 80, catalysts, combatVersion: 2 })
  assert.equal(temple.refresh(), false)
  assert.ok(temple.game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(temple.game.plant({ x: 8, z: 0 }, 'coral'))
  play(temple)
  play(temple)
  assert.ok(temple.choose('spore'))
  const kelp = resume(temple, catalysts)
  assert.equal(kelp.refreshPrice, 0)
  assert.ok(kelp.refresh())
  assert.equal(kelp.refreshPrice, 1)
  assert.equal(kelp.colony.shells, 3)
  assert.equal(kelp.snapshot()?.freeRefreshShop, kelp.shop!.id)
})
