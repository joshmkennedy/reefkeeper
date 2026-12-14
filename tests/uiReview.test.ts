import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Expedition } from '../src/expedition.ts'
import { reviewSnapshot } from '../tools/ui-review.ts'

test('review scenes resume at the intended decisions and endings', () => {
  assert.equal(reviewSnapshot('blessing').game.phase, 'reward')
  assert.equal(reviewSnapshot('evolution').growth?.next, 'kelp')
  assert.equal(reviewSnapshot('kelp').growth?.next, 'ember')

  const shop = new Expedition({ saved: reviewSnapshot('map') })
  assert.equal(shop.game.map.id, 'ember')
  assert.equal(shop.colony.pearls, 286)
  assert.ok(shop.buy('clam'))
  assert.equal(shop.colony.pearls, 271)
  assert.equal(shop.colony.roster.length, 4)
  assert.ok(shop.refresh())
  assert.equal(shop.colony.pearls, 266)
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
