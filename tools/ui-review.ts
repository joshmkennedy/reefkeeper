// Browser review fixtures. Keep these on the real simulation and save paths so
// a balance change that breaks the route fails before we capture the wrong UI.
import { Expedition } from '../src/expedition.ts'
import type { ExpeditionSnapshot, ShopCurrency } from '../src/expeditionTypes.ts'
import type { Species } from '../src/game.ts'

export const scenes = ['map', 'blessing', 'evolution', 'kelp', 'reserve', 'won', 'lost'] as const
export const shopScenes = ['first shop', 'saved', 'spent', 'miss'] as const
type Scene = typeof scenes[number] | typeof shopScenes[number]

// The same schools as the old 106 route, with Stowaway in the dedicated
// mutation slot and a later Anemone choice under both shop economies.
export const reviewSeed = 822477

function check(success: unknown, step: string): asserts success {
  if (!success) {
    throw new Error(`Review route failed at ${step}. Check the scene's seed against the current rules.`)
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

export function reviewSnapshot(scene: Scene, shopCurrency: ShopCurrency = scene === 'reserve' ? 'pearls' : 'shells'): ExpeditionSnapshot {
  const shopScene = shopScenes.some(name => name === scene)
  const seed = scene === 'miss' ? 313 : shopScene ? 80 : reviewSeed
  const run = new Expedition({ seed, shopCurrency })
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

  check(run.choose('spore'), 'Kelp shop')
  if (scene === 'first shop') {
    return snapshot(run)
  }

  // Same recruit, schools and planting plan. Only the spare shell changes
  // hands. Leave the last shop untouched so the player decides when to roll.
  check(run.buy(shopScene ? 'reed' : 'stowaway'), 'Kelp purchase')
  if (scene === 'spent') {
    check(run.buy('haste'), 'Kelp support')
  }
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
    // Preserve the minimum planting budget guard for pre-Shell saves.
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
