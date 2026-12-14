// Compare one decision window at a time. Always restore the actual history
// before branching, so a leak never contaminates another wave's comparison.
import { deepStrictEqual } from 'node:assert'
import { readFileSync } from 'node:fs'
import { onRoute, type Game } from '../../../src/game.ts'
import { recordedSetup } from '../experiments.ts'
import { Trial, type Setup } from '../play.ts'
import { spacingError, studyTrial, type Treatment } from './studyReef.ts'

export type StudyRecord = {
  name: string
  treatment?: Treatment
  setup: Setup
  result: ReturnType<Trial['summary']>
}

// An in-memory summary can have optional keys that disappear on disk.
function verify(play: Trial, row: StudyRecord) {
  deepStrictEqual(JSON.parse(JSON.stringify(play.summary())), JSON.parse(JSON.stringify(row.result)))
}

export function recordedTrial(row: StudyRecord, end = row.result.actions.length) {
  const setup = recordedSetup(row.setup)
  const t = row.treatment ? studyTrial(setup, row.treatment) : new Trial(setup)
  for (const action of row.result.actions.slice(0, end)) {
    t.act(action)
  }
  return t
}

export function decisions(row: StudyRecord) {
  const play = recordedTrial(row, 0)
  const changes = row.result.waves.map(wave => ({
    reef: wave.reef, wave: wave.wave, actual: wave.hpAfter,
    handsOff: wave.hpAfter, beforeSale: wave.hpAfter,
    sales: 0, plants: 0, upgrades: 0,
  }))
  for (const [i, action] of row.result.actions.entries()) {
    const verb = action.trim().split(/\s+/)[0]
    if (play.phase === 'wave' && ['sell', 'plant', 'upgrade', 'target'].includes(verb)) {
      const result = changes[play.waves.length - 1]
      if (verb === 'sell' && result.sales === 0) {
        const branch = recordedTrial(row, i)
        branch.act('go')
        result.beforeSale = branch.waves.at(-1)!.hpAfter
      }
      if (verb === 'sell') {
        result.sales++
      } else if (verb === 'plant') {
        result.plants++
      } else if (verb === 'upgrade') {
        result.upgrades++
      }
    }
    if (play.phase === 'build' && verb === 'start') {
      const branch = recordedTrial(row, i)
      branch.act('go')
      changes[play.waves.length].handsOff = branch.waves.at(-1)!.hpAfter
    }
    play.act(action)
  }
  verify(play, row)
  return changes
}

// Isolate the effect of exposure at wave start. Keep investment, target,
// board order and IDs. A fresh object also invalidates cached route anchors.
function shelter(game: Game, treatment?: Treatment) {
  const shifts = []
  for (let x = -2; x <= 2; x += 0.25) {
    for (let z = -2; z <= 2; z += 0.25) {
      const d = Math.hypot(x, z)
      if (d <= 2) {
        shifts.push({ x, z, d })
      }
    }
  }
  shifts.sort((a, b) => a.d - b.d)
  const moved = []
  for (const [i, plant] of game.turrets.entries()) {
    if (!plant.exposed) {
      continue
    }
    game.turrets.splice(i, 1)
    let replacement = plant
    for (const shift of shifts) {
      const p = { x: plant.x + shift.x, z: plant.z + shift.z }
      const gap = game.map.id === 'ember' && treatment && spacingError(game, p, plant.kind, treatment)
      if (!gap && !game.siteError(p) && !onRoute(p, game.map)) {
        replacement = { ...plant, ...p, exposed: false }
        moved.push({ id: plant.id, ...p })
        break
      }
    }
    game.turrets.splice(i, 0, replacement)
  }
  return moved
}

export function exposure(row: StudyRecord) {
  const play = recordedTrial(row, 0)
  const findings = []
  for (const [i, action] of row.result.actions.entries()) {
    const game = play.run.game
    if (play.phase === 'build' && ['start', 'go'].includes(action.trim()) && game.turrets.some(p => p.exposed)) {
      const original = recordedTrial(row, i)
      const alternative = recordedTrial(row, i)
      const moved = shelter(alternative.run.game, row.treatment)
      const finish = (trial: Trial) => {
        trial.act('go')
        const wave = trial.waves.at(-1)!
        return { hp: wave.hpAfter, lost: wave.destroyed, kills: wave.kills }
      }
      findings.push({ reef: game.map.id, wave: game.wave, moved, exposed: game.turrets.filter(p => p.exposed).length,
        original: finish(original), alternative: finish(alternative) })
    }
    play.act(action)
  }
  verify(play, row)
  return findings
}

export function partners(row: StudyRecord) {
  return replayWaves(row, 'species')
}

export function mutationEffects(row: StudyRecord) {
  return replayWaves(row, 'mutation')
}

// Replay one wave from its actual opening, disabling one species or effect.
// Later choices can become unaffordable. Report each skipped command and
// track each planting because attacks also consume combat IDs. A skipped
// purchase must never redirect an upgrade to the next successful purchase.
function replayWaves(row: StudyRecord, mode: 'species' | 'mutation') {
  const play = recordedTrial(row, 0)
  const starts: number[] = []
  const moves = row.result.actions.map((command, i) => {
    const [verb, key, ...args] = command.trim().split(/\s+/)
    const game = play.run.game
    if (play.phase === 'build' && ['start', 'go'].includes(verb)) {
      starts.push(i)
    }
    const target = ['upgrade', 'sell', 'target'].includes(verb) ? Number(key) : undefined
    play.act(command)
    const purchase = verb === 'plant' ? game.turrets.at(-1) : undefined
    return { command, verb, target, planted: purchase?.id, kind: purchase?.kind, args, end: play.phase !== 'wave' }
  })
  verify(play, row)

  return starts.map((i, index) => {
    const wave = row.result.waves[index]
    function branch(muted?: string) {
      const trial = recordedTrial(row, i)
      const { colony, game } = trial.run
      if (muted && mode === 'mutation') {
        // Keep the price paid, the offers seen and all earlier waves intact.
        colony.mutations = colony.mutations.filter(id => id !== muted)
      } else if (muted) {
        const disabled = game.disabled.bind(game)
        game.disabled = turret => turret.kind === muted || disabled(turret)
      }
      return trial
    }
    function measure(muted?: string) {
      const passive = branch(muted)
      passive.act('go')
      const active = branch(muted)
      const skipped: string[] = []
      const ids = new Map(active.run.game.turrets.map(t => [t.id, t.id]))
      for (const move of moves.slice(i)) {
        try {
          const target = move.target === undefined ? undefined : ids.get(move.target)
          if (move.target !== undefined && target === undefined) {
            throw new Error('Original planting was skipped.')
          }
          const command = target === undefined ? move.command : [move.verb, target, ...move.args].join(' ')
          active.act(command)
          if (move.planted !== undefined) {
            ids.set(move.planted, active.run.game.turrets.at(-1)!.id)
          }
        } catch (error) {
          if (!muted) {
            throw error
          }
          skipped.push(move.command + ' — ' + (error as Error).message)
        }
        if (move.end || active.phase !== 'wave') {
          break
        }
      }
      if (active.phase === 'wave') {
        active.act('go')
      }
      const outcome = active.waves.at(-1)!
      return {
        muted, handsOff: passive.waves.at(-1)!.hpAfter, replay: outcome.hpAfter, kills: outcome.kills, skipped,
        ...(mode === 'mutation' && muted && { activations: wave.triggers[muted] ?? 0 }),
      }
    }

    const { game, colony } = branch().run
    const keys = new Set<string>(mode === 'mutation' ? colony.mutations : game.turrets.map(p => p.kind))
    if (mode === 'species') {
      // A rescue can introduce a species that was absent from the opening.
      for (const move of moves.slice(i)) {
        if (move.kind) {
          keys.add(move.kind)
        }
        if (move.end) {
          break
        }
      }
    }
    const control = measure()
    deepStrictEqual(control.replay, wave.hpAfter)
    deepStrictEqual(control.kills, wave.kills)
    return { reef: wave.reef, wave: wave.wave, control, disabled: [...keys].map(measure) }
  })
}

if (import.meta.main) {
  const mode = process.argv[2]
  const check = mode === 'exposure' ? exposure : mode === 'partners' ? partners
    : mode === 'mutations' ? mutationEffects : decisions
  for (const file of process.argv.slice(check === decisions ? 2 : 3)) {
    const input = JSON.parse(readFileSync(file, 'utf8'))
    for (const row of input.records ?? [input]) {
      if (row.result && row.result.status !== 'unfinished') {
        console.log(JSON.stringify({ name: row.name, file, seed: row.setup.seed, changes: check(row) }))
      }
    }
  }
}
