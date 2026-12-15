import { mkdirSync, mkdtempSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { combatVersions, expeditionRoute } from '../../src/expeditionTypes.ts'
import { catalystIds } from '../../src/lineage.ts'
import { revision } from '../revision.ts'
import { paceReport } from './pace.ts'
import { board } from './board.ts'
import { decisionLimit, playModel, withCodex, type Player, type TurnLog } from './codex.ts'
import { ember, guard, recordedSetup, replay, report, seedsForSchools, sweep, type RecordOfPlay } from './experiments.ts'
import { check, Trial, type Setup, type TrialOptions } from './play.ts'

const help = `npm run arena -- COMMAND [options]
  pace                  Compare waiting, compact and spread purchases on fixed reefs (offline)
  bench                 Offline Ember comparison on all 32 five-wave schedules
  codex                 Run live OpenAI players. Uses the signed-in Codex account.
  board                 Inspect a setup, optionally after --moves="plant coral -4 -1; go"
  report FILE...        Compare result files without model calls
  sweep FILE            Try winning reef defenses on all schedules, optionally --without-mutations
  replay FILE           Run the recorded actions against the current game, offline

Defaults for codex: one full expedition, fresh random draw, gpt-6.3-astra, low effort.
  --models=gpt-6.3-astra  --efforts=low,high  --strategy="..." (repeatable)
  --seeds=random, --seeds=106,963 or --seeds=schools  --repeat=1  --dry-run
  --limit=114            Full expedition decision limit, 171 with checkpoints. Shorter tests use 24 or 36.
  --rate                 Ask about variety, replay and a specific alternative after each game
  --checkpoint=26        Pause each wave at 26 seconds for another player decision
For pace: --reef=ember --seeds=106,2147483754 --pearls=165 --roster=coral,maw,clam --json
For pace, board and codex: --catalysts=none (default), --catalysts=all or --catalysts=resilience,tidalShift
For board and codex: --combat=${combatVersions.join('|')} --opener=coral|drum|urchin
Isolated reef: --reef=temple|kelp|ember|mirror|crown --roster=coral,spore,anemone --pearls=165 --health=10 --mutations=pressureBloom --supports=reach,power
Results: --json for machine-readable output. See docs/agent-playtesting.md.`

const str = { type: 'string' } as const
const bool = { type: 'boolean' } as const
const list = (value: string) => value.split(',').map(s => s.trim())
const message = (error: unknown) => error instanceof Error ? error.message : String(error)

async function main() {
  const [command, ...args] = process.argv.slice(2)
  if (!command || command === '--help' || command === 'help') {
    console.log(help)
    return
  }
  const live = command === 'codex'
  const pace = command === 'pace'
  const inspect = command === 'board'
  const input = ['report', 'replay', 'sweep'].includes(command)
  check(live || pace || inspect || input || command === 'bench', help)

  const setupOptions = { seeds: str, reef: str, pearls: str, health: str, opener: str, roster: str, mutations: str, supports: str, catalysts: str, combat: str }
  const modelOptions = { rate: bool, checkpoint: str, models: str, efforts: str,
    strategy: { ...str, multiple: true }, repeat: str, limit: str, 'dry-run': bool } as const
  const { values, positionals } = parseArgs({ args, allowPositionals: input, options: {
    json: bool, moves: str, 'without-mutations': bool, ...setupOptions, ...modelOptions,
  } })
  for (const key of Object.keys(values)) {
    const permitted = key === 'json' || (command === 'sweep' && key === 'without-mutations') || (inspect && key === 'moves') ||
      (pace && ['reef', 'seeds', 'pearls', 'roster', 'catalysts'].includes(key)) ||
      ((live || inspect) && key in setupOptions) || (live && key in modelOptions)
    check(permitted, 'Unexpected option for ' + command + ' --' + key)
  }
  const print = (data: unknown) => console.log(JSON.stringify(data, null, values.json ? 0 : 2))
  if (input) {
    check(positionals.length > 0, 'Provide an arena JSON file.')
    const records: RecordOfPlay[] = positionals.flatMap(path => {
      const data = JSON.parse(readFileSync(path, 'utf8'))
      check(data.schema === 1 && Array.isArray(data.records), 'Expected an arena report.')
      for (const record of data.records) {
        record.setup = recordedSetup(record.setup)
      }
      return data.records
    })
    if (command === 'report') {
      display(records, !!values.json)
    } else if (command === 'sweep') {
      const winners = records.filter(r => r.setup.reef && r.result.status === 'won')
      check(winners.length, 'No winning isolated reef defenses to sweep.')
      const results = winners.flatMap((r, i) => sweep({ ...r, strategy: (i + 1) + ' · ' + r.strategy }, values['without-mutations']))
      display(results, !!values.json)
      if (results.some(r => r.error)) {
        console.error('Some move sequences became illegal. Those trials are unfinished.')
        process.exitCode = 1
      }
    } else {
      const build = revision()
      for (const record of records) {
        const { setup, result, player, strategy } = record
        try {
          const current = replay(setup, result.actions).summary()
          print({ player, strategy, seed: setup.seed, originalBuild: record.build, build,
            matches: JSON.stringify(current) === JSON.stringify(result), before: result.health, current })
        } catch (error) {
          print({ player, strategy, seed: setup.seed, diverged: message(error) })
          process.exitCode = 1
        }
      }
    }
    return
  }

  const selection = command === 'bench' ? 'schools' : values.seeds ?? (live ? 'random' : '106')
  const catalysts = values.catalysts === 'all' ? catalystIds.slice()
    : !values.catalysts || values.catalysts === 'none' ? [] : list(values.catalysts) as Setup['catalysts']
  const combatVersion = values.combat === undefined ? undefined : Number(values.combat) as Setup['combatVersion']
  const reef = values.reef as Setup['reef']
  const seeds = selection === 'schools' ? seedsForSchools(combatVersion, reef)
    : selection === 'random' ? [undefined] : list(selection).map(Number)
  check(new Set(seeds).size === seeds.length && !values.seeds?.split(',').some(s => !s.trim()), 'Use distinct seeds.')
  if (pace) {
    check(reef === undefined || expeditionRoute.includes(reef), 'Unknown reef.')
    check(reef || (values.roster === undefined && values.pearls === undefined), 'Custom pace conditions need --reef.')
    check(seeds.every(seed => seed !== undefined), 'Use numeric seeds for a repeatable comparison.')
    const results = paceReport(seeds, reef, {
      catalysts,
      pearls: values.pearls === undefined ? undefined : Number(values.pearls),
      roster: values.roster === undefined ? undefined : list(values.roster) as Setup['roster'],
    })
    if (values.json) {
      print({ build: revision(), catalysts, results })
    } else {
      console.log('Catalysts · ' + (catalysts.join(', ') || 'none'))
      for (const result of results) {
        console.log(result.name, result.wins + '/' + result.attempts.length, 'cleared')
        console.table(result.summary)
      }
    }
    return
  }

  const setups = seeds.map(seed => {
    const setup = command === 'bench' ? { ...ember, seed } : {
      seed, catalysts, reef, combatVersion,
      ...(values.opener !== undefined && { opener: values.opener as Setup['opener'] }),
      ...(values.pearls !== undefined && { pearls: Number(values.pearls) }),
      ...(values.health !== undefined && { health: Number(values.health) }),
      ...(values.roster !== undefined && { roster: list(values.roster) as Setup['roster'] }),
      ...(values.mutations !== undefined && { mutations: list(values.mutations) }),
      ...(values.supports !== undefined && { supports: list(values.supports) }),
    }
    // Validate without consuming a random campaign draw, even for a dry run.
    new Trial({ ...setup, seed: setup.seed ?? 0 })
    return setup
  })
  if (inspect) {
    check(setups.length === 1, 'Use one seed for board.')
    const { seed } = setups[0]
    check(seed !== undefined, 'Use a numeric seed for repeatable board inspection.')
    const trial = replay({ ...setups[0], seed }, (values.moves ?? '').split(';').map(s => s.trim()).filter(Boolean))
    print({ ...board(trial), catalysts: trial.setup.catalysts })
    return
  }

  const repeats = Number(values.repeat ?? 1)
  const checkpoint = values.checkpoint === undefined ? undefined : Number(values.checkpoint)
  check(checkpoint === undefined || (checkpoint > 0 && checkpoint < 180), 'Use a checkpoint between 0 and 180 seconds.')
  const limit = Number(values.limit ?? decisionLimit(setups[0], checkpoint))
  check(Number.isSafeInteger(repeats) && repeats > 0 && Number.isSafeInteger(limit) && limit > 0, 'Use positive integer limits.')
  const players: Player[] = []
  if (live) {
    for (const model of list(values.models ?? 'gpt-6.3-astra')) {
      check(/^gpt-[a-z0-9.-]+$/.test(model), 'Use an OpenAI GPT model.')
      for (const effort of list(values.efforts ?? 'low')) {
        check(['minimal','low','medium','high','xhigh','max','ultra','persistent'].includes(effort), 'Invalid effort.')
        players.push({ model, effort: effort as Player['effort'] })
      }
    }
  }
  const strategies = live ? values.strategy ?? ['Choose your own approach.'] : ['north', 'south']
  const count = repeats * setups.length * strategies.length * (players.length || 1)
  const plan = { trials: count, maxModelCalls: live ? count * (limit + Number(!!values.rate)) : 0,
    rate: !!values.rate, checkpoint, players, strategies, setups, repeats,
    seedMode: selection === 'random' ? 'random' : 'fixed' }
  if (values['dry-run']) {
    print(plan)
    return
  }

  const base = join(homedir(), '.local', 'share', 'reefkeeper', 'agents')
  mkdirSync(base, { recursive: true, mode: 0o700 })
  const file = join(mkdtempSync(join(base, new Date().toISOString().replaceAll(':', '-') + '-')), 'results.json')
  const build = revision()
  const records: RecordOfPlay[] = []
  console.error(`${count} trial${count === 1 ? '' : 's'} · ${file}`)
  function save() {
    writeFileSync(file + '.tmp', JSON.stringify({ schema: 1, plan, records }, null, 2), { mode: 0o600 })
    renameSync(file + '.tmp', file)
  }

  async function attempt(options: TrialOptions, strategy: string, player: Player | null) {
    const trial = new Trial(options)
    const { setup } = trial
    const label = player ? player.model + '/' + player.effort : 'script'
    const record: RecordOfPlay = { build, player: label, strategy, setup, checkpoint, turns: [], result: trial.summary() }
    records.push(record)
    console.error(`[${records.length}/${count}] ${label} · ${setup.seed} · ${strategy}`)

    function progress(turn: TurnLog) {
      console.error(`  ${turn.reef} W${turn.wave} · ${turn.intent} ${turn.errors.join(' ')}`)
      record.result = trial.summary()
      save()
    }

    try {
      if (player) {
        save()
        await withCodex(player, async (decide, rate) => {
          await playModel(trial, decide, limit, strategy, record.turns, progress, checkpoint)
          if (values.rate) {
            record.rating = await rate(trial.summary())
            const { variety, replay, nextPlan } = record.rating
            console.error(`  Variety ${variety}/10 · Replay ${replay}/10 · ${nextPlan}`)
          }
        })
      } else {
        guard(trial, strategy === 'north')
      }
    } catch (cause) {
      record.error = message(cause)
      console.error(record.error)
      process.exitCode = 1
    }
    record.result = trial.summary()
    save()
    if (record.error && !record.turns.length) {
      throw new Error('Stopped before the first decision. Check configuration before retrying.')
    }
  }

  for (const setup of setups) {
    for (let repeat = 0; repeat < repeats; repeat++) {
      for (const strategy of strategies) {
        for (const player of live ? players : [null]) {
          await attempt(setup, strategy, player)
        }
      }
    }
  }
  display(records, !!values.json)
}

function display(records: RecordOfPlay[], json: boolean) {
  const tables = report(records)
  if (json) {
    console.log(JSON.stringify(tables))
  } else {
    console.table(tables.summaries)
    console.table(tables.waves)
  }
}

main().catch(error => {
  console.error(message(error))
  process.exitCode = 1
})
