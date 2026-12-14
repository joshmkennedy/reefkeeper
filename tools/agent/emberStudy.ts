import { species, type Species } from '../../src/species.ts'
import { revision } from '../revision.ts'
import { schoolSeeds, type RecordOfPlay } from './experiments.ts'
import { Trial } from './play.ts'

// Match Astra's second expedition at the point where the Ember shop closed.
// Both mutations affect Coral, and stay equipped even when a Pod is available.
const wallets = [170, 200, 230, 260]
const layouts = {
  middle: ['-5 0', '-9 0', '-3 0', '-1 0.5', '-6.5 0.5', '0.5 0.5', '-8 1.2'],
  split: ['-18 -10', '-18 -14', '-20.5 14', '-20 18', '-17 20', '-17 -16', '-16 13'],
  finish: ['29 -1', '31 -1', '28 -2', '32 1', '26 -1', '30 -2', '28 -6'],
}

// Slot numbers in purchase order. A repeat upgrades the existing turret.
// Stop at the first unaffordable step and resume there after the next wave.
const base = [0, 0, 0, 1, 2, 3, 2]
const reinforcements = [5, 5, 5, 6, 6, 6]
const positions = ['middle', 'split', 'finish'] as const

function start(seed: number, pearls: number, second: 'coral' | 'spore') {
  return new Trial({
    seed, pearls, reef: 'ember', combatVersion: 1, health: 10, catalysts: [],
    roster: second === 'coral' ? ['coral', 'anemone'] : ['coral', 'anemone', 'spore'],
    mutations: ['forkedDischarge', 'patientHunter'],
  })
}

export function defense(seed: number, pearls: number, layout: keyof typeof layouts, second: 'coral' | 'spore',
  priority: 'slow' | 'damage' = 'slow', guard: 'north' | 'south' | 'forecast' = 'north') {
  const purchases = [...base, ...(priority === 'slow' ? [4, 2] : [2, 4]), ...reinforcements]
  const kinds: Species[] = ['coral', 'anemone', second, 'anemone', 'anemone', 'coral', 'coral']
  const trial = start(seed, pearls, second)
  const { game } = trial.run
  let next = 0
  while (trial.phase === 'build') {
    while (next < purchases.length) {
      const slot = purchases[next]
      const turret = game.turrets[slot]
      const kind = kinds[slot]
      const price = turret ? game.upgradeCost(turret) : species[kind].cost
      if (game.pearls < price) {
        break
      }
      trial.act(turret ? 'upgrade ' + turret.id : 'plant ' + kind + ' ' + layouts[layout][slot])
      next++
    }

    // Wait for the visible final forecast before moving the reinforcement.
    // Selling during preparation refunds the original purchase in full.
    if (layout === 'split' && game.wave === 3 && guard !== 'north') {
      const south = guard === 'south' || game.routePreview[1].has('crab')
      if (south) {
        const reinforcement = game.turrets[5]
        if (reinforcement?.kind !== 'coral' || reinforcement.level !== 3) {
          throw new Error('Expected a full-strength guard for the route comparison.')
        }
        trial.act('sell ' + reinforcement.id)
        trial.act('plant coral -23 16')
        const id = game.turrets.at(-1)!.id
        trial.act('upgrade ' + id)
        trial.act('upgrade ' + id)
      }
    }
    trial.act('go')
    if (trial.waves.at(-1)!.destroyed) {
      throw new Error('A turret was destroyed. Recheck the off-path coordinates before comparing layouts.')
    }
    if (game.phase === 'reward') {
      trial.act(game.wave === 1 ? 'bless power' : 'bless haste')
    }
  }
  return trial
}

// Recreate Astra's 169-pearl loss. Vary one opening position and whether
// the last upgrade is affordable. Keep the second wave's spending fixed.
export function opening(seed: number, pearls: number, move: boolean) {
  const trial = start(seed, pearls, 'coral')
  const { game } = trial.run
  function coral(position: string) {
    trial.act('plant coral ' + position)
    const turret = game.turrets.at(-1)!
    trial.act('upgrade ' + turret.id)
    if (game.pearls >= game.upgradeCost(turret)) {
      trial.act('upgrade ' + turret.id)
    }
  }

  coral('-5 0')
  trial.act('plant anemone -3 0')
  coral(move ? '-9 0' : '29 -1')
  trial.act('go')
  if (trial.phase === 'lost') {
    return trial
  }

  trial.act('bless reach')
  for (const turret of [...game.turrets]) {
    trial.act('sell ' + turret.id)
  }
  coral(layouts.split[0])
  trial.act('plant anemone ' + layouts.split[1])
  coral(layouts.split[2])
  trial.act('plant anemone ' + layouts.split[3])
  trial.act('go')

  // Astra never reached this decision. Use the same continuation for survivors.
  if (game.phase === 'reward') {
    trial.act('bless restore')
    coral('-5 0')
    if (game.pearls >= species.anemone.cost) {
      trial.act('plant anemone -3 0')
    }
    trial.act('go')
  }
  return trial
}

if (import.meta.main) {
  const build = revision()
  const records: RecordOfPlay[] = []
  function record(strategy: string, trial: Trial) {
    records.push({ build, player: 'script', strategy, setup: trial.setup, turns: [], result: trial.summary() })
  }

  for (const pearls of wallets) {
    for (const second of ['coral', 'spore'] as const) {
      for (const layout of positions) {
        for (const seed of schoolSeeds) {
          record(layout, defense(seed, pearls, layout, second))
        }
      }
    }
  }

  // At 230, two max-level Corals and two Anemones fit, but a third
  // Anemone bought first delays the second Coral's final upgrade.
  for (const layout of positions) {
    for (const seed of schoolSeeds) {
      record(layout + ' damage first', defense(seed, 230, layout, 'coral', 'damage'))
    }
  }
  for (const guard of ['south', 'forecast'] as const) {
    for (const seed of schoolSeeds) {
      record('split damage first ' + guard, defense(seed, 230, 'split', 'coral', 'damage', guard))
    }
  }

  for (const pearls of [169, 199, 200]) {
    for (const seed of schoolSeeds) {
      record('original', opening(seed, pearls, false))
      record('moved', opening(seed, pearls, true))
    }
  }
  console.log(JSON.stringify({ schema: 1, records }))
}
