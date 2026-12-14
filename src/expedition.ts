import { expeditionEncounters, reefEncounters } from './encounters.ts'
import { Game, currentCombatVersion, species, type CombatVersion, type Species } from './game.ts'
import { battleMap, type Point } from './layout.ts'
import { catalystEffects, type CatalystId } from './lineage.ts'
import {
  canBuy, fallbackPearls, evolutionOffers, isEligibleEvolution, openShop,
  reconcileRosterOffers, refreshCost, refreshShop, shopWave, validOffer, type Context,
} from './offers.ts'
import { expeditionRoute, type Colony, type Evolution, type ReefId, type ExpeditionResult, type ExpeditionSnapshot, type Visit } from './expeditionTypes.ts'
import { kelpBounty, reefBounty } from './rewards.ts'
import { CombatStats, readableReport } from './combatStats.ts'

const repairLimit = 2
const repairRate = 10

type RockCheck = (point: Point) => boolean
type ExpeditionOptions = {
  saved?: ExpeditionSnapshot | null
  seed?: number
  onRock?: RockCheck
  catalysts?: readonly CatalystId[]
  combatVersion?: CombatVersion
}

function newColony({ startingPearls, maxHealth }: ReturnType<typeof catalystEffects>): Colony {
  return {
    pearls: startingPearls,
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
  const previous = !!saved && saved.chartVersion === undefined
  const encounters = previous ? expeditionEncounters[reef] : reefEncounters(reef, seed)
  return new Game(battleMap(reef, previous), onRock, { colony, encounters, combatVersion }, saved?.game)
}

// The reclaimed reef stays visible until the player chooses an evolution.
// Only the roster, mutations, seed health and unspent pearls travel onward.
export class Expedition {
  readonly route = expeditionRoute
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
  private freeRefreshShop?: string

  constructor({ saved, seed, onRock, catalysts = [], combatVersion = currentCombatVersion }: ExpeditionOptions = {}) {
    const state = saved ? structuredClone(saved) : undefined
    this.effects = catalystEffects(catalysts)
    this.combatVersion = combatVersion
    this.freeRefreshShop = state?.freeRefreshShop
    this.id = state?.id ?? crypto.getRandomValues(new Uint32Array(4)).join('-')
    this.seed = state?.seed ?? (seed === undefined ? crypto.getRandomValues(new Uint32Array(1))[0] : seed >>> 0)
    this.index = state?.index ?? 0
    this.colony = state?.colony ?? newColony(this.effects)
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
      ...(!this.game.map.previous && { chartVersion: 2 as const }),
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

  private context(refreshPrice = 0): Context {
    const { roster, mutations, pearls } = this.colony
    // Storm Relay needs two freshly planted Corals on the next reef.
    return {
      seed: this.seed,
      index: this.index,
      wave: this.game.wave,
      combatVersion: this.game.combatVersion,
      roster,
      mutations,
      pearls: pearls - refreshPrice,
      coralPair: pearls >= 2 * species.coral.cost,
    }
  }

  // Leaving the map commits to this reef, even before the first planting.
  enterReef() {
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
      const bounty = this.game.map.id === 'kelp' && this.game.combatVersion >= 2 ? kelpBounty : reefBounty
      this.colony.pearls += bounty
      const next = this.route[this.index + 1]
      if (!next) {
        this.finish('victory')
      } else {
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

  choose(id: string) {
    const offer = this.evolution?.offers.find(item => item.id === id)
    if (!this.evolution || !offer || !validOffer(offer, 'evolution') || !isEligibleEvolution(this.context(), id)) {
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
    // Map-specific rock collision is injected again on scene load.
    const history = this.game.report?.waves
    this.game = board(this.evolution.next, colony, this.seed, this.combatVersion)
    if (history) {
      this.game.report = new CombatStats(this.evolution.next, this.game, history)
    }
    this.evolution = null
    if (colony.pearls < this.minimumTurretCost()) {
      this.finish('stranded')
    } else if (this.game.wave === shopWave(this.index)) {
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
    if (!turret || this.result || this.evolution) {
      return false
    }

    return !this.preparing || this.colony.pearls + this.game.sellValue(turret) >= this.minimumTurretCost(turret.plantId)
  }

  sell(id: number) {
    return this.canSell(id) && this.game.sell(id)
  }

  private spendError(price: number, recruit?: Species) {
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
    this.colony.pearls -= offer.price
    this.shop.sold.push(id)
    return true
  }

  get repairHP() {
    return Math.min(repairLimit, this.colony.maxHealth - this.colony.health)
  }

  get repairPrice() {
    return this.repairHP * repairRate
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
    this.colony.pearls -= this.repairPrice
    this.colony.health += this.repairHP
    this.shop.repaired = true
    return true
  }

  get refreshPrice() {
    if (!this.shop || (this.effects.freeRefresh && !this.freeRefreshShop)) {
      return 0
    }
    return refreshCost(this.shop, this.freeRefreshShop)
  }

  refreshError() {
    if (!this.shopping || !this.shop || !refreshShop(this.context(this.refreshPrice), this.shop)) {
      return 'No new offers available.'
    }
    return this.spendError(this.refreshPrice)
  }

  refresh() {
    const price = this.refreshPrice
    if (!this.shopping || !this.shop || this.spendError(price)) {
      return false
    }
    const next = refreshShop(this.context(price), this.shop)
    if (!next) {
      return false
    }
    if (price === 0) {
      this.freeRefreshShop = this.shop.id
    }
    this.colony.pearls -= price
    this.shop = next
    return true
  }
}
