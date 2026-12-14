import { legacyShop } from './legacyShop.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Expedition } from '../src/expedition.ts'
import { combatCsv, summarizeCombat } from '../src/combatStats.ts'
import type { Species } from '../src/game.ts'
import { catalystIds, type CatalystId } from '../src/lineage.ts'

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
  const balance = expedition.colony.pearls
  assert.equal(expedition.update(180), false)
  assert.equal(expedition.colony.pearls, balance)
}

function prepareTemple(seed = 106) {
  const expedition = new Expedition({ seed })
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
  const run = new Expedition({ seed: 106 })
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
  const run = new Expedition({ seed: 106 })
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

test('three reefs, two free recruits and two shops can reach victory on the normal budget', () => {
  const temple = prepareTemple()
  assert.ok(temple.game.upgrade(temple.game.turrets[0].id))
  play(temple)
  assert.equal(temple.colony.pearls, 139) // 42 - 24 upgrade + 13 standard + 4 large × 2 + 100 clear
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
  assert.equal(kelp.colony.pearls, 139)
  assert.ok(kelp.buy('stowaway'))
  assert.equal(kelp.buy('stowaway'), false)
  kelp.enterReef()
  assert.equal(resume(kelp).shop, null)
  assert.equal(kelp.refresh(), false)
  assert.ok(kelp.game.plant({ x: -8, z: -5 }, 'spore'))
  assert.equal(kelp.game.turrets[0].level, 1)
  assert.equal(kelp.colony.pearls, 74)
  play(kelp)
  assert.ok(kelp.game.upgrade(kelp.game.turrets[0].id))
  play(kelp)
  assert.ok(kelp.game.upgrade(kelp.game.turrets[0].id))
  play(kelp)
  assert.equal(kelp.evolution?.next, 'ember')
  assert.equal(kelp.evolution?.bounty, 125)
  const paid = kelp.colony.pearls
  assert.equal(resume(kelp).colony.pearls, paid)
  const health = kelp.colony.health
  assert.ok(kelp.choose('anemone'))

  const ember = resume(kelp)
  assert.equal(ember.game.map.id, 'ember')
  assert.ok(ember.shop)
  assert.equal(ember.colony.pearls, paid)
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

test('shop purchases, refresh cost, support expiry and free specialization survive reloads', () => {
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
  const saved = new Expedition({ seed: 80 }).snapshot()!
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
  assert.equal(loaded.game.sellValue(loaded.game.turrets[0]), 15)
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
  const expedition = new Expedition({ seed: 1 })
  assert.ok(expedition.game.plant({ x: -18, z: -4 }, 'coral'))
  assert.ok(expedition.game.plant({ x: -16, z: -4 }, 'coral'))
  play(expedition)
  play(expedition)
  assert.ok(expedition.choose('anemone'))
  const { pearls, health } = expedition.colony
  assert.ok(expedition.repair())
  assert.equal(expedition.colony.pearls, pearls - 20)
  assert.equal(expedition.colony.health, health + 2)
  assert.ok(expedition.refresh())

  const loaded = resume(expedition)
  assert.ok(loaded.colony.health < loaded.colony.maxHealth)
  assert.equal(loaded.repair(), false)
  assert.equal(loaded.colony.pearls, pearls - 25)
})

test('a wave funds replanting and an instant blessing can still rescue a legacy save', () => {
  const kelp = prepareTemple(329)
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
  assert.deepEqual(costs('coral'), [15, 27, 45])
  assert.deepEqual(costs('anemone'), [10, 18, 30])
  assert.deepEqual(costs('spore'), [18, 32, 53])
})

test('all Catalysts apply together across reloads without raising the shop repair limit', () => {
  const catalysts = catalystIds
  const temple = new Expedition({ seed: 80, catalysts })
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
  const temple = new Expedition({ seed: 80, catalysts })
  assert.equal(temple.refresh(), false)
  assert.ok(temple.game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(temple.game.plant({ x: 8, z: 0 }, 'coral'))
  play(temple)
  play(temple)
  assert.ok(temple.choose('spore'))
  const kelp = resume(temple, catalysts)
  assert.equal(kelp.refreshPrice, 0)
  assert.ok(kelp.refresh())
  assert.equal(kelp.refreshPrice, 5)
  assert.equal(kelp.snapshot()?.freeRefreshShop, kelp.shop!.id)
})
