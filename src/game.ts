import type { JellyDischarge } from './jellyDischarge.ts'
import { blessingChoices, blessingsBefore, emberFronds, gifts, offersBlessingAfter, waveBounty, type Reward } from './rewards.ts'
import { allEncounters, stormcoilResistance, encounter, schoolHealth, planWave, previewEncounter, startsShielded, swimmerStage, type Spawn } from './encounters.ts'
import { currentReef, terrainError, type Reef, type Point } from './layout.ts'
import { readableDamage, type DamageWave } from './escapes.ts'
import { originalChartVersion, currentCombatVersion, preparationRefundPercent, type CombatVersion, type Colony, type TurretRecord } from './expeditionTypes.ts'
import {
  advanceEffects, clamRegrowth, crestLimit, crestSpeed, crossingDuration, crossingSlow, directDamage, downstreamOffset, eligible, gatherPair,
  harvestRadius, hold, markBonus, nearestProgress, pierce, pullDistance, pulse, rootedAttacks, tickPoison, type Effects,
} from './rooted.ts'
import { isOpener, originalNotes, repeatUpgradeFee, rooted, species, speciesNotes, type Species } from './species.ts'
import { keyedRandom } from './random.ts'
import { colonyStats, mutationInfo, mutationSavings, type MutationId, type SupportId } from './mutations.ts'
import type { CombatStats } from './combatStats.ts'

export { species, type Species } from './species.ts'
export { currentCombatVersion, type CombatVersion } from './expeditionTypes.ts'
export type EnemyKind = 'dart' | 'crab' | 'jelly' | 'puffer' | 'eel' | 'manta'
export type Variant = 'standard' | 'large'
export const killPearls = { standard: 1, large: 2 } as const
export type Target = 'first' | 'strong' | 'last'
export type Turret = Point & {
  id: number
  food?: number
  regrowAt?: number
  effectCount?: number
  mutationHits?: number
  plantId?: number
  paid?: number
  primaryId?: number
  overchargedAt?: number
  charge?: number
  battery?: number
  dischargedAt?: number
  trap?: Point & { except: number, until: number, damage: number }
  spare?: { except: number, until: number, damage: number, charged: boolean, level: number }
  volley?: { at: number, route?: number, reduced?: true }
  taps?: number
  restart?: true
  quietSince?: number
  lastBite?: number
  streak?: { target: number, count: number }
  beats?: number
  lastBeat?: number
  kind: Species
  level: number
  target: Target
  hp: number
  maxHp: number
  disabledUntil: number
  exposed: boolean
}
export type Enemy = Point & Effects & {
  arcShield?: boolean
  previousX?: number
  previousZ?: number
  id: number
  bud?: number
  budFromId?: number
  kind: EnemyKind
  variant: Variant
  speed: number
  crossed: Set<number>
  heading: number
  hp: number
  maxHp: number
  fissure?: { source: number, amount: number, until: number }
  pinnedBy?: number
  brokenWave?: true
  slowSource?: number
  slow: number
  surge: number
  boosted?: boolean // Legacy save field.
  shelteredBy?: number
  routeIndex: number
  distance: number
}
export type Shot = {
  id: number
  level?: number
  origin?: Point
  guide?: number
  wide?: true
  returning?: true
  needle?: true
  reached?: true
  tracked?: number
  spare?: true
  contacts?: number[]
  cancelled?: boolean
  charged?: boolean
  spark?: boolean
  radius?: number
  burst?: boolean
  remote?: Point
  kind: Species
  fromId: number
  toId: number
  from: Point
  fromTower: boolean
  to: Point
  age: number
  duration: number
}
export type { Reward } from './rewards.ts'
type Phase = 'build' | 'wave' | 'reward' | 'won' | 'lost'
type TideOrder = { towerId: number; point: Point }
export const burnRadius = 2
type Burn = Point & { fromId: number, damage: number, next: number, ticks: number }
type BattleShot = Shot & { blast: number }
type ExpeditionBattle = { seed?: number; colony: Colony; encounters: readonly number[]; combatVersion?: CombatVersion }

// Preserve the v1 keys towers, towerId and fromTower for saved battles.
export type GameSnapshot = {
  lastDamage?: DamageWave
  trackingEscapes?: boolean
  phase: Phase
  wave: number
  combatVersion?: CombatVersion
  crossingDrag?: true
  blessings?: Reward['id'][]
  encounters: number[]
  towers: Turret[]
  enemies: (Omit<Enemy, 'crossed'> & { crossed: number[] })[]
  shots: BattleShot[]
  burns?: Burn[]
  fireAt: [number, number][]
  queue: Spawn[]
  elapsed: number
  remainder: number
  nextId: number
  sparkUntil: number
  tideOrder: TideOrder | null
}

export function turretRecord({ plantId, kind, level, target, paid }: Turret): TurretRecord {
  if (plantId === undefined || paid === undefined) {
    throw new Error('Missing turret ownership')
  }

  return { plantId, kind, level, target, paid }
}

const originalAttacks = {
  ...rootedAttacks,
  coral: { reach: 6.8, damage: 8, cooldown: 0.56, duration: 0.19 },
  drum: { reach: 5.3, damage: 5, cooldown: 0.245, duration: 0.14 },
  urchin: { reach: 9.6, damage: 27, cooldown: 1.58, duration: 0.195 },
  anemone: { reach: 5.2, damage: 4, cooldown: 1.45, duration: 0.38 },
  spore: { reach: 8.1, damage: 23, cooldown: 1.4, duration: 0.35 },
}

const attacks = {
  ...originalAttacks,
  spore: { ...originalAttacks.spore, cooldown: 1.6 },
  sponge: { ...rootedAttacks.sponge, reach: 5.8 },
  maw: { ...rootedAttacks.maw, reach: 4.2, cooldown: 1.76 },
  clam: { ...rootedAttacks.clam, damage: 16 },
  orchid: { ...rootedAttacks.orchid, reach: 5.5, damage: 16 },
}

const extendedReach = { ...attacks, urchin: { ...attacks.urchin, reach: 10.2 } }

// Offset part of the 20% combat bonus omitted at each even clear. Later
// reefs keep more pressure on mature rosters, independent of chosen cards.
const healthDivisorPerSkippedPick = {
  temple: 1.18, kelp: 1.18, ember: 1.2, mirror: 1.12, crown: 1.12,
}

const swimmers = {
  dart: { harm: 1, impact: 10, standard: { speed: 5.6, hp: 18 }, large: { speed: 4.5, hp: 24 } },
  crab: { harm: 2, impact: 20, standard: { speed: 2.8, hp: 88 }, large: { speed: 2.2, hp: 112 } },
  jelly: { harm: 1, impact: 12, standard: { speed: 3.9, hp: 29 }, large: { speed: 3.1, hp: 38 } },
  puffer: { harm: 1, impact: 14, standard: { speed: 2.6, hp: 32 }, large: { speed: 2.1, hp: 42 } },
  eel: { harm: 1, impact: 10, standard: { speed: 5, hp: 23 }, large: { speed: 4, hp: 31 } },
  manta: { harm: 2, impact: 16, standard: { speed: 3.4, hp: 65 }, large: { speed: 2.7, hp: 87 } },
}

export const slowFraction = 0.52
export const arcReach = 5.2
export const urchinThreshold = 7
export const solitudeRadius = 4.8
export const batteryRadius = 4.8
const batterySeconds = 10
export const recruitChargeBonus = 10
export const batteryRecovery = 2
const crowdedUrchin = { damage: 24, cooldown: 1.75 }
const rhythmGap = 0.8
export const sporeRadius = 3.8
export const sporeCore = 1.25
export const sporeEdge = 0.4
export const burstRadius = 2.5
export const relayLifetime = 6
export const stunTime = 1.6
export const canopyShare = 0.25
export const mantaRadius = 4.5
export const surgeDuration = 1.2
export const counterBonus = 0.2
export const areaModifier = 0.4
export const counters: Record<EnemyKind, Species> = {
  dart: 'anemone',
  eel: 'anemone',
  puffer: 'coral',
  crab: 'coral',
  jelly: 'spore',
  manta: 'spore',
}

// Recruit previews show unmodified level 1 damage. Saved offers retain their original text.
export const recruitNotes = {
  ...speciesNotes,
  coral: `Chains lightning. Hits on the same swimmer charge every third strike. Allied attacks within ${batteryRadius} units power extra charged strikes.`,
  urchin: `Keep other turrets more than ${solitudeRadius} units away for stronger, faster shots. Every third hit from ${urchinThreshold}+ units deals double damage.`,
  reed: `Pierces up to ${crestLimit} swimmers in a line for ${attacks.reed.damage} base damage each.`,
  spore: `Bursts after ${attacks.spore.duration}s. Each swimmer takes ${attacks.spore.damage} base damage at the center, fading to ${sporeEdge * 100}% at the edge.`,
}

const solitudeNotes = { ...speciesNotes, urchin: recruitNotes.urchin }
const batteryNotes = { ...solitudeNotes, coral: recruitNotes.coral }

export function speedBoosted(enemy: Enemy) {
  return enemy.surge > 0 && enemy.surge <= surgeDuration
}

// Only used inside the blast. Giant Bloom widens the outer cloud while the
// full-strength center stays the same size. Bud bursts use their own damage.
export function sporeStrength(distance: number, radius: number) {
  if (distance <= sporeCore) {
    return 1
  }
  const edge = (distance - sporeCore) / (radius - sporeCore)
  return 1 - (1 - sporeEdge) * edge
}

// Resolve each impact separately. A speed burst replaces area resistance,
// and an already vulnerable target only takes the bonus once.
function damageFactor(enemy: Enemy, kind: Species) {
  const area = kind === 'anemone' || kind === 'spore' || kind === 'veil' || kind === 'reed'
  if (area && speedBoosted(enemy)) {
    return 1 + areaModifier
  }
  if (kind !== 'anemone' && counters[enemy.kind] === kind) {
    return 1 + counterBonus
  }
  if (enemy.kind === 'puffer' && area) {
    return 1 - areaModifier
  }
  return 1
}

export const inflateTime = 0.55

export const waveCount = allEncounters.length

function distanceSquared(a: Point, b: Point) {
  return (a.x - b.x) ** 2 + (a.z - b.z) ** 2
}

// Each route is resampled at ten evenly spaced points per world unit.
export const segment = 0.1
const step = 1 / 60
export const contactRadius = 0.9

// Match the placement warning to the same footprint used during combat.
function touchesTurret(turret: Point, startX: number, startZ: number, end: Point) {
  const dx = end.x - startX
  const dz = end.z - startZ
  const x = turret.x - startX
  const z = turret.z - startZ
  const lengthSquared = dx * dx + dz * dz
  const t = lengthSquared ? Math.max(0, Math.min(1, (x * dx + z * dz) / lengthSquared)) : 0
  return (x - t * dx) ** 2 + (z - t * dz) ** 2 <= contactRadius ** 2
}

export function onRoute(point: Point, map: Reef = currentReef) {
  for (const lane of map.lanes) {
    for (let i = 1; i < lane.length; i++) {
      const start = lane[i - 1]
      if (touchesTurret(point, start.x, start.z, lane[i])) {
        return true
      }
    }
  }
  return false
}

export class Game {
  readonly encounters: readonly number[]
  readonly combatVersion: CombatVersion
  private readonly seed: number
  readonly crossingDrag: boolean
  private readonly attacks: typeof attacks
  readonly colony?: Colony
  private readonly wallet: Pick<Colony, 'pearls' | 'health' | 'maxHealth'>
  readonly map: Reef
  private readonly onRock?: (point: Point) => boolean
  private readonly routeLengths: number[]
  lastDamage?: DamageWave
  private trackingEscapes = true
  discharge?: JellyDischarge
  phase: Phase = 'build'
  wave = 1
  turrets: Turret[] = []
  enemies: Enemy[] = []
  rewards: Reward[] = []
  readonly blessings: Reward[] = []
  shots: BattleShot[] = []
  burns: Burn[] = []
  tideOrder: TideOrder | null = null
  // Keep launches for one render frame, even if the last hit ended the wave.
  readonly fired: Shot[] = []
  // Coalesce simultaneous contacts from the same plant for local light cues.
  readonly mutationCues = new Set<number>()
  readonly batteryPulses = new Map<Turret, Turret>()
  readonly kills: Enemy[] = []
  // A hitscan attack resolves in the fixed step. Keep its visual damage
  // tied to the exact shot, even for chain hops and intercepted hits.
  readonly impacts: { enemy: Enemy; damage: number; shot: Shot; hop: number }[] = []
  readonly spentMarks: (Point & { victim: number; use?: 1 | 2 })[] = []
  readonly feedings: (Point & { clam: number; empowered: boolean })[] = []

  private readonly anchors = new WeakMap<Turret, number[]>()
  private readonly mantas: Enemy[] = []
  private readonly inRange: Enemy[] = []
  private power = 1
  private reach = 0
  private haste = 1
  private fireAt = new Map<number, number>()
  private queue: Spawn[] = []
  private elapsed = 0
  private remainder = 0
  private nextId = 1
  private sparkUntil = 0

  constructor(map: Reef = currentReef, onRock?: (point: Point) => boolean, expedition?: ExpeditionBattle, saved?: GameSnapshot) {
    this.seed = expedition?.seed ?? 0
    this.map = map
    this.onRock = onRock
    this.routeLengths = map.routes.map((route) => (route.length - 1) * segment)
    this.colony = expedition?.colony
    this.wallet = expedition?.colony ?? { pearls: 60, health: 10, maxHealth: 10 }
    this.encounters = expedition?.encounters ?? allEncounters
    // A reef already in progress keeps its prices, timings and reward schedule.
    const version = saved ? saved.combatVersion ?? 1 : expedition?.combatVersion ?? currentCombatVersion
    this.combatVersion = expedition && !map.previous ? version : 1
    // Keep a reef already in progress on the movement rules it started with.
    this.crossingDrag = this.combatVersion >= 2 && (!saved || !!saved.crossingDrag)
    this.attacks = this.combatVersion === 1 ? originalAttacks : this.combatVersion < 14 ? attacks : extendedReach
    if (saved) {
      this.restore(saved)
    } else if (this.legacyOpening) {
      this.offerBlessing()
    }
  }

  get chartVersion() {
    return this.map.alternate ?? originalChartVersion(this.combatVersion)
  }

  private get legacyOpening() {
    return this.combatVersion === 2 && this.map.id === 'ember' && this.waveCount > 1
  }

  get openingBlessing() {
    return this.legacyOpening && this.wave === 1 && this.phase === 'reward'
  }

  get speciesNotes() {
    if (this.combatVersion >= 21) {
      return batteryNotes
    }
    return this.combatVersion === 1 ? originalNotes : this.combatVersion < 10 ? speciesNotes : solitudeNotes
  }

  // Optional observer keeps the simulation independent of the playtest store.
  observe?: (event: string, fields: Record<string, unknown>) => void
  report?: CombatStats

  get waveSeconds() {
    return this.elapsed
  }

  get pearls() {
    return this.wallet.pearls
  }

  set pearls(value: number) {
    this.wallet.pearls = value
  }

  get health() {
    return this.wallet.health
  }

  set health(value: number) {
    this.wallet.health = value
  }

  get maxHealth() {
    return this.wallet.maxHealth
  }

  snapshot(): GameSnapshot {
    return structuredClone({
      phase: this.phase,
      ...(this.lastDamage && { lastDamage: this.lastDamage }),
      ...(this.phase === 'wave' && { trackingEscapes: this.trackingEscapes }),
      wave: this.wave,
      ...(this.combatVersion !== 1 && { combatVersion: this.combatVersion }),
      ...(this.crossingDrag && { crossingDrag: true as const }),
      blessings: this.blessings.map(gift => gift.id),
      encounters: [...this.encounters],
      towers: this.turrets,
      enemies: this.enemies.map((enemy) => ({ ...enemy, crossed: [...enemy.crossed] })),
      shots: this.shots,
      ...(this.burns.length && { burns: this.burns }),
      fireAt: [...this.fireAt],
      queue: this.queue,
      elapsed: this.elapsed,
      remainder: this.remainder,
      nextId: this.nextId,
      sparkUntil: this.sparkUntil,
      tideOrder: this.tideOrder,
    })
  }

  private restore(snapshot: GameSnapshot) {
    const saved = structuredClone(snapshot)
    if (!this.colony || saved.encounters.length !== this.waveCount ||
        saved.encounters.some((id, index) => id !== this.encounters[index])) {
      throw new Error('This battle belongs to a different expedition')
    }

    for (const turret of saved.towers) {
      if (this.siteError(turret) || !this.colony.roster.includes(turret.kind)) {
        throw new Error('Invalid saved turret position or species')
      }
      turret.exposed = onRoute(turret, this.map)
      this.turrets.push(turret)
    }
    if (saved.tideOrder && !onRoute(saved.tideOrder.point, this.map)) {
      throw new Error('Invalid saved Tide destination')
    }

    this.phase = saved.phase
    this.lastDamage = readableDamage(saved.lastDamage) ? saved.lastDamage : undefined
    this.trackingEscapes = saved.trackingEscapes === true
    this.wave = saved.wave
    for (const id of saved.blessings ?? []) {
      this.applyBlessing(this.blessing(id))
    }
    if (this.phase === 'reward') {
      this.offerBlessing()
    }
    this.enemies = saved.enemies.map((enemy) => ({ ...enemy, crossed: new Set(enemy.crossed) }))
    this.shots = saved.shots
    this.burns = saved.burns ?? []
    this.fireAt = new Map(saved.fireAt)
    this.queue = saved.queue
    this.elapsed = saved.elapsed
    this.remainder = saved.remainder
    this.nextId = saved.nextId
    this.sparkUntil = saved.sparkUntil
    this.tideOrder = saved.tideOrder
  }

  // Shops can add cards after this reef has been constructed. Refresh
  // once per purchase rather than folding the roster on every hit.
  private bonuses = colonyStats([])
  private bonusCount = 0

  private get bonus() {
    const ids = this.colony?.mutations
    if (this.combatVersion >= 18 && ids && this.bonusCount !== ids.length) {
      this.bonuses = colonyStats(ids)
      this.bonusCount = ids.length
    }
    return this.bonuses
  }

  private hasMutation(id: MutationId) {
    return this.colony?.mutations.includes(id) ?? false
  }

  private hasSupport(id: SupportId) {
    return this.colony?.supports.includes(id) ?? false
  }

  get waveCount() {
    return this.encounters.length
  }

  get encounterId() {
    return this.encounters[this.wave - 1]
  }

  get preview() {
    return previewEncounter(this.encounterId)
  }

  stageOf(kind: EnemyKind, variant: Variant) {
    return swimmerStage(kind, variant, this.map.id, this.combatVersion, this.encounterId)
  }

  get routePreview() {
    const routes = this.map.routes.map(() => new Map<EnemyKind, number>())
    for (const { routeIndex, kind } of planWave(this.encounterId, routes.length)) {
      const counts = routes[routeIndex]
      counts.set(kind, (counts.get(kind) ?? 0) + 1)
    }
    return routes
  }

  get routeCounts() {
    return this.routePreview.map(route => [...route.values()].reduce((sum, count) => sum + count, 0))
  }

  enemyStats(kind: EnemyKind, variant: Variant) {
    const { hp, speed } = swimmers[kind][variant]
    const scale = schoolHealth(this.encounterId, !!this.colony && this.map.id === 'kelp' && !this.map.previous)
    const shielded = this.combatVersion >= 14 && startsShielded(kind, this.stageOf(kind, variant), this.combatVersion, this.wave)
    const skipped = this.wave - 1 - blessingsBefore(this.wave, this.combatVersion)
    const adjustment = healthDivisorPerSkippedPick[this.map.id]
    return {
      hp: Math.round(hp * scale * (shielded ? 0.8 : 1) / adjustment ** skipped),
      speed,
      impact: swimmers[kind].impact,
    }
  }

  disabled(turret: Turret) {
    return this.phase === 'wave' && turret.disabledUntil > this.elapsed
  }

  get remaining() {
    if (this.phase === 'build') {
      return encounter(this.encounterId).size
    }
    return this.queue.length + this.enemies.length
  }

  get canBuild() {
    return this.phase === 'build' || this.phase === 'wave'
  }

  range(kind: Species, level: number) {
    const reach = this.attacks[kind].reach + this.reach + (level - 1) * 0.65 + (this.hasSupport('reach') ? 1 : 0)
    return reach * (1 + this.bonus.range / 100)
  }

  get jumpReach() {
    return arcReach + (this.hasMutation('longArc') ? 1 : 0)
  }

  get drumGap() {
    return this.hasMutation('echoBeat') ? 2 * rhythmGap : rhythmGap
  }

  cooldownLeft(turret: Turret) {
    return Math.max(0, (this.fireAt.get(turret.id) ?? 0) - this.elapsed)
  }

  get largeBlastRadius() {
    return sporeRadius + (this.hasMutation('giantBloom') ? 1 : 0)
  }

  downstreamStarts(kind: Species, point: Point) {
    const offset = downstreamOffset(kind, this.combatVersion)
    return offset === undefined ? undefined
      : this.map.routes.map(route => nearestProgress(point, route, segment) + offset)
  }

  cuttingWait(turret: Turret) {
    const fed = (turret.food ?? 0) * clamRegrowth / 2
    const regrown = (turret.regrowAt ?? 0) - fed
    return Math.max(0, Math.max(regrown, this.fireAt.get(turret.id) ?? 0) - this.elapsed)
  }

  // A placement ghost can test the same rule as a living Urchin. Check at
  // release so a sale or destruction takes effect without resetting charge.
  solitude(point: Point) {
    if (this.combatVersion < 10) {
      return undefined
    }
    for (const other of this.turrets) {
      if (other !== point && distanceSquared(point, other) <= solitudeRadius ** 2) {
        return false
      }
    }
    return true
  }

  get hasLivingBattery() {
    return this.combatVersion >= 21 && this.colony?.roster[0] === 'coral'
  }

  batteryNeighbor(point: Point, kind: Species, other: Turret) {
    return other !== point && (kind === 'coral' || other.kind === 'coral') &&
      distanceSquared(point, other) <= batteryRadius ** 2
  }

  batteryLinks(point: Point, kind: Species) {
    if (!this.hasLivingBattery) {
      return 0
    }
    let links = 0
    for (const other of this.turrets) {
      if (this.batteryNeighbor(point, kind, other)) {
        links++
      }
    }
    return links
  }

  batteryWait(turret: Turret) {
    return turret.dischargedAt === undefined ? 0 : Math.max(0, batteryRecovery - (this.elapsed - turret.dischargedAt))
  }

  overcharged(turret: Point & { overchargedAt?: number }) {
    return turret.overchargedAt !== undefined && this.elapsed - turret.overchargedAt < 2 - 1e-9
  }

  private attackRate(kind: Species) {
    return this.combatVersion >= 2 && rooted(kind) ? 1.2 : 1
  }

  stats(kind: Species, level: number, beats = 0, position?: Point) {
    const power = this.power * (this.hasSupport('power') ? 1.15 : 1)
    const burst = kind === 'coral' && position && this.overcharged(position)
    const haste = this.haste * (this.hasSupport('haste') ? 1.15 : 1) * (1 + (this.bonus.haste + (burst ? 50 : 0)) / 100)
    const rate = this.attackRate(kind)
    const attack = kind === 'urchin' && position && this.solitude(position) === false
      ? crowdedUrchin : this.attacks[kind]
    let cooldown = attack.cooldown
    if (kind === 'drum' && beats >= 3) {
      cooldown = beats >= 6 ? 0.145 : 0.195
    }
    return {
      damage: attack.damage * [0, 1, 1.85, 3.2][level] * power,
      range: this.range(kind, level),
      cooldown: cooldown / haste / rate,
    }
  }

  upgradeSurcharge({ kind, level }: Pick<Turret, 'kind' | 'level'>) {
    if (this.colony?.shells === undefined || level >= 3) {
      return 0
    }

    // Each level is priced independently. A restored turret already belongs
    // to this reef, even if the player hasn't put it back in the water yet.
    let copies = 0
    for (const tower of this.turrets) {
      if (tower.kind === kind && tower.level > level) {
        copies++
      }
    }
    for (const tower of this.colony.reserve) {
      if (tower.kind === kind && tower.level > level) {
        copies++
      }
    }
    return copies >= 2 ? repeatUpgradeFee : 0
  }

  // Each named species qualifies once, even when two cards share a partner.
  // Read the current roster so the shop can immediately update its other offers.
  private hasSpeciesDiscount(kind: Species) {
    return this.combatVersion >= 20 && this.colony?.mutations.some(id => mutationInfo(id)?.requires.includes(kind))
  }

  newUpgradeSavings(id: string) {
    if (this.combatVersion < 20) {
      return
    }
    const kinds = mutationInfo(id)?.requires.filter(kind => !this.hasSpeciesDiscount(kind))
    if (kinds?.length) {
      return { kinds, pearlsPerUpgrade: mutationSavings }
    }
  }

  upgradeDiscount(kind: Species) {
    return this.bonus.discount + (this.hasSpeciesDiscount(kind) ? mutationSavings : 0)
  }

  upgradeCost(turret: Pick<Turret, 'kind' | 'level'>) {
    const { kind, level } = turret
    const extra = this.upgradeSurcharge(turret) - this.upgradeDiscount(kind)
    // Three levels deliver 3.2 times the base damage for 3.2 times the
    // planting price. A first upgrade is cheaper than a second plant.
    if (isOpener(kind) && this.colony?.shells !== undefined) {
      if (this.combatVersion >= 3) {
        return (level === 1 ? 24 : 42) + extra
      }
      return (level === 1 ? 30 : 42) + extra
    }

    const base = Math.round(species[kind].cost * (level === 1 ? 0.8 : 1.2))
    return (this.combatVersion >= 2 && rooted(kind) ? Math.round(base * 0.8) : base) + extra
  }

  private costAtLevel({ kind, level }: Pick<Turret, 'kind' | 'level'>) {
    let cost = species[kind].cost
    for (let from = 1; from < level; from++) {
      cost += this.upgradeCost({ kind, level: from })
    }
    return cost
  }

  // Base restoration on a fresh purchase here, even after a previous restoration.
  restoreCost(turret: Pick<Turret, 'kind' | 'level'>) {
    return Math.ceil(this.costAtLevel(turret) / 2)
  }

  get salesLocked() {
    return this.combatVersion >= 17 && this.phase === 'wave' && this.wave === this.waveCount
  }

  sellValue(turret: Turret) {
    const investment = turret.paid ?? this.costAtLevel(turret)
    if (this.phase !== 'build') {
      return Math.round(investment * 0.7)
    }

    const percent = preparationRefundPercent(this.combatVersion)
    const refund = Math.round(investment * percent / 100)
    // A restored Anemone costs ten pearls, so rounding alone would refund all ten.
    return percent === 100 ? refund : Math.min(refund, investment - 1)
  }

  siteError(point: Point) {
    if (!Number.isFinite(point?.x) || !Number.isFinite(point?.z)) {
      return 'Choose a spot on the reef.'
    }

    const blocked = terrainError(point, this.map, this.onRock)
    if (blocked) {
      return blocked
    }

    if (this.turrets.some((turret) => distanceSquared(turret, point) < 1.35 ** 2)) {
      return 'Too close to another turret.'
    }

    return null
  }

  placementError(point: Point, kind: Species, plantId?: number): string | null {
    if (!this.canBuild) {
      return 'Plant during preparation or combat.'
    }
    const error = this.siteError(point)
    if (error) {
      return error
    }
    if (!Object.hasOwn(species, kind)) {
      return 'Choose a turret species.'
    }
    if (this.colony && !this.colony.roster.includes(kind)) {
      return 'Recruit this species first.'
    }
    if (plantId !== undefined) {
      if (this.phase !== 'build') {
        return 'Deploy reserves during preparation.'
      }
      const owned = this.colony?.reserve.some((turret) => turret.plantId === plantId && turret.kind === kind)
      return owned ? null : 'This turret is no longer in reserve.'
    }

    const shortage = species[kind].cost - this.pearls
    if (shortage > 0) {
      return 'Need ' + shortage + (shortage === 1 ? ' more pearl.' : ' more pearls.')
    }

    return null
  }

  plant(point: Point, kind: Species) {
    if (this.placementError(point, kind)) {
      return false
    }

    const paid = species[kind].cost
    const plantId = this.colony ? this.colony.nextPlantId++ : this.nextId
    this.pearls -= paid
    this.addTurret(point, { kind, plantId, paid, level: 1, target: 'first' })
    return true
  }

  deploy(point: Point, plantId: number) {
    const reserve = this.colony?.reserve
    const turret = reserve?.find((item) => item.plantId === plantId)
    if (!reserve || !turret || this.placementError(point, turret.kind, plantId)) {
      return false
    }

    reserve.splice(reserve.indexOf(turret), 1)
    this.addTurret(point, turret)
    return true
  }

  private addTurret(point: Point, turret: TurretRecord) {
    const maxHp = 100 + 35 * (turret.level - 1)
    this.turrets.push({
      ...turret,
      ...(this.phase === 'wave' && turret.kind === 'maw' && this.hasMutation('ambush') && { lastBite: this.elapsed }),
      x: point.x,
      z: point.z,
      id: this.nextId++,
      hp: maxHp,
      maxHp,
      disabledUntil: 0,
      exposed: onRoute(point, this.map),
    })
    if (this.phase === 'wave') {
      this.report?.add(this.turrets.at(-1)!, this)
    }
  }

  setTarget(id: number, target: Target) {
    const turret = this.turrets.find((t) => t.id === id)
    if (
      !this.canBuild ||
      !turret ||
      turret.kind === 'anemone' || turret.kind === 'sponge' ||
      !['first', 'strong', 'last'].includes(target)
    ) {
      return false
    }

    turret.target = target
    return true
  }

  upgrade(id: number) {
    const turret = this.turrets.find((t) => t.id === id)
    if (!this.canBuild || !turret || turret.level >= 3) {
      return false
    }

    const cost = this.upgradeCost(turret)
    if (this.pearls < cost) {
      return false
    }

    this.pearls -= cost
    if (turret.paid !== undefined) {
      turret.paid += cost
    }
    turret.level++
    if (this.phase === 'wave') {
      this.report?.upgrade(turret)
    }
    turret.maxHp += 35
    turret.hp += 35
    return true
  }

  sell(id: number) {
    const turret = this.turrets.find((t) => t.id === id)
    if (!this.canBuild || this.salesLocked || !turret) {
      return false
    }

    this.pearls += this.sellValue(turret)
    this.report?.retire(turret.id, 'sold')
    this.removeTurret(turret)
    return true
  }

  private removeTurret(turret: Turret) {
    const relay = this.relay
    if (relay && (relay.sender === turret || relay.receiver === turret)) {
      this.sparkUntil = 0
    }
    if (this.tideOrder?.towerId === turret.id) {
      this.tideOrder = null
    }
    this.fireAt.delete(turret.id)
    this.turrets.splice(this.turrets.indexOf(turret), 1)
  }

  get relay() {
    if (!this.hasMutation('stormRelay')) {
      return null
    }
    const [sender, receiver] = this.turrets.filter((turret) => turret.kind === 'coral')
    return receiver ? { sender, receiver, seconds: Math.max(0, this.sparkUntil - this.elapsed) } : null
  }

  armTide(towerId: number, point: Point) {
    if (this.phase !== 'build' || !this.hasSupport('borrowedTide') ||
        !this.turrets.some((turret) => turret.id === towerId && turret.kind === 'anemone') ||
        !Number.isFinite(point?.x) || !Number.isFinite(point?.z) || !onRoute(point, this.map)) {
      return false
    }

    this.tideOrder = { towerId, point: { x: point.x, z: point.z } }
    return true
  }

  cancelTide() {
    if (!this.canBuild || !this.tideOrder) {
      return false
    }
    this.tideOrder = null
    return true
  }

  start() {
    if (this.phase !== 'build') {
      return false
    }

    if (this.colony) {
      this.colony.destroyed.length = 0
    }
    this.phase = 'wave'
    this.trackingEscapes = true
    this.report?.start(this)
    this.elapsed = 0
    this.remainder = 0
    this.fireAt.clear()
    this.queue = planWave(this.encounterId, this.map.routes.length)
    return true
  }

  private blessing(id: Reward['id']) {
    return this.combatVersion >= 2 && this.map.id === 'ember' && id === 'reach' ? emberFronds : gifts[id]
  }

  private offerBlessing() {
    this.phase = 'reward'
    const pick = blessingsBefore(this.wave, this.combatVersion)
    this.rewards = blessingChoices(this.seed, this.map.id, this.combatVersion, pick).map(({ id }) => this.blessing(id))
  }

  // Only ongoing effects need rebuilding on resume. The wallet already
  // includes instant payouts and the seed's current health.
  private applyBlessing(reward: Reward) {
    this.blessings.push(reward)
    if (reward === gifts.power) {
      this.power *= 1.2
    } else if (reward === gifts.haste) {
      this.haste *= 1.2
    } else if (reward.id === 'reach') {
      this.reach += reward.amount
    }
  }

  choose(index: number) {
    const reward = this.rewards[index]
    if (this.phase !== 'reward' || !reward) {
      return false
    }

    if (reward === gifts.harvest) {
      this.pearls += 30
    } else if (reward === gifts.restore) {
      this.health = Math.min(this.health + 4, this.maxHealth)
      this.pearls += 20
    }

    this.applyBlessing(reward)
    this.rewards = []
    if (this.openingBlessing) {
      this.phase = 'build'
      return true
    }
    for (const turret of this.turrets) {
      turret.hp = turret.maxHp
      turret.disabledUntil = 0
    }
    this.phase = 'build'
    this.wave++
    return true
  }

  update(dtSeconds: number) {
    // One render frame can cover multiple fixed steps, including the final kill.
    this.kills.length = 0
    this.impacts.length = 0
    this.fired.length = 0
    this.mutationCues.clear()
    this.batteryPulses.clear()
    this.spentMarks.length = 0
    this.feedings.length = 0
    if (this.phase !== 'wave' || !Number.isFinite(dtSeconds) || dtSeconds <= 0) {
      return
    }

    // Fixed steps keep enemy order and cooldowns stable across frame rates.
    this.remainder += dtSeconds
    while (this.remainder + 1e-9 >= step && this.phase === 'wave') {
      this.tick()
      this.remainder = this.phase === 'wave' ? Math.max(0, this.remainder - step) : 0
    }
  }

  private tick() {
    this.elapsed += step
    if (this.sparkUntil && this.elapsed + 1e-9 >= this.sparkUntil) {
      this.sparkUntil = 0
    }
    while (this.queue.length && this.queue[0].at <= this.elapsed) {
      const { kind, variant, routeIndex } = this.queue.shift()!
      const { hp, speed } = this.enemyStats(kind, variant)
      this.observe?.('spawn', { enemy: kind, variant, route: routeIndex, victim: this.nextId, hp, speed })
      this.enemies.push({
        ...this.map.routes[routeIndex][0],
        ...(startsShielded(kind, this.stageOf(kind, variant), this.combatVersion, this.wave) && { arcShield: true }),
        routeIndex,
        kind,
        variant,
        speed,
        crossed: new Set(),
        hp,
        maxHp: hp,
        id: this.nextId++,
        heading: 0,
        distance: 0,
        slow: 0,
        surge: 0,
        boosted: false,
      })
    }

    // Stop moving on defeat, but still remove all swimmers that reached the seed.
    let retained = 0
    for (const enemy of this.enemies) {
      if (this.health > 0) {
        this.move(enemy)
      }
      if (this.distanceToSeed(enemy) > 0) {
        this.enemies[retained++] = enemy
      }
    }
    this.enemies.length = retained
    if (this.health <= 0) {
      this.health = 0
      this.phase = 'lost'
      this.shots.length = 0
      this.discharge?.reset()
      this.resetOpeners()
      return
    }

    // A swimmer on a shorter fork can be closer to the seed despite spawning later.
    this.enemies.sort(this.closestToSeed)
    this.updateCanopies()
    for (const enemy of this.enemies) {
      if (enemy.meeting && !enemy.control) {
        this.finishPull(enemy)
      }
      if (enemy.hp > 0) {
        tickPoison(enemy, step, this.hit, this.doseTrigger, this.combatVersion)
      }
    }
    for (let i = this.burns.length - 1; i >= 0; i--) {
      const burn = this.burns[i]
      if (this.elapsed + 1e-9 < burn.next) {
        continue
      }
      for (const enemy of this.enemies) {
        if (distanceSquared(burn, enemy) <= burnRadius ** 2) {
          this.hit(enemy, 'spore', burn.damage, false, burn.fromId)
        }
      }
      burn.next += 0.5
      if (--burn.ticks === 0) {
        this.burns.splice(i, 1)
      }
    }
    this.discharge?.tick(this)
    this.updateShots()

    for (const turret of this.turrets) {
      if (turret.kind === 'urchin' && this.hasMutation('patientAim')) {
        if (this.openerTarget(turret)) {
          if (turret.quietSince !== undefined && this.elapsed - turret.quietSince < 2.5 - 1e-9) {
            delete turret.quietSince
          }
        } else {
          turret.quietSince ??= this.elapsed
        }
      }
      if (turret.lastBeat !== undefined && this.elapsed - turret.lastBeat > this.drumGap + 1e-9) {
        delete turret.beats
        delete turret.lastBeat
        delete turret.streak
        delete turret.taps
        if (this.hasMutation('downbeat')) {
          turret.restart = true
        }
      }
      if (turret.trap) {
        this.tryTrap(turret)
      }
      if (turret.spare && !this.disabled(turret)) {
        this.trySpare(turret)
      }
      if (!this.disabled(turret) && this.elapsed >= (this.fireAt.get(turret.id) ?? 0)) {
        this.fire(turret)
      }
    }

    let alive = 0
    for (const enemy of this.enemies) {
      if (enemy.hp > 0) {
        this.enemies[alive++] = enemy
      }
    }
    this.enemies.length = alive
    for (const turret of this.turrets) {
      if (turret.primaryId !== undefined) {
        const primary = this.enemies.find((enemy) => enemy.id === turret.primaryId)
        if (!primary || distanceSquared(turret, primary) > this.range(turret.kind, turret.level) ** 2) {
          turret.charge = 0
          delete turret.primaryId
        }
      }
    }

    if (this.remaining === 0) {
      this.discharge?.reset()
      this.clearWave()
    }
  }

  private resetOpeners() {
    this.burns.length = 0
    for (const turret of this.turrets) {
      if (turret.kind === 'coral') {
        delete turret.overchargedAt
        delete turret.battery
        delete turret.dischargedAt
      } else if (turret.kind === 'drum') {
        delete turret.beats
        delete turret.lastBeat
        delete turret.streak
        delete turret.taps
        delete turret.restart
      } else if (turret.kind === 'urchin') {
        turret.charge = 0
        delete turret.quietSince
      }
    }
  }

  private clearWave() {
    this.resetOpeners()
    // A cutting still in flight lost its target when the last swimmer died.
    for (const shot of this.shots) {
      if (shot.kind === 'clam') {
        shot.cancelled = true
      }
    }
    this.shots.length = 0
    for (const turret of this.turrets) {
      delete turret.food
      delete turret.regrowAt
      delete turret.lastBite
      delete turret.trap
      delete turret.spare
      delete turret.volley
    }
    const final = this.wave === this.waveCount
    if (this.colony) {
      this.fireAt.clear()
      this.sparkUntil = 0
      this.tideOrder = null
      if (final) {
        this.colony.supports = []
      } else if (this.colony.shells === undefined) {
        // Pearl shops sold one-wave support. Borrowed Tide expires on use.
        this.colony.supports = this.colony.supports.filter(id => id === 'borrowedTide')
      }
      for (const turret of this.turrets) {
        turret.hp = turret.maxHp
        turret.disabledUntil = 0
      }
    }

    if (final) {
      this.phase = 'won'
      return
    }
    this.pearls += waveBounty
    if ((this.legacyOpening && this.wave === 1) || !offersBlessingAfter(this.wave, this.combatVersion)) {
      this.wave++
      this.phase = 'build'
      return
    }
    this.offerBlessing()
  }

  private distanceToSeed(enemy: Enemy) {
    return this.routeLengths[enemy.routeIndex] - enemy.distance
  }

  private readonly closestToSeed = (a: Enemy, b: Enemy) => this.distanceToSeed(a) - this.distanceToSeed(b)

  private updateCanopies() {
    this.mantas.length = 0
    for (const enemy of this.enemies) {
      if (enemy.kind === 'manta' && enemy.hp > 0) {
        this.mantas.push(enemy)
      }
    }
    for (const enemy of this.enemies) {
      if (enemy.kind === 'manta') continue
      let protector: number | undefined
      let nearest = mantaRadius ** 2
      for (const manta of this.mantas) {
        const distance = distanceSquared(manta, enemy)
        if (distance <= nearest) {
          protector = manta.id
          nearest = distance
        }
      }
      if (enemy.shelteredBy !== protector) enemy.shelteredBy = protector
    }
  }

  // Count effects on this plant through upgrades and across waves. A shot
  // can still land after its source was sold or destroyed.
  private credit(fromId: number, count = 1, mutationHits = 0) {
    if (!count && !mutationHits) {
      return
    }
    this.report?.credit(fromId, count, mutationHits)
    if (this.combatVersion === 1) {
      return
    }
    const turret = this.turrets.find(t => t.id === fromId)
    if (!turret) {
      return
    }
    // A killing blow can benefit from a mutation even though there's no
    // survivor to pull or pin. Keep those two counts independent.
    if (count) {
      turret.effectCount = (turret.effectCount ?? 0) + count
    }
    if (mutationHits) {
      turret.mutationHits = (turret.mutationHits ?? 0) + mutationHits
    }
  }

  private readonly crestHit = (shot: Shot, enemy: Enemy, at: number, side: number) => {
    if (shot.wide && side > 1.15) {
      this.trigger('wideWake', enemy.id, shot.fromId)
    }
    if (shot.guide && !shot.reached && at > shot.radius! - 3 + 1e-9) {
      shot.reached = true
      this.trigger('pearlGuide', enemy.id, shot.guide)
    }
    if (shot.returning) {
      this.trigger('undertow', enemy.id, shot.fromId)
      return 0
    }
    if (enemy.control?.kind === 'clam' && enemy.pinnedBy && !shot.guide) {
      shot.guide = enemy.pinnedBy
      shot.radius! += 3
      shot.duration += 3 / crestSpeed
    }
    if (!shot.needle && at >= 7 - 1e-9 && this.hasMutation('needlepoint')) {
      shot.needle = true
      this.trigger('needlepoint', enemy.id, shot.fromId)
      return 0.6
    }
    return 0
  }

  private readonly doseTrigger = (id: MutationId, victim: number, source?: number) => {
    this.trigger(id, victim, source)
  }

  private finishPull(first: Enemy) {
    const { id, source } = first.meeting!
    delete first.meeting
    const second = this.enemies.find(other => other.id === id)
    if (!second || first.hp <= 0 || second.hp <= 0 || second.control ||
        first.routeIndex !== second.routeIndex || Math.abs(first.distance - second.distance) > 1e-5) {
      return
    }
    if (this.hasMutation('crossPollination')) {
      first.pollinated = { source, until: this.elapsed + 1.5 }
      second.pollinated = { ...first.pollinated }
    }
    if (this.hasMutation('reefPerfume') && !!first.poison !== !!second.poison) {
      const dose = first.poison ?? second.poison!
      const recipient = first.poison ? second : first
      if (!dose.copied) {
        recipient.poison = { ...dose, damage: dose.damage / 2, copied: true }
        this.trigger('reefPerfume', recipient.id, source)
      }
    }
  }

  private tryTrap(turret: Turret) {
    const trap = turret.trap!
    if (this.elapsed > trap.until + 1e-9) {
      delete turret.trap
      return
    }
    const prey = this.enemies.find(e => e.hp > 0 && e.id !== trap.except &&
      distanceSquared(e, trap) <= 1.5 ** 2 && (trap.damage > 0 || e.slow <= 0))
    if (!prey) {
      return
    }
    delete turret.trap
    if (trap.damage) {
      this.trigger('seedBank', prey.id, turret.id)
      this.hit(prey, 'spore', trap.damage, false, turret.id)
    } else {
      this.trigger('tidePool', prey.id, turret.id)
      prey.slow = 0.75
      prey.slowSource = turret.id
    }
  }

  private trySpare(turret: Turret) {
    const spare = turret.spare!
    if (this.elapsed > spare.until + 1e-9 || this.cuttingWait(turret) <= 1e-9) {
      delete turret.spare
      return
    }
    const starts = this.anchors.get(turret) ?? this.downstreamStarts('clam', turret)!
    const reach = this.range('clam', turret.level)
    const prey = this.enemies.find(e => e.hp > 0 && e.id !== spare.except &&
      distanceSquared(turret, e) <= reach ** 2 && eligible(turret, e, starts))
    if (prey) {
      const shot = this.trace('clam', turret, prey, { blast: spare.damage, charged: spare.charged })
      shot.spare = true
      shot.level = spare.level
      delete turret.spare
    }
  }

  private pinned(shot: BattleShot, prey: Enemy, marker?: number) {
    const turret = this.turrets.find(t => t.id === shot.fromId)
    const volley = turret?.volley
    if (!turret || !volley || volley.reduced) {
      return
    }
    const split = volley.route !== undefined && volley.route !== prey.routeIndex && this.hasMutation('splitShell')
    volley.route = prey.routeIndex
    const amber = marker !== undefined && this.hasMutation('amberPearl')
    if (split || amber) {
      const before = this.cuttingWait(turret)
      turret.regrowAt = Math.max(this.elapsed, turret.regrowAt! - 1)
      volley.reduced = true
      if (this.cuttingWait(turret) < before) {
        this.trigger(amber ? 'amberPearl' : 'splitShell', prey.id, amber ? marker : turret.id)
      }
    }
  }

  private updateShots() {
    let active = 0
    for (const shot of this.shots) {
      shot.age += step
      if (shot.tracked !== undefined) {
        const prey = this.enemies.find(e => e.id === shot.toId && e.hp > 0)
        if (prey) {
          const moved = prey.distance - shot.tracked
          const travel = Math.min(Math.abs(moved), 1.5) / Math.max(1e-9, Math.abs(moved))
          const path = this.map.routes[prey.routeIndex]
          const position = Math.max(0, Math.min(path.length - 1, (shot.tracked + moved * travel) / segment))
          const a = path[Math.floor(position)]
          const b = path[Math.ceil(position)]
          shot.to.x = a.x + (b.x - a.x) * (position % 1)
          shot.to.z = a.z + (b.z - a.z) * (position % 1)
        }
      }
      const windup = shot.kind === 'reed' ? rootedAttacks.reed.duration : 0.2
      if ((shot.kind === 'sponge' || shot.kind === 'veil' || shot.kind === 'reed') && shot.age - step < windup - 1e-9) {
        const source = this.turrets.find(t => t.id === shot.fromId)
        if (!source || this.disabled(source)) {
          this.observe?.('interrupted', { kind: shot.kind, shot: shot.id })
          shot.cancelled = true
          continue
        }
      }
      if (shot.kind === 'reed' && shot.age >= windup - 1e-9) {
        const contacts = shot.contacts!
        const before = contacts.length
        pierce(shot, this.enemies, step, shot.blast, this.hit, this.combatVersion, shot.charged, this.crestHit)
        if (!shot.returning && shot.age + 1e-9 >= shot.duration && contacts.length < crestLimit &&
            this.hasMutation('undertow')) {
          shot.returning = true
          shot.duration += shot.radius! / crestSpeed
          // Sweep the fractional step beyond the turn as well.
          pierce(shot, this.enemies, step, shot.blast, this.hit, this.combatVersion, shot.charged, this.crestHit)
        }
        if (before < crestLimit && contacts.length === crestLimit) {
          this.report?.increment(shot.fromId, 'fullCrests')
        }
        const firstBoosted = Math.max(1, before)
        const boosted = shot.charged ? Math.max(0, contacts.length - firstBoosted) : 0
        if (boosted && this.observe) {
          for (let i = firstBoosted; i < contacts.length; i++) {
            this.observe('trigger', { ability: 'risingCrest', victim: contacts[i] })
          }
        }
        this.credit(shot.fromId, contacts.length - before, boosted)
      }
      if (shot.age + 1e-9 < shot.duration) {
        this.shots[active++] = shot
        continue
      }

      // A spore lands where the target was when it fired, even if it has died.
      if (shot.kind === 'spore') {
        this.landSpore(shot)
      } else if (shot.kind === 'sponge' || shot.kind === 'veil') {
        // Finish the fan first so a spread cannot steal a direct dose.
        const fresh: Enemy[] | undefined = shot.kind === 'veil' && this.hasMutation('feverTide') ? [] : undefined
        const { doses, rear, marks, redoses } = pulse(shot, this.enemies, shot.blast,
          this.observe, this.hasMutation('longDrift'), this.hasMutation('deepSaturation'), this.combatVersion, fresh)
        if (fresh) {
          for (const carrier of fresh) {
            if (this.roll('feverTide', shot, carrier.id) >= 0.25) {
              continue
            }
            const recipient = this.neighbor(carrier, 2.5, other => !other.poison)
            if (recipient) {
              recipient.poison = { ...carrier.poison!, copied: true }
              if (recipient.arcShield) {
                recipient.arcShield = false
              }
              this.trigger('feverTide', recipient.id, shot.fromId)
              this.credit(shot.fromId, 1)
            }
          }
        }
        if (marks) {
          this.report?.increment(shot.fromId, 'marks', marks)
        }
        if (redoses) {
          this.report?.increment(shot.fromId, 'redoses', redoses)
        }
        this.credit(shot.fromId, doses, rear)
      } else if (shot.kind === 'clam') {
        const prey = this.enemies.find(enemy => enemy.id === shot.toId && enemy.hp > 0)
        if (prey) {
          // Keep the actual landing point for the closing shell, even on a kill.
          shot.to.x = prey.x
          shot.to.z = prey.z
          if (shot.charged) {
            this.observe?.('trigger', { ability: 'pearlFeast', victim: prey.id })
          }
          const marker = prey.mark?.fromId
          if (shot.spare) {
            this.trigger('sparePearl', prey.id, shot.fromId)
          }
          this.hit(prey, shot.kind, shot.blast, true, shot.fromId)
          const pinned = hold(prey, shot.kind, shot.level!)
          this.credit(shot.fromId, pinned ? 1 : 0, shot.charged ? 1 : 0)
          if (pinned) {
            if (this.hasMutation('pearlGuide')) {
              prey.pinnedBy = shot.fromId
            }
            this.pinned(shot, prey, marker)
            this.observe?.('control', { kind: shot.kind, victim: prey.id, from: shot.fromId })
          }
        } else {
          shot.cancelled = true
        }
      }
    }
    this.shots.length = active
  }

  private landSpore(shot: BattleShot) {
    const radius = shot.radius ?? sporeRadius
    const radiusSquared = radius ** 2
    let only = 0
    let carrier: Enemy | undefined
    let hits = 0
    for (const enemy of this.enemies) {
      const squared = distanceSquared(shot.to, enemy)
      if (enemy.hp <= 0 || squared > radiusSquared) {
        continue
      }
      const strength = this.combatVersion === 1 ? 1 : sporeStrength(Math.sqrt(squared), radius)
      const bonus = enemy.slow > 0 && this.hasMutation('pressureBloom') ? 1.25 : 1
      if (bonus > 1) {
        this.trigger('pressureBloom', enemy.id, shot.fromId)
      }
      this.hit(enemy, 'spore', shot.blast * bonus * strength, false, shot.fromId)
      hits++
      only = enemy.id
      // The list is sorted by progress, so the first survivor is the fallback.
      if (enemy.hp > 0 && !enemy.bud && (!carrier || enemy.id === shot.toId)) {
        carrier = enemy
      }
    }
    this.credit(shot.fromId, hits)
    if (hits === 0) {
      this.report?.increment(shot.fromId, 'emptyBlasts')
    }
    if (hits && shot.tracked !== undefined && shot.origin && distanceSquared(shot.origin, shot.to) > 1e-6) {
      this.trigger('driftingSeed', shot.toId, shot.fromId)
    }
    if (this.hasMutation('burningSpore') && this.roll('burningSpore', shot, shot.toId) < 0.33) {
      this.burns.push({ x: shot.to.x, z: shot.to.z, damage: shot.blast * 0.1, fromId: shot.fromId, next: this.elapsed + 0.5, ticks: 4 })
      this.trigger('burningSpore', shot.toId, shot.fromId)
    }
    if (hits <= 1 && this.hasMutation('seedBank')) {
      const plant = this.turrets.find(t => t.id === shot.fromId)
      if (plant) {
        plant.trap = { ...shot.to, except: only, until: this.elapsed + 3, damage: shot.blast * 0.4 }
      }
    }
    if (carrier && this.hasMutation('stowaway')) {
      carrier.bud = shot.blast * 0.5
      carrier.budFromId = shot.fromId
    }
  }

  private burstBud(carrier: Enemy, damage: number) {
    const source = carrier.budFromId
    this.trigger('stowaway', carrier.id, source)
    delete carrier.bud
    delete carrier.budFromId
    for (const enemy of this.enemies) {
      if (enemy.hp > 0 && distanceSquared(carrier, enemy) <= burstRadius ** 2) {
        this.hit(enemy, 'spore', damage, false, source)
      }
    }

    // This is an instant impact, never a projectile capable of making a new bud.
    const point = { x: carrier.x, z: carrier.z }
    this.fired.push({
      kind: 'spore', burst: true, fromTower: false, radius: burstRadius,
      fromId: carrier.id, toId: carrier.id, from: point, to: point,
      id: this.nextId++, duration: 0.01, age: 0,
    })
  }

  private move(enemy: Enemy) {
    const stats = swimmers[enemy.kind]
    let speed = enemy.speed
    if (enemy.surge > 0) {
      speed *= enemy.surge > surgeDuration ? 0.45 : 1.8
      enemy.surge = Math.max(0, enemy.surge - step)
    }
    // Tide wins while both overlap. A crossing alone cannot activate
    // Conductive Tide or Pressure Bloom.
    const drag = enemy.slow > 0 ? slowFraction : enemy.crossingLeft ? crossingSlow : 0
    enemy.distance = advanceEffects(enemy, step, step * speed * (1 - drag))
    enemy.slow = Math.max(0, enemy.slow - step)
    if (this.distanceToSeed(enemy) <= 0) {
      // Record before the lethal clamp or any between-reef recovery. Only
      // swimmers that actually reach the seed enter the recap.
      if (this.lastDamage?.reef !== this.map.id || this.lastDamage.wave !== this.wave) {
        this.lastDamage = {
          reef: this.map.id, chart: this.map.previous ? 1 : this.chartVersion,
          wave: this.wave, escapes: [], ...(!this.trackingEscapes && { partial: true }),
        }
      }
      const { kind, variant, hp, routeIndex: route } = enemy
      const lost = Math.min(this.health, stats.harm)
      this.lastDamage.escapes.push({ kind, variant, hp, route, stage: this.stageOf(kind, variant), harm: stats.harm, lost })
      this.observe?.('leak', { enemy: kind, victim: enemy.id, route, harm: stats.harm, hp, variant, lost })
      this.health -= stats.harm
      return
    }

    const route = this.map.routes[enemy.routeIndex]
    const progress = enemy.distance / segment
    // Division can round up to the final point just before the swimmer exits.
    const index = Math.min(route.length - 2, Math.floor(progress))
    const a = route[index]
    const b = route[index + 1]
    const previousX = enemy.previousX = enemy.x
    const previousZ = enemy.previousZ = enemy.z
    enemy.x = a.x + (b.x - a.x) * (progress - index)
    enemy.z = a.z + (b.z - a.z) * (progress - index)
    enemy.heading = Math.atan2(b.x - a.x, b.z - a.z)

    // Swimming over a turret is one impact, even when a slow keeps the enemy above it.
    for (let i = this.turrets.length - 1; i >= 0; i--) {
      const turret = this.turrets[i]
      // A tick can cut across a bend. Honor the actual lane footprint shown at planting.
      if (!turret.exposed && this.combatVersion >= 2) {
        continue
      }
      if (!enemy.crossed.has(turret.id) && touchesTurret(turret, previousX, previousZ, enemy)) {
        enemy.crossed.add(turret.id)
        turret.hp = Math.max(0, turret.hp - stats.impact)
        if (this.crossingDrag) {
          // Crossing a tight row still costs each plant health, but another
          // delay needs clear water between contacts.
          const delayed = !enemy.crossingLeft
          if (delayed) {
            enemy.crossingLeft = crossingDuration
          }
          this.observe?.('crossing', {
            victim: enemy.id, enemy: enemy.kind, route: enemy.routeIndex, id: turret.id,
            kind: turret.kind, hp: turret.hp, delayed, tide: enemy.slow > 0,
          })
        }
        if (enemy.kind === 'eel') {
          turret.disabledUntil = this.elapsed + stunTime
        }
        if (turret.hp === 0) {
          this.observe?.('destroyed', { kind: turret.kind, id: turret.id, enemy: enemy.kind, route: enemy.routeIndex })
          this.colony?.destroyed.push(turretRecord(turret))
          this.report?.retire(turret.id, 'lost')
          this.removeTurret(turret)
        }
      }
    }
  }

  private roll(id: MutationId, shot: Shot, victim: number) {
    return keyedRandom([id, this.seed, this.map.id, this.wave, shot.id, victim].join('|'))()
  }

  private damageBonus(enemy: Enemy, source?: number) {
    const b = this.bonus
    let percent = (enemy.variant === 'large' ? b.large : 0) + (enemy.slow > 0 ? b.slow : 0) +
      (enemy.control ? b.held : 0) + (enemy.mark ? b.marked : 0) + (enemy.poison ? b.poison : 0)
    if (b.close || b.far) {
      const turret = this.turrets.find(t => t.id === source)
      if (turret) {
        const d = distanceSquared(turret, enemy)
        percent += d <= 4 ** 2 ? b.close : d >= urchinThreshold ** 2 ? b.far : 0
      }
    }
    return 1 + percent / 100
  }

  private trigger(ability: MutationId, victim: number, source?: number) {
    this.observe?.('trigger', { ability, victim })
    if (source !== undefined) {
      if (this.combatVersion >= 11) {
        this.mutationCues.add(source)
      }
      this.report?.trigger(source, ability)
    }
  }

  private readonly hit = (
    enemy: Enemy, kind: Species, baseDamage: number, direct = false, source?: number, shot?: Shot, hop = 0,
  ) => {
    if (enemy.hp <= 0) {
      return
    }
    const resistance = enemy.arcShield ? stormcoilResistance(kind, this.combatVersion) : 0
    if (enemy.arcShield && !resistance) {
      enemy.arcShield = false
    }
    const marked = direct && !!enemy.mark
    const markedBy = direct ? enemy.mark?.fromId : undefined
    const twin = marked && this.hasMutation('twinSuns')
    const second = twin && enemy.mark?.spentOnce
    if (markedBy !== undefined) {
      this.credit(markedBy, 1, second ? 1 : 0)
      this.spentMarks.push({
        x: enemy.x, z: enemy.z, victim: enemy.id,
        ...(twin && { use: second ? 2 : 1 }),
      })
    }
    if (second) {
      this.observe?.('trigger', { ability: 'twinSuns', victim: enemy.id })
    }
    let baseBonus = 0
    if (marked && enemy.mark && !enemy.mark.spentOnce) {
      if (enemy.mark.passed) {
        this.trigger('afterglow', enemy.id, markedBy)
      } else if (enemy.mark.left <= 1.2 + 1e-9 && this.hasMutation('sunrise')) {
        baseBonus = 12
        this.trigger('sunrise', enemy.id, markedBy)
      }
    }
    const fissure = enemy.fissure
    let extraHit = 0
    if (direct && enemy.pollinated) {
      if (enemy.pollinated.until >= this.elapsed) {
        extraHit += 12
        this.trigger('crossPollination', enemy.id, enemy.pollinated.source)
      }
      delete enemy.pollinated
    }
    if (direct && fissure) {
      if (fissure.until >= this.elapsed) {
        extraHit += fissure.amount
        this.trigger('fracture', enemy.id, fissure.source)
      }
      delete enemy.fissure
    }
    const factor = (resistance ? 1 - resistance : damageFactor(enemy, kind)) * this.damageBonus(enemy, source)
    const damage = (direct ? directDamage(enemy, baseDamage, twin) + baseBonus + extraHit : baseDamage) * factor
    // Intercept a quarter of the resolved blow once, capped by the
    // protector's remaining health. No second resistance or mark check.
    const guard = enemy.shelteredBy && this.mantas.find(manta => manta.id === enemy.shelteredBy)
    const shared = guard ? Math.min(guard.hp, damage * canopyShare) : 0
    const dealt = Math.min(enemy.hp, damage - shared)
    if (this.report && source !== undefined) {
      // Cap the unmarked hit against the very same swimmer and protector.
      // Only the extra health actually lost belongs to the Sponge.
      let extra = 0
      if (markedBy !== undefined) {
        const plain = (baseDamage + extraHit) * factor
        const taken = guard ? Math.min(guard.hp, plain * canopyShare) : 0
        extra = dealt + shared - (Math.min(enemy.hp, plain - taken) + taken)
      }
      const kills = Number(dealt >= enemy.hp) + (guard && shared >= guard.hp ? 1 : 0)
      this.report.hit(source, dealt + shared, kills, markedBy, extra)
    }
    this.observe?.('hit', {
      kind, victim: enemy.id, enemy: enemy.kind, route: enemy.routeIndex,
      damage: dealt, shared, marked, markedBy,
      control: enemy.control?.kind, slow: enemy.slow > 0, poison: !!enemy.poison,
      lured: enemy.lured, direct, x: enemy.x, z: enemy.z,
    })
    if (shot) {
      this.impacts.push({ enemy, damage: dealt, shot, hop })
      if (guard && shared > 0) {
        this.impacts.push({ enemy: guard, damage: shared, shot, hop })
      }
    }
    if (guard && shared > 0) {
      this.injure(guard, shared)
    }
    this.injure(enemy, damage - shared)
  }

  private injure(enemy: Enemy, damage: number) {
    if (enemy.kind === 'puffer' && enemy.hp === enemy.maxHp && damage < enemy.hp) {
      enemy.surge = inflateTime + surgeDuration
    }
    enemy.hp -= damage
    if (enemy.hp <= 0) {
      if (enemy.kind === 'manta') {
        this.updateCanopies()
      }
      const bite = enemy.bite
      if (bite && enemy.control?.kind === 'maw' && this.fireAt.has(bite.id) && this.hasMutation('sharedFeast')) {
        const next = Math.max(this.elapsed, bite.ready)
        if (next < this.fireAt.get(bite.id)!) {
          this.fireAt.set(bite.id, next)
          this.trigger('sharedFeast', enemy.id, bite.id)
        }
      }
      if (enemy.mark && !enemy.mark.spentOnce && !enemy.mark.passed && this.hasMutation('afterglow')) {
        const next = this.neighbor(enemy, 3, other => !other.mark)
        if (next) {
          next.mark = { ...enemy.mark, passed: true }
        }
      }
      const earned = killPearls[enemy.variant]
      this.observe?.('kill', { enemy: enemy.kind, variant: enemy.variant, earned,
        victim: enemy.id, route: enemy.routeIndex, x: enemy.x, z: enemy.z })
      this.pearls += earned
      this.kills.push(enemy)
      this.discharge?.killed(this, enemy)
      for (const turret of this.turrets) {
        if (turret.kind !== 'clam' || turret.food === 2 ||
            distanceSquared(turret, enemy) > harvestRadius(this.combatVersion) ** 2) {
          continue
        }
        const before = this.cuttingWait(turret)
        const empowered = !turret.food && this.hasMutation('pearlFeast')
        turret.food = (turret.food ?? 0) + 1
        if (this.combatVersion >= 2 && (empowered || this.cuttingWait(turret) < before)) {
          this.report?.increment(turret.id, 'feedings')
          this.feedings.push({ x: enemy.x, z: enemy.z, clam: turret.id, empowered })
        }
      }
    }
  }

  private trace(
    kind: Species,
    from: Turret | Enemy,
    to: Enemy,
    effect: Pick<Shot, 'charged' | 'spark' | 'remote' | 'radius'> & { blast?: number } = {},
  ) {
    const shot: BattleShot = {
      kind,
      blast: 0,
      ...effect,
      fromId: from.id,
      toId: to.id,
      id: this.nextId++,
      duration: this.attacks[kind].duration,
      age: 0,
      fromTower: 'level' in from,
      from: { x: from.x, z: from.z },
      to: { x: to.x, z: to.z },
    }
    this.observe?.('fire', { kind, from: shot.fromId, target: shot.toId, shot: shot.id, primary: shot.fromTower, charged: shot.charged, remote: shot.remote })
    this.shots.push(shot)
    this.fired.push(shot)
    return shot
  }

  private feedBatteries(source: Turret) {
    if (!this.hasLivingBattery) {
      return
    }

    // One pulse per attack. Normalize by the unbuffed interval so a slow
    // recruit supplies as much power over time as a fast one.
    const base = this.attacks[source.kind].cooldown
    const interval = source.kind === 'clam' ? clamRegrowth : base / this.attackRate(source.kind)
    const gain = interval * (source.kind === 'coral' ? 1 : 1 + recruitChargeBonus / 100) / batterySeconds
    for (const other of this.turrets) {
      if (other.kind !== 'coral' || other.battery === 1 || !this.batteryNeighbor(source, source.kind, other)) {
        continue
      }
      if (this.batteryWait(other) > 0) {
        continue
      }
      const before = other.battery ?? 0
      other.battery = Math.min(1, before + gain)
      if (Math.floor(before * 4) !== Math.floor(other.battery * 4)) {
        this.batteryPulses.set(other, source)
      }
    }
  }

  private fireCoral(turret: Turret, target: Enemy, damage: number) {
    if (this.colony) {
      const streak = turret.primaryId === target.id ? turret.charge ?? 0 : 0
      turret.primaryId = target.id
      turret.charge = (streak + 1) % 3
    }
    // Save a full battery for the next ordinary shot. A discharge cannot
    // charge its neighbors or interrupt the Coral's own three-hit streak.
    const natural = turret.charge === 0 && !!this.colony
    const discharge = this.combatVersion >= 21 && !natural && turret.battery === 1
    if (discharge) {
      turret.battery = 0
      turret.dischargedAt = this.elapsed
      this.report?.increment(turret.id, 'discharges')
      this.observe?.('battery', { from: turret.id, target: target.id })
    } else {
      this.feedBatteries(turret)
    }
    const charged = natural || discharge
    if (charged) {
      this.report?.increment(turret.id, 'charges')
      if (this.hasMutation('overcharge') && (turret.overchargedAt === undefined || this.elapsed - turret.overchargedAt >= 6 - 1e-9)) {
        turret.overchargedAt = this.elapsed
        this.fireAt.set(turret.id, this.elapsed + this.stats('coral', turret.level, 0, turret).cooldown)
        this.trigger('overcharge', target.id, turret.id)
      }
    }
    const relay = this.relay
    const spark = relay?.receiver === turret && relay.seconds > 0
    if (spark) {
      this.trigger('stormRelay', target.id, turret.id)
      this.sparkUntil = 0
    }
    if (charged && relay?.sender === turret) {
      this.sparkUntil = this.elapsed + relayLifetime
    }

    const base = charged ? damage * 1.5 : damage
    const patient = natural && this.hasMutation('patientHunter')
    if (patient) {
      this.trigger('patientHunter', target.id, turret.id)
    }
    let primary = patient ? damage * 2 : base
    if (charged && target.slow > 0 && this.hasMutation('conductiveTide')) {
      this.trigger('conductiveTide', target.id, turret.id)
      primary *= 1.25
    }
    const shot = this.trace('coral', turret, target, { charged, spark })
    this.hit(target, 'coral', primary + (spark ? damage * 0.5 : 0), true, turret.id, shot)

    const shares = this.colony ? [0.25, 0.15, 0.1] : [0.7, 0.7 ** 2]
    if (charged && this.hasMutation('forkedDischarge')) {
      shares.push(0.1)
    }
    const hopSquared = this.jumpReach ** 2
    const visited = [target]
    let previous = target
    for (const share of shares) {
      const next = this.enemies.find((enemy) => enemy.hp > 0 &&
        !visited.includes(enemy) && distanceSquared(previous, enemy) <= hopSquared)
      if (!next) {
        break
      }
      if (visited.length === 4) {
        this.trigger('forkedDischarge', next.id, turret.id)
      }
      if (distanceSquared(previous, next) > arcReach ** 2) {
        this.trigger('longArc', next.id, turret.id)
      }
      this.report?.increment(turret.id, 'effects')
      const jump = this.trace('coral', previous, next, { charged })
      this.hit(next, 'coral', base * share, false, turret.id, jump, visited.length)
      visited.push(next)
      previous = next
    }
    if (target.bud) {
      this.burstBud(target, target.bud)
    }
  }

  // The model can anticipate the same target that combat would pick now.
  // Re-evaluate on release in case a faster plant finished that swimmer.
  openerTarget(turret: Turret) {
    const rangeSquared = this.range(turret.kind, turret.level) ** 2
    let target: Enemy | undefined
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0 || distanceSquared(turret, enemy) > rangeSquared) {
        continue
      }
      if (turret.target === 'first') {
        return enemy
      }
      if (!target || turret.target === 'last' || enemy.hp > target.hp) {
        target = enemy
      }
    }
    return target
  }

  private neighbor(target: Enemy, radius: number, accept?: (other: Enemy) => boolean) {
    let nearest: Enemy | undefined
    let best = radius ** 2
    for (const other of this.enemies) {
      if (other === target || other.hp <= 0 || (accept && !accept(other))) {
        continue
      }
      const d = distanceSquared(target, other)
      if (d < best || (!nearest && d === best)) {
        nearest = other
        best = d
      }
    }
    return nearest
  }

  private fireOpener(turret: Turret) {
    const target = this.openerTarget(turret)
    if (!target) {
      return
    }
    const { id, kind, level } = turret
    const beats = turret.beats ?? 0
    const pin = target.control
    const accelerated = kind === 'drum' && beats < 5 && pin?.kind === 'clam' && !pin.used &&
      this.hasMutation('shellRhythm')
    const nextBeat = accelerated ? 6 : turret.restart ? 3 : Math.min(6, beats + 1)
    const { damage, cooldown } = this.stats(kind, level, nextBeat, turret)
    this.report?.increment(id, 'attacks')
    this.fireAt.set(id, this.elapsed + cooldown)

    if (kind === 'coral') {
      this.fireCoral(turret, target, damage)
      return
    }

    if (kind === 'drum') {
      // The third and sixth hits speed up the next interval. A new target
      // keeps the rhythm until the gap expires, even across a checkpoint.
      if (turret.lastBeat !== undefined && this.elapsed - turret.lastBeat > rhythmGap + 1e-9) {
        this.trigger('echoBeat', target.id, id)
      }
      if (accelerated) {
        pin.used = true
        this.trigger('shellRhythm', target.id, id)
      } else if (turret.restart) {
        this.trigger('downbeat', target.id, id)
      }
      delete turret.restart
      turret.beats = nextBeat
      turret.lastBeat = this.elapsed
      if (beats >= 3) {
        this.credit(id)
      }
      if (beats === 6) {
        this.report?.increment(id, 'fullSpeed')
        if (target.poison && !target.poison.copied && !target.afterbeat && this.hasMutation('afterbeat')) {
          target.afterbeat = true
          target.poison.extended = true
          target.poison.left += 0.5
        }
      }
      let overdrive = false
      if (beats === 6 && this.hasMutation('overdrive')) {
        const previous = turret.streak?.target === target.id ? turret.streak.count : 0
        turret.streak = { target: target.id, count: Math.min(previous + 1, 6) }
        overdrive = turret.streak.count === 6
        if (overdrive) {
          this.trigger('overdrive', target.id, id)
        }
      }
      const shot = this.trace(kind, turret, target, { charged: beats === 6, ...(overdrive && { spark: true }) })
      this.hit(target, kind, damage * (overdrive ? 1.15 : 1), true, id, shot)
      if (this.hasMutation('counterpoint')) {
        turret.taps = ((turret.taps ?? 0) + 1) % 6
        if (!turret.taps) {
          const reach = this.range(kind, level)
          const next = this.neighbor(target, 2 * reach, other => distanceSquared(other, turret) <= reach ** 2)
          if (next) {
            this.trigger('counterpoint', next.id, id)
            const echo = this.trace(kind, target, next)
            this.hit(next, kind, damage * 0.5, false, id, echo)
          }
        }
      }
      return
    }

    // Only distant hits interact with the crown. Increased reach extends
    // the outer band without pushing the inner edge away.
    const far = distanceSquared(turret, target) >= urchinThreshold ** 2
    const critical = far && turret.charge === 2
    if (far) {
      turret.charge = ((turret.charge ?? 0) + 1) % 3
      this.credit(id)
    }
    if (far && turret.charge === 1 && target.mark && this.hasMutation('refraction')) {
      turret.charge = 2
      this.trigger('refraction', target.id, id)
    }
    const rested = turret.quietSince !== undefined && this.elapsed - turret.quietSince >= 2.5 - 1e-9
    if (rested) {
      this.trigger('patientAim', target.id, id)
    }
    delete turret.quietSince
    const prism = critical && this.hasMutation('prismStrike')
    if (critical) {
      this.report?.increment(id, 'criticals')
      if (prism) {
        this.trigger('prismStrike', target.id, id)
      }
    }
    const needle = this.trace(kind, turret, target, { charged: critical })
    const scale = prism ? 2.5 : critical ? 2 : 1
    this.hit(target, kind, damage * (scale + (rested ? 0.25 : 0)), true, id, needle)
    if (critical && target.hp > 0 && this.hasMutation('fracture')) {
      target.fissure = { source: id, amount: damage * 0.25, until: this.elapsed + 2 }
    }
    if (critical && this.hasMutation('splinter')) {
      const shard = this.neighbor(target, 2.5)
      if (shard) {
        this.trigger('splinter', shard.id, id)
        const splinter = this.trace(kind, target, shard)
        this.hit(shard, kind, damage * 0.4, false, id, splinter)
      }
    }
  }

  private fire(turret: Turret) {
    const { kind, level } = turret
    if (isOpener(kind)) {
      this.fireOpener(turret)
      return
    }

    const range = this.range(kind, level)
    const ambush = kind === 'maw' && this.hasMutation('ambush') &&
      this.elapsed - (turret.lastBite ?? 0) >= 3 - 1e-9
    const rangeSquared = (range + (ambush ? 1.6 : 0)) ** 2
    const order = this.tideOrder
    const remote = order && order.towerId === turret.id &&
      this.enemies.some((enemy) => enemy.hp > 0 && distanceSquared(order.point, enemy) <= rangeSquared)
      ? order.point : null

    if (kind === 'clam' && (this.combatVersion === 1 ? turret.food !== 2 : this.cuttingWait(turret) > 1e-9)) {
      return
    }

    let starts = this.anchors.get(turret)
    if (!starts && (kind === 'clam' || kind === 'orchid')) {
      starts = this.downstreamStarts(kind, turret)!
      this.anchors.set(turret, starts)
    }
    const inRange = this.inRange
    inRange.length = 0
    for (const enemy of this.enemies) {
      if (enemy.hp > 0 && distanceSquared(remote ?? turret, enemy) <= rangeSquared && eligible(turret, enemy, starts)) {
        inRange.push(enemy)
      }
    }
    if (!inRange.length) {
      return
    }

    const { damage, cooldown } = this.stats(kind, level)
    // A multi-target pulse or a paired volley is one attack.
    this.feedBatteries(turret)
    this.report?.increment(turret.id, 'attacks')
    this.fireAt.set(turret.id, this.elapsed + cooldown)
    if (kind === 'anemone') {
      this.credit(turret.id, inRange.length)
      if (remote && this.colony) {
        this.tideOrder = null
        this.colony.supports = this.colony.supports.filter((id) => id !== 'borrowedTide')
      }
      for (const enemy of inRange) {
        const pulse = this.trace(kind, turret, enemy, remote ? { remote } : {})
        const duration = (1 + 0.15 * (level - 1)) * (counters[enemy.kind] === kind ? 1 + counterBonus : 1)
        const bonus = enemy.variant === 'large' && this.hasMutation('deepHold') ? 0.5 : 0
        if (bonus) {
          this.trigger('deepHold', enemy.id, turret.id)
        }
        if (enemy.slow > 0) {
          this.report?.increment(turret.id, 'renewals')
        }
        if (duration + bonus >= enemy.slow && this.hasMutation('riptide')) {
          enemy.slowSource = turret.id
        }
        if (!turret.trap && enemy.slow <= 0 && this.hasMutation('tidePool')) {
          turret.trap = { x: enemy.x, z: enemy.z, except: enemy.id, until: this.elapsed + 3, damage: 0 }
        }
        enemy.slow = Math.max(enemy.slow, duration + bonus)
        const breaking = enemy.kind === 'puffer' && enemy.surge > 0 && enemy.surge <= surgeDuration &&
          !enemy.brokenWave && this.hasMutation('breakingWave')
        if (breaking) {
          enemy.brokenWave = true
          this.trigger('breakingWave', enemy.id, turret.id)
        }
        this.hit(enemy, kind, breaking ? 3 * damage : damage, false, turret.id, pulse)
      }
      return
    }

    // The list is sorted by progress. Ties for highest remaining health favor the leader.
    let target = inRange[0]
    if (turret.target === 'last') {
      target = inRange[inRange.length - 1]
    } else if (turret.target === 'strong') {
      target = inRange.reduce((best, enemy) => (enemy.hp > best.hp ? enemy : best))
    }

    if (kind === 'maw') {
      if (ambush && distanceSquared(turret, target) > range ** 2) {
        this.trigger('ambush', target.id, turret.id)
      }
      if (this.hasMutation('ambush')) {
        turret.lastBite = this.elapsed
      }
      const fragment = target.mark && this.hasMutation('brittleShell')
      const caught = this.grip(turret, kind, target, damage)
      if (caught && this.hasMutation('sharedFeast')) {
        target.bite = { id: turret.id, ready: this.elapsed + cooldown / 2 }
      }
      if (fragment) {
        const next = this.neighbor(target, 2.5, e => e.routeIndex === target.routeIndex && e.distance < target.distance)
        if (next) {
          this.trigger('brittleShell', next.id, turret.id)
          this.hit(next, kind, damage * 0.4, false, turret.id)
        }
      }
      if (this.combatVersion >= 2 && target.hp <= 0) {
        this.report?.increment(turret.id, 'quickBites')
        this.fireAt.set(turret.id, this.elapsed + cooldown / 2)
      } else if (target.slow > 0 && this.hasMutation('riptide')) {
        this.fireAt.set(turret.id, this.elapsed + cooldown * 0.75)
        this.trigger('riptide', target.id, target.slowSource)
      }
    } else if (kind === 'orchid') {
      const pull = pullDistance(level)
      const partner = this.combatVersion >= 2 && gatherPair(target, inRange, pull)
      if (partner) {
        const meeting = Math.max(target.distance, partner.distance) - pull
        const first = this.grip(turret, kind, target, damage, target.distance - meeting)
        const second = this.grip(turret, kind, partner, damage, partner.distance - meeting)
        if (first && second) {
          this.report?.increment(turret.id, 'pairs')
          if (this.hasMutation('crossPollination') || this.hasMutation('reefPerfume')) {
            target.meeting = { id: partner.id, source: turret.id }
          }
        }
      } else {
        this.grip(turret, kind, target, damage)
      }
    } else if (kind === 'clam') {
      const charged = !!turret.food && this.hasMutation('pearlFeast')
      const volley = { blast: charged ? 2 * damage : damage, charged }
      turret.food = 0
      this.trace(kind, turret, target, volley).level = level
      if (this.combatVersion >= 2) {
        turret.regrowAt = this.elapsed + clamRegrowth
        const split = this.hasMutation('splitShell')
        if (split || this.hasMutation('amberPearl')) {
          turret.volley = { at: this.elapsed }
        }
        const different = split ? inRange.find(e => e.routeIndex !== target.routeIndex) : undefined
        const other = different ?? (inRange[0] === target ? inRange[1] : inRange[0])
        if (other) {
          this.trace(kind, turret, other, volley).level = level
        } else if (this.hasMutation('sparePearl')) {
          turret.spare = { except: target.id, damage: volley.blast, charged, level, until: this.elapsed + 2 }
        }
      }
    } else if (kind === 'reed' || kind === 'veil' || kind === 'sponge') {
      const radius = this.range(kind, level)
      const blast = kind === 'sponge' ? markBonus(level, this.combatVersion) : damage
      const charged = (kind === 'reed' && this.hasMutation('risingCrest')) ||
        (kind === 'veil' && this.hasMutation('mirrorFan'))
      const shot = this.trace(kind, turret, target, { blast, radius, charged })
      if (kind === 'reed') {
        if (target.control?.kind === 'orchid' && this.hasMutation('wideWake')) {
          shot.wide = true
        }
        shot.contacts = []
        shot.duration += radius / crestSpeed
      }
    } else {
      const radius = target.variant === 'large' ? this.largeBlastRadius : sporeRadius
      if (radius > sporeRadius) {
        this.trigger('giantBloom', target.id, turret.id)
      }
      const shot = this.trace(kind, turret, target, { blast: damage, radius })
      if (this.hasMutation('driftingSeed')) {
        shot.tracked = target.distance
        shot.origin = { ...shot.to }
      }
    }
  }

  private grip(turret: Turret, kind: 'maw' | 'orchid', target: Enemy, damage: number, pull?: number) {
    const giant = kind === 'maw' && target.variant === 'large' && this.hasMutation('giantBite')
    const solo = kind === 'orchid' && pull === undefined && this.hasMutation('soloBloom')
    const strike = this.trace(kind, turret, target, { charged: giant || solo })
    if (giant || solo) {
      this.observe?.('trigger', { ability: giant ? 'giantBite' : 'soloBloom', victim: target.id })
    }
    const scale = giant ? 1.5 : solo ? 2.5 : 1
    this.hit(target, kind, damage * scale, true, turret.id, strike)
    if (kind === 'orchid' && pull === undefined && this.hasMutation('longStem')) {
      const normal = pullDistance(turret.level)
      pull = Math.min(target.distance, normal + 1.5)
      if (pull > normal && target.hp > 0) {
        this.trigger('longStem', target.id, turret.id)
      }
    }
    const caught = hold(target, kind, turret.level, pull)
    this.credit(turret.id, kind === 'maw' || caught ? 1 : 0, giant || solo ? 1 : 0)
    if (kind === 'maw') {
      strike.duration = caught?.left ?? (this.combatVersion >= 2 ? 0.2 : strike.duration)
      if (caught) {
        this.report?.increment(turret.id, 'effects')
      }
    }
    if (caught) {
      this.observe?.('control', { kind, victim: target.id, from: turret.id, poison: !!target.poison })
    }
    return !!caught
  }
}
