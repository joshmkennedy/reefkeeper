import type { Species } from './game.ts'
import { mutationInfo, mutations, supportInfo, supports } from './mutations.ts'
import { seeded32 } from './random.ts'
import { expeditionRoute, type Offer, type Visit } from './expeditionTypes.ts'

export type { Offer, Visit }

export type Context = {
  seed: number
  index: number
  wave: number
  roster: readonly Species[]
  mutations: readonly string[]
  coralPair?: boolean
}

// The save reader checks cards before the selected reef and its scene are loaded.
const recruits = {
  anemone: {
    name: 'Tide Anemone',
    description: 'Slow groups at a bend to give nearby Corals more time to strike.',
  },
  spore: {
    name: 'Spore Pod',
    description: 'Launch delayed blasts into dense schools. Aim where routes meet.',
  },
}

export const fallbackPearls = 20
const fallback: Offer = {
  id: 'pearls',
  type: 'pearls',
  name: 'Pearl Cache',
  description: `Gain ${fallbackPearls} pearls.`,
  price: 0,
}

function offer(id: string, stage: 'evolution' | 'shop'): Offer | undefined {
  if (stage === 'evolution' && id === fallback.id) {
    return { ...fallback }
  }
  if (stage === 'evolution' && (id === 'anemone' || id === 'spore')) {
    return { id, type: 'recruit', ...recruits[id], kind: id, price: 0 }
  }

  const mutation = mutationInfo(id)
  const ability = mutation ?? (stage === 'shop' ? supportInfo(id) : undefined)
  if (!ability || (stage === 'shop' && id === 'stormRelay')) {
    return undefined
  }

  const { name, description, kind } = ability
  const type = mutation ? 'mutation' : 'support'
  const price = stage === 'evolution' ? 0 : mutation ? 30 : 15
  return { id, type, name, description, kind, price }
}

export function validOffer(value: unknown, stage: 'evolution' | 'shop'): value is Offer {
  if (!value || typeof value !== 'object' || !('id' in value) || typeof value.id !== 'string') {
    return false
  }

  const expected = offer(value.id, stage)
  const card = value as Partial<Offer>
  return !!expected && card.type === expected.type && card.price === expected.price &&
    card.name === expected.name && card.description === expected.description && card.kind === expected.kind
}

// FNV-1a on the ASCII key. Every roll gets its own stream, independent of UI or scenery.
function randomFor({ seed, index, wave }: Context, purpose: 'evolution' | 'shop', roll: number) {
  // Keep the original stream name so existing expeditions draw the same offers.
  const stream = purpose === 'evolution' ? 'growth' : purpose
  const key = `1|${seed}|${index}|${wave}|${stream}|${roll}`
  let hash = 2166136261
  for (const char of key) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  }
  return seeded32(hash >>> 0)
}

const mutationIds = Object.keys(mutations).sort()
const supportIds = Object.keys(supports).sort()

function availableMutations(ctx: Context) {
  return mutationIds.filter((id) =>
    !ctx.mutations.includes(id) &&
    (id !== 'stormRelay' || ctx.coralPair) &&
    mutationInfo(id)!.requires.every((kind) => ctx.roster.includes(kind)),
  )
}

function draw(pool: string[], random: () => number) {
  const index = Math.floor(random() * pool.length)
  return pool.splice(index, 1)[0]
}

export function evolutionOffers(ctx: Context, choices = 3): Offer[] {
  const random = randomFor(ctx, 'evolution', 0)
  const recruitsLeft = Object.keys(recruits).filter((id) => !ctx.roster.some((kind) => kind === id))
  const effects = availableMutations(ctx)
  const ids: string[] = []
  const recruitCount = ctx.index === 0 ? 2 : 1
  while (recruitsLeft.length && ids.length < recruitCount) {
    ids.push(draw(recruitsLeft, random))
  }
  if (effects.length) {
    ids.push(draw(effects, random))
  }

  const remaining = [...recruitsLeft, ...effects].sort()
  while (remaining.length && ids.length < choices) {
    ids.push(draw(remaining, random))
  }
  return ids.length ? ids.map((id) => offer(id, 'evolution')!) : [{ ...fallback }]
}

export function isEligibleEvolution(ctx: Context, id: string) {
  if (id === 'anemone' || id === 'spore') {
    return !ctx.roster.includes(id)
  }

  const effects = availableMutations(ctx)
  if (id === fallback.id) {
    return !effects.length && ctx.roster.includes('anemone') && ctx.roster.includes('spore')
  }
  return effects.includes(id)
}

// The current three-reef route has one shop per reef.
export function shopWave(index: number) {
  return index === 0 ? 2 : 1
}

export function visitId({ seed, index, wave }: Pick<Context, 'seed' | 'index' | 'wave'>) {
  return `${seed}:${index}:${wave}`
}

function shopPool(ctx: Context, sold: string[]) {
  const cards = supportIds.filter((id) =>
    !sold.includes(id) && supportInfo(id)!.requires.every((kind) => ctx.roster.includes(kind)),
  )
  if (ctx.index === 0 && sold.some((id) => mutationInfo(id))) {
    return cards
  }

  const available = availableMutations(ctx).filter((id) => id !== 'stormRelay' && !sold.includes(id))
  // Protect a stand-alone Coral choice for each remaining free draft.
  const basic = available.filter((id) => {
    const mutation = mutationInfo(id)!
    return mutation.kind === 'coral' && mutation.requires.length === 1
  })
  const draftsLeft = expeditionRoute.length - 1 - ctx.index
  for (const id of available) {
    if (!basic.includes(id) || basic.length > draftsLeft) {
      cards.push(id)
    }
  }
  return cards.sort()
}

export function canBuy(ctx: Context, visit: Visit, id: string) {
  return visit.id === visitId(ctx) &&
    visit.offers.some((card) => card.id === id && validOffer(card, 'shop')) &&
    shopPool(ctx, visit.sold).includes(id)
}

function stock(ctx: Context, roll: number, sold: string[], previous: Offer[]) {
  const slots = 3 - sold.length
  const random = randomFor(ctx, 'shop', roll)
  const pool = shopPool(ctx, sold)
  const fresh = pool.filter((id) => !previous.some((card) => card.id === id))
  if (slots <= 0 || !fresh.length || pool.length < slots) {
    return null
  }

  // Prefer a new mutation for the guaranteed slot. Otherwise reserve an unseen
  // support before filling the rest, so a paid refresh always changes the hand.
  const ids: string[] = []
  const effects = pool.filter((id) => mutationInfo(id))
  const newEffects = fresh.filter((id) => mutationInfo(id))
  const needsMutation = effects.length && !sold.some((id) => mutationInfo(id))
  if (needsMutation) {
    if (slots === 1 && !newEffects.length) {
      return null
    }
    ids.push(draw(newEffects.length ? newEffects : effects, random))
  }
  if (!ids.some((id) => fresh.includes(id))) {
    ids.push(draw(fresh, random))
  }

  const remaining = pool.filter((id) => !ids.includes(id) && (ctx.index !== 0 || !mutationInfo(id)))
  while (ids.length < slots && remaining.length) {
    ids.push(draw(remaining, random))
  }
  if (ids.length !== slots) {
    return null
  }

  const cards = ids.map((id) => offer(id, 'shop')!)
  if (!previous.length) {
    return cards
  }
  return previous.map((card) => sold.includes(card.id) ? card : cards.shift()!)
}

export function openShop(ctx: Context): Visit {
  const offers = stock(ctx, 0, [], [])!
  return { id: visitId(ctx), roll: 0, offers, sold: [], repaired: false }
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
  const offers = stock(ctx, roll, visit.sold, visit.offers)
  return offers ? { ...visit, roll, offers, sold: [...visit.sold] } : null
}
