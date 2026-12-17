import { readEvents, directory } from './playtestStore.mjs'
import { placementReport, summarize } from '../src/playtestReport.ts'
import { reefReport } from './reefReport.ts'

const options = process.argv.slice(2)
function value(name) {
  return options.find(arg => arg.startsWith('--' + name + '='))?.split('=')[1]
}
const mode = value('mode') ?? 'campaign'
const reef = value('reef')
const placements = options.includes('--placements')
const balance = options.includes('--balance')
const log = await readEvents(undefined, { mode, build: value('build'), run: value('run'), overview: balance || placements })
const events = reef ? log.filter(e => e.reef === reef) : log
if (placements) {
  const report = placementReport(events)
  if (options.includes('--json')) {
    console.log(JSON.stringify(report))
  } else if (report.totals.length) {
    console.table(report.totals)
    if (report.reasons.length) console.table(report.reasons)
  } else {
    console.log('No placements with a recorded input method in this selection.')
  }
} else if (balance) {
  const rows = reefReport(log).filter(row => !reef || row.reef === reef)
  if (options.includes('--json')) {
    console.log(JSON.stringify(rows))
  } else {
    const shops = []
    console.table(rows.map(({
      run, builds, fired, recruits, shellsIn, shellsLeft, visited, purchases, refreshes, freeRefreshes, repairs, ...row
    }) => {
      const id = run.slice(0, 8)
      if (shellsIn !== undefined) {
        shops.push({ run: id, reef: row.reef, shellsIn, shellsLeft, visited, purchases, refreshes, freeRefreshes, repairs })
      }
      return { run: id, ...row, fired: fired.join(' '), builds: builds.join(' ') }
    }))
    console.log('Peak counts simultaneous turrets. Opening is the budget before planting, including any early blessing.')
    if (shops.length) {
      console.log('Unspent shells carry to the next shop. Only reefs with a shop stop appear here.')
      console.table(shops)
    }
    const followups = rows.flatMap(({ run, reef, recruits }) => (recruits ?? []).map(item => ({
      run: run.slice(0, 8), reef, recruit: item.kind, fired: item.fired,
      offered: item.offered.join(' '), affordable: item.affordable.join(' '),
      acquired: item.acquired.join(' '), triggered: item.triggered.join(' '),
    })))
    if (followups.length) {
      console.log('Paid recruits and later mutations requiring them, through the end of the recorded expedition.')
      console.table(followups)
    }
  }
} else if (options.includes('--json')) {
  console.log(JSON.stringify(events))
} else {
  const report = summarize(events)
  console.log(directory)
  console.log(mode, report.runs, 'runs,', report.wins, 'wins')
  console.log('Builds', [...new Set(events.map(e => e.build))].join(', '))
  if (events.length) {
    console.table(report.reefs)
    console.table(report.waves)
    console.table(report.arsenal)
    console.table(report.effects)
    console.table(report.pairs)
    if (options.includes('--pairs')) console.table(report.combinations)
    console.log('Pair counts are per run except contacts. Offered means the other species was already recruited.')
    console.log('Unfinished attempts are separate from defeats. No observed contacts cannot establish impossibility.')
    console.table(events.filter(e => e.type === 'flag' || e.type === 'end' && ['seed', 'stranded'].includes(e.result))
      .map(({ run, seed, reef, wave, t, result, pearls }) => ({ run, seed, reef, wave, t, result: result ?? 'flag', pearls })))
  }
}
