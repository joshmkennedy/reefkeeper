import { Expedition } from '../../src/expedition.ts'
import { chartVersionFor, expeditionRoute, hasOneOpener, hasShop, isCombatVersion, type ReefId, type ExpeditionSnapshot, type ShopCurrency } from '../../src/expeditionTypes.ts'
import { reefEncounters, stormcoilWarning } from '../../src/encounters.ts'
import { Game, counters, currentCombatVersion, type CombatVersion, type Target } from '../../src/game.ts'
import { gardenCollision } from '../../src/garden.ts'
import { battleMap, type Reef, type Point } from '../../src/layout.ts'
import { catalystIds, type CatalystId } from '../../src/lineage.ts'
import { mutationInfo, supportInfo } from '../../src/mutations.ts'
import { species, rosterLimit, isSpecies, isOpener, tallyNames, type Opener, type Species } from '../../src/species.ts'
import { rosterResponse, routeLabel } from '../../src/waveGuide.ts'
import { shellReward } from '../../src/rewards.ts'

export type Setup = {
  seed: number
  catalysts: CatalystId[]
  opener?: Opener
  reef?: ReefId
  pearls?: number
  health?: number
  roster?: Species[]
  mutations?: string[]
  supports?: string[]
  combatVersion?: CombatVersion
  shopCurrency?: ShopCurrency
}

// Fresh simulations start without Lineage unlocks. Records keep the exact
// Catalyst list and draw so replay never needs to infer either one.
export type TrialOptions = Omit<Setup, 'seed' | 'catalysts'> & { seed?: number; catalysts?: CatalystId[] }

export function check(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message)
  }
}

const rocks = new Map<Reef, ReturnType<typeof gardenCollision>>()

function collision(reef: Reef) {
  return (point: Point) => {
    if (!rocks.has(reef)) {
      rocks.set(reef, gardenCollision(reef))
    }
    return rocks.get(reef)!(point)
  }
}

function open(setup: TrialOptions, saved?: ExpeditionSnapshot) {
  const reef = saved ? expeditionRoute[saved.index] : setup.reef ?? expeditionRoute[0]
  const combatVersion = setup.combatVersion ?? currentCombatVersion
  const seed = saved?.seed ?? setup.seed ?? crypto.getRandomValues(new Uint32Array(1))[0]
  const chart = saved ? saved.chartVersion ?? 1 : chartVersionFor(combatVersion, reef, seed)
  return new Expedition({
    seed, catalysts: setup.catalysts, saved, onRock: collision(battleMap(reef, chart)),
    combatVersion, shopCurrency: setup.shopCurrency,
  })
}

function initial(setup: TrialOptions & Pick<Setup, 'catalysts'>) {
  const { seed, reef, catalysts, opener, pearls, health, roster, mutations, supports } = setup
  check(setup.combatVersion === undefined || isCombatVersion(setup.combatVersion),
    'Choose a combat version from 1 to ' + currentCombatVersion + '.')
  check(setup.shopCurrency === undefined || setup.shopCurrency === 'pearls' || setup.shopCurrency === 'shells',
    'Choose pearls or shells for the shop.')
  check(seed === undefined || (Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff), 'Use a 32-bit unsigned seed.')
  check(catalysts.every(id => catalystIds.includes(id)) && new Set(catalysts).size === catalysts.length,
    'Unknown or duplicate Catalyst.')
  const run = open(setup)
  if (opener !== undefined) {
    check(isOpener(opener) && run.chooseOpener(opener), 'Choose an available opener: coral, drum or urchin.')
  }
  if (reef === undefined) {
    check([pearls, health, roster, mutations, supports].every(v => v === undefined), 'Custom loadouts need --reef.')
    return run
  }

  // A controlled reef starts after entering, without generating an extra shop.
  check(run.route.includes(reef), 'Choose a reef from ' + run.route.join(', ') + '.')
  const start = run.snapshot()!
  const colony = start.colony
  colony.roster = roster ?? colony.roster
  colony.mutations = mutations ?? []
  colony.supports = supports ?? []
  colony.pearls = pearls ?? colony.pearls
  colony.health = health ?? colony.health
  for (const list of [colony.roster, colony.mutations, colony.supports]) {
    check(new Set<string>(list).size === list.length, 'Duplicate loadout entry.')
  }
  check(hasOneOpener(colony.roster) && colony.roster.length <= rosterLimit &&
    (opener === undefined || opener === colony.roster[0]), 'Start with one opener and up to three recruits.')
  for (const id of colony.mutations) {
    const card = mutationInfo(id)
    check(card && (card.since ?? 1) <= run.game.combatVersion && card.requires.every(kind => colony.roster.includes(kind)),
      'Unknown or incompatible mutation ' + id)
  }
  for (const id of colony.supports) {
    check(supportInfo(id)?.requires.every(kind => colony.roster.includes(kind)), 'Unknown or incompatible support ' + id)
  }
  check(Number.isSafeInteger(colony.pearls) && colony.roster.some(k => species[k].cost <= colony.pearls),
    'Set a whole pearl budget that can afford a turret.')
  check(Number.isInteger(colony.health) && colony.health > 0 && colony.health <= colony.maxHealth, 'Invalid seed health.')
  start.index = expeditionRoute.indexOf(reef)
  start.chartVersion = chartVersionFor(run.game.combatVersion, reef, run.seed)
  start.game = new Game(battleMap(reef, start.chartVersion), undefined, {
    seed: run.seed, colony, encounters: reefEncounters(reef, run.seed, run.game.combatVersion), combatVersion: setup.combatVersion,
  }).snapshot()
  return open(setup, start)
}

type Wave = {
  reef: string
  wave: number
  encounter: number
  status: 'playing' | 'cleared' | 'lost'
  hpBefore: number
  hpAfter: number
  pearlsBefore: number
  pearlsAfter: number
  board: string[]
  kills: number
  leaks: Record<string, number>
  destroyed: number
  triggers: Record<string, number>
  seconds: number
}

function count(tally: Record<string, number>, key: string) {
  tally[key] = (tally[key] ?? 0) + 1
}

const round = (value: number) => Math.round(value * 100) / 100

// An action tape is the source of truth. Replay only successful player commands,
// including explicit time advances. No wall clock, render loop or browser save.
export class Trial {
  setup: Setup
  run: Expedition
  actions: string[] = []
  waves: Wave[] = []
  onEvent?: Game['observe']

  constructor(options: TrialOptions = {}) {
    const setup = { ...options, catalysts: options.catalysts?.slice() ?? [] }
    this.run = initial(setup)
    this.setup = { ...setup, seed: this.run.seed, combatVersion: setup.combatVersion ?? currentCombatVersion,
      shopCurrency: this.run.shopCurrency }
  }

  // Branch between waves, while no combat observer is attached.
  forkDecision() {
    check(this.phase === 'build' || this.phase === 'reward', 'Only fork a defense between waves.')
    const branch = new Trial(this.setup)
    branch.run = open(this.setup, this.run.snapshot()!)
    branch.actions = this.actions.slice()
    branch.waves = structuredClone(this.waves)
    return branch
  }

  get phase() {
    const { game, result, shop, evolution } = this.run
    if (result) {
      return result.outcome
    }
    if (evolution) {
      return this.setup.reef ? 'won' : 'evolution'
    }
    return shop ? 'shop' : game.phase
  }

  private start() {
    const { game } = this.run
    check(this.run.start(), 'Plant a turret before starting.')
    const wave: Wave = {
      reef: game.map.id, wave: game.wave, encounter: game.encounterId, status: 'playing',
      hpBefore: game.health, hpAfter: game.health, pearlsBefore: game.pearls, pearlsAfter: game.pearls,
      board: game.turrets.map(t => `${t.kind} L${t.level} @${t.x},${t.z}`),
      kills: 0, leaks: {}, destroyed: 0, triggers: {}, seconds: 0,
    }
    this.waves.push(wave)
    game.observe = (event, fields) => {
      this.onEvent?.(event, fields)
      if (event === 'leak') {
        count(wave.leaks, fields.route + '/' + fields.enemy)
      } else if (event === 'kill') {
        wave.kills++
      } else if (event === 'destroyed') {
        wave.destroyed++
      } else if (event === 'trigger') {
        count(wave.triggers, String(fields.ability))
      }
    }
  }

  private advance(seconds: number) {
    const wave = this.waves.at(-1)!
    const { game } = this.run
    const settled = this.run.update(seconds)
    wave.seconds = round(game.waveSeconds)
    // Measure the defense before the expedition heals between reefs.
    wave.hpAfter = game.health - (this.run.evolution?.healed ?? 0)
    wave.pearlsAfter = game.pearls
    if (settled) {
      wave.status = this.run.result?.outcome === 'lost' ? 'lost' : 'cleared'
      game.observe = undefined
    }
  }

  private get allowedCommands() {
    return this.run.game.salesLocked ? finalWaveCommands : commands[this.phase]
  }

  act(command: string) {
    const [verb, ...args] = command.trim().split(/\s+/)
    const [a, b, c] = args
    const { run, phase } = this
    const { game } = run
    const id = Number(a)
    const point = { x: Number(b), z: Number(c) }
    const allowed = this.allowedCommands
    const arity = allowed.find(pattern => pattern.split(' ')[0] === verb)?.split(' ').length
    check(arity === args.length + 1, `In ${phase} use ${allowed.join(', ') || 'a new trial'}.`)

    let ok: boolean
    switch (verb) {
      case 'plant': {
        check(isSpecies(a), 'Unknown species ' + a)
        const error = game.placementError(point, a)
        check(!error, error ?? '')
        ok = game.plant(point, a)
        break
      }
      case 'upgrade': ok = game.upgrade(id); break
      case 'sell': ok = run.sell(id); break
      case 'target': ok = game.setTarget(id, b as Target); break
      case 'restore': ok = run.restore(id); break
      case 'deploy': ok = run.deploy(id, point); break
      case 'sell-reserve': ok = run.sellReserve(id); break
      case 'tide': ok = game.armTide(id, point); break
      case 'cancel-tide': ok = game.cancelTide(); break
      case 'bless': ok = run.chooseBlessing(game.rewards.findIndex(r => r.id === a)); break
      case 'evolve':
        ok = run.choose(a)
        if (ok && !run.result) {
          // Match the browser by loading the new reef’s rock outlines.
          this.run = open(this.setup, run.snapshot()!)
        }
        break
      case 'buy': ok = run.buy(a); break
      case 'repair': ok = run.repair(); break
      case 'refresh': ok = run.refresh(); break
      case 'enter':
        run.enterReef()
        ok = true
        break
      case 'start':
        this.start()
        ok = true
        break
      case 'wait':
        check(id > 0 && id <= 180, 'Wait between 0 and 180 seconds.')
        this.advance(id)
        ok = true
        break
      case 'go':
        if (phase === 'build') {
          this.start()
        }
        this.advance(180)
        ok = this.phase !== 'wave'
        break
      default: throw new Error('Unknown command ' + verb)
    }
    check(ok, `Cannot do "${command}" in ${phase}. Check IDs, prices and available options.`)
    this.actions.push(command)
  }

  summary() {
    const { phase, waves, actions } = this
    const { result, colony, game } = this.run
    const status = phase === 'won' || phase === 'lost' ? phase : 'unfinished'
    const health = this.setup.reef && phase === 'won' ? waves.at(-1)!.hpAfter : colony.health
    return {
      status, phase, reason: result?.reason, reef: game.map.id, wave: game.wave,
      health, pearls: colony.pearls, roster: colony.roster, mutations: colony.mutations,
      ...(!this.setup.reef && colony.shells !== undefined && { shells: colony.shells }),
      waves, actions,
    }
  }

  view() {
    const { phase, run } = this
    const { game, colony, shop, evolution } = run
    const warning = stormcoilWarning(evolution?.next ?? game.map.id, game.combatVersion, undefined, colony.roster)
    const base = {
      ...(warning && { stormcoilForecast: warning }),
      phase, reef: game.map.id, wave: game.wave, waveCount: game.waveCount,
      health: game.health, maxHealth: game.maxHealth, pearls: game.pearls, roster: colony.roster,
      ...(!this.setup.reef && { shells: colony.shells, shopCurrency: run.shopCurrency }),
      mutations: colony.mutations, supports: colony.supports, blessings: game.blessings.map(b => b.id),
      commands: this.allowedCommands, lastWave: this.waves.at(-1),
    }
    if (phase === 'lost' || phase === 'won') {
      return { ...base, health: this.summary().health, reason: run.result?.reason ?? 'reef cleared' }
    }
    if (evolution) {
      return {
        ...base, next: evolution.next, shopBeforeNextReef: hasShop(run.index + 1, game.combatVersion),
        free: evolution.offers.map(card => ({
          ...card, plantCost: isSpecies(card.id) ? species[card.id].cost : undefined,
          newUpgradeSavings: game.newUpgradeSavings(card.id),
        })),
      }
    }

    const forecast = {
      routeLabels: game.map.routes.map((_, i) => routeLabel(game.map, i)),
      routes: game.routePreview.map(route => Object.fromEntries(route)),
      school: game.preview.map(pack => ({ ...pack, counter: counters[pack.kind],
        rosterResponse: rosterResponse(pack.kind, colony.roster, game.combatVersion),
        ...game.enemyStats(pack.kind, 'standard'), largeStats: pack.large ? game.enemyStats(pack.kind, 'large') : undefined })),
    }
    if (phase === 'reward') {
      return { ...base, blessingsOffered: game.rewards, ...(game.openingBlessing && {
        beforePlanting: true, ...forecast,
      }) }
    }
    if (shop) {
      // The first stop on the long route is two reefs away from the next
      // one. The player can see the savings projection in the browser too.
      const next = run.route.findIndex((_, i) => i > run.index && hasShop(i, game.combatVersion))
      const nextShop = next < 0 ? undefined : {
        before: run.route[next],
        shellsToEarn: colony.shells === undefined ? undefined : run.route.slice(run.index, next)
          .reduce((total, id) => total + shellReward(id, game.combatVersion), 0),
      }
      return {
        ...base, ...forecast, finalShop: next < 0, nextShop,
        ...(colony.shells !== undefined && { shellRewardAfterClear: shellReward(run.route[run.index], game.combatVersion) }),
        offers: shop.offers.map(card => ({
          ...card, plantCost: isSpecies(card.id) ? species[card.id].cost : undefined,
          newUpgradeSavings: game.newUpgradeSavings(card.id),
          blocked: shop.sold.includes(card.id) ? 'Sold' : run.buyError(card.id),
        })),
        repair: { cost: run.repairPrice, healthRestored: run.repairHP, blocked: run.repairError() },
        refresh: { cost: run.refreshPrice, blocked: run.refreshError() },
      }
    }

    return {
      ...base, ...forecast, bounds: game.map.bounds, seedPosition: game.map.seed,
      effects: [...colony.mutations, ...colony.supports].map(id => mutationInfo(id, run.game.combatVersion) ?? supportInfo(id, run.shopCurrency)),
      cards: colony.roster.map(kind => ({
        kind, ...species[kind], effect: game.speciesNotes[kind], ...game.stats(kind, 1),
        upgradeCosts: [1, 2].map(level => game.upgradeCost({ kind, level })),
      })),
      turrets: game.turrets.map(t => ({
        id: t.id, kind: t.kind, level: t.level, x: t.x, z: t.z, exposed: t.exposed,
        hp: t.hp, target: t.target, ...game.stats(t.kind, t.level, t.beats, t),
        solitude: t.kind === 'urchin' ? game.solitude(t) : undefined,
        ...(t.kind === 'drum' && { beats: t.beats ?? 0 }),
        ...(t.kind === 'urchin' && { charge: t.charge ?? 0 }),
        ...(t.kind === 'coral' && game.combatVersion >= 21 && {
          battery: t.battery ?? 0, links: game.batteryLinks(t, t.kind), charge: t.charge ?? 0,
        }),
        ...(t.kind !== 'coral' && game.combatVersion >= 2 && { tally: [tallyNames[t.kind], t.effectCount ?? 0] }),
        ...(t.kind === 'clam' && game.combatVersion >= 2 && { regrowth: round(game.cuttingWait(t)) }),
        upgrade: t.level < 3 ? game.upgradeCost(t) : null, sell: run.canSell(t.id) ? game.sellValue(t) : null,
      })),
      restore: colony.destroyed.map(t => ({ ...t, cost: game.restoreCost(t) })), reserve: colony.reserve,
      tide: game.tideOrder, remaining: game.remaining,
      enemies: game.enemies.map(e => ({ kind: e.kind, variant: e.variant, route: e.routeIndex,
        x: round(e.x), z: round(e.z), hp: round(e.hp), slow: round(e.slow) })),
    }
  }
}

const combat = ['plant KIND X Z', 'upgrade ID', 'sell ID', 'target ID first|strong|last', 'cancel-tide', 'go']
const commands = {
  shop: ['buy OFFER', 'repair', 'refresh', 'enter'],
  build: [...combat, 'start', 'restore PLANT_ID', 'deploy PLANT_ID X Z', 'sell-reserve PLANT_ID', 'tide ID X Z'],
  wave: [...combat, 'wait SECONDS'],
  reward: ['bless ID'],
  evolution: ['evolve ID'],
  won: [],
  lost: [],
}
const finalWaveCommands = commands.wave.filter(command => command !== 'sell ID')
