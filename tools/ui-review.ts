// Browser review fixtures. Keep these on the real simulation and save paths so
// a balance change that breaks the route fails before we capture the wrong UI.
import { Expedition } from '../src/expedition.ts'
import { Trial } from './agent/play.ts'
import type { ExpeditionSnapshot } from '../src/expeditionTypes.ts'
import { species, type Species } from '../src/species.ts'

export const scenes = ['map', 'blessing', 'evolution', 'kelp', 'ember', 'crown', 'reserve', 'won', 'lost'] as const
export const shopScenes = ['first shop', 'saved', 'spent', 'miss'] as const
type Scene = typeof scenes[number] | typeof shopScenes[number]

// Both the full voyage and the pre-Shell reserve fixture start on this draw.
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
  // Time the last wave once instead of cloning the full expedition report
  // at every step while searching for the last resumable frame.
  const preview = new Expedition({ saved: snapshot(run) })
  preview.update(180)
  check(preview.result?.outcome === outcome, outcome)
  run.update(preview.game.waveSeconds - run.game.waveSeconds - 0.2)
  return snapshot(run)
}

// Preserve the original planting reserve check on a pre-Shell save.
function reserve() {
  const trial = new Trial({ seed: reviewSeed, catalysts: [], combatVersion: 2, shopCurrency: 'pearls' })
  for (const action of [
    'plant coral -4 -1', 'plant coral 8 0', 'go', 'bless power', 'go',
    'evolve spore', 'buy stowaway', 'enter', 'plant spore -8 -5', 'upgrade 1',
    'go', 'bless power', 'upgrade 1', 'go', 'bless power', 'go', 'evolve anemone',
  ]) {
    trial.act(action)
  }
  trial.run.colony.pearls = 30
  return snapshot(trial.run)
}

type Site = [Species, number, number]

export function reviewSnapshot(scene: Scene): ExpeditionSnapshot {
  if (scene === 'reserve') {
    return reserve()
  }

  const comparison = shopScenes.some(name => name === scene)
  const seed = scene === 'miss' ? 3168 : comparison ? 1418 : reviewSeed
  // The comparison scenes use a recorded sequence of specific offers.
  // Preserve that draw when expanding the playable mutation pool.
  const trial = new Trial({ seed, catalysts: [], combatVersion: 10 })
  trial.run.trackCombat()

  if (scene === 'lost') {
    trial.run.colony.health = 1
    trial.act('plant coral -4 -1')
    trial.act('start')
    trial.act('sell 1')
    return ending(trial.run, scene)
  }

  // Spend only the balance earned so far. Each new reef gets its real
  // collision map, empty board and normal blessing schedule.
  function defend(sites: Site[], stop?: 'blessing' | 'won') {
    const { game } = trial.run
    if (trial.run.shop) {
      trial.act('enter')
    }
    for (let wave = 1; wave <= game.waveCount; wave++) {
      for (const [i, [kind, x, z]] of sites.entries()) {
        if (!game.turrets[i]) {
          if (game.pearls < species[kind].cost) {
            break
          }
          trial.act(`plant ${kind} ${x} ${z}`)
        }
        const turret = game.turrets[i]
        while (turret.level < 3 && game.pearls >= game.upgradeCost(turret)) {
          trial.act('upgrade ' + turret.id)
        }
      }
      if (stop === 'won' && wave === game.waveCount) {
        trial.act('start')
        return
      }
      trial.act('go')
      check(trial.phase !== 'lost', game.map.name + ' wave ' + wave)
      if (trial.phase === 'reward') {
        if (stop === 'blessing') {
          return
        }
        const pick = ['power', 'haste', 'reach'].find(id => game.rewards.some(gift => gift.id === id))
        trial.act('bless ' + pick)
      }
    }
  }

  defend([['coral', -9, 4], ['coral', 10, 1], ['coral', -4, -1], ['coral', 8, 0], ['coral', 2.56, -1.48]], scene === 'blessing' ? scene : undefined)
  if (scene === 'blessing' || scene === 'evolution') {
    return snapshot(trial.run)
  }

  trial.act('evolve spore')
  if (scene === 'first shop') {
    return snapshot(trial.run)
  }
  trial.act(comparison ? 'buy reed' : 'buy stowaway')
  if (scene === 'spent') {
    trial.act('buy haste')
  }
  defend([['coral', 10, 4], ['spore', 21, 8], ['coral', -9, -5.5], ['coral', -14.93, -12.14], ['spore', -19.31, -8.7]])
  if (scene === 'kelp') {
    return snapshot(trial.run)
  }

  trial.act('evolve anemone')
  if (scene === 'ember') {
    return snapshot(trial.run)
  }
  defend([['spore', 29, -1], ['anemone', 31, -1], ['coral', -6.7, 0.3], ['coral', -2, 0.8], ['spore', -9.03, 0.7], ['anemone', -11.04, -1.48]])
  if (!comparison) {
    trial.act('evolve longArc')
  } else {
    trial.act(scene === 'miss' ? 'evolve stowaway' : 'evolve deepHold')
    trial.act(scene === 'miss' ? 'buy giantBloom' : 'buy stowaway')
    trial.act('buy haste')
  }
  if (scene === 'map') {
    return snapshot(trial.run)
  }

  defend([['coral', -4, 3], ['spore', 4, 3], ['anemone', 1, 14], ['coral', -3, 8], ['spore', 4, 10], ['coral', -2.69, 2.26], ['anemone', 3.38, -4.25]])
  trial.act(comparison ? 'evolve forkedDischarge' : 'evolve sponge')
  if (scene !== 'won') {
    return snapshot(trial.run)
  }

  defend([['spore', -0.33, 19.63], ['anemone', 3, 20], ['coral', -3, 16], ['coral', 6, 21], ['spore', -2, 7], ['sponge', -0.3, 12.56], ['coral', 4.43, 6.63]], 'won')
  return ending(trial.run, scene)
}
