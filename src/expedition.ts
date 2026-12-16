import { expeditionEncounters, reefEncounters } from './encounters.ts'
import { Game, currentCombatVersion, species, type CombatVersion, type Species } from './game.ts'
import { battleMap, type Point } from './layout.ts'
import { catalystEffects, type CatalystId } from './lineage.ts'
import {
  canBuy, fallbackPearls, evolutionOffers, isEligibleEvolution, openShop,
  reconcileRosterOffers, refreshCost, refreshShop, shellPrices, shopWave, validOffer, type Context,
} from './offers.ts'
import {
  chartVersionFor, hasOneOpener, hasShop, routeFor, type Colony, type Evolution, type ReefId, type ExpeditionResult,
  type ExpeditionSnapshot, type ShopCurrency, type Visit,
} from './expeditionTypes.ts'
import { reefReward, shellReward } from './rewards.ts'
import { CombatStats, readableReport } from './combatStats.ts'
import { isOpener, type Opener } from './species.ts'

const repairLimit = 2
const repairRate = 10

type RockCheck = (point: Point) => boolean
type ExpeditionOptions = {
  saved?: ExpeditionSnapshot | null
  seed?: number
  onRock?: RockCheck
  catalysts?: readonly CatalystId[]
  combatVersion?: CombatVersion
  shopCurrency?: ShopCurrency
}

function newColony({ startingPearls, maxHealth }: ReturnType<typeof catalystEffects>, currency: ShopCurrency): Colony {
  return {
    pearls: startingPearls,
    ...(currency === 'shells' && { shells: 0 }),
    health: maxHealth,
    maxHealth,
    roster: ['coral'],
    mutations: [],
    supports: [],
    nextPlantId: 1,
    reserve: [],
    destroyed: [],
  }
}

function board(reef: ReefId, colony: Colony, seed: number, combatVersion: CombatVersion, onRock?: RockCheck, saved?: ExpeditionSnapshot) {
  const chart = saved ? saved.chartVersion ?? 1 : chartVersionFor(combatVersion)
  const encounters = chart === 1 && reef !== 'mirror' && reef !== 'crown'
    ? expeditionEncounters[reef] : reefEncounters(reef, seed, combatVersion)
  return new Game(battleMap(reef, chart), onRock, { seed, colony, encounters, combatVersion }, saved?.game)
}

// The reclaimed reef stays visible until the player chooses an evolution.
// Only the roster, mutations, seed health and unspent currency travel onward.
export class Expedition {
  readonly route: readonly ReefId[]
  readonly id: string
  readonly seed: number
  readonly colony: Colony
  index: number
  game: Game
  evolution: Evolution | null
  shop: Visit | null
  result: ExpeditionResult | null = null
  private readonly effects
  private readonly combatVersion: CombatVersion
  private openerLocked: boolean
  private freeRefreshShop?: string

  constructor({
    saved, seed, onRock, catalysts = [],
    combatVersion = saved ? ((saved.chartVersion ?? 1) >= 3 ? saved.game.combatVersion ?? 3 : 2) : currentCombatVersion,
    shopCurrency = combatVersion === 1 ? 'pearls' : 'shells',
  }: ExpeditionOptions = {}) {
    const state = saved ? structuredClone(saved) : undefined
    this.effects = catalystEffects(catalysts, combatVersion)
    this.combatVersion = combatVersion
    this.route = routeFor(combatVersion)
    this.freeRefreshShop = state?.freeRefreshShop
    this.id = state?.id ?? crypto.getRandomValues(new Uint32Array(4)).join('-')
    this.seed = state?.seed ?? (seed === undefined ? crypto.getRandomValues(new Uint32Array(1))[0] : seed >>> 0)
    this.index = state?.index ?? 0
    this.colony = state?.colony ?? newColony(this.effects, shopCurrency)
    this.openerLocked = !!state
    if (!hasOneOpener(this.colony.roster)) {
      throw new Error('Invalid expedition opener')
    }
    this.evolution = state?.growth ?? null
    this.shop = state?.shop ?? null
    this.game = board(this.route[this.index], this.colony, this.seed, this.combatVersion, onRock, state)
    if (state?.combatReport && readableReport(state.combatReport)) {
      this.game.report = new CombatStats(this.route[this.index], this.game, state.combatReport)
    }

    const selection = this.evolution ?? this.shop
    if (selection) {
      selection.offers = reconcileRosterOffers(this.context(), selection)
    }
  }

  trackCombat() {
    this.game.report ??= new CombatStats(this.route[this.index], this.game)
  }

  snapshot(): ExpeditionSnapshot | null {
    if (this.result) {
      return null
    }

    return {
      chartVersion: this.game.map.previous ? undefined : chartVersionFor(this.combatVersion),
      id: this.id,
      seed: this.seed,
      index: this.index,
      colony: structuredClone(this.colony),
      growth: structuredClone(this.evolution),
      shop: structuredClone(this.shop),
      ...(this.freeRefreshShop && { freeRefreshShop: this.freeRefreshShop }),
      ...(this.game.report && { combatReport: structuredClone(this.game.report.waves) }),
      game: this.game.snapshot(),
    }
  }

  get nextGame() {
    if (!this.evolution) {
      return null
    }
    return board(this.evolution.next, structuredClone(this.colony), this.seed, this.combatVersion)
  }

  private get preparing() {
    return !this.result && !this.evolution && this.game.phase === 'build'
  }

  private get shopping() {
    return !!this.shop && (this.preparing || this.game.openingBlessing)
  }

  get shopCurrency(): ShopCurrency {
    return this.colony.shells === undefined ? 'pearls' : 'shells'
  }

  get shopHasOptions() {
    return !!this.shop && (this.shop.offers.some(card => !this.buyError(card.id))
      || !this.repairError() || !this.refreshError())
  }

  private context(refreshPrice = 0): Context {
    const { roster, mutations, pearls, shells } = this.colony
    // Storm Relay needs two freshly planted Corals on the next reef.
    return {
      seed: this.seed,
      index: this.index,
      wave: this.game.wave,
      combatVersion: this.game.combatVersion,
      roster,
      mutations,
      pearls: shells === undefined ? pearls - refreshPrice : pearls,
      shells: shells === undefined ? undefined : shells - refreshPrice,
      coralPair: pearls >= 2 * species.coral.cost,
    }
  }

  // The map confirms the choice before the first checkpoint. Existing
  // expeditions already store it in the roster, including old Coral starts.
  chooseOpener(kind: Opener) {
    if (this.openerLocked || !isOpener(kind) || this.index !== 0 || !this.preparing ||
        this.game.wave !== 1 || this.colony.nextPlantId !== 1 || this.colony.roster.length !== 1) {
      return false
    }

    this.colony.roster[0] = kind
    this.openerLocked = true
    return true
  }

  // Leaving the map commits to this reef, even before the first planting.
  enterReef() {
    this.openerLocked = true
    this.shop = null
  }

  start() {
    if (!this.preparing || !this.game.turrets.length || !this.game.start()) {
      return false
    }
    this.enterReef()
    return true
  }

  // True signals that the caller needs to checkpoint a transition. The
  // simulation stops at one boundary even if dt spans several waves.
  update(dt: number) {
    // Also advance outside combat to expire the last frame's fired/kills.
    const fighting = this.game.phase === 'wave'
    this.game.update(dt)
    return fighting && this.settle()
  }

  private settle() {
    if (this.game.phase === 'wave') {
      return false
    }

    if (this.game.phase === 'lost') {
      this.finish('seed')
    } else if (this.game.phase === 'build' && this.colony.pearls < this.minimumTurretCost()) {
      this.finish('stranded')
    } else if (this.game.phase === 'won') {
      const bounty = reefReward(this.route[this.index], this.game.combatVersion, this.shopCurrency)
      this.colony.pearls += bounty
      const next = this.route[this.index + 1]
      if (!next) {
        this.finish('victory')
      } else {
        if (this.colony.shells !== undefined) {
          this.colony.shells += shellReward(this.route[this.index], this.game.combatVersion)
        }
        const healed = Math.min(this.effects.recovery, this.colony.maxHealth - this.colony.health)
        this.colony.health += healed
        const offers = evolutionOffers(this.context(), this.effects.evolutionChoices)
        this.evolution = { offers, bounty, healed, next }
      }
    }
    return true
  }

  chooseBlessing(index: number) {
    if (this.result || this.shop || !this.game.choose(index)) {
      return false
    }
    // An instant blessing can cover a restoration or a fresh planting.
    if (this.colony.pearls < this.minimumTurretCost()) {
      this.finish('stranded')
    }
    return true
  }

  private finish(reason: ExpeditionResult['reason']) {
    const { pearls, health, roster, mutations } = this.colony
    if (reason === 'stranded') {
      this.game.phase = 'lost'
    }
    this.shop = null
    this.evolution = null
    this.result = {
      ...(this.game.lastDamage && { lastDamage: this.game.lastDamage }),
      outcome: reason === 'victory' ? 'won' : 'lost',
      reason,
      index: this.index,
      wave: this.game.wave,
      pearls,
      health,
      roster: [...roster],
      mutations: [...mutations],
    }
  }

  choose(id: string, onRock?: RockCheck) {
    const offer = this.evolution?.offers.find(item => item.id === id)
    if (!this.evolution || !offer || !validOffer(offer, 'evolution', undefined, this.combatVersion) || !isEligibleEvolution(this.context(), id)) {
      return false
    }

    const colony = this.colony
    if (offer.type === 'recruit' && offer.kind && !colony.roster.includes(offer.kind)) {
      colony.roster.push(offer.kind)
    } else if (offer.type === 'mutation' && !colony.mutations.includes(offer.id)) {
      colony.mutations.push(offer.id)
    } else if (offer.type === 'pearls') {
      colony.pearls += fallbackPearls
    } else {
      return false
    }

    colony.reserve = []
    colony.destroyed = []
    colony.supports = []
    this.index++
    const { lastDamage } = this.game
    const history = this.game.report?.waves
    this.game = board(this.evolution.next, colony, this.seed, this.combatVersion, onRock)
    this.game.lastDamage = lastDamage
    if (history) {
      this.game.report = new CombatStats(this.evolution.next, this.game, history)
    }
    this.evolution = null
    if (colony.pearls < this.minimumTurretCost()) {
      this.finish('stranded')
    } else if (hasShop(this.index, this.combatVersion) && this.game.wave === shopWave(this.index)) {
      this.shop = openShop(this.context())
    }
    return true
  }

  deploy(plantId: number, point: Point) {
    return this.preparing && this.game.deploy(point, plantId)
  }

  restore(plantId: number) {
    const colony = this.colony
    const index = colony.destroyed.findIndex(turret => turret.plantId === plantId)
    if (!this.preparing || index === -1) {
      return false
    }

    const turret = colony.destroyed[index]
    const cost = this.game.restoreCost(turret)
    if (cost > colony.pearls) {
      return false
    }

    colony.pearls -= cost
    colony.destroyed.splice(index, 1)
    colony.reserve.push({ ...turret, paid: cost })
    return true
  }

  private minimumTurretCost(excluding?: number) {
    const { roster, reserve, destroyed } = this.colony
    if (this.game.turrets.some(turret => turret.plantId !== excluding)
        || reserve.some(turret => turret.plantId !== excluding)) {
      return 0
    }
    return Math.min(...roster.map(kind => species[kind].cost), ...destroyed.map(t => this.game.restoreCost(t)))
  }

  canSellReserve(plantId: number) {
    const { reserve, pearls } = this.colony
    const turret = reserve.find(turret => turret.plantId === plantId)
    return this.preparing && !!turret && pearls + turret.paid >= this.minimumTurretCost(plantId)
  }

  sellReserve(plantId: number) {
    if (!this.canSellReserve(plantId)) {
      return false
    }

    const { reserve } = this.colony
    const index = reserve.findIndex(turret => turret.plantId === plantId)
    this.colony.pearls += reserve[index].paid
    reserve.splice(index, 1)
    return true
  }

  canSell(id: number) {
    const turret = this.game.turrets.find(t => t.id === id)
    if (!turret || this.result || this.evolution || !this.game.canBuild || this.game.salesLocked) {
      return false
    }

    return !this.preparing || this.colony.pearls + this.game.sellValue(turret) >= this.minimumTurretCost(turret.plantId)
  }

  sell(id: number) {
    return this.canSell(id) && this.game.sell(id)
  }

  private spendError(price: number, recruit?: Species) {
    if (this.colony.shells !== undefined) {
      return price > this.colony.shells ? 'Not enough shells.' : null
    }

    const remaining = this.colony.pearls - price
    if (remaining < 0) {
      return 'Not enough pearls.'
    }
    const minimum = Math.min(this.minimumTurretCost(), recruit ? species[recruit].cost : Infinity)
    if (remaining < minimum) {
      return `Keep ${minimum} pearls to restore or plant a turret.`
    }
    return null
  }

  private payShop(price: number) {
    if (this.colony.shells !== undefined) {
      this.colony.shells -= price
    } else {
      this.colony.pearls -= price
    }
  }

  buyError(id: string) {
    const offer = this.shop?.offers.find(item => item.id === id)
    if (!this.shopping || !this.shop || !offer || !canBuy(this.context(), this.shop, id)) {
      return 'This offer is unavailable.'
    }
    return this.spendError(offer.price, offer.type === 'recruit' ? offer.kind : undefined)
  }

  buy(id: string) {
    const offer = this.shop?.offers.find(item => item.id === id)
    if (!offer || !this.shop || this.buyError(id)) {
      return false
    }

    if (offer.type === 'recruit' && offer.kind) {
      this.colony.roster.push(offer.kind)
    } else if (offer.type === 'mutation') {
      this.colony.mutations.push(id)
    } else if (offer.type === 'support') {
      this.colony.supports.push(id)
    } else {
      return false
    }
    this.payShop(offer.price)
    this.shop.sold.push(id)
    return true
  }

  get repairHP() {
    return Math.min(repairLimit, this.colony.maxHealth - this.colony.health)
  }

  get repairPrice() {
    return this.colony.shells === undefined ? this.repairHP * repairRate : shellPrices.repair
  }

  repairError() {
    if (!this.shopping || !this.shop || this.shop.repaired) {
      return 'Repairs are unavailable.'
    }
    if (!this.repairHP) {
      return 'Seed health is full.'
    }
    return this.spendError(this.repairPrice)
  }

  repair() {
    if (!this.shop || this.repairError()) {
      return false
    }
    this.payShop(this.repairPrice)
    this.colony.health += this.repairHP
    this.shop.repaired = true
    return true
  }

  get refreshPrice() {
    if (!this.shop || (this.effects.freeRefresh && !this.freeRefreshShop)) {
      return 0
    }
    return this.colony.shells === undefined ? refreshCost(this.shop, this.freeRefreshShop) : shellPrices.refresh
  }

  private nextStock() {
    if (!this.shopping || !this.shop) {
      return 'The shop is closed.'
    }
    const cost = this.refreshPrice
    const error = this.spendError(cost)
    if (error) {
      return error
    }
    const context = this.context(cost)
    const next = refreshShop(context, this.shop)
    if (!next) {
      return 'No new offers available.'
    }

    const balance = context.shells
    if (balance !== undefined && !next.offers.some(card => !next.sold.includes(card.id) && card.price <= balance)) {
      return 'Keep enough shells to buy a new offer.'
    }
    return next
  }

  refreshError() {
    const next = this.nextStock()
    return typeof next === 'string' ? next : null
  }

  refresh() {
    const next = this.nextStock()
    if (typeof next === 'string') {
      return false
    }
    const price = this.refreshPrice
    if (price === 0) {
      this.freeRefreshShop = next.id
    }
    this.payShop(price)
    this.shop = next
    return true
  }
}
