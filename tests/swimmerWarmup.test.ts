import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { createEnemy, type SwimmerModel } from '../src/creatures.ts'
import { reefEncounters } from '../src/encounters.ts'
import { stormcoilStage } from '../src/enemies/progression.ts'
import { currentCombatVersion } from '../src/expeditionTypes.ts'
import { battleMap } from '../src/layout.ts'
import { lightSwimmer } from '../src/marine.ts'
import { swimmerKey, swimmerTargets, swimmerWarmup, type SwimmerPlan, type SwimmerWarmupResult } from '../src/swimmerWarmup.ts'
import { water } from '../src/water.ts'

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function flushMicrotasks() {
  return new Promise<void>((resolve) => setImmediate(resolve))
}

function fakeModel(onDispose?: () => void): SwimmerModel {
  const root = new T.Group()
  root.add(new T.Mesh(new T.BufferGeometry(), new T.MeshPhongMaterial()))
  return {
    root,
    animate() {},
    dispose: onDispose,
  }
}

test('swimmerTargets prioritizes the upcoming school in planWave order without duplicates', () => {
  const map = battleMap('temple')
  const encounters = reefEncounters('temple', 1, currentCombatVersion)
  const plan: SwimmerPlan = {
    map,
    encounters,
    wave: 2,
    combatVersion: currentCombatVersion,
  }

  const upcoming = swimmerTargets(plan, 'upcoming')
  assert.deepEqual(
    upcoming.map((target) => target.key),
    [
      'jelly:standard:0',
      'jelly:large:0',
      'puffer:standard:0',
      'puffer:large:0',
      'dart:standard:0',
      'dart:large:0',
    ],
  )

  const reef = swimmerTargets(plan, 'reef')
  assert.deepEqual(
    reef.slice(0, upcoming.length).map((target) => target.key),
    upcoming.map((target) => target.key),
  )
  assert.equal(new Set(reef.map((target) => target.key)).size, reef.length)
  assert.ok(reef.some((target) => target.key === 'crab:standard:0'))
  assert.ok(reef.some((target) => target.key === 'manta:large:0'))
})

test('swimmerTargets reflects exact spawned variants and visiting Stormcoils', () => {
  // Kelp school 24 spawns a single large manta with no standard manta.
  const kelpPlan: SwimmerPlan = {
    map: battleMap('kelp'),
    encounters: [24],
    wave: 1,
    combatVersion: currentCombatVersion,
  }
  const kelpKeys = swimmerTargets(kelpPlan, 'upcoming').map((target) => target.key)
  assert.ok(kelpKeys.includes('manta:large:1'))
  assert.ok(!kelpKeys.includes('manta:standard:1'))

  // Mirror wave 10 (school 79) mixes stage-3 Bone Eels with stage-4 Stormcoils.
  const mirrorPlan: SwimmerPlan = {
    map: battleMap('mirror'),
    encounters: reefEncounters('mirror', 1, currentCombatVersion),
    wave: 10,
    combatVersion: currentCombatVersion,
  }
  const mirrorKeys = swimmerTargets(mirrorPlan, 'upcoming').map((target) => target.key)
  assert.ok(mirrorKeys.includes('eel:standard:3'))
  assert.ok(mirrorKeys.includes(`eel:large:${stormcoilStage}`))

  // Completed reefs have no pending targets.
  assert.deepEqual(
    swimmerTargets({ ...mirrorPlan, wave: mirrorPlan.encounters.length + 1 }, 'reef'),
    [],
  )
})

test('swimmerWarmup builds real lit enemies and disposes per-instance rigs after compile', async () => {
  const mirror = battleMap('mirror')
  const plan: SwimmerPlan = {
    map: mirror,
    encounters: [79],
    wave: 1,
    combatVersion: currentCombatVersion,
  }
  const compiledGroups: T.Group[] = []
  const disposed: string[] = []
  const litKeys: string[] = []

  const warmer = swimmerWarmup({
    build(target) {
      const model = createEnemy(target.kind, target.variant, target.map, undefined, target.stage)
      return {
        ...model,
        dispose() {
          disposed.push(target.key)
          model.dispose?.()
        },
      }
    },
    light: lightSwimmer,
    async compile(group) {
      compiledGroups.push(group)
      assert.equal(group.children.length, 1)
      group.traverse((node) => {
        if (node instanceof T.Mesh && node.material instanceof T.MeshPhongMaterial) {
          litKeys.push(node.material.customProgramCacheKey())
        }
      })
      return group
    },
  })

  // Step through a representative subset including crab (walkingRig) and jelly/eel.
  const targets = swimmerTargets(plan, 'upcoming')
  for (let i = 0; i < targets.length; i++) {
    assert.equal(warmer.step(plan, 'upcoming'), true)
    await flushMicrotasks()
  }

  assert.equal(warmer.step(plan, 'upcoming'), false)
  assert.equal(warmer.hasPending(plan, 'upcoming'), false)
  assert.equal(compiledGroups.length, targets.length)
  assert.ok(compiledGroups.every((group) => group.children.length === 0))
  assert.equal(disposed.length, targets.length)
  assert.ok(litKeys.length > 0)
  assert.ok(litKeys.every((key) => key.startsWith('swimmer:')))
  assert.equal(warmer.isWarmed(`eel:large:${stormcoilStage}`), true)
})

test('swimmerWarmup serializes steps, avoids duplicate work across waves, and reprioritizes', async () => {
  const map = battleMap('temple')
  const encounters = [1, 16]
  const built: string[] = []
  const pending: ReturnType<typeof deferred<T.Group>>[] = []

  const warmer = swimmerWarmup({
    build(target) {
      built.push(target.key)
      return fakeModel()
    },
    light() {},
    compile() {
      const job = deferred<T.Group>()
      pending.push(job)
      return job.promise
    },
  })

  const wave1: SwimmerPlan = { map, encounters, wave: 1, combatVersion: currentCombatVersion }
  assert.equal(warmer.step(wave1, 'reef'), true)
  assert.equal(warmer.busy, true)
  // No overlapping compile while a job is already in flight.
  assert.equal(warmer.step(wave1, 'reef'), false)
  assert.deepEqual(built, ['dart:standard:0'])

  pending.shift()!.resolve(new T.Group())
  await flushMicrotasks()
  assert.equal(warmer.busy, false)
  assert.equal(warmer.isWarmed('dart:standard:0'), true)

  // Advance to wave 2 before wave 1's large dart warmed: wave 2's jelly now
  // takes priority ahead of wave 2's later darts, and dart:standard:0 is skipped.
  const wave2: SwimmerPlan = { map, encounters, wave: 2, combatVersion: currentCombatVersion }
  while (warmer.step(wave2, 'upcoming')) {
    pending.shift()!.resolve(new T.Group())
    await flushMicrotasks()
  }

  assert.deepEqual(built, [
    'dart:standard:0',
    'jelly:standard:0',
    'jelly:large:0',
    'puffer:standard:0',
    'puffer:large:0',
    'dart:large:0',
  ])
  assert.equal(warmer.hasPending(wave2, 'upcoming'), false)
})

test('swimmerWarmup marks cancelled jobs stale without leaking resources', async () => {
  const plan: SwimmerPlan = {
    map: battleMap('kelp'),
    encounters: [20],
    wave: 1,
    combatVersion: currentCombatVersion,
  }
  const job = deferred<T.Group>()
  const settled: SwimmerWarmupResult[] = []
  let disposed = 0
  let compiledGroup: T.Group | undefined

  const warmer = swimmerWarmup({
    build() {
      return fakeModel(() => {
        disposed++
      })
    },
    light() {},
    compile(group) {
      compiledGroup = group
      return job.promise
    },
  })

  assert.equal(warmer.step(plan, 'upcoming', (result) => settled.push(result)), true)
  assert.equal(warmer.busy, true)

  // Simulate pressing Start while the compile is still finishing.
  warmer.cancel()
  job.resolve(compiledGroup!)
  await flushMicrotasks()

  assert.equal(disposed, 1)
  assert.equal(compiledGroup!.children.length, 0)
  assert.equal(warmer.busy, false)
  assert.equal(settled.length, 1)
  assert.equal(settled[0].ok, true)
  assert.equal(settled[0].stale, true)
  assert.equal(warmer.isWarmed(swimmerKey('jelly', 'standard', 1)), true)
})

test('swimmerWarmup ignores dead-context completions after reset and isolates errors', async () => {
  const plan: SwimmerPlan = {
    map: battleMap('kelp'),
    encounters: [20],
    wave: 1,
    combatVersion: currentCombatVersion,
  }
  const firstJob = deferred<T.Group>()
  const secondJob = deferred<T.Group>()
  const disposed: string[] = []
  const oldSettled: SwimmerWarmupResult[] = []
  const newSettled: SwimmerWarmupResult[] = []
  let compileCount = 0

  const warmer = swimmerWarmup({
    build(target) {
      return fakeModel(() => {
        disposed.push(`${compileCount}:${target.key}`)
      })
    },
    light() {},
    compile() {
      compileCount++
      if (compileCount === 1) {
        return firstJob.promise
      }
      if (compileCount === 2) {
        return secondJob.promise
      }
      if (compileCount === 3) {
        return Promise.reject(new Error('shader failure'))
      }
      if (compileCount === 4) {
        throw new Error('sync compile failure')
      }
      return Promise.resolve(new T.Group())
    },
  })

  assert.equal(warmer.step(plan, 'upcoming', (result) => oldSettled.push(result)), true)
  // Simulate webglcontextlost + webglcontextrestored before the old promise resolves.
  warmer.reset()
  assert.equal(warmer.busy, false)
  assert.equal(warmer.step(plan, 'upcoming', (result) => newSettled.push(result)), true)
  assert.equal(warmer.busy, true)

  // Old job settles later: cleans up its actor without corrupting the new context.
  firstJob.resolve(new T.Group())
  await flushMicrotasks()
  assert.equal(oldSettled.length, 0)
  assert.equal(warmer.busy, true)
  assert.equal(warmer.isWarmed('jelly:standard:1'), false)

  // New context job succeeds.
  secondJob.resolve(new T.Group())
  await flushMicrotasks()
  assert.equal(warmer.busy, false)
  assert.equal(newSettled.length, 1)
  assert.equal(newSettled[0].ok, true)
  assert.equal(warmer.isWarmed('jelly:standard:1'), true)

  // Async rejection and sync throw both dispose cleanly and move on without looping.
  assert.equal(warmer.step(plan, 'upcoming', (result) => newSettled.push(result)), true)
  await flushMicrotasks()
  assert.equal(newSettled.at(-1)?.ok, false)
  assert.equal(warmer.isWarmed('jelly:large:1'), false)

  assert.equal(warmer.step(plan, 'upcoming', (result) => newSettled.push(result)), true)
  assert.equal(newSettled.at(-1)?.ok, false)
  assert.equal(warmer.isWarmed('puffer:standard:1'), false)

  // Next swimmer still warms normally after prior failures.
  assert.equal(warmer.step(plan, 'upcoming', (result) => newSettled.push(result)), true)
  await flushMicrotasks()
  assert.equal(newSettled.at(-1)?.ok, true)
  assert.equal(newSettled.at(-1)?.target.key, 'puffer:large:1')
  assert.equal(disposed.length, 5)

  // Reset allows previously failed keys to be retried in a fresh context.
  warmer.reset()
  assert.equal(warmer.hasPending(plan, 'upcoming'), true)
})

test('swimmerWarmup compiles lit jellies through water frame target and restores render target before awaiting', async () => {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera()
  const previous = new T.WebGLRenderTarget(4, 4)
  let active: T.WebGLRenderTarget | null = previous
  let targetDuringCompile: T.WebGLRenderTarget | null = null
  let compiledObject: T.Object3D | undefined
  let compiledTargetScene: T.Scene | null | undefined
  const compileJob = deferred<T.Object3D>()

  const renderer = {
    extensions: { has: () => true },
    getContext: () => ({ getInternalformatParameter: () => new Int32Array([2]) }),
    getDrawingBufferSize: (size: T.Vector2) => size.set(64, 64),
    getRenderTarget: () => active,
    setRenderTarget(target: T.WebGLRenderTarget | null) {
      active = target
    },
    compileAsync(object: T.Object3D, _view: T.Camera, targetScene?: T.Scene | null) {
      targetDuringCompile = active
      compiledObject = object
      compiledTargetScene = targetScene
      return compileJob.promise
    },
    render() {},
  } as unknown as T.WebGLRenderer

  const pass = water(renderer, scene, camera)
  const warmer = swimmerWarmup({
    compile: (group) => pass.compile(group, camera),
  })
  const plan: SwimmerPlan = {
    map: battleMap('kelp'),
    encounters: [20],
    wave: 1,
    combatVersion: currentCombatVersion,
  }

  assert.equal(warmer.step(plan, 'upcoming'), true)
  assert.equal(warmer.busy, true)
  assert.ok(targetDuringCompile)
  assert.notEqual(targetDuringCompile, previous)
  assert.equal(active, previous)
  assert.equal(compiledTargetScene, scene)
  assert.equal(scene.children.length, 0)
  assert.ok(compiledObject instanceof T.Group)
  assert.equal(compiledObject.children.length, 1)

  compileJob.resolve(compiledObject)
  await flushMicrotasks()

  assert.equal(warmer.busy, false)
  assert.equal(warmer.isWarmed('jelly:standard:1'), true)
  assert.equal(compiledObject.children.length, 0)
  assert.equal(scene.children.length, 0)
})
