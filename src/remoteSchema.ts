import { outcomes, readableReport, type WaveReport } from './combatStats.ts'
import { expeditionRoute, isCombatVersion, type CombatVersion } from './expeditionTypes.ts'
import { catalystIds } from './lineage.ts'
import { mutations, supports } from './mutations.ts'
import type { Batch } from './recordPlay.ts'
import { gifts } from './rewards.ts'
import { openers, speciesIds } from './species.ts'
import { buildPattern } from './build.ts'
import { cancellations, rejectionCodes } from './placement.ts'

export { buildPattern }
export const stagingOrigin = 'https://reefkeeper.space-monkeys.workers.dev'
export const maxBytes = 32768
export const runPattern = /^\d{1,10}(-\d{1,10}){3}$/
export type RemoteBatch = Batch & { schema: 1; build: string; combatVersion: CombatVersion }

// Both endpoints validate the JSON wire shape. Reject extra fields even inside
// a known object (including reports restored from a browser checkpoint).
type Check = (value: unknown) => boolean
type Fields = Record<string, Check>
const bool: Check = v => typeof v === 'boolean'
const number = (min: number, max: number): Check => v => typeof v === 'number' && v >= min && v <= max
const integer = (max: number, min = 0): Check => v => Number.isSafeInteger(v) && number(min, max)(v)
const pattern = (re: RegExp): Check => v => typeof v === 'string' && re.test(v)
const oneOf = (...ids: string[]): Check => v => typeof v === 'string' && ids.includes(v)
const optional = (check: Check): Check => v => v === undefined || check(v)
const list = (max: number, check: Check): Check => v => Array.isArray(v) && v.length <= max && v.every(check)

function object(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}

function shape(fields: Fields): Check {
  return v => object(v) && Object.keys(v).every(k => Object.hasOwn(fields, k)) &&
    Object.entries(fields).every(([key, check]) => check(v[key]))
}

const count = integer(1000000)
const id = integer(1000000, 1)
const coordinate = number(-100, 100)
const species = oneOf(...speciesIds)
const mutation = oneOf(...Object.keys(mutations))
const support = oneOf(...Object.keys(supports))
const offer = oneOf(...speciesIds, ...Object.keys(mutations), ...Object.keys(supports), 'pearls')
const blessing = oneOf(...Object.keys(gifts))
const target = oneOf('first', 'strong', 'last')
const enemy = oneOf('dart', 'crab', 'jelly', 'puffer', 'eel', 'manta')
const position = { id, kind: species, level: integer(3, 1), x: coordinate, z: coordinate }
const location = { reef: oneOf(...expeditionRoute), wave: integer(10, 1) }
const plant = shape({
  ...position, damage: number(0, 1e7), kills: count, attacks: count, effects: count,
  ...Object.fromEntries(Object.values(outcomes).map(({ key }) => [key, optional(count)])),
  charges: count, discharges: optional(count), retired: optional(oneOf('sold', 'lost')),
  triggers: v => object(v) && Object.entries(v).every(([key, n]) => mutation(key) && count(n)),
})
const combat = shape({
  ...location, previous: optional(bool), partial: optional(bool), forked: optional(bool),
  chartVersion: optional(integer(4, 1)), plants: list(100, plant),
})

const state = {
  roster: list(11, species), reserve: list(100, species), pearls: count, shells: optional(count),
  health: count, mutations: list(64, mutation), supports: list(12, support),
  board: list(100, shape({ ...position, target, hp: number(-1000, 10000), plant: optional(id) })),
}
const arrival = {
  catalysts: list(8, oneOf(...catalystIds)), openingChoices: optional(list(3, oneOf(...openers))),
  phase: oneOf('build', 'wave', 'reward', 'won', 'lost'),
}
const stranded = optional(oneOf('stranded'))
const method = oneOf('drag', 'click')
const attempt = { kind: species, recovered: optional(bool) }
const placement = { ...attempt, id, method: optional(method) }
const decisions: Record<string, Fields> = {
  new: arrival, resume: arrival, arrival, shop: { catalysts: optional(arrival.catalysts), phase: optional(arrival.phase) },
  plant: placement, deploy: placement, upgrade: { id }, target: { id, choice: target },
  sell: { id }, 'sell-reserve': { id }, restore: { id }, repair: {}, refresh: { freeRefresh: bool },
  restart: {}, menu: {}, buy: { choice: offer }, choose: { choice: offer, result: stranded },
  offers: { shop: bool, freshBoard: bool, cards: list(12, shape({
    id: offer, type: oneOf('recruit', 'mutation', 'support', 'pearls'), cost: count, plant: count,
  })) },
  blessing: { choice: blessing, result: stranded },
  start: { encounter: integer(10000, 1) },
  end: { result: oneOf('cleared', 'reclaimed', 'seed', 'stranded', 'victory'),
    blessingOffers: optional(list(5, blessing)), combat: optional(combat) },
}

export function recordsDecision(type: string) {
  return Object.hasOwn(decisions, type)
}

const observations: Record<string, Fields> = {
  rejected: { ...attempt, method, code: oneOf(...rejectionCodes) },
  'drop-cancelled': { ...attempt, method: oneOf('drag'), code: oneOf(...cancellations) },
  'placement-error': { ...attempt, method, code: oneOf('exception', 'refused') },
  fire: { kind: species }, trigger: { ability: mutation },
  leak: { enemy, route: integer(2), variant: oneOf('standard', 'large'), harm: count, lost: count, hp: number(0, 1e6) },
  destroyed: { kind: species, id, enemy, route: integer(2) },
}

function event(v: unknown) {
  if (!object(v) || typeof v.type !== 'string') {
    return false
  }
  const fields = recordsDecision(v.type) ? { ...state, ...decisions[v.type] } :
    Object.hasOwn(observations, v.type) ? observations[v.type] : undefined
  if (!fields || !shape({ ...location, t: number(0, 3600), type: oneOf(v.type), ...fields })(v)) {
    return false
  }
  const wave = v.combat as WaveReport | undefined
  return !wave || (wave.reef === v.reef && wave.wave === v.wave && readableReport([wave]))
}

const batch = shape({
  schema: v => v === 1, build: pattern(buildPattern), combatVersion: isCombatVersion,
  id: pattern(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/),
  run: pattern(runPattern), seed: integer(0xffffffff),
  events: v => Array.isArray(v) && v.length > 0 && list(128, event)(v),
})

export function validBatch(value: unknown): value is RemoteBatch {
  return batch(value)
}
