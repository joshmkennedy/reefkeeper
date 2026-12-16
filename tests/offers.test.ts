import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mutations } from '../src/mutations.ts'
import { originalNotes, recruits, species, speciesNotes, type Species } from '../src/species.ts'
import {
  canBuy, evolutionOffers, isEligibleEvolution, openShop, refreshCost, refreshShop, validOffer,
  type Context, type Offer,
} from '../src/offers.ts'

const temple: Context = { seed: 48, index: 0, wave: 2, roster: ['coral'], mutations: [], coralPair: true }
const ids = (cards: Offer[]) => cards.map(card => card.id)
const legacyRoster: Species[] = ['coral', ...recruits]

test('older recruit descriptions stay valid for pending shops and free picks', () => {
  for (const stage of ['shop', 'evolution'] as const) {
    for (const kind of recruits) {
      const card = { id: kind, name: species[kind].name, kind, type: 'recruit', price: stage === 'shop' ? 15 : 0 }
      assert.ok(validOffer({ ...card, description: originalNotes[kind] }, stage))
      assert.ok(validOffer({ ...card, description: speciesNotes[kind] }, stage))
      assert.equal(validOffer({ ...card, description: 'Edited effect' }, stage), false)
    }
  }
})

test('a saved Temple hand and next refresh are reproducible independently of the free draft', () => {
  const visit = openShop(temple)
  assert.deepEqual(ids(visit.offers), ['overcharge', 'power', 'haste'])
  const saved = JSON.parse(JSON.stringify(visit))

  const next = refreshShop(temple, visit)!
  assert.deepEqual(ids(next.offers), ['patientHunter', 'reach', 'power'])
  assert.equal(evolutionOffers(temple)[2].id, 'longArc')
  assert.deepEqual(refreshShop(temple, saved), next)
  assert.equal(refreshCost(visit), 5)
  assert.equal(refreshCost(next), 10)
  assert.equal(visit.roll, 0)
})

test('the opening draft draws two distinct recruits from the entire catalog and one Coral strategy', () => {
  const seenRecruits = new Set<string>()
  const seen = new Set<string>()
  for (let seed = 0; seed < 128; seed++) {
    const ctx = { ...temple, seed }
    const cards = evolutionOffers(ctx)
    assert.equal(new Set(ids(cards)).size, 3)
    for (const card of cards.slice(0, 2)) {
      assert.equal(card.type, 'recruit')
      assert.ok(card.kind)
      assert.equal(card.name, species[card.kind].name)
      assert.equal(card.description, speciesNotes[card.kind])
      seenRecruits.add(card.id)
    }
    assert.equal(cards[2].type, 'mutation')
    assert.ok(cards.every(card => card.price === 0 && validOffer(card, 'evolution')))
    seen.add(cards[2].id)
    assert.ok(!ids(evolutionOffers({ ...ctx, coralPair: false })).includes('stormRelay'))
  }
  assert.deepEqual(seenRecruits, new Set(recruits))
  assert.deepEqual([...seen].sort(), ['forkedDischarge', 'longArc', 'overcharge', 'patientHunter', 'stormRelay'])
})

test('Adaptive Radiation extends the same seeded draw with a distinct eligible fourth choice when possible', () => {
  for (const ctx of [temple, { ...temple, index: 1, wave: 3 }]) {
    const extended = evolutionOffers(ctx, 4)
    assert.deepEqual(extended.slice(0, 3), evolutionOffers(ctx))
    assert.equal(new Set(ids(extended)).size, 4)
    assert.ok(extended.every(card => isEligibleEvolution(ctx, card.id) && card.price === 0))
  }

  const limited = { ...temple, roster: legacyRoster, mutations: Object.keys(mutations).filter(id => id !== 'longArc') }
  assert.deepEqual(ids(evolutionOffers(limited, 4)), ['longArc'])
})

test('the first shop offers a 2-shell choice plus optional support, even before recruiting', () => {
  for (const roster of [['coral'], ['coral', 'spore']] as const) {
    for (let seed = 0; seed < 64; seed++) {
      const ctx = { ...temple, seed, roster, index: 1, wave: 1, shells: 3, pearls: 100 }
      const visit = openShop(ctx)
      assert.deepEqual(visit.offers.map(card => [card.type, card.price]), [
        ['mutation', 2], ['recruit', 2], ['support', 1],
      ])
      assert.ok(visit.offers.every(card => canBuy(ctx, visit, card.id)))
    }
  }
})

test('the last shop keeps a one-shell option, even with a full roster and after buying a mutation', () => {
  for (const roster of [['coral', 'spore'], ['coral', 'spore', 'maw', 'reed']] as const) {
    for (let seed = 0; seed < 64; seed++) {
      const ctx = { ...temple, seed, roster, index: 2, wave: 1, shells: 4, pearls: 125 }
      const visit = openShop(ctx)
      assert.ok(visit.offers.some(card => card.type === 'support' && card.price === 1))
      assert.equal(visit.offers.some(card => card.type === 'recruit'), roster.length < 4)
      assert.ok(visit.offers.every(card => canBuy(ctx, visit, card.id)))

      const mutation = visit.offers.find(card => card.type === 'mutation')!
      assert.equal(mutation.price, 2)
      visit.sold.push(mutation.id)
      const after = { ...ctx, mutations: [mutation.id], shells: 1 }
      const next = refreshShop(after, visit)!
      assert.deepEqual(next.sold, visit.sold)
      assert.deepEqual(next.offers.find(card => card.id === mutation.id), mutation)
      assert.equal(canBuy(after, next, mutation.id), false)
      assert.ok(next.offers.some(card => card.price === 1 && canBuy(after, next, card.id)))
      assert.equal(new Set(ids(next.offers)).size, 3)
    }
  }
})

test('an early purchase unlocks a possible later mutation without promising the combination', () => {
  const outcomes = new Set<boolean>()
  for (let seed = 0; seed < 256; seed++) {
    const first = { ...temple, seed, roster: ['coral', 'spore'] as const, index: 1, wave: 1, shells: 3 }
    const visit = openShop(first)
    if (!canBuy(first, visit, 'maw')) {
      continue
    }
    const draft = { ...first, wave: 3 }
    assert.equal(isEligibleEvolution(draft, 'giantBite'), false)
    const paid = { ...draft, shells: 1, roster: ['coral', 'spore', 'maw'] as const }
    assert.ok(isEligibleEvolution(paid, 'giantBite'))
    outcomes.add(ids(evolutionOffers(paid)).includes('giantBite'))
  }
  assert.deepEqual(outcomes, new Set([true, false]))
})

test('recruiting a species changes the next shop and future evolution options', () => {
  for (const recruit of ['spore', 'anemone'] as const) {
    const shopIds = new Set<string>()
    const draftIds = new Set<string>()
    for (let seed = 0; seed < 96; seed++) {
      const ctx: Context = { ...temple, seed, index: 1, wave: 1, roster: ['coral', recruit], mutations: ['longArc'] }
      const shop = openShop(ctx)
      const draft = evolutionOffers({ ...ctx, wave: 3 })
      assert.equal(draft[0].type, 'recruit')
      assert.ok(!ids(draft).includes(recruit))
      assert.equal(draft[1].type, 'mutation')
      assert.equal(new Set(ids(draft)).size, 3)
      assert.equal(new Set(ids(shop.offers)).size, 3)
      assert.equal(shop.offers.filter(card => card.type === 'recruit').length, 1)
      assert.ok(!ids(shop.offers).includes(recruit))
      assert.ok(shop.offers.some(card => card.type === 'mutation'))
      assert.ok(shop.offers.every(card => validOffer(card, 'shop') && canBuy(ctx, shop, card.id)))
      for (const id of ids(shop.offers)) {
        shopIds.add(id)
      }
      for (const id of ids(draft)) {
        draftIds.add(id)
      }
    }
    for (const set of [shopIds, draftIds]) {
      assert.equal(set.has('stowaway'), recruit === 'spore')
      assert.equal(set.has('conductiveTide'), recruit === 'anemone')
      assert.equal(set.has('pressureBloom'), false)
      assert.equal(set.has('longArc'), false)
    }
    assert.equal(shopIds.has('borrowedTide'), recruit === 'anemone')
    assert.equal(shopIds.has('stormRelay'), false)
    assert.equal(draftIds.has('borrowedTide'), false)
  }
})

test('between-reef shops draw from the full roster and prioritize recruits the player can also plant', () => {
  const cheapest = Math.min(...recruits.map(kind => species[kind].cost))
  for (const index of [1, 2]) {
    const seen = new Set<string>()
    for (let seed = 0; seed < 128; seed++) {
      const ctx = { ...temple, index, seed, wave: 1, pearls: 100 }
      const visit = openShop(ctx)
      const recruit = visit.offers.find(card => card.type === 'recruit')!
      assert.equal(recruit.price, 15)
      assert.equal(validOffer(recruit, 'evolution'), false)
      assert.equal(validOffer({ ...recruit, price: 0 }, 'shop'), false)
      seen.add(recruit.id)

      const budget = { ...ctx, pearls: 15 + cheapest }
      const affordable = openShop(budget)
      const refreshed = refreshShop(budget, affordable)!
      for (const hand of [affordable, refreshed]) {
        const card = hand.offers.find(item => item.type === 'recruit')!
        assert.equal(species[card.kind!].cost + card.price, budget.pearls)
      }
    }
    assert.deepEqual(seen, new Set(recruits))
  }
})

test('sold slots and repair persist across refresh in the original Temple shop', () => {
  const original = { ...temple, combatVersion: 2 as const }
  const visit = openShop(original)
  assert.equal(visit.offers[0].id, 'longArc')
  visit.repaired = true
  visit.sold.push('longArc')
  const ctx = { ...original, mutations: ['longArc'] }
  assert.equal(canBuy(ctx, visit, 'longArc'), false)
  assert.equal(canBuy(ctx, visit, 'patientHunter'), false)
  const next = refreshShop(ctx, visit)!
  assert.equal(next.repaired, true)
  assert.deepEqual(next.sold, ['longArc'])
  assert.deepEqual(next.offers[0], visit.offers[0])
  assert.ok(next.offers.slice(1).every(card => card.type === 'support'))
  assert.ok(ids(next.offers).includes('reach'))
  assert.equal(refreshShop({ ...ctx, index: 1 }, next), null)

  const kelp = { ...ctx, index: 1, wave: 1, mutations: ['longArc', 'patientHunter'] }
  const stock = openShop(kelp)
  assert.deepEqual(stock.offers.map(card => card.type), ['recruit', 'support', 'support'])
  assert.ok(refreshShop(kelp, stock))
  assert.ok(ids(evolutionOffers({ ...kelp, wave: 3, coralPair: false })).includes('forkedDischarge'))
})

test('four species close recruitment in free drafts, shops and refreshes, including stale offers', () => {
  const ctx: Context = { ...temple, index: 1, wave: 1, roster: ['coral', 'anemone', 'spore'] }
  const visit = openShop(ctx)
  const recruit = visit.offers.find(card => card.type === 'recruit')!
  assert.ok(canBuy(ctx, visit, recruit.id))
  assert.ok(isEligibleEvolution(ctx, recruit.id))

  const fourth = recruit.id === 'sponge' ? 'maw' : 'sponge'
  const full: Context = { ...ctx, roster: [...ctx.roster, fourth] }
  assert.equal(canBuy(full, visit, recruit.id), false)
  assert.equal(isEligibleEvolution(full, recruit.id), false)
  const draft = evolutionOffers({ ...full, wave: 3 }, 4)
  assert.equal(draft.length, 4)
  assert.ok(draft.every(card => card.type === 'mutation' && isEligibleEvolution(full, card.id)))

  const shop = openShop(full)
  const refreshed = refreshShop(full, shop)!
  for (const hand of [shop, refreshed]) {
    assert.equal(hand.offers.length, 3)
    assert.ok(hand.offers.every(card => card.type !== 'recruit' && canBuy(full, hand, card.id)))
  }

  const exhausted = { ...full, mutations: Object.keys(mutations) }
  assert.deepEqual(ids(evolutionOffers(exhausted)), ['pearls'])
  assert.ok(isEligibleEvolution(exhausted, 'pearls'))
})

test('a legacy full roster keeps its Pressure Bloom draw and refresh can replace just the last unsold card', () => {
  const ember: Context = {
    seed: 73, index: 2, wave: 1, combatVersion: 1,
    roster: legacyRoster, mutations: ['longArc', 'giantBloom'],
  }
  const visit = openShop(ember)
  assert.deepEqual(ids(visit.offers), ['pressureBloom', 'haste', 'reach'])
  assert.ok(canBuy(ember, visit, 'pressureBloom'))
  assert.equal(canBuy({ ...ember, roster: ['coral', 'spore'] }, visit, 'pressureBloom'), false)
  visit.sold.push('haste', 'reach')

  const next = refreshShop(ember, visit)!
  assert.deepEqual(ids(next.offers), ['forkedDischarge', 'haste', 'reach'])
  assert.equal(canBuy(ember, next, 'haste'), false)
  assert.equal(canBuy(ember, next, 'pressureBloom'), false)
  assert.ok(canBuy(ember, next, 'forkedDischarge'))
  next.sold.push('forkedDischarge')
  assert.deepEqual(visit.sold, ['haste', 'reach'])
  assert.equal(refreshShop(ember, next), null)
})

test('recruits unlock their own mutations in evolutions and shops, without duplicate or pre-recruit offers', () => {
  for (const id of ['twinSuns', 'giantBite', 'risingCrest', 'pearlFeast', 'soloBloom', 'mirrorFan'] as const) {
    const kind = mutations[id].kind
    const ctx: Context = { ...temple, index: 1, wave: 1, roster: ['coral', kind] }
    assert.equal(isEligibleEvolution(temple, id), false)
    assert.equal(isEligibleEvolution({ ...ctx, combatVersion: 1 }, id), false)
    assert.equal(isEligibleEvolution({ ...ctx, mutations: [id] }, id), false)
    assert.ok(isEligibleEvolution(ctx, id))
    const offers = Array.from({ length: 64 }, (_, seed) => ({ ...ctx, seed }))
    assert.ok(offers.some(draw => evolutionOffers(draw).some(card => card.id === id && !card.price)))
    assert.ok(offers.some(draw => {
      const visit = openShop(draw)
      return visit.offers.some(card => card.id === id && card.price === 30 && canBuy(draw, visit, id))
    }))
  }
})

test('version 2 rolls the reserved mutation by species and preserves the version 1 recruit stream', () => {
  let shopClams = 0
  let freeClams = 0
  for (let seed = 0; seed < 512; seed++) {
    const shop: Context = { ...temple, seed, combatVersion: 2, index: 1, wave: 1, roster: ['coral', 'clam'] }
    const oldShop = openShop({ ...shop, combatVersion: 1 })
    const visit = openShop(shop)
    const recruit = (card: Offer) => card.type === 'recruit'
    assert.equal(visit.offers.find(recruit)?.id, oldShop.offers.find(recruit)?.id)
    if (visit.offers[0].kind === 'clam') {
      shopClams++
    }

    const draft = { ...shop, wave: 3 }
    const free = evolutionOffers(draft)
    assert.equal(free[0].id, evolutionOffers({ ...draft, combatVersion: 1 })[0].id)
    if (free[1].kind === 'clam') {
      freeClams++
    }
  }

  // Clam has one ability. Coral has several. Each should get about half the slots.
  for (const count of [shopClams, freeClams]) {
    assert.ok(count > 205 && count < 307, String(count))
  }
})

test('only the last stop reduces mutation and support prices, including on refresh', () => {
  const seen = new Set<string>()
  for (const index of [1, 2]) {
    const ctx: Context = { ...temple, index, wave: 1, roster: ['coral', 'reed'] }
    const visit = openShop(ctx)
    for (const stock of [visit, refreshShop(ctx, visit)!]) {
      for (const card of stock.offers) {
        const prices = index === 2 ? { mutation: 10, support: 5, recruit: 15 } : { mutation: 30, support: 15, recruit: 15 }
        if (card.type === 'pearls') {
          assert.fail('The pearl cache is only offered as a free evolution.')
        }
        assert.equal(card.price, prices[card.type])
        assert.ok(canBuy(ctx, stock, card.id))
        seen.add(card.type)
      }
    }
  }
  assert.deepEqual(seen, new Set(['mutation', 'support', 'recruit']))
})

test('an exhausted catalog grants a single cache, and edited prices and unknown IDs fail validation', () => {
  const all: Context = { ...temple, roster: legacyRoster, mutations: Object.keys(mutations) }
  assert.deepEqual(ids(evolutionOffers(all)), ['pearls'])
  assert.ok(isEligibleEvolution(all, 'pearls'))
  assert.equal(isEligibleEvolution(temple, 'pearls'), false)
  const card = openShop(temple).offers[0]
  assert.equal(validOffer({ ...card, price: 0 }, 'shop'), false)
  assert.equal(validOffer({ ...card, id: '__proto__' }, 'shop'), false)
  assert.equal(validOffer({ ...card, name: 'Bad card' }, 'shop'), false)
})

test('partner weighting keeps the previous draws, owner odds, eligibility and unique hands', () => {
  const base: Context = { seed: 24, index: 2, wave: 10, combatVersion: 12, shells: 4,
    roster: ['coral', 'anemone', 'spore'], mutations: [] }
  assert.deepEqual(ids(evolutionOffers(base)), ['maw', 'tidePool', 'patientHunter'])
  assert.deepEqual(ids(openShop({ ...base, wave: 1 }).offers), ['seedBank', 'veil', 'borrowedTide'])

  let before = 0
  let after = 0
  const owner = (id: string) => mutations[id as keyof typeof mutations]
  for (let seed = 1; seed <= 512; seed++) {
    const ctx = { ...base, seed, combatVersion: 13 as const }
    const old = ids(evolutionOffers({ ...base, seed }, 4))
    const hand = ids(evolutionOffers(ctx, 4))
    assert.equal(owner(hand[1]).kind, owner(old[1]).kind)
    assert.equal(new Set(hand).size, 4)
    assert.ok(hand.every(id => isEligibleEvolution(ctx, id)))
    before += Number(owner(old[1]).requires.length > 1)
    after += Number(owner(hand[1]).requires.length > 1)
    assert.equal(evolutionOffers({ ...ctx, roster: ['drum'] })[1].id,
      evolutionOffers({ ...base, seed, roster: ['drum'] })[1].id)
  }
  assert.ok(after > before && after < 512)
})

test('six reserved names rotate on an open roster and every recruit can still miss', () => {
  const missing = new Set<string>()
  for (let seed = 0; seed < 128; seed++) {
    const ctx: Context = { ...temple, seed, wave: 10, combatVersion: 13, shells: 2 }
    const opening = ids(evolutionOffers(ctx)).slice(0, 2)
    const shop = openShop({ ...ctx, index: 1, wave: 1 })
    const visit = shop.offers.find(o => o.type === 'recruit')!.id
    const later = [1, 2, 3].map(index => evolutionOffers({ ...ctx, index })[0].id)
    const sequence = new Set([...opening, visit, ...later])
    assert.equal(sequence.size, 6)
    for (const id of recruits) {
      if (!sequence.has(id)) {
        missing.add(id)
      }
    }

    const owned = { ...ctx, index: 1, roster: ['coral', later[0]] as Species[] }
    const fallback = evolutionOffers(owned)
    assert.ok(fallback.every(o => isEligibleEvolution(owned, o.id)))
    assert.equal(new Set(ids(fallback)).size, 3)
  }
  assert.equal(missing.size, recruits.length)
})

test('old expeditions retain the original effects and draw pool, including pending cards', () => {
  const old = { ...temple, combatVersion: 17 as const, roster: ['coral', 'spore', 'veil'] as const }
  const current = { ...old, combatVersion: 18 as const }
  for (const id of ['overcharge', 'feverTide', 'burningSpore']) {
    assert.equal(isEligibleEvolution(old, id), false)
    assert.equal(isEligibleEvolution(current, id), true)
  }

  const pool = Object.keys(mutations).filter(id => id !== 'deepSaturation')
  const before = evolutionOffers({ ...old, mutations: pool }).find(card => card.id === 'deepSaturation')!
  const after = evolutionOffers({ ...current, mutations: pool }).find(card => card.id === 'deepSaturation')!
  assert.match(before.description, /15% tick damage/)
  assert.match(after.description, /Colony · \+10% damage to poisoned swimmers/)
  assert.ok(validOffer(before, 'evolution', undefined, 17))
  assert.equal(validOffer(after, 'evolution', undefined, 17), false)
  assert.equal(validOffer(before, 'evolution', undefined, 18), false)
})
