import { originalNotes, recruits, rooted, rosterLimit, species, speciesNotes, type Species } from './species.ts'
import type { CombatVersion } from './game.ts'
import { mutationInfo, mutations, supportInfo, supports } from './mutations.ts'
import { keyedRandom } from './random.ts'
import { currentCombatVersion, routeFor, type Evolution, type Offer, type ShopCurrency, type Visit } from './expeditionTypes.ts'

export type { Offer, Visit }

export type Context = {
  seed: number
  index: number
  wave: number
  roster: readonly Species[]
  mutations: readonly string[]
  pearls?: number
  shells?: number
  coralPair?: boolean
  combatVersion?: CombatVersion
}

type Prices = { currency: ShopCurrency; recruit: number; mutation: number; support: number }
export const shellPrices = { currency: 'shells', recruit: 2, mutation: 2, support: 1, repair: 1, refresh: 1 } as const
const regularPrices: Prices = { currency: 'pearls', recruit: 15, mutation: 30, support: 15 }
const closingPrices: Prices = { currency: 'pearls', recruit: 15, mutation: 10, support: 5 }

export function shopPrices({ shells }: Pick<Context, 'shells'>, lastReefPrices = false) {
  if (shells !== undefined) {
    return shellPrices
  }
  return lastReefPrices ? closingPrices : regularPrices
}

// Earlier saves stored this wording on pending recruitment cards.
const legacyDescriptions: Partial<Record<Species, string>> = {
  anemone: 'Slow groups at a bend to give nearby Corals more time to strike.',
  spore: 'Launch delayed blasts into dense schools. Aim where routes meet.',
  maw: 'Bites one swimmer at close range and holds a survivor for 0.65s.',
}

export const fallbackPearls = 20
const fallback: Offer = {
  id: 'pearls',
  type: 'pearls',
  name: 'Pearl Cache',
  description: `Gain ${fallbackPearls} pearls.`,
  price: 0,
}

function offer(id: string, stage: 'evolution' | 'shop', prices = regularPrices, version = currentCombatVersion): Offer | undefined {
  if (stage === 'evolution' && id === fallback.id) {
    return { ...fallback }
  }

  const recruit = recruits.find(kind => kind === id)
  if (recruit) {
    return {
      id, type: 'recruit', name: species[recruit].name, description: speciesNotes[recruit],
      kind: recruit, price: stage === 'shop' ? prices.recruit : 0,
    }
  }

  const mutation = mutationInfo(id, version)
  const ability = mutation ?? (stage === 'shop' ? supportInfo(id, prices.currency) : undefined)
  if (!ability || (stage === 'shop' && id === 'stormRelay')) {
    return undefined
  }

  const { name, description, kind } = ability
  const type = mutation ? 'mutation' : 'support'
  const price = stage === 'evolution' ? 0 : prices[type]
  return { id, type, name, description, ...(kind && { kind }), price }
}

export function validOffer(value: unknown, stage: 'evolution' | 'shop', prices = regularPrices, version = currentCombatVersion): value is Offer {
  if (!value || typeof value !== 'object' || !('id' in value) || typeof value.id !== 'string') {
    return false
  }

  const expected = offer(value.id, stage, prices, version)
  const card = value as Partial<Offer>
  if (!expected || card.type !== expected.type || card.price !== expected.price ||
      card.name !== expected.name || card.kind !== expected.kind) {
    return false
  }

  if (card.type === 'recruit' && card.kind && typeof card.description === 'string') {
    if (card.description === originalNotes[card.kind]) {
      return true
    }
    if ((stage === 'evolution' || card.kind === 'maw') && card.description === legacyDescriptions[card.kind]) {
      return true
    }
  }
  return card.description === expected.description
}

// Every roll gets its own stream, independent of UI or scenery.
function randomFor({ seed, index, wave, combatVersion }: Context, purpose: 'evolution' | 'shop', roll: number) {
  // Keep the original stream name so existing expeditions draw the same offers.
  const stream = purpose === 'evolution' ? 'growth' : purpose
  // Keep the original reef-clear draw when comparing five and ten waves.
  const drawWave = purpose === 'evolution' && (combatVersion ?? 0) >= 4 ? 5 : wave
  const key = `1|${seed}|${index}|${drawWave}|${stream}|${roll}`
  // Preserve historical rolls. Only new shop refreshes mix adjacent roll keys.
  return keyedRandom(key, purpose === 'shop' && roll > 0 && (combatVersion ?? 0) >= 5)
}

const mutationIds = Object.keys(mutations).sort()
const supportIds = Object.keys(supports).sort()

function availableRecruits(ctx: Context) {
  if (ctx.roster.length >= rosterLimit) {
    return []
  }
  return recruits.filter(kind => !ctx.roster.includes(kind))
}

function availableMutations(ctx: Context) {
  return mutationIds.filter(id => {
    const mutation = mutationInfo(id)!
    if ((mutation.since ?? 1) > (ctx.combatVersion ?? currentCombatVersion)) {
      return false
    }
    if (ctx.combatVersion === 1 && mutation.kind && rooted(mutation.kind)) {
      return false
    }
    return !ctx.mutations.includes(id) && (id !== 'stormRelay' || ctx.coralPair) &&
      mutation.requires.every(kind => ctx.roster.includes(kind))
  })
}

function draw(pool: string[], random: () => number) {
  const index = Math.floor(random() * pool.length)
  return pool.splice(index, 1)[0]
}

function paired(id: string) {
  return (mutationInfo(id)?.requires.length ?? 0) > 1
}

// Reuse the fraction left over from picking an owner. This keeps the next
// recruit roll independent of the number of compatible cards in this group.
function ownerCard(ctx: Context, group: string[], fraction: number) {
  if ((ctx.combatVersion ?? currentCombatVersion) < 13) {
    return group[Math.floor(fraction * group.length)]
  }
  const weight = (id: string) => paired(id) ? 5 : 2
  let ticket = fraction * group.reduce((sum, id) => sum + weight(id), 0)
  for (const id of group) {
    ticket -= weight(id)
    if (ticket < 0) {
      return id
    }
  }
  return group[group.length - 1]
}

// Make the reserved mutation slot equally likely to feature each eligible
// species. Split a single roll so recruitment still draws from the same stream.
function drawMutation(ctx: Context, pool: string[], random: () => number) {
  if (ctx.combatVersion === 1) {
    return draw(pool, random)
  }

  const bySpecies = new Map<Species | undefined, string[]>()
  for (const id of pool) {
    const kind = mutationInfo(id)!.kind
    const ids = bySpecies.get(kind)
    if (ids) {
      ids.push(id)
    } else {
      bySpecies.set(kind, [id])
    }
  }

  const groups = [...bySpecies.values()]
  const roll = random() * groups.length
  const group = groups[Math.floor(roll)]
  const card = ownerCard(ctx, group, roll % 1)
  pool.splice(pool.indexOf(card), 1)
  return card
}

// The two Temple recruits start a shuffled sequence. Kelp's first shop
// uses its third name, then the remaining three free picks use names 4–6.
// Other shops, refreshes and flexible slots stay independent. An owned or
// unavailable name falls back to the normal draw from the eligible pool.
function drawRecruit(ctx: Context, pool: string[], random: () => number, position: number) {
  const fallbackIndex = Math.floor(random() * pool.length)
  const first = randomFor({ ...ctx, index: 0 }, 'evolution', 0)
  const deck = [...recruits]
  for (let i = 0; i < position; i++) {
    draw(deck, first)
  }
  const index = pool.indexOf(draw(deck, first))
  return pool.splice(index < 0 ? fallbackIndex : index, 1)[0]
}

export function evolutionOffers(ctx: Context, choices = 3): Offer[] {
  const random = randomFor(ctx, 'evolution', 0)
  const recruitsLeft = availableRecruits(ctx)
  const effects = availableMutations(ctx)
  const ids: string[] = []
  const recruitCount = ctx.index === 0 ? 2 : 1
  while (recruitsLeft.length && ids.length < recruitCount) {
    const rotate = ctx.index > 0 && (ctx.combatVersion ?? currentCombatVersion) >= 13
    ids.push(rotate ? drawRecruit(ctx, recruitsLeft, random, ctx.index + 2) : draw(recruitsLeft, random))
  }
  if (effects.length) {
    ids.push(drawMutation(ctx, effects, random))
  }

  const remaining = [...recruitsLeft, ...effects].sort()
  while (remaining.length && ids.length < choices) {
    if ((ctx.combatVersion ?? currentCombatVersion) < 13) {
      ids.push(draw(remaining, random))
      continue
    }
    // An extra ticket in flexible slots. Remove the winner from the
    // original pool so a four-card hand cannot repeat a card.
    const next = draw([...remaining, ...remaining.filter(paired)], random)
    ids.push(next)
    remaining.splice(remaining.indexOf(next), 1)
  }
  return ids.length ? ids.map((id) => offer(id, 'evolution', undefined, ctx.combatVersion)!) : [{ ...fallback }]
}

export function isEligibleEvolution(ctx: Context, id: string) {
  const recruit = recruits.find(kind => kind === id)
  if (recruit) {
    return availableRecruits(ctx).includes(recruit)
  }

  const effects = availableMutations(ctx)
  if (id === fallback.id) {
    return !effects.length && !availableRecruits(ctx).length
  }
  return effects.includes(id)
}

// A pending Temple visit from an older expedition remains valid at wave two.
export function shopWave(index: number) {
  return index === 0 ? 2 : 1
}

export function visitId({ seed, index, wave }: Pick<Context, 'seed' | 'index' | 'wave'>) {
  return `${seed}:${index}:${wave}`
}

function shopRecruits(ctx: Context, sold: string[]) {
  if (ctx.index === 0) {
    return []
  }
  return availableRecruits(ctx).filter(kind => !sold.includes(kind))
}

function shopAbilities(ctx: Context, sold: string[]) {
  const cards = supportIds.filter((id) =>
    !sold.includes(id) && supportInfo(id)!.requires.every((kind) => ctx.roster.includes(kind)),
  )
  if (ctx.index === 0 && sold.some((id) => mutationInfo(id))) {
    return cards
  }

  const available = availableMutations(ctx).filter((id) => id !== 'stormRelay' && !sold.includes(id))
  // Protect a stand-alone opener choice for each remaining free draft.
  const basic = available.filter((id) => {
    const mutation = mutationInfo(id)!
    return mutation.kind === ctx.roster[0] && mutation.requires.length === 1
  })
  const draftsLeft = routeFor(ctx.combatVersion ?? 2).length - 1 - ctx.index
  for (const id of available) {
    if (!basic.includes(id) || basic.length > draftsLeft) {
      cards.push(id)
    }
  }
  return cards.sort()
}

export function canBuy(ctx: Context, visit: Visit, id: string) {
  return visit.id === visitId(ctx) &&
    visit.offers.some((card) => card.id === id && validOffer(card, 'shop', shopPrices(ctx, visit.lastReefPrices), ctx.combatVersion)) &&
    (shopRecruits(ctx, visit.sold).some(kind => kind === id) || shopAbilities(ctx, visit.sold).includes(id))
}

// Older saves can already be at or above the limit. Keep the team, any
// existing choices and all purchase receipts. Replace only open recruit slots.
export function reconcileRosterOffers(ctx: Context, selection: Evolution | Visit) {
  const cards = selection.offers
  const visit = 'sold' in selection ? selection : null
  const needsReplacement = (card: Offer) => card.type === 'recruit' && !visit?.sold.includes(card.id)
  if (ctx.roster.length < rosterLimit || !cards.some(needsReplacement)) {
    return cards
  }

  const stage = visit ? 'shop' : 'evolution'
  const random = randomFor(ctx, stage, visit?.roll ?? 0)
  const pool = visit ? shopAbilities(ctx, visit.sold) : availableMutations(ctx)
  const unused = pool.filter(id => !cards.some(card => card.id === id))
  const next: Offer[] = []
  for (const card of cards) {
    if (!needsReplacement(card)) {
      next.push(card)
    } else if (unused.length) {
      next.push(offer(draw(unused, random), stage, shopPrices(ctx, visit?.lastReefPrices), ctx.combatVersion)!)
    }
  }
  return next.length ? next : [{ ...fallback }]
}

function stock(ctx: Context, roll: number, sold: string[], previous: Offer[], lastReefPrices = false) {
  const slots = 3 - sold.length
  const prices = shopPrices(ctx, lastReefPrices)
  const random = randomFor(ctx, 'shop', roll)
  const pool = shopAbilities(ctx, sold)
  const candidates = shopRecruits(ctx, sold)
  const fresh = (id: string) => !previous.some(card => card.id === id)
  if (slots <= 0) {
    return null
  }

  // Reserve one slot for a new species and one for a mutation when possible.
  // Prefer a species the player can both recruit and plant right away.
  const ids: string[] = []
  function reserve(options: string[], mutation = false) {
    const unseen = options.filter(fresh)
    const choices = unseen.length ? unseen : options
    ids.push(mutation ? drawMutation(ctx, choices, random) : draw(choices, random))
  }

  // A first visit offers a real choice between spending the odd shell on
  // support and saving it. Preserve that option on a full final shelf or a
  // refresh with only one shell left.
  const support = pool.filter(id => supportInfo(id))
  const fullShelf = slots === 3 && (roll === 0 || ctx.index === routeFor(ctx.combatVersion ?? 2).length - 1)
  const includeSupport = ctx.shells !== undefined && (fullShelf || ctx.shells === 1) && support.length > 0
  const remainingSlots = slots - Number(includeSupport)
  const effects = pool.filter(id => mutationInfo(id))
  if (remainingSlots && effects.length && !sold.some(id => mutationInfo(id)) && (remainingSlots > 1 || !candidates.length)) {
    reserve(effects, true)
  }
  if (remainingSlots && candidates.length) {
    const recruitPearls = ctx.shells === undefined ? prices.recruit : 0
    const affordable = candidates.filter(kind => recruitPearls + species[kind].cost <= (ctx.pearls ?? Infinity))
    const choices = affordable.length ? affordable : candidates
    if ((ctx.combatVersion ?? currentCombatVersion) >= 13 && ctx.index === 1 && roll === 0) {
      ids.push(drawRecruit(ctx, choices.slice(), random, 2))
    } else {
      reserve(choices)
    }
  }
  if (includeSupport) {
    reserve(support)
  }

  // Avoid charging for a refresh that would only shuffle the same cards.
  const flexible = pool.filter(id => ctx.index !== 0 || !mutationInfo(id))
  if (!ids.some(fresh)) {
    const unseen = flexible.filter(fresh)
    if (!unseen.length || ids.length >= slots) {
      return null
    }
    ids.push(draw(unseen, random))
  }

  const remaining = flexible.filter(id => !ids.includes(id))
  while (ids.length < slots && remaining.length) {
    ids.push(draw(remaining, random))
  }
  if (ids.length !== slots) {
    return null
  }

  const cards = ids.map((id) => offer(id, 'shop', prices, ctx.combatVersion)!)
  if (!previous.length) {
    return cards
  }
  return previous.map((card) => sold.includes(card.id) ? card : cards.shift()!)
}

export function openShop(ctx: Context): Visit {
  // Keep the quoted prices of an existing visit across reloads and refreshes.
  const lastReefPrices = ctx.shells === undefined && ctx.index === routeFor(ctx.combatVersion ?? 2).length - 1 && ctx.combatVersion !== 1
  const offers = stock(ctx, 0, [], [], lastReefPrices)!
  const visit: Visit = { id: visitId(ctx), roll: 0, offers, sold: [], repaired: false }
  if (lastReefPrices) {
    visit.lastReefPrices = true
  }
  return visit
}

export function refreshCost(visit: Visit, freeRefreshShop?: string) {
  // Every refresh advances the seeded draw. Only paid rolls raise this visit's price.
  const paid = visit.id === freeRefreshShop ? visit.roll - 1 : visit.roll
  return 5 * (paid + 1)
}

export function refreshShop(ctx: Context, visit: Visit): Visit | null {
  if (visit.id !== visitId(ctx)) {
    return null
  }
  const roll = visit.roll + 1
  const offers = stock(ctx, roll, visit.sold, visit.offers, visit.lastReefPrices)
  return offers ? { ...visit, roll, offers, sold: [...visit.sold] } : null
}
