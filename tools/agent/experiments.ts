/// <reference lib="es2024.collection" />
import { currentCombatVersion, type CombatVersion, type ReefId } from '../../src/expeditionTypes.ts'
import { shellReward } from '../../src/rewards.ts'
import { Trial, type Setup } from './play.ts'
import type { Rating } from './rating.ts'
import type { TurnLog } from './codex.ts'

// The three-reef studies and older recordings use the original eight draws.
export const schoolSeeds = [106, 963, 2654435761, 2027808452, 774553834, 147926525, 2563011894, 3633418778]

// Flipping the high bit of a seeded32 draw swaps every binary school choice.
// These pairs cover all 32 schedules once on each of the four variable reefs.
const paired = [106, 963, 1, 3, 5, 9, 11, 13, 17, 24, 225, 266, 274, 1585, 2268, 57363]
const fullSeeds = [...paired, ...paired.map(seed => seed + 0x80000000)]

export function seedsForSchools(version: CombatVersion = currentCombatVersion, reef?: ReefId) {
  if (reef === 'temple') {
    return [106]
  }
  return version < 3 ? schoolSeeds : fullSeeds
}

export type RecordOfPlay = {
  build: string
  player: string
  strategy: string
  setup: Setup
  turns: TurnLog[]
  result: ReturnType<Trial['summary']>
  error?: string
  rating?: Rating
  checkpoint?: number
}

// Recorded games predate both the Ember opening blessing and the split wallets.
// Live trials resolve these defaults in the Expedition constructor instead.
export function recordedSetup(setup: Setup): Setup {
  return {
    ...setup,
    combatVersion: setup.combatVersion ?? 1,
    shopCurrency: setup.shopCurrency ?? 'pearls',
  }
}

export const ember: Omit<Setup, 'seed'> = {
  reef: 'ember', combatVersion: 3, roster: ['coral', 'spore', 'anemone'], catalysts: [], pearls: 165,
}

// Replant both final guards in v3 so each side pays the same relocation fee.
// The south guard returns to its original spot. Earlier trials sold for free.
export function guard(trial: Trial, north: boolean) {
  const { game } = trial.run
  const coral = () => game.turrets.find(t => t.kind === 'coral')!.id
  if (game.openingBlessing) {
    trial.act('bless power')
  }
  for (const command of ['plant spore 29 -1', 'upgrade 1', 'upgrade 1', 'plant anemone 31 -1']) {
    trial.act(command)
  }
  if (game.combatVersion < 3) {
    trial.act('upgrade 2')
  }
  while (trial.phase === 'build') {
    if (game.wave === 2) {
      trial.act('plant coral -23 16')
    }
    const replant = game.wave === game.waveCount && (north || game.combatVersion >= 3)
    if (replant) {
      trial.act('sell ' + coral())
      trial.act(north ? 'plant coral -17 -12' : 'plant coral -23 16')
    }
    if (game.wave === 3 || replant) {
      trial.act('upgrade ' + coral())
    }
    trial.act('go')
    if (game.phase === 'reward') {
      trial.act(game.wave === 3 ? 'bless reach' : 'bless power')
    }
  }
}

export function replay(setup: Setup, actions: string[]) {
  const trial = new Trial(setup)
  for (const action of actions) {
    trial.act(action)
  }
  return trial
}

export function report(records: RecordOfPlay[]) {
  const summaries = []
  const waves = []
  for (const group of Map.groupBy(records, r => {
    const { seed, ...conditions } = r.setup
    return JSON.stringify([r.build, r.player, r.strategy, r.checkpoint, conditions])
  }).values()) {
    const { build, player, strategy, setup, checkpoint } = group[0]
    const { seed, ...conditions } = setup
    const finished = group.filter(r => r.result.status !== 'unfinished')
    const wins = finished.filter(r => r.result.status === 'won')
    const ratings = finished.flatMap(r => r.rating ? [r.rating] : [])
    const mean = (key: 'variety' | 'replay') =>
      +(ratings.reduce((sum, rating) => sum + rating[key], 0) / ratings.length).toFixed(2)
    const id: number = summaries.length + 1
    summaries.push({
      id, build, player, strategy, setup: JSON.stringify(conditions), trials: group.length,
      wins: wins.length, losses: finished.length - wins.length, unfinished: group.length - finished.length,
      winRate: finished.length ? Math.round(100 * wins.length / finished.length) + '%' : '—',
      seeds: new Set(finished.map(r => r.setup.seed)).size,
      ...(checkpoint && { checkpoint }),
      ...(ratings.length && { rated: ratings.length, variety: mean('variety'), replay: mean('replay') }),
    })

    for (const [wave, rows] of Map.groupBy(group.flatMap(r => r.result.waves), w => w.reef + ' ' + w.wave)) {
      const settled = rows.filter(w => w.status !== 'playing')
      const clear = settled.filter(w => w.status === 'cleared')
      const leaks: Record<string, number> = {}
      for (const w of settled) {
        for (const [key, count] of Object.entries(w.leaks)) {
          leaks[key] = (leaks[key] ?? 0) + count
        }
      }
      const average = (sum: number, n: number) => n ? +(sum / n).toFixed(1) : null
      waves.push({ id, wave, starts: rows.length, clears: clear.length, losses: settled.length - clear.length,
        incomplete: rows.length - settled.length, closeClears: clear.filter(w => w.hpAfter <= 2).length,
        meanDamage: average(settled.reduce((sum, w) => sum + w.hpBefore - w.hpAfter, 0), settled.length),
        meanUnspent: average(rows.reduce((sum, w) => sum + w.pearlsBefore, 0), rows.length),
        leaks: Object.entries(leaks).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ×' + n).join(', '),
      })
    }
  }
  return { summaries, waves }
}

// Swimmers, shots and turrets share a transient ID sequence. Rebind commands
// to planted identities so a different school can't redirect an upgrade.
export function sweep(record: RecordOfPlay, withoutMutations = false) {
  const { result } = record
  const setup = recordedSetup(record.setup)
  if (!setup.reef || result.status !== 'won') {
    throw new Error('Sweep requires a completed winning single-reef defense.')
  }
  const source = new Trial(setup)
  const moves = result.actions.map(action => {
    const [verb, id, ...args] = action.split(/\s+/)
    const plant = ['upgrade', 'sell', 'target', 'tide'].includes(verb)
      ? source.run.game.turrets.find(t => t.id === Number(id))?.plantId : undefined
    source.act(action)
    return { action, verb, plant, args }
  })
  if (JSON.stringify(source.summary()) !== JSON.stringify(result)) {
    throw new Error('Original defense diverged on this build. Check replay first.')
  }

  const seeds = setup.reef === 'temple' ? [setup.seed] : seedsForSchools(setup.combatVersion)
  return seeds.map(seed => {
    const trial = new Trial({ ...setup, seed, ...(withoutMutations && { mutations: [] }) })
    let error: string | undefined
    for (const { action, verb, plant, args } of moves) {
      if (trial.phase === 'lost' || trial.phase === 'won') {
        break
      }
      const id = trial.run.game.turrets.find(t => t.plantId === plant)?.id
      try {
        trial.act(plant === undefined ? action : [verb, id, ...args].join(' '))
      } catch (cause) {
        error = String(cause)
        break
      }
    }

    return {
      build: record.build, player: 'fixed ' + record.player, strategy: record.strategy,
      setup: trial.setup, turns: [], result: trial.summary(), error,
    }
  })
}

// Stop before the wave starts. Reviewers can inspect the placements, start
// real-time combat or take over from here without touching a player save.
export function waveSnapshot(record: RecordOfPlay, index: number) {
  const trial = new Trial(recordedSetup(record.setup))
  for (const action of record.result.actions) {
    if (trial.waves.length === index && trial.phase === 'build' && (action === 'go' || action === 'start')) {
      const expected = record.result.waves[index]
      const { game } = trial.run
      if (game.map.id !== expected.reef || game.wave !== expected.wave ||
          game.encounterId !== expected.encounter || game.pearls !== expected.pearlsBefore || game.health !== expected.hpBefore) {
        throw new Error('The current build diverged from this recording before wave start.')
      }
      const saved = trial.run.snapshot()!
      // Isolated trials skip earlier reefs. Browser review imports a campaign
      // save, where Kelp's shell cannot be spent until after Ember.
      if (trial.setup.reef === 'ember' && game.combatVersion >= 3 && saved.colony.shells === 0) {
        saved.colony.shells = shellReward('kelp', game.combatVersion)
      }
      return saved
    }
    trial.act(action)
  }
  throw new Error('No recorded start for that wave.')
}
