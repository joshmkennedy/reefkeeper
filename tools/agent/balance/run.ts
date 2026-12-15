import { isDeepStrictEqual, parseArgs } from 'node:util'
import { readFileSync, writeFileSync } from 'node:fs'
import { revision } from '../../revision.ts'
import { check } from '../play.ts'
import { scenarios } from './cases.ts'
import { clusterIds, clusterReference, clusterStudy, formatClusterReference } from './cluster.ts'
import { compare, compareLanes, describe, readBaseline, saveBaseline } from './compare.ts'
import { laneReport } from './lane.ts'
import { matrix } from './matrix.ts'
import { runCases } from './simulate.ts'
import { sweepChoices } from './sweep.ts'

const flag = { type: 'boolean' } as const
function main() {
  const { values } = parseArgs({ options: {
    case: { type: 'string' }, reef: { type: 'string' }, sweep: { type: 'string' },
    json: flag, list: flag, accept: flag, check: flag, lanes: flag, team: { type: 'string' }, matrix: flag, cluster: flag,
  } })
  if (values.cluster) {
    check(Object.keys(values).every(k => ['cluster', 'case', 'json', 'check', 'accept'].includes(k)),
      'Use --cluster separately, optionally with --case=ID, --json or --check.')
    check(!values.accept || Object.keys(values).length === 2, 'Use --cluster --accept to record the full Crown study.')
    const file = new URL('./cluster-reference.json', import.meta.url)
    const ids = values.case === undefined ? clusterIds : [values.case]
    const study = clusterStudy(ids)
    const reference = clusterReference(study)
    if (values.accept) {
      writeFileSync(file, formatClusterReference(reference))
      console.log('Recorded', ids.length, 'Crown cluster comparisons.')
      return
    }
    const previous: typeof reference = JSON.parse(readFileSync(file, 'utf8'))
    const sameDraws = isDeepStrictEqual(previous.seeds, study.seeds) && isDeepStrictEqual(previous.schedules, study.schedules)
    const compared = values.case ? ids : new Set([...ids, ...Object.keys(previous.cases)])
    const changed = [...compared].filter(id => !sameDraws || !isDeepStrictEqual(previous.cases[id], reference.cases[id]))
    if (values.json) {
      console.log(JSON.stringify({ build: revision(), changed, ...study }))
    } else {
      console.log('Crown · no Catalysts ·', study.seeds.length, 'schedules per setup')
      console.table(study.results.map(({ id, pearls, spent, wins, clean }) => ({
        id, pearls, spent, wins, clean, priorWins: previous.cases[id]?.wins,
      })))
      console.log(changed.length ? 'Changed · ' + changed.join(', ') : 'All selected results match.')
    }
    if (values.check && changed.length) {
      process.exitCode = 1
    }
    return
  }
  if (values.matrix) {
    check(Object.keys(values).length === 1, 'Use --matrix alone to read the reviewed baseline.')
    process.stdout.write(matrix())
    return
  }
  const selected = scenarios.filter(s => (values.case === undefined || values.case === s.id) &&
    (values.reef === undefined || values.reef === s.reef))
  check(selected.length, 'No matching scenarios. Use npm run balance -- --list.')
  check(!values.accept || Object.keys(values).length === 1,
    'Use --accept alone to replace the complete baseline.')
  check(values.team === undefined || (values.lanes && values.team), 'Use --lanes --team=clam+reed.')
  check(!values.lanes || (!values.case && !values.reef && !values.list && !values.sweep),
    'Use --lanes separately from reef cases.')
  if (values.sweep !== undefined) {
    check(values.case && !values.list && !values.check && ['placements', 'upgrades'].includes(values.sweep),
      'Use --case=ID with --sweep=placements or --sweep=upgrades.')
    const results = sweepChoices(selected[0], values.sweep === 'placements' ? 'placements' : 'upgrades')
    if (values.json) {
      console.log(JSON.stringify({ build: revision(), ...results }))
    } else {
      console.log(selected[0].id, '·', values.sweep, '· no Catalysts')
      console.table(results.summary)
    }
    return
  }
  if (values.list) {
    check(!values.check && !values.json, 'Use --list without --check or --json.')
    for (const s of selected) {
      console.log(s.id, '·', s.question)
    }
    return
  }

  const filtered = values.case || values.reef
  const lanes = filtered ? {} : laneReport(values.team)
  const snapshot = runCases(values.lanes ? [] : selected, revision())
  if (values.accept) {
    saveBaseline({ ...snapshot, lanes })
    writeFileSync(new URL('../../../docs/research/balance-matrix.md', import.meta.url), matrix())
    console.log('Recorded', selected.length, 'cases from', snapshot.build)
    return
  }

  const baseline = readBaseline()
  const ids = values.lanes ? new Set<string>() : filtered ? new Set(selected.map(s => s.id)) : undefined
  const differences = compare(baseline, snapshot, ids)
  const laneChanges = filtered ? [] : compareLanes(baseline.lanes, lanes, values.team)
  if (values.json) {
    console.log(JSON.stringify({ baseline: baseline.build, differences, laneChanges, lanes, ...snapshot }))
  } else {
    const results = Object.values(snapshot.results)
    const waves = results.reduce((n, r) => n + r.waves.length, 0)
    console.log(Object.keys(lanes).length, 'course tests ·', results.length, 'cases ·', waves, 'waves · no Catalysts · reference', baseline.build)
    if (values.team) {
      console.table(Object.entries(lanes).map(([test, { damage, kills, spent, leakedHealth }]) =>
        ({ test, spent, damage, kills, leakedHealth })))
    }
    if (laneChanges.length) {
      console.log(laneChanges.length, 'course measurements changed. Use --lanes --json for every difference.')
      console.table(laneChanges.slice(0, 10))
    }
    if (values.case) {
      const r = results[0]
      console.log(selected[0].question, r.status)
      console.table(r.waves.map(({ at, incoming, budget, spent, pearls, shells, health, seconds, leaks, decisions }) => ({
        at, incoming, budget, spent, pearls, shells, health, seconds, leaks: JSON.stringify(leaks), decisions: decisions.join(', '),
      })))
      for (const c of differences[0]?.changes ?? []) {
        console.log(c.at, c.field, JSON.stringify(c.before), '→', JSON.stringify(c.after))
      }
    }
    if (differences.length) {
      console.log(describe(differences))
    } else if (!laneChanges.length) {
      console.log('All selected results match.')
    }
  }
  if (values.check && (differences.length || laneChanges.length)) {
    process.exitCode = 1
  }
}

try {
  main()
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
