// For each earned Ember opening, compare a mixed plan to the same sites
// filled by a single available species. Silence one species at a time to
// distinguish an essential partner from an idle plant on a winning board.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { seeded32 } from '../../../src/random.ts'
import type { Species } from '../../../src/species.ts'
import { recordedSetup } from '../experiments.ts'
import { Trial } from '../play.ts'
import { readExamples, summarizeRosters, type playRoster } from './rosterReplay.ts'
import { defendEmber, type Plan } from './strategyStudy.ts'
import { nearby } from './toleranceStudy.ts'

type Draw = ReturnType<typeof playRoster>

export function comparePlants(draw: Draw, plans: Map<string, Plan>) {
  const { setup, arrival, prefix, options } = draw
  if (!arrival) {
    return []
  }

  const { roster } = arrival
  assert.ok(prefix.every(cmd => !/^(buy|evolve) /.test(cmd) || roster.some(k => cmd.endsWith(' ' + k))),
    'Use the recruit-only draft. Mutations and support would change this opening.')
  return options.map(option => {
    const plan = nearby(plans.get(option.team)!, seeded32(setup.seed ^ 0x453ed98a))

    function play(mute?: Species, solo?: Species) {
      const trial = new Trial({ ...recordedSetup(setup), ...arrival, reef: 'ember' })
      const variant: Plan = solo ? {
        ...plan,
        plants: plan.plants.map(([, x, z, level]) => [solo, x, z, level]),
      } : plan
      const { result } = defendEmber(trial, variant, { offset: 0, spacing: 1.35 }, mute)

      if (!mute && !solo) {
        assert.deepEqual([result.status === 'won', result.wave, result.health],
          [option.won, option.wave, option.health], 'The earned opening no longer matches the recorded battle.')
        assert.deepEqual(result.actions, option.actions)
      }
      return result.status === 'won'
    }

    const won = play() && option.planted
    const members = roster.filter(k => k !== option.omit)
    const essential = won ? members.filter(k => !play(k)) : []
    const replacements = roster.filter(k => play(undefined, k))
    return { team: option.team, won, essential, replacements }
  })
}

export function compareRosters(draws: Draw[], plans: Map<string, Plan>) {
  const report = summarizeRosters(draws)
  const byDraw = draws.map(draw => comparePlants(draw, plans))
  const all = byDraw.flat()
  const wins = all.filter(o => o.won)
  const joint = wins.filter(o => o.essential.length === 3)
  const distinct = wins.filter(o => !o.replacements.length)
  const both = joint.filter(o => !o.replacements.length)
  return {
    ...report, attempts: all.length, wins: wins.length, allThreeNeeded: joint.length,
    noReplacement: distinct.length, both: both.length,
    teamsPassingBoth: new Set(both.map(o => o.team)).size,
    drawsPassingBoth: byDraw.filter(rows => rows.some(o => o.essential.length === 3 && !o.replacements.length)).length,
    drawsWithNoSoloWin: byDraw.filter(rows => rows.some(o => o.won) && rows.every(o => !o.replacements.length)).length,
  }
}

if (import.meta.main) {
  const [, , examples, file] = process.argv
  if (!examples || !file) {
    throw new Error('Pass a roster study JSONL and its recruit-only roster replay JSONL.')
  }
  const read = (name: string) => readFileSync(name, 'utf8').trim().split('\n').map(line => JSON.parse(line))
  const draws: Draw[] = read(file)
  const version = draws[0]?.setup.combatVersion
  if (version !== 1 && version !== 2) {
    throw new Error('Use a short expedition replay with combat version 1 or 2.')
  }
  console.log(JSON.stringify(compareRosters(draws, readExamples(read(examples), version))))
}
