// Kelp spending determines the size of Ember's opening. Compare a switchback
// Coral with a second plant at different banks. Record the pre-shop wallet.
import { setTimeout as pause } from 'node:timers/promises'
import type { Species } from '../../../src/species.ts'
import { schoolSeeds } from '../experiments.ts'
import { Trial } from '../play.ts'
import { observeCombat } from './strategySignals.ts'

// Historical comparisons use the two-wave Temple and single-lane Kelp.
export const originalSpecies: Species[] = ['coral', 'anemone', 'spore', 'sponge', 'maw', 'veil', 'reed', 'clam', 'orchid']
export const shortVersions = [1, 2] as const
export type ShortVersion = typeof shortVersions[number]
export const templeMoves = [
  'plant coral -9 6', 'plant coral 9 -3', 'go', 'bless harvest', 'upgrade 1', 'upgrade 1', 'go',
]

export function arriveAtKelp(seed: number) {
  const t = new Trial({ seed, catalysts: [], combatVersion: 2 })
  for (const action of templeMoves) {
    t.act(action)
  }
  return t
}

export const kelpBanks = {
  gate: [-23, -22], early: [-15, -8], middle: [-9, -9], lower: [-7, 1],
  hairpin: [-7, -15], far: [9, 0], exit: [21, 11], last: [19, 20],
  west: [-10, -9], east: [-8, -9], north: [-9, -10], south: [-9, -8],
}

export function kelpPair(t: Trial, partner: Species, bank: keyof typeof kelpBanks, partnerFirst: boolean) {
  const [x, z] = kelpBanks[bank]
  t.act('plant coral -10 -5')
  t.act('plant ' + partner + ' ' + x + ' ' + z)
  const towers = [...t.run.game.turrets]
  if (partnerFirst) {
    towers.reverse()
  }
  while (t.phase === 'build') {
    const game = t.run.game
    for (const tower of towers) {
      while (tower.level < 3 && game.pearls >= game.upgradeCost(tower)) {
        t.act('upgrade ' + tower.id)
      }
    }
    t.act('go')
    if (game.phase === 'reward') {
      t.act(game.wave === 1 ? 'bless harvest' : 'bless restore')
    }
  }
}

if (import.meta.main) {
  const deadline = Date.parse(process.argv[2])
  const pearls = arriveAtKelp(106).run.colony.pearls
  for (const partner of originalSpecies) {
    for (const bank of Object.keys(kelpBanks) as (keyof typeof kelpBanks)[]) {
      if (!(Date.now() < deadline)) {
        throw new Error('Supply a future ISO deadline.')
      }
      for (const partnerFirst of [false, true]) {
        for (const seed of schoolSeeds) {
          const roster: Species[] = partner === 'coral' ? ['coral'] : ['coral', partner]
          const t = new Trial({ seed, reef: 'kelp', pearls, catalysts: [], roster, combatVersion: 2 })
          const signals = observeCombat(t)
          kelpPair(t, partner, bank, partnerFirst)
          console.log(JSON.stringify({ name: partner, bank, partnerFirst, setup: t.setup, signals, result: t.summary() }))
        }
      }
      await pause(900)
    }
    console.error(new Date().toISOString(), partner)
  }
}
