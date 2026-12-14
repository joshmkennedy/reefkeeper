/// <reference lib="es2024.collection" />
import { Trial, type Setup } from './play.ts'
import type { Rating } from './rating.ts'
import type { TurnLog } from './codex.ts'

// Exactly one instance of each current schedule on BOTH Kelp and Ember.
export const schoolSeeds = [106, 963, 2654435761, 2027808452, 774553834, 147926525, 2563011894, 3633418778]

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
  reef: 'ember', roster: ['coral', 'spore', 'anemone'], catalysts: [], pearls: 165,
}

// Keep both arms identical through wave two. Move only the final guard.
// Resolve turret IDs from the board since swimmers and shots also consume IDs.
export function guard(trial: Trial, north: boolean) {
  for (const command of ['plant spore 29 -1', 'upgrade 1', 'upgrade 1', 'plant anemone 31 -1',
    'upgrade 2', 'go', 'plant coral -23 16', 'go']) {
    if (trial.phase === 'reward') {
      trial.act('bless power')
    }
    trial.act(command)
    if (trial.phase === 'lost') {
      return
    }
  }
  trial.act('bless power')
  const coral = () => trial.run.game.turrets.find(t => t.kind === 'coral')!.id
  if (north) {
    trial.act('sell ' + coral())
    trial.act('plant coral -17 -12')
  }
  trial.act('upgrade ' + coral())
  trial.act('go')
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

  const seeds = setup.reef === 'temple' ? [setup.seed] : schoolSeeds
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
      return trial.run.snapshot()!
    }
    trial.act(action)
  }
  throw new Error('No recorded start for that wave.')
}
