// Internal comparison of all three-species investments. Use the same six
// starting orders and same stretches of water for every team. Four schedules
// select an example, then four others and shifted banks test that choice.
import { readFileSync } from 'node:fs'
import { seeded32 } from '../../../src/random.ts'
import { rooted, speciesIds, type Species } from '../../../src/species.ts'
import { attempt, rules, type Comparison } from './emberBalance.ts'
import { training, holdout } from './buildSearch.ts'
import { nearby } from './toleranceStudy.ts'
import type { Plan } from './strategyStudy.ts'

export type Team = [Species, Species, Species]

export function* trios(): Generator<Team> {
  for (let a = 0; a < speciesIds.length - 2; a++) {
    for (let b = a + 1; b < speciesIds.length - 1; b++) {
      for (let c = b + 1; c < speciesIds.length; c++) {
        yield [speciesIds[a], speciesIds[b], speciesIds[c]]
      }
    }
  }
}

const stretches = {
  inlet:  [[-27, 2], [-28, 0], [-26, 4], [-29, 2], [-25, 2], [-27, 0]],
  center: [[-5, 0], [-9, 0], [-3, 0], [-7, 0], [-1, 0], [-8, 1.5]],
  finish: [[29, -1], [30, -4], [31, -1], [28, -2], [27, -1], [30, 0.5]],
  both:   [[-27, 2], [29, -1], [30, -4], [-28, 0], [31, -1], [-26, 4]],
  stages: [[30, -4], [-27, 2], [-5, 0], [29, -1], [-28, 0], [-9, 0]],
  rims:   [[-18, -10], [-20.5, 14], [29, -1], [-18, -14], [-20, 18], [30, -4]],
}
const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]
const upgrades = [[3, 1, 2], [2, 2, 2]]

export function* layouts(team: Team): Generator<Plan> {
  for (const [name, places] of Object.entries(stretches)) {
    for (const levels of upgrades) {
      for (const order of orders) {
        yield {
          name,
          plants: places.map(([x, z], i) => [team[order[i % 3]], x, z, levels[i] ?? 3]),
          inCombat: true,
        }
      }
    }
  }
}

export function evaluate(team: Team, plan: Plan, seeds: number[], pearls: number, rules: Comparison, muted?: Species) {
  let wins = 0
  let health = 0
  let kills = 0
  let perfect = 0
  let complete = 0
  for (const seed of seeds) {
    const { result } = attempt(plan, seed, pearls, rules, muted)
    const planted = team.every(k => result.actions.some(action => action.startsWith('plant ' + k + ' ')))
    if (planted) {
      complete++
      if (result.status === 'won') {
        wins++
        health += result.health
        if (result.health === 10) {
          perfect++
        }
      }
    }
    kills += result.waves.reduce((sum, w) => sum + w.kills, 0)
  }
  return { wins, health, kills, perfect, complete }
}

type Score = ReturnType<typeof evaluate>
function better(a: Score, b: Score) {
  return a.wins - b.wins || a.health - b.health || a.kills - b.kills
}

// Save each result as it finishes so a later version can be tested on the
// same examples. Never select the best plan using a held-out score.
export function compare(team: Team, pearls: number, rules: Comparison, samples: number) {
  let best: { plan: Plan; score: Score } | undefined
  let layoutsTried = 0
  let clears = 0
  let openings = 0
  const goodBanks = new Set<string>()
  for (const plan of layouts(team)) {
    const score = evaluate(team, plan, training, pearls, rules)
    if (!best || better(score, best.score) > 0) {
      best = { plan, score }
    }
    layoutsTried++
    clears += score.wins
    if (score.wins >= training.length / 2) {
      openings++
      goodBanks.add(plan.name)
    }
  }
  const plan = best!.plan
  const validation = evaluate(team, plan, holdout, pearls, rules)
  const muted = team.map(kind => evaluate(team, plan, holdout, pearls, rules, kind))
  const random = seeded32(98531)
  const shifts = Array.from({ length: samples }, () => evaluate(team, nearby(plan, random), holdout, pearls, rules))
  return { team, pearls, rules, layoutsTried, trainingClears: clears, openings, goodBanks: [...goodBanks],
    plan, training: best!.score, validation, muted, shifts }
}

type ComparisonRow = ReturnType<typeof compare>

export function summarizeTeams(rows: ComparisonRow[]) {
  const examples = new Set(rows.map(r => r.team.slice().sort().join(',')))
  if (!rows.length || examples.size !== rows.length || rows.some(r =>
      r.rules !== rows[0].rules || r.pearls !== rows[0].pearls ||
      !r.shifts.length || r.shifts.length !== rows[0].shifts.length)) {
    throw new Error('Compare unique teams with one ruleset, budget and the same nonzero sample count.')
  }

  const reliable = rows.filter(row => {
    const wins = row.shifts.reduce((total, shift) => total + shift.wins, 0)
    return row.validation.wins * 2 >= holdout.length && wins * 2 >= row.shifts.length * holdout.length
  })
  // The muted team buys the same plants. If its total falls, the original
  // plant helped that plan. An unchanged total says little about other plans.
  const mattered = (row: ComparisonRow, kind: Species) =>
    row.muted[row.team.indexOf(kind)].wins < row.validation.wins
  const joint = reliable.filter(r => r.team.every(kind => mattered(r, kind)))
  const summarize = (team: Team) => team.join('/')
  return {
    rules: rows[0].rules, pearls: rows[0].pearls, teams: rows.length, reliable: reliable.length,
    recruitsOnly: reliable.filter(r => r.team.every(rooted)).length, allThree: joint.length,
    species: speciesIds.map(kind => ({
      kind, tried: rows.filter(r => r.team.includes(kind)).length,
      reliable: reliable.filter(r => r.team.includes(kind)).length,
      contributed: reliable.filter(r => r.team.includes(kind) && mattered(r, kind)).length,
      allThree: joint.filter(r => r.team.includes(kind)).length,
    })),
    joint: joint.map(r => summarize(r.team)),
    missed: rows.filter(r => !reliable.includes(r)).map(r => summarize(r.team)),
  }
}

if (import.meta.main && process.argv[2] === 'report') {
  const files = process.argv.slice(3)
  if (!files.length) {
    throw new Error('Pass one or more JSONL result files.')
  }
  const groups = new Map<string, ComparisonRow[]>()
  for (const file of files) {
    for (const line of readFileSync(file, 'utf8').trim().split('\n')) {
      const row: ComparisonRow = JSON.parse(line)
      const key = row.rules + '/' + row.pearls
      const group = groups.get(key) ?? []
      group.push(row)
      groups.set(key, group)
    }
  }
  console.log(JSON.stringify([...groups.values()].map(summarizeTeams), null, 2))
} else if (import.meta.main) {
  const settings = process.argv[2]?.split(',') ?? ['current']
  const pearls = Number(process.argv[3] ?? 155)
  const samples = Number(process.argv[4] ?? 4)
  const match = process.argv[5]
  if (settings.some(rule => !rules.includes(rule as Comparison)) ||
      !Number.isSafeInteger(pearls) || pearls < 35 || !Number.isSafeInteger(samples) || samples < 1) {
    throw new Error('Use rules, opening pearls, number of shifted boards and an optional species or trio.')
  }

  const teams = [...trios()].filter(team => !match || team.includes(match as Species) || match === team.join(','))
  if (!teams.length) {
    throw new Error('Choose a species or a comma-separated trio in roster order.')
  }
  for (const team of teams) {
    for (const rule of settings) {
      const row = compare(team, pearls, rule as Comparison, samples)
      console.log(JSON.stringify(row))
      console.error(new Date().toISOString(), rule, team.join('/'), row.openings, row.validation.wins, row.muted.map(s => s.wins).join('/'))
    }
  }
}
