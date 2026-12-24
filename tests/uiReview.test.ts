import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Expedition } from '../src/expedition.ts'
import { mutations } from '../src/mutations.ts'
import { species, speciesIds } from '../src/species.ts'
import { mutationPortraits, offerArt } from '../src/ui.ts'
import { reviewSnapshot } from '../tools/ui-review.ts'

test('mutation cards and compact emblems identify every required species, owner first', () => {
  const photos = Object.fromEntries(speciesIds.map(kind => [kind, kind + '.png']))
  for (const [id, card] of Object.entries(mutations)) {
    const portraits = mutationPortraits(id, photos)
    const names = Array.from(portraits.matchAll(/alt="([^"]+)"/g), match => match[1])
    assert.equal(names[0], species[card.kind].name, id)
    assert.deepEqual(names.sort(), card.requires.map(kind => species[kind].name).sort(), id)
    assert.ok(offerArt(id, 'collection', photos).includes(portraits), id)
  }

  for (const id of ['haste', 'reed', 'pearls']) {
    assert.equal(mutationPortraits(id, photos), '')
    assert.equal(offerArt(id, 'shop', photos), offerArt(id, 'shop'))
  }
})

test('shop comparisons leave the refresh and purchase to the player', () => {
  const first = new Expedition({ saved: reviewSnapshot('first shop') })
  assert.equal(first.shop?.roll, 0)
  assert.equal(first.colony.shells, 3)
  assert.ok(first.buy('reed') && first.buy('haste'))

  for (const scene of ['saved', 'spent', 'miss'] as const) {
    const run = new Expedition({ saved: reviewSnapshot(scene) })
    assert.equal(run.index, 4)
    assert.equal(run.game.map.id, 'crown')
    assert.equal(run.shop?.roll, 0)
    assert.deepEqual(run.shop?.sold, [])
    assert.equal(run.colony.shells, scene === 'spent' ? 2 : 3)
    assert.ok(run.refresh())
    assert.equal(run.shop?.offers.some(o => o.id === 'risingCrest'), scene !== 'miss')
    assert.equal(run.buy('risingCrest'), scene === 'saved')
  }
})

test('review scenes resume at the intended decisions and endings', () => {
  assert.equal(reviewSnapshot('blessing').game.phase, 'reward')
  assert.equal(reviewSnapshot('evolution').growth?.next, 'kelp')
  assert.equal(reviewSnapshot('kelp').growth?.next, 'ember')

  const ember = new Expedition({ saved: reviewSnapshot('ember') })
  assert.equal(ember.game.map.id, 'ember')
  assert.equal(ember.game.phase, 'build')
  assert.equal(ember.game.wave, 1)
  assert.equal(ember.game.blessings.length, 0)
  assert.ok(!ember.shop)

  const shop = new Expedition({ saved: reviewSnapshot('map') })
  const pearls = shop.colony.pearls
  assert.equal(shop.game.map.id, 'mirror')
  assert.equal(shop.colony.shells, 4)
  assert.ok(shop.buy('reed'))
  assert.equal(shop.colony.pearls, pearls)
  assert.equal(shop.colony.roster.length, 4)
  const visit = shop.shop
  assert.ok(visit)
  assert.deepEqual(visit.sold, ['reed'])
  assert.ok(visit.offers.every(offer => offer.type !== 'recruit' || visit.sold.includes(offer.id)))
  assert.ok(shop.refresh())
  assert.equal(shop.colony.shells, 1)
  const refreshed = shop.shop
  assert.ok(refreshed)
  assert.deepEqual(refreshed.sold, ['reed'])
  assert.ok(refreshed.offers.every(offer => offer.type !== 'recruit' || refreshed.sold.includes(offer.id)))

  const reserve = new Expedition({ saved: reviewSnapshot('reserve') })
  assert.match(reserve.buyError('clam') ?? '', /Keep 20 pearls/)
  assert.ok(reserve.buy('patientHunter'))
  assert.equal(reserve.colony.pearls, 20)

  for (const outcome of ['won', 'lost'] as const) {
    const run = new Expedition({ saved: reviewSnapshot(outcome) })
    assert.equal(run.game.phase, 'wave')
    assert.equal(run.game.map.id, outcome === 'won' ? 'crown' : 'temple')
    assert.equal(run.game.wave, outcome === 'won' ? 10 : 1)
    if (outcome === 'won') {
      assert.equal(run.game.report?.waves.length, 50)
      assert.equal(run.game.blessings.length, 5)
    }
    run.update(0.35)
    assert.equal(run.result?.outcome, outcome)
  }
})
