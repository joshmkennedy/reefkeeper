import { level, terrainError, type Level, type Point } from './layout.ts'

export type Kind = 'coral' | 'anemone' | 'spore'
export type EnemyKind = 'dart' | 'crab' | 'jelly' | 'puffer' | 'eel' | 'manta'
export type Variant = 'standard' | 'large'
export type Target = 'first' | 'strong' | 'last'
export type Tower = Point & {
  id: number
  kind: Kind
  level: number
  target: Target
  hp: number
  maxHp: number
  disabledUntil: number
}
export type Enemy = Point & {
  id: number
  kind: EnemyKind
  variant: Variant
  speed: number
  crossed: Set<number>
  heading: number
  hp: number
  maxHp: number
  slow: number
  surge: number
  boosted: boolean
  routeIndex: number
  distance: number
}
export type Shot = {
  id: number
  kind: Kind
  from: Point
  to: Point
  age: number
  duration: number
}
export type Reward = { name: string; description: string }
type Phase = 'build' | 'wave' | 'reward' | 'won' | 'lost'

export const species = {
  coral: { name: 'Arc Coral', cost: 30, description: 'Chain lightning hits up to three enemies.' },
  anemone: { name: 'Tide Anemone', cost: 20, description: 'Slows all in range by 52%. Low damage.' },
  spore: { name: 'Spore Pod', cost: 35, description: 'Explosive spores hit groups.' },
}

const attacks = {
  coral: { reach: 6.8, damage: 8, cooldown: 0.56, duration: 0.19 },
  anemone: { reach: 5.2, damage: 4, cooldown: 1.45, duration: 0.38 },
  spore: { reach: 8.1, damage: 23, cooldown: 1.4, duration: 0.35 },
}

const swimmers = {
  dart: { harm: 1, impact: 10, standard: { speed: 5.6, hp: 18 }, large: { speed: 4.5, hp: 24 } },
  crab: { harm: 2, impact: 20, standard: { speed: 2.8, hp: 88 }, large: { speed: 2.2, hp: 112 } },
  jelly: { harm: 1, impact: 12, standard: { speed: 3.9, hp: 29 }, large: { speed: 3.1, hp: 38 } },
  puffer: { harm: 1, impact: 14, standard: { speed: 2.6, hp: 32 }, large: { speed: 2.1, hp: 42 } },
  eel: { harm: 1, impact: 10, standard: { speed: 5, hp: 23 }, large: { speed: 4, hp: 31 } },
  manta: { harm: 2, impact: 16, standard: { speed: 3.4, hp: 65 }, large: { speed: 2.7, hp: 87 } },
}

export const mantaReach = 4.5
export const surgeDuration = 1.2
export const counterBonus = 0.2
export const areaModifier = 0.4
export const counters: Record<EnemyKind, Kind> = {
  dart: 'anemone',
  eel: 'anemone',
  puffer: 'coral',
  crab: 'coral',
  jelly: 'spore',
  manta: 'spore',
}

export function speedBoosted(enemy: Enemy) {
  return enemy.boosted || (enemy.surge > 0 && enemy.surge <= surgeDuration)
}

// Resolve each impact separately. A speed burst replaces area resistance,
// and an already vulnerable target only takes the bonus once.
function damageFactor(enemy: Enemy, kind: Kind) {
  if (kind !== 'coral' && speedBoosted(enemy)) {
    return 1 + areaModifier
  }
  if (kind !== 'anemone' && counters[enemy.kind] === kind) {
    return 1 + counterBonus
  }
  if (enemy.kind === 'puffer' && kind !== 'coral') {
    return 1 - areaModifier
  }
  return 1
}

const inflateTime = 0.55
const stunTime = 1.6

// Large swimmers bring up the rear and count toward the pack size.
// Gaps between packs leave room to watch the new arrivals and adjust defenses.
type Pack = [kind: EnemyKind, count: number, gap: number, large?: number]
type Spawn = { at: number; kind: EnemyKind; variant: Variant; routeIndex: number }
const waves: Pack[][] = [
  [
    ['dart', 5, 0.9],
    ['dart', 5, 0.75, 2],
  ],
  [
    ['jelly', 6, 0.48],
    ['puffer', 5, 0.85, 1],
    ['jelly', 6, 0.46, 2],
  ],
  [
    ['crab', 2, 1.9],
    ['eel', 6, 0.7, 2],
    ['jelly', 7, 0.48],
    ['crab', 2, 1.65, 1],
  ],
  [
    ['dart', 8, 0.65, 2],
    ['manta', 3, 1.1, 1],
    ['jelly', 9, 0.4, 3],
    ['eel', 7, 0.56, 2],
  ],
  [
    ['crab', 4, 1.4, 1],
    ['manta', 2, 1.05, 1],
    ['jelly', 8, 0.36, 2],
    ['puffer', 6, 0.65, 2],
    ['eel', 7, 0.6, 2],
    ['dart', 6, 0.5, 2],
  ],
]

const gifts = {
  power: { name: 'Deep Current', description: 'All attacks deal 20% more damage.' },
  reach: { name: 'Long Fronds', description: 'Every organism gains 1.3 range.' },
  harvest: { name: 'Pearl Cache', description: 'Gain 30 pearls immediately.' },
  haste: { name: 'Spring Tide', description: 'All organisms attack 20% faster.' },
  restore: { name: 'New Bloom', description: 'Restore up to 4 seed health and gain 20 pearls.' },
}
const offers = [
  [gifts.power, gifts.reach, gifts.harvest],
  [gifts.haste, gifts.power, gifts.restore],
  [gifts.reach, gifts.harvest, gifts.haste],
  [gifts.power, gifts.haste, gifts.restore],
]

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.z - b.z)
}

// Each route is resampled at ten evenly spaced points per world unit.
const segment = 0.1
const step = 1 / 60
export const contactRadius = 0.9

// Match the placement warning to the same footprint used during combat.
function touchesTower(tower: Point, start: Point, end: Point) {
  const dx = end.x - start.x
  const dz = end.z - start.z
  const x = tower.x - start.x
  const z = tower.z - start.z
  const lengthSquared = dx * dx + dz * dz
  const t = lengthSquared ? Math.max(0, Math.min(1, (x * dx + z * dz) / lengthSquared)) : 0
  return (x - t * dx) ** 2 + (z - t * dz) ** 2 <= contactRadius ** 2
}

export function onRoute(point: Point, map: Level = level) {
  return map.lanes.some((lane) => lane.some((p, i) => i > 0 && touchesTower(point, lane[i - 1], p)))
}

export class Game {
  readonly map: Level
  private readonly routeLengths: number[]
  phase: Phase = 'build'
  wave = 1
  maxHealth = 10
  health = this.maxHealth
  pearls = 60
  towers: Tower[] = []
  enemies: Enemy[] = []
  rewards: Reward[] = []
  shots: (Shot & { blast: number })[] = []

  private power = 1
  private reach = 0
  private haste = 1
  private fireAt = new Map<number, number>()
  private queue: Spawn[] = []
  private elapsed = 0
  private remainder = 0
  private nextId = 1

  constructor(map: Level = level) {
    this.map = map
    this.routeLengths = map.routes.map((route) => (route.length - 1) * segment)
  }

  get preview() {
    const counts = new Map<EnemyKind, { kind: EnemyKind; count: number; large: number }>()
    for (const [kind, count, , large = 0] of waves[this.wave - 1]) {
      const pack = counts.get(kind) ?? { kind, count: 0, large: 0 }
      pack.count += count
      pack.large += large
      counts.set(kind, pack)
    }
    return [...counts.values()]
  }

  // Share the exact route assignment between the wave guide and combat.
  get routeCounts() {
    const counts = this.map.routes.map(() => 0)
    for (const spawn of this.planWave()) {
      counts[spawn.routeIndex]++
    }
    return counts
  }

  enemyStats(kind: EnemyKind, variant: Variant) {
    const { hp, speed } = swimmers[kind][variant]
    return {
      hp: Math.round(hp * [1.25, 1.9, 3.1, 4.7, 7][this.wave - 1]),
      speed,
      impact: swimmers[kind].impact,
    }
  }

  disabled(tower: Tower) {
    return this.phase === 'wave' && tower.disabledUntil > this.elapsed
  }

  get remaining() {
    if (this.phase === 'build') {
      return this.preview.reduce((sum, pack) => sum + pack.count, 0)
    }
    return this.queue.length + this.enemies.length
  }

  private get canBuild() {
    return this.phase === 'build' || this.phase === 'wave'
  }

  range(kind: Kind, level: number) {
    return attacks[kind].reach + this.reach + (level - 1) * 0.65
  }

  stats(kind: Kind, level: number) {
    return {
      damage: attacks[kind].damage * [0, 1, 1.85, 3.2][level] * this.power,
      range: this.range(kind, level),
      cooldown: attacks[kind].cooldown / this.haste,
    }
  }

  upgradeCost(tower: Tower) {
    return Math.round(species[tower.kind].cost * (tower.level === 1 ? 0.8 : 1.2))
  }

  sellValue(tower: Tower) {
    const investment = species[tower.kind].cost * [0, 1, 1.8, 3][tower.level]
    return Math.round(investment * (this.phase === 'build' ? 1 : 0.7))
  }

  placementError(point: Point, kind: Kind): string | null {
    if (!this.canBuild) {
      return 'Plant during preparation or combat.'
    }

    if (!Number.isFinite(point?.x) || !Number.isFinite(point?.z)) {
      return 'Choose a spot on the reef.'
    }

    const blocked = terrainError(point, this.map)
    if (blocked) {
      return blocked
    }

    if (this.towers.some((tower) => distance(tower, point) < 1.35)) {
      return 'Too close to another organism.'
    }

    if (!Object.hasOwn(species, kind)) {
      return 'Choose an organism.'
    }

    const shortage = species[kind].cost - this.pearls
    if (shortage > 0) {
      return 'Need ' + shortage + (shortage === 1 ? ' more pearl.' : ' more pearls.')
    }

    return null
  }

  plant(point: Point, kind: Kind) {
    if (this.placementError(point, kind)) {
      return false
    }

    this.pearls -= species[kind].cost
    this.towers.push({
      x: point.x,
      z: point.z,
      id: this.nextId++,
      kind,
      level: 1,
      target: 'first',
      hp: 100,
      maxHp: 100,
      disabledUntil: 0,
    })
    return true
  }

  setTarget(id: number, target: Target) {
    const tower = this.towers.find((t) => t.id === id)
    if (
      !this.canBuild ||
      !tower ||
      tower.kind === 'anemone' ||
      !['first', 'strong', 'last'].includes(target)
    ) {
      return false
    }

    tower.target = target
    return true
  }

  upgrade(id: number) {
    const tower = this.towers.find((t) => t.id === id)
    if (!this.canBuild || !tower || tower.level >= 3 || this.pearls < this.upgradeCost(tower)) {
      return false
    }

    this.pearls -= this.upgradeCost(tower)
    tower.level++
    tower.maxHp += 35
    tower.hp += 35
    return true
  }

  sell(id: number) {
    const tower = this.towers.find((t) => t.id === id)
    if (!this.canBuild || !tower) {
      return false
    }

    this.pearls += this.sellValue(tower)
    this.fireAt.delete(id)
    this.towers.splice(this.towers.indexOf(tower), 1)
    return true
  }

  private planWave() {
    const spawns: Spawn[] = []
    let at = 0
    for (const [kind, count, gap, large = 0] of waves[this.wave - 1]) {
      for (let i = 0; i < count; i++) {
        const routeIndex = spawns.length % this.map.routes.length
        spawns.push({ at, kind, routeIndex, variant: i >= count - large ? 'large' : 'standard' })
        at += gap
      }
      at += 1.25
    }
    return spawns
  }

  start() {
    if (this.phase !== 'build') {
      return false
    }

    this.phase = 'wave'
    this.elapsed = 0
    this.remainder = 0
    this.fireAt.clear()
    this.queue = this.planWave()
    return true
  }

  choose(index: number) {
    const reward = this.rewards[index]
    if (this.phase !== 'reward' || !reward) {
      return false
    }

    switch (reward) {
      case gifts.power:
        this.power *= 1.2
        break
      case gifts.haste:
        this.haste *= 1.2
        break
      case gifts.reach:
        this.reach += 1.3
        break
      case gifts.harvest:
        this.pearls += 30
        break
      case gifts.restore:
        this.health = Math.min(this.health + 4, this.maxHealth)
        this.pearls += 20
        break
    }

    this.rewards = []
    for (const tower of this.towers) {
      tower.hp = tower.maxHp
      tower.disabledUntil = 0
    }
    this.phase = 'build'
    this.wave++
    return true
  }

  update(dtSeconds: number) {
    if (this.phase !== 'wave' || !Number.isFinite(dtSeconds) || dtSeconds <= 0) {
      return
    }

    // Fixed steps keep enemy order and cooldowns stable across frame rates.
    this.remainder += dtSeconds
    while (this.remainder + 1e-9 >= step && this.phase === 'wave') {
      this.tick()
      this.remainder -= step
    }
  }

  private tick() {
    this.elapsed += step
    while (this.queue.length && this.queue[0].at <= this.elapsed) {
      const { kind, variant, routeIndex } = this.queue.shift()!
      const { hp, speed } = this.enemyStats(kind, variant)
      this.enemies.push({
        ...this.map.routes[routeIndex][0],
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

    // Take a single snapshot of the current so movement order cannot change the boost.
    const mantas = this.enemies.filter((enemy) => enemy.kind === 'manta')
    for (const enemy of this.enemies) {
      enemy.boosted = enemy.kind !== 'manta' && mantas.some((manta) => distance(manta, enemy) <= mantaReach)
    }
    for (const enemy of this.enemies) {
      this.move(enemy)
      if (this.health <= 0) {
        this.health = 0
        this.phase = 'lost'
        this.shots = []
        return
      }
    }

    this.enemies = this.enemies.filter((e) => this.distanceToSeed(e) > 0)
    // A swimmer on a shorter fork can be closer to the seed despite spawning later.
    this.enemies.sort((a, b) => this.distanceToSeed(a) - this.distanceToSeed(b))
    this.shots = this.shots.filter((shot) => {
      shot.age += step
      if (shot.age < shot.duration) {
        return true
      }

      // A spore lands where the target was when it fired, even if it has died.
      if (shot.kind === 'spore') {
        for (const enemy of this.enemies) {
          if (enemy.hp > 0 && distance(shot.to, enemy) <= 3.8) {
            this.hit(enemy, shot.kind, shot.blast)
          }
        }
      }
      return false
    })

    for (const tower of this.towers) {
      if (!this.disabled(tower) && this.elapsed >= (this.fireAt.get(tower.id) ?? 0)) {
        this.fire(tower)
      }
    }

    this.enemies = this.enemies.filter((e) => e.hp > 0)
    if (this.remaining === 0) {
      this.shots = []
      if (this.wave === waves.length) {
        this.phase = 'won'
      } else {
        this.phase = 'reward'
        this.pearls += 20
        this.rewards = [...offers[this.wave - 1]]
      }
    }
  }

  private distanceToSeed(enemy: Enemy) {
    return this.routeLengths[enemy.routeIndex] - enemy.distance
  }

  private move(enemy: Enemy) {
    const stats = swimmers[enemy.kind]
    let speed = enemy.speed
    if (enemy.surge > 0) {
      speed *= enemy.surge > surgeDuration ? 0.45 : 1.8
      enemy.surge = Math.max(0, enemy.surge - step)
    }
    if (enemy.boosted) {
      speed *= 1.3
    }
    enemy.distance += step * speed * (enemy.slow > 0 ? 0.48 : 1)
    enemy.slow = Math.max(0, enemy.slow - step)
    if (this.distanceToSeed(enemy) <= 0) {
      this.health -= stats.harm
      return
    }

    const route = this.map.routes[enemy.routeIndex]
    const progress = enemy.distance / segment
    const index = Math.floor(progress)
    const a = route[index]
    const b = route[index + 1]
    const previous = { x: enemy.x, z: enemy.z }
    enemy.x = a.x + (b.x - a.x) * (progress - index)
    enemy.z = a.z + (b.z - a.z) * (progress - index)
    enemy.heading = Math.atan2(b.x - a.x, b.z - a.z)

    // Swimming over a plant is one impact, even when a slow keeps the enemy above it.
    for (let i = this.towers.length - 1; i >= 0; i--) {
      const tower = this.towers[i]
      if (!enemy.crossed.has(tower.id) && touchesTower(tower, previous, enemy)) {
        enemy.crossed.add(tower.id)
        tower.hp = Math.max(0, tower.hp - stats.impact)
        if (enemy.kind === 'eel') {
          tower.disabledUntil = this.elapsed + stunTime
        }
        if (tower.hp === 0) {
          this.fireAt.delete(tower.id)
          this.towers.splice(i, 1)
        }
      }
    }
  }

  private hit(enemy: Enemy, kind: Kind, baseDamage: number) {
    const damage = baseDamage * damageFactor(enemy, kind)
    if (enemy.kind === 'puffer' && enemy.hp === enemy.maxHp && damage < enemy.hp) {
      enemy.surge = inflateTime + surgeDuration
    }
    enemy.hp -= damage
    if (enemy.hp <= 0) {
      this.pearls++
    }
  }

  private fire(tower: Tower) {
    const { kind, level } = tower
    const { range, damage, cooldown } = this.stats(kind, level)
    const inRange = this.enemies.filter((e) => e.hp > 0 && distance(tower, e) <= range)
    if (!inRange.length) {
      return
    }

    // The list is sorted by progress. Ties for highest remaining health favor the leader.
    let target = inRange[0]
    if (tower.target === 'last') {
      target = inRange[inRange.length - 1]
    } else if (tower.target === 'strong') {
      target = inRange.reduce((best, enemy) => (enemy.hp > best.hp ? enemy : best))
    }

    this.fireAt.set(tower.id, this.elapsed + cooldown)

    const trace = (from: Point, to: Point, blast = 0) => {
      this.shots.push({
        kind,
        blast,
        id: this.nextId++,
        duration: attacks[kind].duration,
        age: 0,
        from: { x: from.x, z: from.z },
        to: { x: to.x, z: to.z },
      })
    }

    if (kind === 'coral') {
      const chain = [target]
      trace(tower, target)
      this.hit(target, kind, damage)
      while (chain.length < 3) {
        const previous = chain[chain.length - 1]
        const next = this.enemies.find(
          (e) => e.hp > 0 && !chain.includes(e) && distance(previous, e) <= 5.2,
        )
        if (!next) {
          break
        }
        trace(previous, next)
        this.hit(next, kind, damage * 0.7 ** chain.length)
        chain.push(next)
      }
    } else if (kind === 'anemone') {
      for (const enemy of inRange) {
        trace(tower, enemy)
        const duration = (1 + 0.15 * (level - 1)) * (counters[enemy.kind] === kind ? 1 + counterBonus : 1)
        enemy.slow = Math.max(enemy.slow, duration)
        this.hit(enemy, kind, damage)
      }
    } else {
      trace(tower, target, damage)
    }
  }
}
