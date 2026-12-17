import { placementReport, recordedWaves, summarize, type Evidence } from './playtestReport.ts'
import { replayRoutes } from './historyReplay.ts'
import { createCombatReport } from './combatReport.ts'
import { species, isSpecies } from './species.ts'
import { mutationInfo, supportInfo } from './mutations.ts'
import { gifts } from './rewards.ts'
import './history.css'

function table(rows: Record<string, string | number>[]) {
  const table = document.createElement('table')
  if (!rows.length) {
    return table
  }
  const head = table.createTHead().insertRow()
  for (const key of Object.keys(rows[0])) head.insertCell().textContent = key
  const body = table.createTBody()
  for (const row of rows) {
    const tr = body.insertRow()
    for (const value of Object.values(row)) tr.insertCell().textContent = String(value)
  }
  return table
}

function describe(e: Evidence, labels?: string[]) {
  if (e.type === 'blessing' && e.choice && Object.hasOwn(gifts, e.choice)) {
    const name = gifts[e.choice as keyof typeof gifts].name
    return `${e.reef} W${e.wave}  Blessing · ${name}${e.result === 'stranded' ? ' · Stranded' : ''}`
  }
  if (e.type === 'software-error') {
    return [e.reef, 'W' + e.wave, e.t.toFixed(1) + 's', e.source, e.code, [e.bundle, e.line, e.col].join(':')].join('  ')
  }
  if (e.method) {
    const name = e.kind && isSpecies(e.kind) ? species[e.kind].name : ''
    const detail = [name, e.reason ?? e.code, e.recovered && 'capture lost'].filter(Boolean).join(' · ')
    return [e.reef, 'W' + e.wave, e.t.toFixed(1) + 's', e.method, e.type, detail].join('  ')
  }
  const word = (id: string) => isSpecies(id) ? species[id].name : mutationInfo(id)?.name ?? supportInfo(id)?.name ?? id
  const route = e.route === undefined ? '' : ' · ' + (labels?.[e.route] ?? 'Gate ' + (e.route + 1))
  const details = e.cards?.map(c => word(c.id)).join(' · ') ?? e.reason ?? e.result ??
    (e.ability && mutationInfo(e.ability)?.name) ??
    (e.choice && word(e.choice)) ?? e.enemy ?? (e.kind && word(e.kind)) ?? ''
  const balance = e.shells !== undefined && ['shop', 'buy', 'repair', 'refresh'].includes(e.type)
    ? ` · ${e.shells} ${e.shells === 1 ? 'shell' : 'shells'} left` : ''
  return [e.reef, 'W' + e.wave, e.t.toFixed(1) + 's', e.type, details].join('  ').trim() + route + balance
}

function initials(kind: keyof typeof species) {
  const name = species[kind]?.name ?? kind
  return name.split(' ').length === 1 ? name.slice(0, 2).toUpperCase() : name.split(' ').map(word => word[0]).join('')
}

function plot(canvas: HTMLCanvasElement, routes: [number, number][][], frame: Evidence) {
  const g = canvas.getContext('2d')!
  const paths = routes.flat()
  const xmax = Math.max(1, ...paths.map(([x]) => Math.abs(x))) + 4
  const ymax = Math.max(1, ...paths.map(([, z]) => Math.abs(z))) + 4
  const scale = Math.min(canvas.width / (2 * xmax), canvas.height / (2 * ymax))
  const left = (x: number) => canvas.width / 2 + x * scale
  const top = (z: number) => canvas.height / 2 + z * scale
  g.clearRect(0, 0, canvas.width, canvas.height)
  g.lineWidth = 9
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.strokeStyle = '#256472'
  for (const route of routes) {
    g.beginPath()
    for (const [x, z] of route) g.lineTo(left(x), top(z))
    g.stroke()
  }
  function dot(x: number, z: number, radius: number, color: string, label: string) {
    g.beginPath()
    g.arc(left(x), top(z), radius, 0, 2 * Math.PI)
    g.fillStyle = color
    g.fill()
    g.fillStyle = '#011829'
    g.textAlign = 'center'
    g.font = 'bold 14px sans-serif'
    g.fillText(label, left(x), top(z) + 5)
  }
  for (const t of frame.board ?? []) dot(t.x, t.z, 15, '#8bf6db', initials(t.kind))
  for (const [, kind, x, z] of frame.swimmers ?? []) dot(x, z, 10, '#ffad66', kind[0].toUpperCase())
  const seed = paths.at(-1)
  if (seed) dot(seed[0], seed[1], 13, '#fff5cf', '✦')
}

export async function showHistory() {
  document.title = 'Reefkeeper · Playtests'
  document.body.className = 'logbook'
  document.body.innerHTML = `<main>
    <section class="log-head"><a href="./">← Reefkeeper</a><span>Local playtests</span>
      <select aria-label="Source"><option value="campaign">Expeditions</option><option value="practice">Practice</option><option value="check">Automated checks</option></select>
      <select aria-label="Build"><option value="">All builds</option></select>
      <button>Export JSON</button></section>
    <h1>Play history</h1>
    <p id="summary">Reading local records…</p>
    <section id="replay" hidden>
      <div><select aria-label="Run"></select><canvas width="1050" height="560" aria-label="Recorded turret and swimmer positions"></canvas>
        <div class="transport"><button>Play</button><input type="range" min="0" value="0" aria-label="Position in replay">
          <button hidden aria-haspopup="dialog">Turret report</button>
        </div>
        <output></output><p id="legend"></p></div>
      <div><h2>Decisions & events</h2><div id="timeline"></div></div>
    </section>
    <section id="results"></section>
    <p>Stored on this computer. Press F on the reef to mark a frustrating moment. Replays sample the board twice per simulation second. Time between waves is condensed.</p>
    </main>`
  const [source, build, run] = document.querySelectorAll('select')
  const [download, play, review] = document.querySelectorAll<HTMLButtonElement>('main button')
  const report = createCombatReport({}, true)
  const results = document.querySelector('#results')!
  const summary = document.querySelector('#summary')!
  const replay = document.querySelector<HTMLElement>('#replay')!
  const timeline = document.querySelector('#timeline')!
  const slider = document.querySelector('input')!
  const canvas = document.querySelector('canvas')!
  async function read(params: URLSearchParams): Promise<Evidence[]> {
    const response = await fetch('/__playtests?' + params, { headers: { 'X-Reefkeeper': '1' } })
    if (!response.ok) throw Error('History unavailable')
    return response.json()
  }

  let all: Evidence[]
  try {
    all = await read(new URLSearchParams('overview'))
  } catch {
    summary.textContent = 'Local history is available through the Reefkeeper development or preview server.'
    return
  }
  for (const id of new Set(all.map(e => e.build))) build.add(new Option(id, id))
  const filter = new URLSearchParams(location.search).get('build')
  if (filter && all.some(e => e.build === filter)) build.value = filter
  const requested = new URLSearchParams(location.search).get('history')
  if (requested === 'check' || requested === 'practice') source.value = requested
  let selection: Evidence[] = []
  let timer = 0
  function stop() {
    window.clearInterval(timer)
    timer = 0
    play.textContent = 'Play'
  }

  let requestedRun = new URLSearchParams(location.search).get('run')
  let request = 0
  async function showRun() {
    stop()
    review.hidden = true
    review.onclick = null
    timeline.replaceChildren()
    const current = ++request
    replay.hidden = !run.value
    if (!run.value) {
      return
    }
    const url = new URL(location.href)
    url.searchParams.set('history', source.value)
    url.searchParams.set('run', run.value)
    if (build.value) url.searchParams.set('build', build.value)
    else url.searchParams.delete('build')
    history.replaceState(null, '', url)
    let log: Evidence[]
    try {
      log = await read(new URLSearchParams({ mode: source.value, run: run.value, build: build.value }))
    } catch {
      summary.textContent = 'Could not load that recording. Refresh to retry.'
      return
    }
    if (current !== request) {
      return
    }
    stop()
    const frames = log.filter(e => e.board)
    replay.hidden = !frames.length
    if (replay.hidden) {
      return
    }
    const waves = recordedWaves(log)
    const charts = replayRoutes(log)
    if (waves.length) {
      review.hidden = false
      review.onclick = () => {
        stop()
        void report.review(waves, log[0].seed)
      }
    }

    slider.max = String(frames.length - 1)
    slider.value = '0'
    function seek(index: number) {
      slider.value = String(index)
      const frame = frames[index]
      const chart = charts.get(frame.reef)
      plot(canvas, chart?.paths ?? [], frame)
      document.querySelector('output')!.textContent = describe(frame, chart?.labels) + ' · ' + frame.health + ' HP · ' + frame.pearls + ' pearls'
      document.querySelector('#legend')!.textContent = frame.board!.map(t => initials(t.kind) +
        ' ' + (species[t.kind]?.name ?? t.kind) + ' ' + t.level + ' · ' + t.target).join('   /   ')
      if (index >= frames.length - 1) stop()
    }
    const triggered = new Set<string>()
    let frameIndex = 0
    for (const e of log) {
      if (e.board) frameIndex++
      if (['frame','fire','kill','dose','mark','hit','spawn','control'].includes(e.type)) continue
      if (e.type === 'trigger') {
        const key = [e.reef, e.wave, e.ability].join('/')
        if (triggered.has(key)) continue
        triggered.add(key)
      }
      const button = document.createElement('button')
      const description = describe(e, charts.get(e.reef)?.labels)
      button.textContent = description
      button.dataset.event = e.type
      if (e.result === 'seed' || e.result === 'stranded') {
        button.dataset.event = 'loss'
      }
      const index = Math.max(0, frameIndex - 1)
      button.onclick = () => {
        stop()
        seek(index)
        if (!e.board) document.querySelector('output')!.textContent = description + ' · last recorded position'
      }
      timeline.append(button)
    }
    slider.oninput = () => { stop(); seek(slider.valueAsNumber) }
    play.onclick = () => {
      if (timer) {
        stop()
        return
      }
      if (slider.value === slider.max) seek(0)
      play.textContent = 'Pause'
      timer = window.setInterval(() => seek(Math.min(frames.length - 1, slider.valueAsNumber + 1)), 400)
    }
    seek(0)
  }

  function refresh() {
    selection = all.filter(e => e.mode === source.value && (!build.value || e.build === build.value))
    const report = summarize(selection)
    summary.textContent = report.runs ? [report.runs + (report.runs === 1 ? ' run' : ' runs'),
      report.wins + (report.wins === 1 ? ' victory' : ' victories'),
      'Flags ' + selection.filter(e => e.type === 'flag').length].join(' · ') : 'No runs recorded for this selection yet.'
    run.replaceChildren()
    const latest = new Map(selection.map(e => [e.run, e]))
    for (const event of [...latest.values()].sort((a, b) => b.at - a.at)) {
      run.add(new Option(new Date(event.at).toLocaleString() + ' · ' + event.reef + ' · Seed ' + event.seed, event.run))
    }
    if (requestedRun && latest.has(requestedRun)) run.value = requestedRun
    requestedRun = null
    results.replaceChildren()
    if (report.runs) {
      const heading = document.createElement('h2')
      heading.textContent = 'Wave outcomes'
      const tested = document.createElement('h2')
      tested.textContent = 'Species by run'
      const progression = document.createElement('h2')
      progression.textContent = 'Reef progress'
      const effects = document.createElement('h2')
      effects.textContent = 'Mutations by run and total activations'
      const { totals, reasons } = placementReport(selection)
      if (totals.length) {
        const placements = document.createElement('h2')
        placements.textContent = 'Turret placements by input'
        results.append(placements, table(totals))
        if (reasons.length) results.append(table(reasons))
      }
      results.append(progression, table(report.reefs), heading, table(report.waves), tested, table(report.arsenal), effects, table(report.effects))
    }
    void showRun()
  }
  download.onclick = async () => {
    const params = new URLSearchParams({ mode: source.value, build: build.value })
    let full: Evidence[]
    try {
      full = await read(params)
    } catch {
      summary.textContent = 'Could not export this history. Refresh to retry.'
      return
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(full)], { type: 'application/json' }))
    a.download = 'reefkeeper-' + source.value + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  source.onchange = build.onchange = refresh
  run.onchange = showRun
  refresh()
}
