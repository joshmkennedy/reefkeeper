import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { expeditionEncounters, reefEncounters } from '../src/encounters.ts'
import { Expedition } from '../src/expedition.ts'
import { chartVersionFor, combatVersions, expeditionRoute, routeFor, type CombatVersion, type ReefId } from '../src/expeditionTypes.ts'
import { battleMap, chartImage } from '../src/layout.ts'
import { advanceLineage, emptyLineage } from '../src/lineage.ts'
import { openShop } from '../src/offers.ts'
import { blessingChoices, reefReward, shellReward } from '../src/rewards.ts'
import { openSave, StaleSaveError } from '../src/save.ts'
import { waveSnapshot } from '../tools/agent/experiments.ts'
import { Trial } from '../tools/agent/play.ts'

function install(t: TestContext, key: string, value: unknown) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, key)
  Object.defineProperty(globalThis, key, { configurable: true, value })
  t.after(() => {
    if (descriptor) {
      Object.defineProperty(globalThis, key, descriptor)
    } else {
      Reflect.deleteProperty(globalThis, key)
    }
  })
}

function temporary(t: TestContext) {
  const values = new Map<string, string>()
  install(t, 'sessionStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, text: string) => values.set(key, text),
  })
  return openSave(true)
}

test('a live checkpoint owns its battle, progress and result before queued I/O', async t => {
  const saves = await temporary(t)
  const run = new Expedition({ seed: 106 })
  const progress = advanceLineage(emptyLineage(), run.colony)
  assert.ok(run.game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(run.start())
  run.update(2)
  const snapshot = run.snapshot()
  const earlier = saves.check()
  const writing = saves.checkpoint(run, progress)
  run.update(1)
  progress.entries.coral = 'flourished'
  await Promise.all([earlier, writing])
  assert.deepEqual(saves.current.active, snapshot)
  assert.equal(saves.current.profile.lineage.entries.coral, 'integrated')

  const stale = await openSave()
  run.colony.health = 1
  assert.ok(run.sell(run.game.turrets[0].id))
  run.update(180)
  assert.equal(run.result?.reason, 'seed')
  const final = saves.checkpoint(run, saves.current.profile.lineage)
  run.result!.roster.push('maw')
  await final
  assert.equal(saves.current.lastResult?.lastDamage?.escapes.length, 1)
  assert.deepEqual(saves.current.lastResult?.roster, ['coral'])
  assert.equal(saves.current.active, null)
  await assert.rejects(stale.checkpoint(run, stale.current.profile.lineage), StaleSaveError)
})

// Begin a reef after banking every grant, independent of a particular win.
function arrival(reef: ReefId, version: CombatVersion = 3) {
  const active = new Expedition({ seed: 331, combatVersion: version }).snapshot()!
  active.index = expeditionRoute.indexOf(reef)
  active.chartVersion = chartVersionFor(version, reef, active.seed)
  if (version === 1 && reef !== 'mirror' && reef !== 'crown') {
    delete active.chartVersion
    active.game.encounters = expeditionEncounters[reef]
  } else {
    active.colony.shells = expeditionRoute.slice(0, active.index).reduce((sum, id) => sum + shellReward(id, version), 0)
    active.game.encounters = reefEncounters(reef, active.seed, version)
  }
  if (version === 2 && reef === 'ember') {
    active.game.phase = 'reward'
  }
  return new Expedition({ saved: active })
}

test('Kelp adds its versioned bounty once and carries the complete wallet into Ember', async t => {
  const saves = await temporary(t)
  for (const [version, bounty] of [[21, 110], [22, 130]] as const) {
    const end = arrival('kelp', version).snapshot()!
    end.colony.pearls = 7
    end.game.wave = 10
    end.game.blessings = Array.from({ length: 5 }, (_, i) => blessingChoices(end.seed, 'kelp', version, i)[0].id)
    end.game.phase = 'wave'
    end.game.elapsed = 60
    const run = new Expedition({ saved: end })
    assert.ok(run.update(1 / 30))
    assert.equal(run.evolution?.bounty, bounty)
    assert.equal(run.colony.shells, end.colony.shells! + 1)
    assert.equal(run.colony.pearls, 7 + bounty)

    await saves.write(run.snapshot()!)
    const restored = new Expedition({ saved: saves.current.active })
    assert.equal(restored.update(1), false)
    const choice = restored.evolution!.offers.find(offer => offer.type !== 'pearls')!
    assert.ok(restored.choose(choice.id))
    assert.equal(restored.game.map.id, 'ember')
    assert.equal(restored.game.pearls, 7 + bounty)
  }
})

test('seed damage carries across reefs unless a Catalyst or an older save grants recovery', async t => {
  const saves = await temporary(t)
  for (const [version, bloom, health, expected] of [
    [18, false, 5, 7], [19, false, 5, 5], [19, true, 5, 8], [19, true, 9, 10],
  ] as const) {
    const catalysts = bloom ? ['regenerativeBloom'] as const : []
    const end = new Expedition({ seed: 106, combatVersion: version, catalysts }).snapshot()!
    end.colony.health = health
    end.game.wave = 10
    end.game.blessings = Array.from({ length: 5 }, (_, i) => blessingChoices(end.seed, 'temple', version, i)[0].id)
    end.game.phase = 'wave'
    end.game.elapsed = 60
    const run = new Expedition({ saved: end, catalysts })
    assert.ok(run.update(1 / 30))
    assert.equal(run.evolution?.healed, expected - health)
    assert.equal(run.colony.health, expected)

    const saved = run.snapshot()!
    if (!bloom) {
      await saves.write(saved)
      if (version === 19) {
        const invalid = structuredClone(saved)
        invalid.growth!.healed = 1
        await assert.rejects(saves.write(invalid), /incomplete data/)
      }
    }
    const restored = new Expedition({ saved, catalysts })
    assert.ok(restored.choose(restored.evolution!.offers[0].id))
    assert.equal(restored.colony.health, expected)
    assert.equal(restored.repair(), expected < 10)
    assert.equal(restored.colony.health, Math.min(10, expected + 2))
  }
})

test('Crown preserves the original east swim and map for expeditions begun before version 16', async t => {
  const saves = await temporary(t)
  const original = battleMap('crown', 3)
  const current = battleMap('crown')
  assert.deepEqual(current.routes.slice(0, 2), original.routes.slice(0, 2))
  assert.deepEqual(current.entries, original.entries)
  assert.deepEqual(current.seed, original.seed)
  assert.notDeepEqual(current.routes[2], original.routes[2])
  assert.equal(chartImage(original), '/charts/crown.webp')
  assert.equal(chartImage(current), '/charts/crown-east.webp')

  for (const version of [15, 16] as const) {
    const run = arrival('crown', version)
    const map = version === 15 ? original : current
    assert.equal(run.game.map, map)
    assert.ok(run.game.plant(map.routes[2][40], 'coral'))
    assert.ok(run.start())
    run.update(1)
    const state = run.snapshot()!
    await saves.write(state)
    const restored = new Expedition({ saved: (await openSave()).current.active })
    assert.equal(restored.game.map, map)
    assert.deepEqual(restored.game.snapshot(), run.game.snapshot())
    await assert.rejects(saves.write({ ...state, chartVersion: version === 15 ? 4 : 3 }))
  }
})

test('current and legacy checkpoint bounds match every playable reef route', async t => {
  const saves = await temporary(t)
  for (const combatVersion of combatVersions) {
    for (const reef of routeFor(combatVersion)) {
      const run = arrival(reef, combatVersion)
      const { routes } = run.game.map
      if (combatVersion === 2 && reef === 'ember') {
        assert.ok(run.chooseBlessing(0))
      }
      assert.ok(run.game.plant(routes[0][40], 'coral'))
      assert.ok(run.start())
      const active = run.snapshot()!
      const { queue } = active.game
      assert.ok(queue.some(spawn => spawn.routeIndex === routes.length - 1))
      await saves.write(active)
      const loaded = new Expedition({ saved: (await openSave()).current.active })
      assert.equal(loaded.game.map.routes.length, routes.length)
      assert.deepEqual(loaded.game.snapshot(), active.game)

      queue[0].routeIndex = routes.length
      await assert.rejects(saves.write(active), /incomplete data/)
      assert.deepEqual(saves.current.active?.game.queue, run.game.snapshot().queue)
    }
  }
})

test('all five reefs restore mid-wave with their gates and first blessing still pending', async t => {
  const saves = await temporary(t)
  for (const reef of expeditionRoute) {
    const run = arrival(reef)
    assert.equal(run.game.phase, 'build')
    assert.equal(run.game.waveCount, 5)
    assert.equal(run.chooseBlessing(0), false)
    assert.ok(run.game.plant(run.game.map.routes[0][40], 'coral'))
    assert.ok(run.start())
    assert.equal(run.update(1.23), false)
    const active = run.snapshot()!
    assert.equal(active.chartVersion, 3)
    assert.ok(active.game.enemies.length)
    assert.ok(active.game.queue.length)
    await saves.write(active)

    const resumed = new Expedition({ saved: (await openSave()).current.active })
    assert.deepEqual(resumed.snapshot(), active)
    resumed.update(6)
    run.update(6)
    assert.deepEqual(resumed.snapshot(), run.snapshot())
  }
})

test('Crown Stormcoils follow the shield rules of the saved expedition', async t => {
  const saves = await temporary(t)
  for (const version of [7, 8, 9] as const) {
    for (const wave of [1, 5, 6]) {
      const saved = arrival('crown', version).snapshot()!
      saved.game.wave = wave
      saved.game.blessings = Array.from({ length: Math.floor(wave / 2) }, (_, i) =>
        blessingChoices(saved.seed, 'crown', version, i)[0].id)
      const run = new Expedition({ saved })
      assert.ok(run.game.plant(run.game.map.routes[0][40], 'coral'))
      assert.ok(run.start())
      run.update(wave === 1 ? 19 : 17)
      const active = run.snapshot()!
      const eels = active.game.enemies.filter(e => e.kind === 'eel')
      assert.ok(eels.length >= 2)
      const shielded = version === 9 || (version === 8 && wave === 6)
      assert.ok(eels.every(e => e.arcShield === (shielded ? true : undefined)))
      if (shielded) {
        eels[0].arcShield = false
      }
      await saves.write(active)
      const resumed = new Expedition({ saved: (await openSave()).current.active })
      assert.deepEqual(resumed.snapshot(), active)
      eels[0].arcShield = shielded ? undefined : true
      await assert.rejects(saves.write(active), /incomplete data/)
    }
  }
})

test('the larger bounty and reduced Stormcoil health start in version 14 and leave Bone Eels alone', () => {
  const old = arrival('mirror', 13).game
  const current = arrival('mirror', 14).game
  old.wave = current.wave = 10
  assert.equal(reefReward('mirror', 13, 'shells'), 155)
  assert.equal(reefReward('mirror', 14, 'shells'), 185)
  assert.deepEqual(current.enemyStats('eel', 'standard'), old.enemyStats('eel', 'standard'))
  assert.ok(Math.abs(current.enemyStats('eel', 'large').hp - old.enemyStats('eel', 'large').hp * 0.8) <= 1)
})

test('Mirror finale preserves Bone Eels and both Stormcoil shield states on the same route', async t => {
  const saves = await temporary(t)
  for (const version of [8, 9, 13, 14] as const) {
    const saved = arrival('mirror', version).snapshot()!
    saved.game.wave = 10
    saved.game.blessings = Array.from({ length: 5 }, (_, i) => blessingChoices(saved.seed, 'mirror', version, i)[0].id)
    const run = new Expedition({ saved })
    assert.ok(run.game.plant(run.game.map.routes[0][40], 'coral'))
    assert.ok(run.start())
    run.update(20.5)
    const active = run.snapshot()!
    const eels = active.game.enemies.filter(e => e.kind === 'eel')
    assert.equal(eels.length, 10)
    assert.equal(eels.filter(e => e.arcShield).length, version >= 9 ? 4 : 0)
    assert.ok(eels.every(e => e.arcShield === (version >= 9 && e.variant === 'large' ? true : undefined)))
    if (version >= 9) {
      eels.at(-1)!.arcShield = false
    }
    await saves.write(active)
    const resumed = new Expedition({ saved: (await openSave()).current.active })
    assert.deepEqual(resumed.snapshot(), active)
    eels[0].arcShield = true
    await assert.rejects(saves.write(active), /incomplete data/)
  }
})

for (const version of [4, 5, 6, 7, 8, 9] as const) {
  test('wave ten resumes with the correct blessings and the remaining arrivals on every reef in version ' + version, async t => {
    const saves = await temporary(t)
    for (const reef of expeditionRoute) {
      const saved = arrival(reef, version).snapshot()!
      saved.game.wave = 10
      saved.game.blessings = version >= 6
        ? Array.from({ length: 5 }, (_, i) => blessingChoices(saved.seed, reef, version, i)[0].id)
        : ['power', 'haste', 'reach', 'power', 'reach', 'haste', 'reach', 'power', 'haste']
      const run = new Expedition({ saved })
      assert.ok(run.game.plant(run.game.map.routes[0][40], 'coral'))
      assert.ok(run.start())
      run.update(2.5)
      const active = run.snapshot()!
      await saves.write(active)
      const resumed = new Expedition({ saved: (await openSave()).current.active })
      assert.equal(resumed.game.waveCount, 10)
      assert.deepEqual(resumed.game.stats('coral', 1), run.game.stats('coral', 1))
      run.update(6)
      resumed.update(6)
      assert.deepEqual(resumed.snapshot(), run.snapshot())

      active.game.blessings!.pop()
      await assert.rejects(saves.write(active), /incomplete data/)
    }
  })
}

test('a wave eight checkpoint keeps the release times of the expedition that earned it', async t => {
  const saves = await temporary(t)
  for (const reef of ['ember', 'mirror'] as const) {
    for (const version of [6, 7] as const) {
      const saved = arrival(reef, version).snapshot()!
      saved.game.wave = 8
      saved.game.blessings = Array.from({ length: 4 }, (_, i) => blessingChoices(saved.seed, reef, version, i)[0].id)
      const run = new Expedition({ saved })
      assert.ok(run.game.plant(run.game.map.routes[0][40], 'coral'))
      assert.ok(run.start())
      run.update(6)

      const active = run.snapshot()!
      await saves.write(active)
      const resumed = new Expedition({ saved: (await openSave()).current.active })
      run.update(13)
      resumed.update(13)
      // Temporary saves omit optional fields whose value is undefined.
      assert.deepEqual(JSON.parse(JSON.stringify(resumed.snapshot())), JSON.parse(JSON.stringify(run.snapshot())))

      active.game.encounters![7] = reefEncounters(reef, saved.seed, version === 6 ? 7 : 6)[7]
      await assert.rejects(saves.write(active), /incomplete data/)
    }
  }
})

test('wave five preserves four blessing picks and rejects missing, late or redirected swimmers', async t => {
  const saves = await temporary(t)
  const saved = arrival('crown').snapshot()!
  saved.game.wave = 5
  saved.game.blessings = ['power', 'haste', 'reach', 'power']
  const run = new Expedition({ saved })
  assert.ok(run.game.plant(run.game.map.routes[0][40], 'coral'))
  assert.ok(run.start())
  run.update(1.23)
  const valid = run.snapshot()!
  await saves.write(valid)
  const resumed = new Expedition({ saved: (await openSave()).current.active })
  assert.deepEqual(resumed.snapshot(), valid)
  assert.deepEqual(resumed.game.stats('coral', 1), run.game.stats('coral', 1))

  for (const change of [
    (s: typeof valid) => { s.game.queue.pop() },
    (s: typeof valid) => { s.game.queue[0].at += 0.05 },
    (s: typeof valid) => { s.game.queue[0].routeIndex = (s.game.queue[0].routeIndex + 1) % 3 },
    (s: typeof valid) => { s.game.enemies[0].routeIndex = 3 },
    (s: typeof valid) => { s.game.encounters.reverse() },
    (s: typeof valid) => { s.game.wave = 6 },
    (s: typeof valid) => { s.game.blessings!.pop() },
    (s: typeof valid) => { s.game.blessings![3] = 'reach' },
    (s: typeof valid) => { delete s.game.blessings },
    (s: typeof valid) => { delete s.game.crossingDrag },
    (s: typeof valid) => { s.game.combatVersion = 2 },
    (s: typeof valid) => { s.chartVersion = 2 },
    (s: typeof valid) => { delete s.colony.shells },
  ]) {
    const changed = structuredClone(valid)
    change(changed)
    await assert.rejects(saves.write(changed), /incomplete data/)
  }
  assert.deepEqual((await openSave()).current.active, valid)
})

test('new shops open only before Kelp, Mirror and Crown and account for all grants since the last visit', async t => {
  const saves = await temporary(t)
  for (const reef of expeditionRoute) {
    const run = arrival(reef)
    const { colony, seed, index } = run
    const visit = openShop({ ...colony, seed, index, wave: 1, combatVersion: 3 })
    if (reef === 'temple' || reef === 'ember') {
      const bad = run.snapshot()!
      bad.shop = visit
      await assert.rejects(saves.write(bad), /incomplete data/)
      const premature = run.snapshot()!
      premature.game.phase = 'reward'
      await assert.rejects(saves.write(premature), /incomplete data/)
      if (reef === 'ember') {
        colony.shells = 0
        await assert.rejects(saves.write(run.snapshot()), /incomplete data/)
      }
      continue
    }

    run.shop = visit
    const earned = reef === 'crown' ? 2 : 3
    const invalid = run.snapshot()!
    invalid.colony.shells = earned - 1
    await assert.rejects(saves.write(invalid), /incomplete data/)
    colony.shells = earned
    const recruit = visit.offers.find(card => card.type === 'recruit')!
    assert.ok(run.buy(recruit.id))
    await saves.write(run.snapshot())

    const resumed = new Expedition({ saved: (await openSave()).current.active })
    assert.deepEqual(resumed.snapshot(), run.snapshot())
    assert.equal(resumed.colony.shells, earned - 2)
    assert.equal(resumed.buy(recruit.id), false)
    resumed.enterReef()
    await saves.write(resumed.snapshot())
  }
})

test('a Mirror refresh at the roster cap keeps the sold recruit and its receipt across reloads', async t => {
  const saves = await temporary(t)
  const run = arrival('mirror')
  const { colony, seed, index } = run
  colony.roster.push('spore', 'anemone')
  colony.shells = 4
  run.shop = openShop({ ...colony, seed, index, wave: 1, combatVersion: 3 })
  const recruit = run.shop.offers.find(card => card.type === 'recruit')!
  assert.ok(run.buy(recruit.id))
  assert.ok(run.refresh())
  await saves.write(run.snapshot())

  const loaded = new Expedition({ saved: (await openSave()).current.active })
  assert.deepEqual(loaded.shop?.sold, [recruit.id])
  assert.deepEqual(loaded.shop?.offers.filter(card => card.type === 'recruit'), [recruit])
  assert.equal(loaded.buy(recruit.id), false)
  assert.equal(loaded.colony.roster.length, 4)
  assert.equal(loaded.colony.shells, 1)
})

test('isolated Ember recordings can enter browser review under each version of the campaign', async t => {
  const saves = await temporary(t)
  for (const combatVersion of combatVersions) {
    const trial = new Trial({ reef: 'ember', combatVersion, seed: 106, pearls: 155, catalysts: [] })
    if (trial.phase === 'reward') {
      trial.act('bless power')
    }
    trial.act('plant coral -5 0')
    const before = trial.run.game.snapshot()
    trial.act('start')
    const saved = waveSnapshot({
      setup: trial.setup, player: 'test', strategy: '', build: 'test', turns: [], result: trial.summary(),
    }, 0)

    await saves.write(saved)
    const reviewed = new Expedition({ saved: (await openSave()).current.active })
    assert.deepEqual(reviewed.game.snapshot(), before)
    assert.equal(reviewed.colony.pearls, trial.waves[0].pearlsBefore)
    assert.equal(reviewed.colony.shells, combatVersion >= 3 ? 1 : trial.run.colony.shells)
  }
})

test('banked shells cannot conceal a missing mutation or support receipt at a later shop', async t => {
  const saves = await temporary(t)
  const run = arrival('mirror')
  const { colony, seed, index } = run
  run.shop = openShop({ ...colony, seed, index, wave: 1, combatVersion: 3 })
  for (const type of ['mutation', 'support']) {
    const item = run.shop.offers.find(card => card.type === type)!
    assert.ok(run.buy(item.id))
  }
  assert.equal(colony.shells, 3)
  await saves.write(run.snapshot())

  for (const id of run.shop.sold) {
    const damaged = run.snapshot()!
    damaged.shop!.sold = run.shop.sold.filter(receipt => receipt !== id)
    await assert.rejects(saves.write(damaged), /incomplete data/)
  }
  assert.deepEqual((await openSave()).current.active, run.snapshot())
})

test('sales close only during final combat on each reef, including after resume', () => {
  for (const reef of expeditionRoute) {
    const run = arrival(reef, 17)
    const { game } = run
    const site = game.map.routes[0][40]
    game.wave = game.waveCount
    assert.ok(game.plant(site, 'coral'))
    assert.ok(run.canSell(1))
    assert.ok(run.sell(1))
    assert.ok(game.plant(site, 'coral'))
    assert.ok(run.start())
    run.update(1)

    for (const current of [run, new Expedition({ saved: run.snapshot()! })]) {
      const before = current.snapshot()
      const id = current.game.turrets[0].id
      assert.equal(current.canSell(id), false)
      assert.equal(current.sell(id), false)
      assert.equal(current.game.sell(id), false)
      assert.deepEqual(current.snapshot(), before)
    }
  }
})

test('earlier combat and recorded version 16 finales retain the 70% sale', () => {
  for (const version of [16, 17] as const) {
    const run = arrival('temple', version)
    const { game } = run
    game.wave = game.waveCount - (version === 17 ? 1 : 0)
    assert.ok(game.plant(game.map.routes[0][40], 'coral'))
    assert.ok(run.start())
    const before = game.pearls
    assert.ok(run.sell(1))
    assert.equal(game.pearls, before + 21)
  }
})

test('a saved burning patch keeps its four ticks and cannot exist without its mutation', async t => {
  const saves = await temporary(t)
  const run = new Expedition({ seed: 0 })
  run.colony.roster.push('spore', 'veil')
  run.colony.mutations.push('deepSaturation', 'longDrift', 'burningSpore', 'overcharge', 'feverTide')
  run.game.pearls = 300
  for (const [i, kind] of (['spore', 'veil', 'coral'] as const).entries()) {
    assert.ok(run.game.plant(run.game.map.routes[0][(i + 1) * 28], kind))
  }
  assert.ok(run.start())
  run.update(0.4)
  const active = run.snapshot()!
  assert.equal(active.game.burns?.[0].ticks, 4)
  await saves.write(active)
  const resumed = new Expedition({ saved: (await openSave()).current.active })
  run.update(3)
  resumed.update(3)
  assert.deepEqual(resumed.game.snapshot(), run.game.snapshot())

  const invalid = structuredClone(active)
  invalid.game.burns![0].ticks = 5
  await assert.rejects(saves.write(invalid), /incomplete data/)
  active.colony.mutations = active.colony.mutations.filter(id => id !== 'burningSpore')
  await assert.rejects(saves.write(active), /incomplete data/)
})

test('new expeditions keep each drawn chart through saves and reject a mismatched layout', async t => {
  const saves = await temporary(t)
  for (const [combatVersion, charts] of [[23, [4, 5, 6]], [24, [4, 7, 8]]] as const) {
    for (const [seed, chart] of charts.entries()) {
      const run = new Expedition({ seed, combatVersion })
      run.trackCombat()
      const { map } = run.game
      assert.equal(run.game.chartVersion, chart)
      assert.ok(run.game.plant(map.routes[0][40], 'coral'))
      assert.ok(run.start())
      run.update(1)

      const active = run.snapshot()!
      await saves.write(active)
      const restored = new Expedition({ saved: (await openSave()).current.active })
      assert.equal(restored.game.map, map)
      assert.deepEqual(restored.game.snapshot(), active.game)
      assert.equal(restored.game.report?.waves[0].chartVersion, map.alternate)
      await assert.rejects(saves.write({ ...active, chartVersion: seed === 0 ? 5 : 4 }), /incomplete data/)
    }
  }
})
