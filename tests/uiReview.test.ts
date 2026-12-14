import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Expedition } from '../src/expedition.ts'
import { reviewSnapshot } from '../tools/ui-review.ts'

test('shop comparisons leave the refresh and purchase to the player', () => {
  const first = new Expedition({ saved: reviewSnapshot('first shop') })
  assert.equal(first.shop?.roll, 0)
  assert.equal(first.colony.shells, 3)
  assert.ok(first.buy('reed') && first.buy('haste'))

  for (const scene of ['saved', 'spent', 'miss'] as const) {
    const run = new Expedition({ saved: reviewSnapshot(scene) })
    assert.equal(run.index, 2)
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

  const shop = new Expedition({ saved: reviewSnapshot('map') })
  assert.equal(shop.game.map.id, 'ember')
  assert.equal(shop.colony.pearls, 326)
  assert.equal(shop.colony.shells, 3)
  assert.ok(shop.buy('clam'))
  assert.equal(shop.colony.pearls, 326)
  assert.equal(shop.colony.roster.length, 4)
  assert.equal(shop.refresh(), false)
  assert.equal(shop.colony.shells, 1)
  const visit = shop.shop
  assert.ok(visit)
  assert.deepEqual(visit.sold, ['clam'])
  assert.ok(visit.offers.every(offer => offer.type !== 'recruit' || visit.sold.includes(offer.id)))

  const reserve = new Expedition({ saved: reviewSnapshot('reserve') })
  assert.match(reserve.buyError('clam') ?? '', /Keep 20 pearls/)
  assert.ok(reserve.buy('patientHunter'))
  assert.equal(reserve.colony.pearls, 20)

  for (const outcome of ['won', 'lost'] as const) {
    const run = new Expedition({ saved: reviewSnapshot(outcome) })
    assert.equal(run.game.phase, 'wave')
    run.update(0.35)
    assert.equal(run.result?.outcome, outcome)
  }
})
