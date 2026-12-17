import assert from 'node:assert/strict'
import { test } from 'node:test'
import { expeditionEncounters } from '../src/encounters.ts'
import { Game, turretRecord, type CombatVersion, type Enemy } from '../src/game.ts'
import { currentReef, route } from '../src/layout.ts'
import type { Colony } from '../src/expeditionTypes.ts'

const step = 1 / 60
const coralCooldown = 34 * step
const safeBend = { x: -4, z: -1 }

function battle(options: Partial<Colony> = {}, encounters = expeditionEncounters.temple, combatVersion?: CombatVersion) {
  const colony: Colony = {
    health: 10, maxHealth: 10, pearls: 100, nextPlantId: 1,
    roster: ['coral', 'anemone', 'spore'],
    mutations: [], supports: [], reserve: [], destroyed: [],
    ...options,
  }
  const game = new Game(currentReef, undefined, { colony, encounters, combatVersion })
  return { game, colony }
}

function hold(enemy: Enemy, index: number) {
  Object.assign(enemy, route[index], { distance: index / 10, speed: 0, hp: 1000, maxHp: 1000 })
}

// Hold the first school together so individual hit shares can be observed.
function school(mutations: string[] = [], combatVersion?: CombatVersion) {
  const { game } = battle({ mutations }, undefined, combatVersion)
  game.start()
  game.update(3.7)
  assert.equal(game.enemies.length, 5)
  for (const enemy of game.enemies) {
    hold(enemy, 30)
  }
  return game
}

function damage(game: Game, dt: number) {
  const targets = [...game.enemies]
  const before = targets.map((enemy) => enemy.hp)
  game.update(dt)
  return targets.map((enemy, i) => Number((before[i] - enemy.hp).toFixed(4)))
}

function resume(game: Game) {
  return new Game(currentReef, undefined, { colony: structuredClone(game.colony!), encounters: game.encounters },
    JSON.parse(JSON.stringify(game.snapshot())))
}

test('the local encounter plan drives the preview, stats, cleanup and wallet before a blessing', () => {
  const { game, colony } = battle({ supports: ['reach', 'power', 'haste', 'borrowedTide'] }, [1, 3])
  assert.equal(game.waveCount, 2)
  assert.equal(game.stats('coral', 1).damage, 8 * 1.15)
  assert.equal(game.stats('coral', 1).cooldown, 0.56 / 1.15)
  assert.equal(game.range('coral', 1), 7.8)
  assert.ok(game.plant(safeBend, 'coral'))
  game.turrets[0].hp = 1
  const rewards: unknown[] = []
  game.observe = (event, fields) => {
    if (event === 'kill') {
      rewards.push([fields.variant, fields.earned])
    }
  }
  game.start()
  game.update(100)
  assert.equal(game.phase, 'reward')
  assert.deepEqual(game.rewards.map(card => card.id), ['harvest', 'power', 'reach'])
  assert.equal(game.start(), false)
  assert.ok(game.choose(game.rewards.findIndex(card => card.id === 'power')))
  assert.equal(game.encounterId, 3)
  assert.equal(game.preview[0].kind, 'crab')
  assert.equal(game.enemyStats('crab', 'standard').hp, Math.round(88 * 3.1))
  assert.deepEqual(rewards, [...Array(8).fill(['standard', 1]), ['large', 2], ['large', 2]])
  assert.equal(colony.pearls, 70 + 8 + 2 * 2 + 30)
  assert.equal(colony.health, game.kills.length)
  assert.equal(game.turrets[0].hp, 100)
  assert.equal(game.turrets[0].disabledUntil, 0)
  assert.equal(game.turrets[0].primaryId, undefined)
  assert.deepEqual(game.rewards, [])
  assert.equal(game.choose(0), false)
  assert.deepEqual(colony.supports, ['borrowedTide'])
  assert.deepEqual(game.stats('coral', 1), { ...new Game().stats('coral', 1), damage: 8 * 1.2 })
  assert.deepEqual(game.snapshot().fireAt, [])
  assert.equal(game.snapshot().remainder, 0)
})

test('the final wave leaves the bounty to the controller and expires unused orders', () => {
  const { game, colony } = battle({ supports: ['borrowedTide'] }, [1])
  assert.ok(game.plant(safeBend, 'coral'))
  game.start()
  game.update(100)
  assert.equal(game.phase, 'won')
  assert.equal(colony.pearls, 70 + 8 + 2) // One large Dart escapes.
  assert.deepEqual(colony.supports, [])
  assert.equal(game.start(), false)
})

test('recruitment gates cash planting, reserve retains its paid basis, and terrain is rechecked on load', () => {
  const restored = { plantId: 1, kind: 'coral', level: 1, paid: 15, target: 'strong' } as const
  const { game, colony } = battle({
    roster: ['coral'], reserve: [restored, { ...restored, plantId: 2 }], nextPlantId: 3,
  })
  assert.equal(game.plant(safeBend, 'spore'), false)
  assert.ok(game.placementError(safeBend, 'spore', 1))
  colony.pearls = 0
  assert.equal(game.deploy(route[0], 1), false)
  assert.equal(game.placementError(safeBend, 'coral', 1), null)
  assert.ok(game.deploy(safeBend, 1))
  assert.equal(game.deploy(route[30], 1), false)
  assert.deepEqual(turretRecord(game.turrets[0]), restored)
  assert.throws(() => new Game(currentReef, () => true, { colony, encounters: game.encounters }, game.snapshot()))
  colony.pearls = 24
  assert.ok(game.upgrade(game.turrets[0].id))
  assert.equal(game.turrets[0].paid, 39)
  assert.equal(game.sellValue(game.turrets[0]), 37)
  game.start()
  assert.equal(game.deploy(route[30], 2), false)
  assert.ok(game.sell(game.turrets[0].id))
  assert.equal(colony.pearls, Math.round(0.7 * 39))
  assert.equal(colony.destroyed.length, 0)
})

test('the first Coral buys time for the second, leaving one paid restoration and no free refund', () => {
  const { game, colony } = battle({ pearls: 60 })
  game.plant(route[25], 'coral')
  game.plant(route[40], 'coral')
  const turrets = game.turrets.map(turretRecord)
  game.start()
  game.update(120)
  assert.deepEqual(game.turrets.map(turretRecord), [turrets[1]])
  assert.deepEqual(colony.destroyed, [turrets[0]])
  assert.equal(colony.pearls, 42)
  assert.equal(colony.health, 10)
  assert.ok(game.choose(0))
  game.start()
  assert.deepEqual(colony.destroyed, [])
})

test('Coral hits four different swimmers at falling shares and charges on hits three and six', () => {
  const game = school()
  for (const enemy of game.enemies) {
    hold(enemy, 70)
  }
  assert.ok(game.plant(route[30], 'coral'))
  for (let i = 1; i <= 6; i++) {
    const hits = damage(game, i === 1 ? step : coralCooldown)
    const charged = i % 3 === 0
    assert.deepEqual(hits.slice(0, 5), charged ? [12, 3, 1.8, 1.2, 0] : [8, 2, 1.2, 0.8, 0])
    assert.equal(game.turrets[0].charge, i % 3)
    assert.equal(game.fired.length, 4)
    assert.ok(game.fired.every((shot) => shot.charged === charged))
  }
})

test('Living Battery counts one attack per chain or pulse, only within 4.8 units in new battles', () => {
  for (const version of [20, 21] as const) {
    for (const kind of ['coral', 'anemone'] as const) {
      const game = school([], version)
      assert.ok(game.plant(route[30], 'coral'))
      assert.ok(game.plant(route[50], kind))
      const [receiver, sender] = game.turrets
      Object.assign(sender, { x: 0, z: 0 })
      Object.assign(receiver, { x: 4.8, z: 0 })
      assert.equal(game.batteryLinks(receiver, 'coral'), version === 21 ? 1 : 0)
      receiver.x = 4.81
      assert.equal(game.batteryLinks(receiver, 'coral'), 0)
      Object.assign(receiver, route[30])
      Object.assign(sender, route[50])
      for (const enemy of game.enemies) {
        hold(enemy, 60)
      }
      game.update(step)
      assert.ok(game.fired.length > 2)
      const expected = kind === 'coral' ? 0.56 / 10 : 1.45 * 1.1 / 10
      assert.equal(receiver.battery, version === 21 ? expected : undefined)
      assert.equal(sender.battery, version === 21 && kind === 'coral' ? 0.56 / 10 : undefined)
    }
  }
})

test('a full battery waits through the natural third strike and discharges without feedback', () => {
  const game = school(['patientHunter'])
  assert.ok(game.plant(route[30], 'coral'))
  assert.ok(game.plant(route[50], 'coral'))
  const [first, second] = game.turrets
  second.disabledUntil = 100
  first.primaryId = game.enemies[0].id
  first.charge = 2
  first.battery = 1
  assert.equal(damage(game, step)[0], 16)
  assert.equal(first.battery, 1)
  const stored = second.battery
  assert.equal(damage(game, coralCooldown)[0], 12)
  assert.equal(first.battery, 0)
  assert.equal(first.charge, 1)
  assert.ok(game.batteryWait(first) > 1.9)
  assert.equal(second.battery, stored)
  second.disabledUntil = 0
  game.update(step)
  assert.equal(first.battery, 0)
  game.update(2.5)
  assert.equal(game.batteryWait(first), 0)
  assert.ok(first.battery > 0)
})

test('stun pauses a streak, retargeting restarts it and departure and death clear it', () => {
  const game = school()
  game.plant(route[30], 'coral')
  game.update(step)
  const turret = game.turrets[0]
  turret.disabledUntil = 5
  game.update(0.7)
  assert.equal(turret.charge, 1)
  turret.disabledUntil = 0
  game.setTarget(turret.id, 'last')
  game.update(step)
  assert.equal(turret.charge, 1)
  const target = game.enemies.at(-1)!
  assert.equal(turret.primaryId, target.id)
  hold(target, 160)
  game.update(step)
  assert.equal(turret.charge, 0)
  assert.equal(turret.primaryId, undefined)
  game.setTarget(turret.id, 'first')
  game.enemies[1].hp = 1
  game.update(coralCooldown)
  assert.equal(turret.primaryId, undefined)
  assert.equal(turret.charge, 0)
})

test('Long Arc reaches an isolated school, Patient Hunter and Conductive Tide affect only the primary', () => {
  for (const longArc of [true, false]) {
    const game = school(['forkedDischarge', 'patientHunter', 'conductiveTide', ...(longArc ? ['longArc'] : [])])
    hold(game.enemies[0], 88)
    game.enemies[0].slow = 5
    game.plant(route[30], 'coral')
    game.update(step + coralCooldown)
    assert.deepEqual(damage(game, coralCooldown), longArc ? [20, 3, 1.8, 1.2, 1.2] : [20, 0, 0, 0, 0])
  }
})

test('crossing a turret cannot power Conductive Tide or Pressure Bloom', () => {
  const game = school(['conductiveTide', 'pressureBloom'])
  assert.ok(game.plant(route[30], 'coral'))
  const [leader] = game.enemies
  game.turrets[0].primaryId = leader.id
  game.turrets[0].charge = 2
  assert.equal(damage(game, step)[0], 12)
  assert.ok(leader.crossingLeft)
  assert.ok(game.plant(route[48], 'spore'))
  assert.equal(damage(game, 0.4)[0], 23)
  assert.ok(leader.crossingLeft)
})

test('Storm Relay stores one spark, persists it and adds only base damage to the receiver primary', () => {
  const game = school(['stormRelay'])
  game.plant(route[30], 'coral')
  game.plant(route[50], 'coral')
  game.update(step + coralCooldown)
  game.turrets[1].disabledUntil = 6
  game.update(coralCooldown)
  assert.ok(Math.abs(game.relay!.seconds - 6) < 1e-9)
  const loaded = resume(game)
  assert.ok(loaded.sell(loaded.relay!.sender.id))
  assert.ok(loaded.plant(route[70], 'coral'))
  assert.equal(loaded.relay?.seconds, 0)
  game.turrets[1].disabledUntil = 0
  assert.deepEqual(damage(game, step), [16, 3, 1.8, 1.2, 0])
  assert.deepEqual(game.fired.map((shot) => !!shot.spark), [true, false, false, false])
  assert.equal(game.relay?.seconds, 0)
})

test('a stored spark expires after six seconds even when both linked turrets are stunned', () => {
  const game = school(['stormRelay'])
  game.plant(route[50], 'coral')
  game.plant(route[70], 'coral')
  game.turrets[1].disabledUntil = 20
  game.update(step + 2 * coralCooldown)
  game.turrets[0].disabledUntil = 20
  game.update(6 - step)
  assert.ok(game.relay!.seconds > 0)
  game.update(step)
  assert.equal(game.relay?.seconds, 0)
})

test('Borrowed Tide diverts one pulse, honors cancellation, and slows large swimmers longer', () => {
  const { game, colony } = battle({ supports: ['borrowedTide'], mutations: ['deepHold'] })
  game.plant(safeBend, 'anemone')
  const turret = game.turrets[0]
  assert.equal(game.armTide(turret.id, safeBend), false)
  assert.ok(game.armTide(turret.id, route[30]))
  assert.ok(game.cancelTide())
  assert.ok(game.armTide(turret.id, route[30]))
  assert.deepEqual(resume(game).tideOrder, game.tideOrder)
  game.start()
  assert.equal(game.armTide(turret.id, route[70]), false)
  turret.disabledUntil = 1
  game.update(0.95)
  assert.equal(game.fired.length, 0)
  game.enemies[0].variant = 'large'
  game.update(0.05)
  assert.equal(game.enemies[0].slow, 1.7)
  assert.equal(game.enemies[1].slow, 1.2)
  assert.deepEqual(game.fired[0].remote, route[30])
  assert.equal(game.tideOrder, null)
  assert.deepEqual(colony.supports, [])
  game.update(2)
  assert.deepEqual(game.fired, [])
})

test('losing the armed Tide preserves the unused order for a replacement next wave', () => {
  const { game, colony } = battle({ supports: ['borrowedTide'] })
  game.plant(route[30], 'anemone')
  game.plant(safeBend, 'coral')
  const tide = game.turrets[0]
  assert.ok(game.armTide(tide.id, route.at(-1)!))
  game.start()
  game.update(100)
  assert.deepEqual(colony.destroyed, [turretRecord(tide)])
  assert.equal(game.tideOrder, null)
  assert.deepEqual(colony.supports, ['borrowedTide'])
  assert.ok(game.choose(0))
  game.plant(route[50], 'anemone')
  assert.ok(game.armTide(game.turrets[1].id, route[30]))
})

test('a Pod rewards keeping prey at the impact point while old battles keep uniform damage', () => {
  for (const version of [1, 2] as const) {
    const game = school([], version)
    const [leader, near, middle, far, outside] = game.enemies
    hold(leader, 74)
    hold(near, 65)
    hold(middle, 50)
    hold(far, 38)
    hold(outside, 24)
    assert.equal(game.stats('spore', 1).cooldown, version === 1 ? 1.4 : 1.6)
    assert.ok(game.plant(route[50], 'spore'))
    game.update(0.4)
    assert.equal(leader.hp, 977)
    assert.equal(near.hp, 977)
    assert.equal(outside.hp, 1000)
    if (version === 1) {
      assert.equal(middle.hp, leader.hp)
      assert.equal(far.hp, leader.hp)
    } else {
      assert.ok(middle.hp > near.hp && far.hp > middle.hp)
      assert.ok(1000 - far.hp >= 23 * 0.4)
    }
  }
})

test('a sold Pod in flight preserves launch radius and makes a bud for a lethal direct hit', () => {
  const game = school(['giantBloom', 'pressureBloom', 'stowaway'])
  const [carrier, nearby, distant] = game.enemies
  hold(carrier, 74)
  hold(nearby, 65)
  carrier.variant = 'large'
  distant.slow = 1
  assert.ok(game.plant(route[50], 'spore'))
  game.update(step)
  assert.equal(game.shots[0].radius, 4.8)
  game.sell(game.turrets[0].id)
  const loaded = resume(game)
  game.update(0.4)
  loaded.update(0.4)
  assert.deepEqual(loaded.snapshot(), game.snapshot())
  const distance = Math.hypot(carrier.x - distant.x, carrier.z - distant.z)
  const edge = 1 - 0.6 * (distance - 1.25) / (4.8 - 1.25)
  assert.ok(Math.abs(distant.hp - (1000 - 23 * 1.25 * edge)) < 1e-9)
  assert.equal(carrier.bud, 11.5)
  assert.equal(nearby.bud, undefined)
  carrier.hp = 1
  game.plant(route[30], 'coral')
  assert.deepEqual(damage(game, step), [8, 13.5, 1.2, 0.8, 0])
  assert.equal(game.kills.length, 1)
  assert.equal(game.fired.filter((shot) => shot.burst).length, 1)
  assert.equal(carrier.bud, undefined)
})

test('save and restore preserve crossings, stun, cooldowns, fractional time and queued arrivals', () => {
  const { game } = battle({ mutations: ['patientHunter'] }, [3])
  game.plant(route[30], 'coral')
  game.start()
  game.update(1.077)
  assert.equal(game.turrets[0].charge, 2)
  assert.ok(game.enemies[0].crossed.has(game.turrets[0].id))
  game.turrets[0].disabledUntil = 2.3
  const loaded = resume(game)
  assert.deepEqual(loaded.snapshot(), game.snapshot())
  for (const dt of [0.01, 0.7, 1, 5, 90]) {
    game.update(dt)
    loaded.update(dt)
    assert.deepEqual(loaded.snapshot(), game.snapshot())
    assert.deepEqual(loaded.colony, game.colony)
  }
})
