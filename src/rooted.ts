import type { CombatVersion, Enemy, Shot, Turret } from './game.ts'
import type { Point } from './layout.ts'
import type { Species } from './species.ts'

export const rootedAttacks = {
  sponge: { reach: 4.8, damage: 0, cooldown: 1.8, duration: 0.2 },
  maw: { reach: 3.6, damage: 38, cooldown: 2.2, duration: 0.65 },
  veil: { reach: 5.6, damage: 4, cooldown: 1.8, duration: 0.2 },
  reed: { reach: 9.2, damage: 16, cooldown: 1.3, duration: 0.15 },
  clam: { reach: 10, damage: 10, cooldown: 2.4, duration: 0.4 },
  orchid: { reach: 4.5, damage: 12, cooldown: 2.6, duration: 0.6 },
}

export const crestSpeed = 18
export const crestLimit = 5
export const crestHalfWidth = (version: CombatVersion) => version === 1 ? 0.8 : 1.15
export const fanHalfAngle = Math.PI * 50 / 180
const fanCosine = Math.cos(fanHalfAngle)
export const clamRegrowth = 4
export const crossingDuration = 0.8
export const crossingSlow = 0.35
export const harvestRadius = (version: CombatVersion) => version === 1 ? 4 : 6
export const pullDistance = (level: number) => 2.8 + 0.8 * (level - 1)
export const markBonus = (level: number, version: CombatVersion) => [0, 8, 14.8, 25.6][level] * (version === 1 ? 1 : 2)
export type Effects = {
  crossingLeft?: number
  bite?: { id: number, ready: number }
  mark?: { passed?: true, bonus: number; left: number; fromId?: number; spentOnce?: boolean }
  afterbeat?: true
  pollinated?: { source: number, until: number }
  meeting?: { id: number, source: number }
  poison?: { stacks?: number, drift?: true, extended?: true, copied?: true, damage: number; left: number; next: number; fromId?: number }
  control?: { used?: true, kind: 'maw' | 'clam' | 'orchid'; left: number; speed: number }
  immune?: number
  lured?: boolean
}

export function markCharges(mark: Effects['mark'], twin: boolean) {
  if (!mark) {
    return 0
  }
  return twin && !mark.spentOnce && !mark.passed ? 2 : 1
}

export function directDamage(enemy: Enemy, damage: number, twin = false) {
  if (!enemy.mark) {
    return damage
  }
  const bonus = enemy.mark.bonus
  if (markCharges(enemy.mark, twin) === 2) {
    enemy.mark.spentOnce = true
  } else {
    delete enemy.mark
  }
  return damage * 1.4 + bonus
}

// Route samples are ordered from gate to seed. Cache the earliest nearest
// sample at planting time, since the two rims may pass the same plant.
export function nearestProgress(point: Point, route: readonly Point[], spacing: number) {
  let best = Infinity
  let index = 0
  for (let i = 0; i < route.length; i++) {
    const d = (point.x - route[i].x) ** 2 + (point.z - route[i].z) ** 2
    if (d < best) {
      best = d
      index = i
    }
  }
  return index * spacing
}

function free(enemy: Enemy) {
  return !enemy.control && !enemy.immune
}

// Both the targeting loop and the placement guide use this boundary. On
// a fork the same point may sit upstream of one rim and below the other.
export function downstreamOffset(kind: Species, version: CombatVersion) {
  if (kind === 'clam') {
    return version === 1 ? 2 : 0
  }
  if (kind === 'orchid') {
    return 1
  }
  return undefined
}

export function eligible(turret: Turret, enemy: Enemy, starts?: number[]) {
  const kind = turret.kind
  if (kind === 'maw') {
    return free(enemy)
  }
  if (kind === 'orchid' || kind === 'clam') {
    return free(enemy) && enemy.distance >= starts![enemy.routeIndex] && (kind !== 'orchid' || !enemy.lured)
  }
  return true
}

export function hold(enemy: Enemy, kind: 'maw' | 'clam' | 'orchid', level: number, pull = pullDistance(level)) {
  if (enemy.hp <= 0 || !free(enemy)) {
    return
  }
  if (kind === 'orchid') {
    enemy.lured = true
    enemy.control = { kind, left: 0.6, speed: pull / 0.6 }
  } else {
    const left = kind === 'clam' ? 1.4 + 0.2 * (level - 1) : 0.65 + 0.1 * (level - 1)
    enemy.control = { kind, left, speed: 0 }
  }
  return enemy.control
}

// Pick another swimmer from this rim. Neither swimmer can be pushed
// forward, or hauled farther than the Orchid's single-target limit.
export function gatherPair(target: Enemy, inRange: Enemy[], reach: number) {
  let partner: Enemy | undefined
  let gap = reach - 0.1
  for (const enemy of inRange) {
    if (enemy === target || enemy.routeIndex !== target.routeIndex) {
      continue
    }
    const separation = Math.abs(enemy.distance - target.distance)
    if (separation <= gap) {
      partner = enemy
      gap = separation
    }
  }
  return partner
}

export function advanceEffects(enemy: Enemy, dt: number, travel: number) {
  if (enemy.crossingLeft && (enemy.crossingLeft -= dt) < 1e-9) {
    delete enemy.crossingLeft
  }
  if (enemy.mark && (enemy.mark.left -= dt) < 1e-9) {
    delete enemy.mark
  }
  if (enemy.immune && (enemy.immune -= dt) < 1e-9) {
    delete enemy.immune
  }
  const control = enemy.control
  if (!control) {
    return enemy.distance + travel
  }

  const moved = Math.min(control.left, dt) * control.speed
  control.left -= dt
  if (control.left < 1e-9) {
    delete enemy.control
    enemy.immune = 1
  }
  return Math.max(0, enemy.distance - moved)
}

type Hit = (enemy: Enemy, kind: Species, damage: number, direct?: boolean, fromId?: number) => void

type DoseTrigger = (id: 'longDrift' | 'deepSaturation' | 'afterbeat', victim: number, source?: number) => void

export function tickPoison(enemy: Enemy, dt: number, hit: Hit, trigger?: DoseTrigger, version: CombatVersion = 1) {
  const dose = enemy.poison
  if (!dose) {
    return
  }
  dose.left -= dt
  dose.next -= dt
  if (dose.next < 1e-9) {
    // Count from expiry so a refresh keeps its original half-second phase.
    const extra = dose.extended && dose.left < 0.5 - 1e-9
    const tail = dose.drift && !extra && dose.left < (dose.extended ? 1.5 : 1) - 1e-9
    if (!dose.copied && dose.fromId !== undefined) {
      if (extra) {
        trigger?.('afterbeat', enemy.id, dose.fromId)
      }
      if (tail) {
        trigger?.('longDrift', enemy.id, dose.fromId)
      }
      if (dose.stacks) {
        trigger?.('deepSaturation', enemy.id, dose.fromId)
      }
    }
    const scale = (tail ? 0.4 : 1) * (version >= 18 ? 1 : 1 + (dose.stacks ?? 0) * 0.15)
    hit(enemy, 'veil', dose.damage * scale, false, dose.fromId)
    dose.next += 0.5
  }
  if (dose.left < 1e-9) {
    delete enemy.poison
  }
}

export function direction({ from, to }: Pick<Shot, 'from' | 'to'>) {
  const dx = to.x - from.x
  const dz = to.z - from.z
  const length = Math.hypot(dx, dz)
  return length ? { x: dx / length, z: dz / length } : { x: 0, z: 1 }
}

export function pulse(shot: Shot, enemies: Enemy[], amount: number, observe?: (event: string, fields: Record<string, unknown>) => void,
  drift = false, saturate = false, version: CombatVersion = 1, fresh?: Enemy[]) {
  const aim = direction(shot)
  let doses = 0
  let rear = 0
  let marks = 0
  let redoses = 0
  for (const enemy of enemies) {
    const dx = enemy.x - shot.from.x
    const dz = enemy.z - shot.from.z
    const distance = Math.hypot(dx, dz)
    if (enemy.hp <= 0 || distance > shot.radius!) {
      continue
    }

    if (shot.kind === 'sponge') {
      if (!enemy.mark || amount >= enemy.mark.bonus) {
        marks++
        observe?.('mark', { victim: enemy.id, shot: shot.id })
        enemy.mark = { bonus: amount, left: 2.4, fromId: shot.fromId }
        if (enemy.arcShield) {
          enemy.arcShield = false
        }
      }
      continue
    }

    // Both fans share one aim, one contact time and one dose per swimmer.
    const along = dx * aim.x + dz * aim.z
    const inside = (shot.charged ? Math.abs(along) : along) >= distance * fanCosine
    if (!inside || (enemy.poison && amount < enemy.poison.damage)) {
      continue
    }
    if (along < 0) {
      rear++
      observe?.('trigger', { ability: 'mirrorFan', victim: enemy.id })
    }
    if (enemy.poison) {
      redoses++
    } else {
      fresh?.push(enemy)
    }
    observe?.('dose', { victim: enemy.id, shot: shot.id })
    const previous = enemy.poison
    const stacks = saturate && previous && !previous.copied && previous.fromId === shot.fromId
      ? Math.min(2, (previous.stacks ?? 0) + 1) : 0
    enemy.poison = {
      damage: amount, left: (drift ? 4 : 3) + (version >= 18 ? stacks * 0.5 : 0), next: previous?.next ?? 0.5, fromId: shot.fromId,
      ...(drift && { drift: true }), ...(stacks && { stacks }),
    }
    if (enemy.arcShield) {
      enemy.arcShield = false
    }
    doses++
  }
  return { doses, rear, marks, redoses }
}

// Sweep the moving front against the swimmer's own movement over this step.
// Tracking IDs prevents a pulled swimmer from taking a second hit.
export function pierce(shot: Shot, enemies: Enemy[], dt: number, damage: number, hit: Hit, version: CombatVersion,
  rising = false, bonus?: (shot: Shot, enemy: Enemy, at: number, side: number) => number) {
  const contacts = shot.contacts!
  if (contacts.length >= crestLimit) {
    return
  }
  const aim = direction(shot)
  const sign = shot.returning ? -1 : 1
  const travel = (shot.age - rootedAttacks.reed.duration) * crestSpeed
  const front = shot.returning ? 2 * shot.radius! - travel : travel
  const width = crestHalfWidth(version) + (shot.wide ? 0.6 : 0)
  const candidates: { enemy: Enemy; at: number; side: number }[] = []
  for (const enemy of enemies) {
    if (enemy.hp <= 0 || contacts.includes(enemy.id)) {
      continue
    }
    const dx = enemy.x - shot.from.x
    const dz = enemy.z - shot.from.z
    const along = dx * aim.x + dz * aim.z
    const before = (enemy.x - (enemy.previousX ?? enemy.x)) * aim.x +
      (enemy.z - (enemy.previousZ ?? enemy.z)) * aim.z
    const offset = (front - along) * sign
    const relative = dt * crestSpeed - before * sign
    if (offset < -1e-9 || offset > relative + 1e-9) {
      continue
    }
    // Matching speeds only reach this point when prey and crest coincide.
    const fraction = relative === 0 ? 0 : Math.max(0, Math.min(1, offset / relative))
    const at = along - before * fraction
    const x = dx + ((enemy.previousX ?? enemy.x) - enemy.x) * fraction
    const z = dz + ((enemy.previousZ ?? enemy.z) - enemy.z) * fraction
    const side = Math.abs(x * aim.z - z * aim.x)
    if (at >= -1e-9 && side <= width) {
      candidates.push({ enemy, at, side })
    }
  }
  candidates.sort((a, b) => (a.at - b.at) * sign)
  for (const { enemy, at, side } of candidates) {
    if (contacts.length === crestLimit || at > shot.radius! + 1e-9) {
      continue
    }
    const scale = rising ? 1 + 0.25 * contacts.length : 1
    const extra = bonus?.(shot, enemy, at, side) ?? 0
    contacts.push(enemy.id)
    hit(enemy, 'reed', damage * (scale + extra) * (shot.returning ? 0.5 : 1), true, shot.fromId)
  }
}
