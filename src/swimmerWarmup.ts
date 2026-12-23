import * as T from 'three'
import { createEnemy, type SwimmerModel } from './creatures.ts'
import { planWave, swimmerStage } from './encounters.ts'
import type { Stage } from './enemies/progression.ts'
import type { EnemyKind, Game, Variant } from './game.ts'
import type { Reef } from './layout.ts'
import { lightSwimmer } from './marine.ts'

export type SwimmerWarmupScope = 'upcoming' | 'reef'

export type SwimmerPlan = Pick<Game, 'map' | 'encounters' | 'wave' | 'combatVersion'>

export type SwimmerTarget = {
  key: string
  kind: EnemyKind
  variant: Variant
  stage: Stage
  map: Reef
}

export type SwimmerWarmupResult = {
  ok: boolean
  stale: boolean
  target: SwimmerTarget
}

export type SwimmerWarmupOptions = {
  compile: (group: T.Group) => Promise<unknown>
  build?: (target: SwimmerTarget) => SwimmerModel
  light?: (root: T.Group) => void
}

export function swimmerKey(kind: EnemyKind, variant: Variant, stage: Stage) {
  return `${kind}:${variant}:${stage}`
}

// List unique swimmer variants from the upcoming school first, then any
// remaining schools on the current reef, in their planned arrival order.
export function swimmerTargets(plan: SwimmerPlan, scope: SwimmerWarmupScope = 'reef'): SwimmerTarget[] {
  const start = Math.max(0, plan.wave - 1)
  const end = scope === 'upcoming'
    ? Math.min(plan.encounters.length, start + 1)
    : plan.encounters.length
  const seen = new Set<string>()
  const targets: SwimmerTarget[] = []

  for (let i = start; i < end; i++) {
    const schoolId = plan.encounters[i]
    for (const { kind, variant } of planWave(schoolId, plan.map.routes.length)) {
      const stage = swimmerStage(kind, variant, plan.map.id, plan.combatVersion, schoolId)
      const key = swimmerKey(kind, variant, stage)
      if (seen.has(key)) {
        continue
      }

      seen.add(key)
      targets.push({ key, kind, variant, stage, map: plan.map })
    }
  }

  return targets
}

// Build and precompile one swimmer variant at a time during idle preparation.
// Shared templates and compiled programs survive across waves and reefs until
// the WebGL context resets, while per-instance rigs are disposed after compile.
export function swimmerWarmup({
  compile,
  build = (target) => createEnemy(target.kind, target.variant, target.map, undefined, target.stage),
  light = lightSwimmer,
}: SwimmerWarmupOptions) {
  const warmed = new Set<string>()
  const failed = new Set<string>()
  let contextGeneration = 0
  let jobGeneration = 0
  let inFlight = 0
  let cachedPlan:
    | {
        map: Reef
        encounters: readonly number[]
        wave: number
        combatVersion: SwimmerPlan['combatVersion']
        scope: SwimmerWarmupScope
        targets: SwimmerTarget[]
      }
    | undefined

  function targetsFor(plan: SwimmerPlan, scope: SwimmerWarmupScope) {
    if (
      cachedPlan &&
      cachedPlan.map === plan.map &&
      cachedPlan.encounters === plan.encounters &&
      cachedPlan.wave === plan.wave &&
      cachedPlan.combatVersion === plan.combatVersion &&
      cachedPlan.scope === scope
    ) {
      return cachedPlan.targets
    }

    const targets = swimmerTargets(plan, scope)
    cachedPlan = {
      map: plan.map,
      encounters: plan.encounters,
      wave: plan.wave,
      combatVersion: plan.combatVersion,
      scope,
      targets,
    }
    return targets
  }

  function next(plan: SwimmerPlan, scope: SwimmerWarmupScope = 'reef') {
    for (const target of targetsFor(plan, scope)) {
      if (!warmed.has(target.key) && !failed.has(target.key)) {
        return target
      }
    }

    return undefined
  }

  function step(
    plan: SwimmerPlan,
    scope: SwimmerWarmupScope = 'reef',
    onSettled?: (result: SwimmerWarmupResult) => void,
  ): boolean {
    if (inFlight) {
      return false
    }

    const target = next(plan, scope)
    if (!target) {
      return false
    }

    const runContext = contextGeneration
    const runJob = ++jobGeneration
    inFlight = runJob

    let actor: SwimmerModel | undefined
    const group = new T.Group()
    let settled = false

    const finish = (ok: boolean) => {
      if (settled) {
        return
      }
      settled = true

      group.clear()
      try {
        actor?.dispose?.()
      } catch {
        // Ignore cleanup faults if a context or rig is already torn down.
      }
      actor = undefined

      if (runContext === contextGeneration) {
        if (ok) {
          warmed.add(target.key)
        } else {
          failed.add(target.key)
        }
      }

      if (inFlight === runJob) {
        inFlight = 0
      }

      if (runContext === contextGeneration) {
        onSettled?.({ ok, stale: runJob !== jobGeneration, target })
      }
    }

    try {
      actor = build(target)
      light(actor.root)
      group.add(actor.root)
      void Promise.resolve(compile(group)).then(
        () => finish(true),
        () => finish(false),
      )
    } catch {
      finish(false)
    }

    return true
  }

  function cancel() {
    jobGeneration++
  }

  function reset() {
    contextGeneration++
    jobGeneration++
    inFlight = 0
    warmed.clear()
    failed.clear()
    cachedPlan = undefined
  }

  return {
    get busy() {
      return inFlight !== 0
    },
    hasPending(plan: SwimmerPlan, scope: SwimmerWarmupScope = 'reef') {
      return next(plan, scope) !== undefined
    },
    isWarmed(key: string) {
      return warmed.has(key)
    },
    step,
    cancel,
    reset,
  }
}
