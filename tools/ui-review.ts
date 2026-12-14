// Browser review fixtures. Keep these on the real simulation and save paths so
// a balance change that breaks the route fails before we capture the wrong UI.
import { Expedition } from '../src/expedition.ts'
import type { ExpeditionSnapshot } from '../src/expeditionTypes.ts'
import type { Species } from '../src/game.ts'

export const scenes = ['map', 'blessing', 'evolution', 'kelp', 'reserve', 'won', 'lost'] as const
type Scene = typeof scenes[number]

function check(success: unknown, step: string): asserts success {
  if (!success) {
    throw new Error(`Review route failed at ${step}. Check seed 106 against the current rules.`)
  }
}

function snapshot(run: Expedition) {
  const saved = run.snapshot()
  check(saved, 'save before recap')
  return saved
}

// Resume just before the result so the game renders its own recap.
function ending(run: Expedition, outcome: 'won' | 'lost') {
  for (let step = 0; step < 600; step++) {
    const saved = snapshot(run)
    run.update(0.35)
    if (run.result) {
      check(run.result.outcome === outcome, outcome)
      return saved
    }
  }
  throw new Error(`Timed out waiting for ${outcome}`)
}

export function reviewSnapshot(scene: Scene): ExpeditionSnapshot {
  const run = new Expedition({ seed: 106 })
  function plant(kind: Species, x: number, z: number) {
    check(run.game.plant({ x, z }, kind), 'plant ' + kind)
  }

  function upgrade(index: number) {
    check(run.game.upgrade(run.game.turrets[index].id), 'upgrade ' + index)
  }

  function wave() {
    check(run.start(), 'start wave')
    check(run.update(180), 'finish wave')
    if (run.game.phase === 'reward') {
      check(run.chooseBlessing(run.game.wave === 1 ? 0 : 1), 'choose blessing')
    }
  }

  plant('coral', -4, -1)
  if (scene === 'lost') {
    run.colony.health = 1
    check(run.start() && run.sell(run.game.turrets[0].id), 'expose seed')
    return ending(run, scene)
  }

  plant('coral', 8, 0)
  if (scene === 'blessing') {
    check(run.start() && run.update(180) && run.game.phase === 'reward', 'Temple blessing')
    return snapshot(run)
  }

  wave()
  wave()
  check(run.evolution?.next === 'kelp', 'Temple evolution')
  if (scene === 'evolution') {
    return snapshot(run)
  }

  check(run.choose('spore') && run.buy('stowaway'), 'Kelp shop')
  run.enterReef()
  plant('spore', -8, -5)
  upgrade(0)
  wave()
  upgrade(0)
  wave()
  wave()
  if (scene === 'kelp') {
    return snapshot(run)
  }

  check(run.choose('anemone') && run.shop, 'Ember shop')
  if (scene === 'reserve') {
    // Deliberately exercise the minimum planting budget.
    run.colony.pearls = 30
  }
  if (scene !== 'won') {
    return snapshot(run)
  }

  run.enterReef()
  check(run.chooseBlessing(0), 'Ember opening blessing')
  plant('spore', 28, -2)
  upgrade(0)
  upgrade(0)
  plant('anemone', 29, -1)
  wave()
  upgrade(1)
  upgrade(1)
  wave()
  plant('coral', -23, 16)
  check(run.start(), 'Ember final wave')
  return ending(run, scene)
}
