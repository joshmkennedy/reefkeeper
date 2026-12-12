import { route, terrainError, type Point } from './layout.ts'

export type Kind = 'coral' | 'anemone' | 'spore'
export type EnemyKind = 'dart' | 'crab' | 'jelly'
export type Target = 'first' | 'strong' | 'last'
export type Tower = Point & { id: number; kind: Kind; level: number; target: Target }
export type Enemy = Point & {
  id: number
  kind: EnemyKind
  heading: number
  hp: number
  maxHp: number
  slow: number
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
  dart: { speed: 5.6, hp: 18, harm: 1 },
  crab: { speed: 2.8, hp: 88, harm: 2 },
  jelly: { speed: 3.9, hp: 29, harm: 1 },
}

// Each pack gives the next swimmer's kind, pack size and interval in seconds.
// Gaps between packs leave room to watch the new arrivals and adjust defenses.
type Pack = [EnemyKind, number, number]
const waves: Pack[][] = [
  [
    ['dart', 5, 0.9],
    ['dart', 5, 0.75],
  ],
  [
    ['jelly', 6, 0.48],
    ['dart', 5, 0.85],
    ['jelly', 6, 0.46],
  ],
  [
    ['crab', 2, 1.9],
    ['dart', 6, 0.7],
    ['jelly', 7, 0.48],
    ['crab', 2, 1.65],
  ],
  [
    ['dart', 8, 0.65],
    ['crab', 3, 1.6],
    ['jelly', 9, 0.4],
    ['dart', 7, 0.56],
  ],
  [
    ['crab', 4, 1.4],
    ['jelly', 10, 0.36],
    ['dart', 9, 0.54],
    ['crab', 4, 1.5],
    ['dart', 6, 0.5],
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

// The route is resampled at ten evenly spaced points per world unit.
const segment = 0.1
const routeLength = (route.length - 1) * segment
const step = 1 / 60

export class Game {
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
  private queue: { at: number; kind: EnemyKind }[] = []
  private elapsed = 0
  private remainder = 0
  private nextId = 1

  get preview() {
    const counts = new Map<EnemyKind, number>()
    for (const [kind, count] of waves[this.wave - 1]) {
      counts.set(kind, (counts.get(kind) ?? 0) + count)
    }
    return Array.from(counts, ([kind, count]) => ({ kind, count }))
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

    const blocked = terrainError(point)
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
    this.towers.push({ x: point.x, z: point.z, id: this.nextId++, kind, level: 1, target: 'first' })
    return true
  }

  setTarget(id: number, target: Target) {
    const tower = this.towers.find((t) => t.id === id)
    if (!this.canBuild || !tower || tower.kind === 'anemone' || !['first', 'strong', 'last'].includes(target)) {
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

  start() {
    if (this.phase !== 'build') {
      return false
    }

    this.phase = 'wave'
    this.elapsed = 0
    this.remainder = 0
    this.fireAt.clear()
    let at = 0
    for (const [kind, count, gap] of waves[this.wave - 1]) {
      for (let i = 0; i < count; i++) {
        this.queue.push({ at, kind })
        at += gap
      }
      at += 1.25
    }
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
      const { kind } = this.queue.shift()!
      const hp = Math.round(swimmers[kind].hp * [1.25, 1.9, 3.1, 4.7, 7][this.wave - 1])
      this.enemies.push({
        ...route[0],
        kind,
        hp,
        maxHp: hp,
        id: this.nextId++,
        heading: 0,
        distance: 0,
        slow: 0,
      })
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

    this.enemies = this.enemies.filter((e) => e.distance < routeLength)
    this.enemies.sort((a, b) => b.distance - a.distance)
    this.shots = this.shots.filter((shot) => {
      shot.age += step
      if (shot.age < shot.duration) {
        return true
      }

      // A spore lands where the target was when it fired, even if it has died.
      if (shot.kind === 'spore') {
        for (const enemy of this.enemies) {
          if (enemy.hp > 0 && distance(shot.to, enemy) <= 3.8) {
            this.hit(enemy, shot.blast)
          }
        }
      }
      return false
    })

    for (const tower of this.towers) {
      if (this.elapsed >= (this.fireAt.get(tower.id) ?? 0)) {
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

  private move(enemy: Enemy) {
    const stats = swimmers[enemy.kind]
    enemy.distance += step * stats.speed * (enemy.slow > 0 ? 0.48 : 1)
    enemy.slow = Math.max(0, enemy.slow - step)
    if (enemy.distance >= routeLength) {
      this.health -= stats.harm
      return
    }

    const progress = enemy.distance / segment
    const index = Math.floor(progress)
    const a = route[index]
    const b = route[index + 1]
    enemy.x = a.x + (b.x - a.x) * (progress - index)
    enemy.z = a.z + (b.z - a.z) * (progress - index)
    enemy.heading = Math.atan2(b.x - a.x, b.z - a.z)
  }

  private hit(enemy: Enemy, damage: number) {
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
      this.hit(target, damage)
      while (chain.length < 3) {
        const previous = chain[chain.length - 1]
        const next = this.enemies.find(
          (e) => e.hp > 0 && !chain.includes(e) && distance(previous, e) <= 5.2,
        )
        if (!next) {
          break
        }
        trace(previous, next)
        this.hit(next, damage * 0.7 ** chain.length)
        chain.push(next)
      }
    } else if (kind === 'anemone') {
      for (const enemy of inRange) {
        trace(tower, enemy)
        enemy.slow = Math.max(enemy.slow, 1 + 0.15 * (level - 1))
        this.hit(enemy, damage)
      }
    } else {
      trace(tower, target, damage)
    }
  }
}
