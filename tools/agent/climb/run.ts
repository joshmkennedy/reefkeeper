import { parseArgs } from 'node:util'
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads'
import { expeditionRoute, type ReefId } from '../../../src/expeditionTypes.ts'
import { openers } from '../../../src/species.ts'
import { keyedRandom } from '../../../src/random.ts'
import { revision } from '../../revision.ts'
import { check } from '../play.ts'
import { plans } from './plans.ts'
import { draft } from './draft.ts'
import { controls, isDraftControl, play, styles, type Options, type Run } from './play.ts'

export function interval(success: number, total: number) {
  if (!total) {
    return null
  }
  const p = success / total
  const z = 1.959964
  const center = p + z ** 2 / (2 * total)
  const half = z * Math.sqrt((p * (1 - p) + z ** 2 / (4 * total)) / total)
  const pct = (x: number) => Math.round(x * 1000) / 10
  return { success, total, pct: pct(p), ci: [pct((center - half) / (1 + z ** 2 / total)), pct((center + half) / (1 + z ** 2 / total))] }
}

export function summarize(rows: Run[]) {
  const wins = (a: Run[]) => interval(a.filter(r => r.won).length, a.length)
  const groups = (key: (r: Run) => string | number) => Object.fromEntries(
    [...new Set(rows.map(key))].map(k => [k, wins(rows.filter(r => key(r) === k))]))
  const route = Object.fromEntries(expeditionRoute.map((id, i) => {
    const a = rows.filter(r => r.arrivals.length > i)
    return [id, interval(a.filter(r => r.won || r.reef !== id).length, a.length)]
  }))
  return { overall: wins(rows), byOpener: groups(r => r.opener), route, byPlan: groups(r => r.plan),
    planted: groups(r => r.placed.length), forced: rows.filter(r => r.forced.length).length }
}

type Job = { plan: number, seed: number, options: Options }
function attempt(job: Job) {
  const plan = plans[job.plan - 1]
  const first = play(plan, job.seed, job.options)
  if (first.branch) {
    const alternative = play(plan, job.seed, { ...job.options, third: true })
    check(first.branch === alternative.branch, 'Mismatched purchase')
    return { ...first, alternative }
  }
  return first
}

export function jobs(count: number, group: string, options: Options) {
  const focused = options.style === 'focused'
  const list: Job[] = []
  for (let i = 0; i < count; i++) {
    for (const opener of openers) {
      const seed = Math.floor(keyedRandom('climb|' + group + '|' + opener + '|' + i)() * 2 ** 32)
      const choices = plans.filter(p => p.opener === opener && !!p.third === focused)
      const coverage = options.split ? (Math.floor(i / choices.length) % 2 === 1) !== !!options.swap : options.coverage
      list.push({ seed, plan: choices[i % choices.length].id, options: { ...options, coverage } })
    }
  }
  return list
}

async function main() {
  const { values: v } = parseArgs({ options: {
    count: { type: 'string', default: '8' }, group: { type: 'string', default: 'train' },
    opener: { type: 'string' }, jobs: { type: 'string', default: '1' }, out: { type: 'string' }, all: { type: 'boolean' },
    'route-sites': { type: 'boolean' }, 'support-first': { type: 'boolean' },
    split: { type: 'boolean' }, swap: { type: 'boolean' }, strength: { type: 'string' },
    coverage: { type: 'boolean' }, draft: { type: 'boolean' }, refresh: { type: 'boolean' }, style: { type: 'string', default: 'experiment' },
    hp: { type: 'string' }, control: { type: 'string' },
  } })
  const count = Number(v.count)
  const workers = Number(v.jobs)
  check(Number.isSafeInteger(count) && count > 0 && Number.isSafeInteger(workers) && workers > 0 && workers <= 8, 'Invalid count or workers')
  const style = styles.find(s => s === v.style)
  check(style, 'Unknown play style')
  const options: Options = { style, all: !!v.all, refresh: !!v.refresh, coverage: !!v.coverage }
  check(!(v.coverage && v.split), 'Use either --coverage or --split.')
  options.split = !!v.split
  if (v.control !== undefined) {
    const control = controls.find(c => c === v.control)
    const supported = style === 'experiment' || (style === 'adaptive' && isDraftControl(control))
    check(control && supported && !v.draft && !v['support-first'] && !v.hp && !v.strength,
      'Use one experimental combat control (adaptive supports draft controls only): ' + controls.join(', '))
    options.control = control
  }
  if (v['support-first']) {
    check(style === 'experiment' && !v.draft, 'Use --support-first with the experimental combat pilot.')
    options.supportFirst = true
  }
  if (v['route-sites']) {
    check(!v.coverage && !v.split && !v.draft, 'Use --route-sites on its own to hold spending fixed.')
    options.routeSites = true
  }
  if (v.swap) {
    check(v.split && !v.draft, 'Use --swap with --split on a combat survey.')
    options.swap = true
  }
  if (v.strength) {
    const multipliers = v.strength.split(',').map(Number)
    check(multipliers.length === 3 && multipliers.every(n => n >= 0.85 && n <= 1.15), 'Use Coral,Drum,Urchin damage factors within 15%.')
    const [coral, drum, urchin] = multipliers
    options.strength = { coral, drum, urchin }
  }
  if (v.hp) {
    const [reef, hp] = v.hp.split(':')
    check(expeditionRoute.includes(reef as ReefId) && +hp >= 0.9 && +hp <= 1.1, 'Use --hp reef:factor within 10%')
    options.tune = { reef: reef as ReefId, hp: +hp }
  }
  check(!v.opener || (!v.draft && openers.some(k => k === v.opener)), 'Choose one combat opener or omit --opener.')
  const build = revision()
  if (v.draft) {
    const results = plans.map(plan => {
      const draws = Array.from({ length: count }, (_, i) =>
        draft(plan, Math.floor(keyedRandom('draft|' + v.group + '|' + i)() * 2 ** 32), !!v.refresh, !!v.all))
      const measure = (fn: (r: typeof draws[number]) => boolean) => interval(draws.filter(fn).length, count)
      return { id: plan.id, formed: measure(r => r.formed), forced: measure(r => r.forced),
        choice: measure(r => r.choices > 0), complete: draws[0].available ? measure(r => r.complete) : null }
    })
    console.log(JSON.stringify({ build, settings: v, results }))
    return
  }
  const path = v.out
  check(path, 'Use --out path.jsonl for resumable combat runs')
  const hash = createHash('sha256')
  for (const file of ['run', 'play', 'plans', 'draft', 'coverage', '../pace', '../board', '../play']) {
    hash.update(readFileSync(new URL(file + '.ts', import.meta.url)))
  }
  const manifest = JSON.stringify({ build, pilot: hash.digest('hex'), group: v.group, count, options, opener: v.opener })
  if (!existsSync(path)) {
    writeFileSync(path, manifest + '\n', { flag: 'wx' })
  }
  const [header, ...lines] = readFileSync(path, 'utf8').trimEnd().split('\n')
  check(header === manifest, 'Build or policy changed. Use a new output path.')
  const rows = lines.map(line => JSON.parse(line) as Run)
  const work = jobs(count, v.group, options).filter(job => !v.opener || plans[job.plan - 1].opener === v.opener)
  const key = (j: { seed: number, plan: number }) => j.seed + '/' + j.plan
  const finished = new Set(rows.map(key))
  check(finished.size === rows.length && work.filter(j => finished.has(key(j))).length === rows.length, 'Duplicate or unrelated attempts')
  const pending = work.filter(j => !finished.has(key(j)))
  const pool = Array.from({ length: Math.min(workers, pending.length) }, () => new Worker(new URL(import.meta.url), { workerData: true }))
  try {
    await Promise.all(pool.map(worker => new Promise<void>((resolve, reject) => {
      worker.on('error', reject)
      worker.on('exit', code => {
        if (code !== 0) {
          reject(new Error('Worker exited ' + code))
        }
      })
      function next() {
        const job = pending.shift()
        if (job) {
          worker.postMessage(job)
        } else {
          resolve()
        }
      }
      worker.on('message', (row: Run) => {
        appendFileSync(path, JSON.stringify(row) + '\n')
        rows.push(row)
        if (rows.length % 12 === 0) {
          console.error(rows.length + '/' + work.length)
        }
        next()
      })
      next()
    })))
  } finally {
    await Promise.all(pool.map(w => w.terminate()))
  }
  check(rows.length === work.length, 'Incomplete simulation')
  console.log(JSON.stringify(summarize(rows)))
}

if (!isMainThread && workerData) {
  parentPort!.on('message', (j: Job) => parentPort!.postMessage(attempt(j)))
} else if (import.meta.main) {
  await main()
}
