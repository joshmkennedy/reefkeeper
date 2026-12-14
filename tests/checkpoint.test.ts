import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { expeditionEncounters, planWave, reefEncounters } from '../src/encounters.ts'
import { Expedition } from '../src/expedition.ts'
import { expeditionRoute } from '../src/expeditionTypes.ts'
import { battleMap } from '../src/layout.ts'
import { advanceLineage, emptyLineage } from '../src/lineage.ts'
import { openSave, StaleSaveError } from '../src/save.ts'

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
  assert.deepEqual(saves.current.lastResult?.roster, ['coral'])
  assert.equal(saves.current.active, null)
  await assert.rejects(stale.checkpoint(run, stale.current.profile.lineage), StaleSaveError)
})

test('current and legacy checkpoint bounds match every playable reef route', async t => {
  const saves = await temporary(t)
  for (const [index, reef] of expeditionRoute.entries()) {
    for (const previous of [false, true]) {
      const active = new Expedition({ seed: 11, combatVersion: previous ? 1 : 2 }).snapshot()!
      active.index = index
      active.chartVersion = previous ? undefined : 2
      const routes = battleMap(reef, previous).routes.length
      const game = active.game
      game.phase = 'wave'
      if (!previous && reef === 'ember') {
        game.blessings = ['power']
      }
      game.encounters = previous ? expeditionEncounters[reef] : reefEncounters(reef, active.seed)
      game.queue = planWave(game.encounters[0], routes)
      game.queue[0].routeIndex = routes - 1
      await saves.write(active)

      game.queue[0].routeIndex = routes
      await assert.rejects(saves.write(active), /incomplete data/)
      assert.equal(saves.current.active?.game.queue[0].routeIndex, routes - 1)
    }
  }
})
