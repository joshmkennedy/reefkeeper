// Headless Ember variants. Never replace the browser's shared map or save.
import { Game, segment, sporeRadius, type Species } from '../../../src/game.ts'
import { gardenCollision } from '../../../src/garden.ts'
import { gifts, waveBounty } from '../../../src/rewards.ts'
import { battleMap, type Point, type Reef } from '../../../src/layout.ts'
import { Trial, type TrialOptions } from '../play.ts'

const original = battleMap('ember')
const maps = new Map<string, Reef>([['0:0', original]])
const collisions = new Map<Reef, ReturnType<typeof gardenCollision>>()

function ease(t: number) {
  const u = Math.max(0, Math.min(1, t))
  return u * u * (3 - 2 * u)
}

// Move the two inner bends apart, leaving the entrances and finish alone.
// Resample by distance so a longer segment never accelerates a swimmer.
function widen(points: Point[], offset: number, ends: number) {
  const lengths = [0]
  const shifted: Point[] = []
  for (const [i, { x, z }] of points.entries()) {
    const weight = ease((x + 15) / 9) * ease((8 - x) / 7) * ease((16 - Math.abs(z)) / 10)
    const from = i * segment
    const to = (points.length - 1 - i) * segment
    const entry = ease(from / 5) * ease((14 - from) / 9)
    const exit = ease(to / 5) * ease((16 - to) / 11)
    const p = {
      x: x + ends * exit,
      z: z + weight * offset + ends * (entry + (ends < 0 ? exit : 0)),
    }
    const prev = shifted.at(-1)
    if (prev) {
      lengths.push(lengths.at(-1)! + Math.hypot(prev.x - p.x, prev.z - p.z))
    }
    shifted.push(p)
  }
  const total = lengths.at(-1)!
  const steps = Math.round(total / segment)
  let i = 1
  const samples = Array.from({ length: steps }, (_, j) => {
    const d = j * total / steps
    while (lengths[i] < d) {
      i++
    }
    const t = (d - lengths[i - 1]) / (lengths[i] - lengths[i - 1])
    const a = shifted[i - 1]
    const b = shifted[i]
    return { x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z) }
  })
  return [...samples, points.at(-1)!]
}

export function studyReef(offset: number, ends = 0) {
  const key = offset + ':' + ends
  const cached = maps.get(key)
  if (cached) {
    return cached
  }
  const [inlet, north, south, outlet] = original.lanes
  const rims = [widen(north, -offset, -ends), widen(south, offset, ends)]
  const lanes = [inlet, ...rims, outlet]
  const routes = rims.map(rim => [...inlet, ...rim.slice(1), ...outlet.slice(1)])
  const reefs = original.reefs.filter(rock => !rims.some(rim =>
    rim.some(p => Math.hypot(p.x - rock.x, p.z - rock.z) < rock.radius + 2.2)))
  const map = { ...original, routes, lanes, reefs }
  maps.set(key, map)
  return map
}

export type Treatment = {
  offset: number
  spacing: number
  all?: boolean
  ends?: number
  reach?: Partial<Record<Species, number>>
  rate?: Partial<Record<Species, number>>
  damage?: Partial<Record<Species, number>>
  upgrade?: Partial<Record<Species, number>>
  interval?: number
  openingHealth?: number
  primeClam?: boolean
  feedingRadius?: number
  wakeSeconds?: number
  venomTicks?: number
  reinforcementDelay?: number
  combatRefund?: number
  discharge?: { radius: number; duration: number }
  intercept?: number
  blastRadius?: number
  advance?: number
  earlyBlessing?: 'power' | 'reach' | 'harvest'
  onlyAttacker?: Species
}

// Time darts to cross a particular stretch just behind the median jelly.
// Use unimpeded travel as the forecast. Players can disrupt that formation.
function convoy(game: Game, distance: number) {
  const queue = game['queue']
  for (const [index, route] of game.map.routes.entries()) {
    const lane = queue.filter(s => s.routeIndex === index)
    const at = Math.min(distance, (route.length - 1) * segment - 1)
    const jellies = lane.filter(s => s.kind === 'jelly')
      .map(s => s.at + at / game.enemyStats(s.kind, s.variant).speed)
      .sort((a, b) => a - b)
    if (!jellies.length) {
      continue
    }
    const time = jellies[Math.floor(jellies.length / 2)]
    const darts = lane.filter(s => s.kind === 'dart')
    for (const [i, spawn] of darts.entries()) {
      spawn.at = Math.max(0, time + 0.7 + 0.32 * i - at / game.enemyStats(spawn.kind, spawn.variant).speed)
    }
  }
  queue.sort((a, b) => a.at - b.at)
}

export function studyTrial(setup: TrialOptions, treatment: Treatment) {
  if (setup.reef && setup.reef !== 'ember') {
    throw new Error('Choose a whole expedition or Ember.')
  }
  // The original treatment deltas are relative to pre-tuning Ember.
  const trial = new Trial({ ...setup, combatVersion: setup.combatVersion ?? 1 })
  if (setup.reef) {
    configureEmber(trial, treatment)
  } else {
    // After the evolution, the campaign creates a fresh board. Preserve the
    // real wallet, offers, encounters and health at that exact transition.
    const act = trial.act.bind(trial)
    trial.act = command => {
      const previous = trial.run.game
      act(command)
      if (previous !== trial.run.game && trial.run.game.map.id === 'ember') {
        configureEmber(trial, treatment)
      }
    }
  }
  return trial
}

export function spacingError(game: Game, point: Point, kind: Species, { spacing, all }: Treatment) {
  const near = game.turrets.find(t => (all || t.kind === kind) && Math.hypot(t.x - point.x, t.z - point.z) < spacing)
  return near ? 'Keep ' + spacing + ' units from ' + near.kind + ' at ' + near.x + ',' + near.z : null
}

function configureEmber(trial: Trial, treatment: Treatment) {
  const { offset } = treatment
  const map = studyReef(offset, treatment.ends)
  if (offset || treatment.ends) {
    if (!collisions.has(map)) {
      collisions.set(map, gardenCollision(map))
    }
    trial.run.game = new Game(map, collisions.get(map), {
      seed: trial.run.seed, colony: trial.run.colony, encounters: trial.run.game.encounters, combatVersion: trial.setup.combatVersion,
    })
  }
  const game = trial.run.game
  if (treatment.onlyAttacker) {
    const disabled = game.disabled.bind(game)
    game.disabled = tower => tower.kind !== treatment.onlyAttacker || disabled(tower)
  }
  if (treatment.earlyBlessing) {
    if (trial.run.shop || treatment.advance) {
      throw new Error('Test one early reward at a time after shopping.')
    }
    const gift = gifts[treatment.earlyBlessing]
    const before = { power: game['power'], reach: game['reach'] }
    const choose = game.choose.bind(game)
    // Supply the chosen effect for wave one. At the usual reward boundary,
    // remove the temporary effect and let the game grant that same gift once.
    game['applyBlessing'](gift)
    if (gift === gifts.harvest) {
      game.pearls += 30
    }
    game.choose = index => {
      if (game.phase !== 'reward' || game.wave !== 1) {
        return choose(index)
      }
      if (game.rewards[index] !== gift) {
        return false
      }
      game.blessings.pop()
      game['power'] = before.power
      game['reach'] = before.reach
      if (gift === gifts.harvest) {
        game.pearls -= 30
      }
      return choose(index)
    }
  }
  if (treatment.advance) {
    const amount = treatment.advance
    if (!Number.isInteger(amount) || amount < 0 || amount > waveBounty || trial.run.shop) {
      throw new Error('Advance only part or all of the first wave bounty after shopping.')
    }
    game.pearls += amount
    const clear = game['clearWave'].bind(game)
    game['clearWave'] = () => {
      clear()
      if (game.wave === 1) {
        game.pearls -= amount
      }
    }
  }
  if (treatment.blastRadius) {
    const land = game['landSpore'].bind(game)
    game['landSpore'] = shot => {
      // Preserve the extra unit earned from Giant Bloom.
      const extra = (shot.radius ?? sporeRadius) - sporeRadius
      land({ ...shot, radius: treatment.blastRadius! + extra })
    }
  }
  if (treatment.combatRefund !== undefined) {
    const value = game.sellValue.bind(game)
    game.sellValue = tower => game.phase === 'wave' && tower.paid !== undefined
      ? Math.round(tower.paid * treatment.combatRefund!) : value(tower)
  }
  if (treatment.upgrade) {
    const cost = game.upgradeCost.bind(game)
    game.upgradeCost = tower => Math.round(cost(tower) * (treatment.upgrade?.[tower.kind] ?? 1))
  }
  if (treatment.openingHealth) {
    const stats = game.enemyStats.bind(game)
    game.enemyStats = (kind, variant) => {
      const enemy = stats(kind, variant)
      if (game.wave === 1) {
        enemy.hp = Math.round(enemy.hp * treatment.openingHealth!)
      }
      return enemy
    }
  }
  if (treatment.interval || treatment.primeClam || treatment.reinforcementDelay || treatment.intercept) {
    const start = game.start.bind(game)
    game.start = () => {
      if (!start()) {
        return false
      }
      // Only this instance's newly planned queue changes. Preserve species,
      // route, count, variant and the shared encounter definitions.
      const queue = game['queue']
      const reserve = Math.floor(queue.length * 2 / 3)
      for (const [i, spawn] of queue.entries()) {
        spawn.at *= treatment.interval ?? 1
        if (i >= reserve) {
          spawn.at += treatment.reinforcementDelay ?? 0
        }
      }
      for (const tower of game.turrets) {
        if (treatment.primeClam && tower.kind === 'clam') {
          tower.food = 2
        }
      }
      if (treatment.intercept) {
        convoy(game, treatment.intercept)
      }
      return true
    }
  }
  if (treatment.feedingRadius || treatment.wakeSeconds || treatment.venomTicks || treatment.discharge) {
    const observe = trial.onEvent
    trial.onEvent = (event, fields) => {
      observe?.(event, fields)
      if (event === 'kill' && fields.enemy === 'jelly' && treatment.discharge) {
        const { radius, duration } = treatment.discharge
        for (const tower of game.turrets) {
          if (Math.hypot(tower.x - Number(fields.x), tower.z - Number(fields.z)) <= radius) {
            tower.disabledUntil = Math.max(tower.disabledUntil, game.waveSeconds + duration)
            game.observe?.('trigger', { ability: 'discharge', tower: tower.id })
          }
        }
      }
      if (event === 'kill' && treatment.feedingRadius) {
        for (const tower of game.turrets) {
          const d = Math.hypot(tower.x - Number(fields.x), tower.z - Number(fields.z))
          // The ordinary kill handler still feeds clams within four units.
          if (tower.kind === 'clam' && d > 4 && d <= treatment.feedingRadius) {
            tower.food = Math.min(2, (tower.food ?? 0) + 1)
          }
        }
      }
      if (event !== 'control') {
        return
      }
      const target = game.enemies.find(e => e.id === fields.victim)
      if (!target) {
        return
      }
      // Test a local wake on a successful hold. No effect on the captive.
      if (treatment.wakeSeconds) {
        for (const other of game.enemies) {
          if (other !== target && other.hp > 0 && Math.hypot(other.x - target.x, other.z - target.z) <= 3.8) {
            other.slow = Math.max(other.slow, treatment.wakeSeconds)
          }
        }
      }
      // A hold squeezes an extra dose out of an already poisoned swimmer.
      const dose = target.poison
      if (treatment.venomTicks && dose) {
        for (const other of game.enemies) {
          if (other.hp > 0 && Math.hypot(other.x - target.x, other.z - target.z) <= 3.8) {
            game['hit'](other, 'veil', dose.damage * treatment.venomTicks)
          }
        }
      }
    }
  }
  if (treatment.reach) {
    const range = game.range.bind(game)
    game.range = (kind, level) => range(kind, level) + (treatment.reach?.[kind] ?? 0)
  }
  if (treatment.rate || treatment.damage) {
    const stats = game.stats.bind(game)
    game.stats = (kind, level) => {
      const attack = stats(kind, level)
      attack.cooldown /= treatment.rate?.[kind] ?? 1
      attack.damage *= treatment.damage?.[kind] ?? 1
      return attack
    }
  }
  const check = game.placementError.bind(game)
  game.placementError = (point, kind, id) => check(point, kind, id) ?? spacingError(game, point, kind, treatment)
}
