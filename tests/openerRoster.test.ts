import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Expedition } from '../src/expedition.ts'
import { currentCombatVersion } from '../src/expeditionTypes.ts'
import { canBuy, evolutionOffers, isEligibleEvolution, openShop, refreshShop, validOffer } from '../src/offers.ts'
import { isOpener, openers, species, speciesNotes, type Opener } from '../src/species.ts'

test('a new expedition commits one opener and still charges for each plant', () => {
  for (const kind of openers) {
    const run = new Expedition()
    const point = { x: -4, z: -1 }
    assert.equal(run.chooseOpener('clam' as Opener), false)
    assert.ok(run.chooseOpener(kind))
    assert.deepEqual(run.colony.roster, [kind])
    assert.equal(run.colony.pearls, 60)
    assert.equal(run.game.turrets.length, 0)
    for (const other of openers) {
      assert.equal(run.chooseOpener(other), false)
      if (other !== kind) {
        assert.equal(run.game.plant(point, other), false)
      }
    }
    assert.ok(run.game.plant(point, kind))
    assert.equal(run.colony.pearls, 30)
    assert.ok(run.game.plant({ x: 8, z: 0 }, kind))
    assert.equal(run.colony.pearls, 0)
    for (const turret of [...run.game.turrets]) {
      assert.ok(run.sell(turret.id))
    }
    assert.deepEqual(run.colony.roster, [kind])
    assert.equal(run.chooseOpener('urchin'), false)
  }

  const defaultRun = new Expedition()
  defaultRun.enterReef()
  assert.equal(defaultRun.chooseOpener('drum'), false)
  const saved = defaultRun.snapshot()!
  saved.colony.roster.push('drum')
  assert.throws(() => new Expedition({ saved }), /opener/)
})

test('starter changes keep the two seeded Temple recruits and draw a matching mutation', () => {
  for (let seed = 0; seed < 64; seed++) {
    const ctx = { seed, index: 0, wave: 10, combatVersion: currentCombatVersion, mutations: [], coralPair: true }
    const coral = evolutionOffers({ ...ctx, roster: ['coral'] })
    for (const kind of openers) {
      const run = { ...ctx, roster: [kind] }
      const cards = evolutionOffers(run)
      assert.deepEqual(cards.slice(0, 2), coral.slice(0, 2))
      assert.equal(cards[2].type, 'mutation')
      assert.equal(cards[2].kind, kind)
      assert.ok(cards.every(card => isEligibleEvolution(run, card.id)))

      const shop = { ...run, wave: 1, index: 1, shells: 3 }
      const initial = openShop(shop)
      const refreshed = refreshShop({ ...shop, shells: 2 }, initial)!
      for (const visit of [initial, refreshed]) {
        assert.equal(visit.offers.length, 3)
        for (const card of visit.offers) {
          assert.ok(canBuy(shop, visit, card.id))
          if (card.kind && isOpener(card.kind)) {
            assert.equal(card.kind, kind)
            assert.equal(card.type, 'mutation')
          }
        }
      }
    }
  }
})

test('even a forged recruitment card cannot add an opener through evolution or shop', () => {
  const ctx = { seed: 47, index: 1, wave: 1, roster: ['drum'] as const, mutations: [], shells: 3 }
  for (const kind of openers) {
    const card = {
      id: kind, kind, type: 'recruit' as const, name: species[kind].name,
      description: speciesNotes[kind], price: 0,
    }
    const run = new Expedition({ seed: ctx.seed })
    assert.ok(run.chooseOpener('drum'))
    run.evolution = { next: 'kelp', bounty: 85, healed: 0, offers: [card] }
    assert.equal(isEligibleEvolution(ctx, kind), false)
    assert.equal(validOffer(card, 'evolution'), false)
    assert.equal(run.choose(kind), false)

    run.evolution = null
    run.index = ctx.index
    run.colony.shells = ctx.shells
    run.shop = openShop(ctx)
    run.shop.offers[0] = { ...card, price: 2 }
    assert.equal(run.buy(kind), false)
    assert.deepEqual(run.colony.roster, ['drum'])
    assert.equal(run.colony.shells, 3)
  }
})
