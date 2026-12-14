import { readEvents, directory } from './playtestStore.mjs'
import { summarize } from '../src/playtestReport.ts'

const options = process.argv.slice(2)
function value(name) {
  return options.find(arg => arg.startsWith('--' + name + '='))?.split('=')[1]
}
const mode = value('mode') ?? 'campaign'
const log = await readEvents(undefined, { mode, build: value('build'), run: value('run') })
const events = value('reef') ? log.filter(e => e.reef === value('reef')) : log
if (options.includes('--json')) {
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
