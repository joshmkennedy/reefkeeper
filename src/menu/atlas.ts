import current from './current.webp'
import { icon } from '../ui.ts'
import { waveCount } from '../game.ts'
import { campaign, level, levels, type Level, type Point } from '../layout.ts'

function course(points: Point[]) {
  return points
    .filter((_, i) => i % 6 === 0 || i === points.length - 1)
    .map(({ x, z }, i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${z.toFixed(2)}`)
    .join('')
}

const lotus =
  '<path d="M0 2q-3-1-3.5-4Q-1-2 0 2Q1-2 3.5-2 3 1 0 2ZM0 1q-3-2 0-5 3 3 0 5Z" fill="#ffd685" stroke="#fc924a" stroke-width=".24"/>'

export function chart(map: Level) {
  const { bounds, seed, entries, lanes } = map
  const w = bounds.x + 2
  const h = bounds.z + 2
  const path = lanes.map(course).join(' ')
  const routes = `<path d="${path}" stroke="currentColor" stroke-width="0.48" />`
  const gates = entries
    .map(
      (p) =>
        `<g transform="translate(${p.x} ${p.z})"><circle r="2.1" fill="none" stroke="#86eeff" stroke-width=".2"/><circle r="1.28"/></g>`,
    )
    .join('')
  const svg = `<svg aria-hidden="true" viewBox="${-w} ${-h} ${2 * w} ${2 * h}" fill="none" stroke-linecap="round" stroke-linejoin="round">`

  // The seabed is an overhead render of this level with a two-unit margin.
  // Routes and destinations stay tied to the live simulation data.
  return `${svg}
    <image href="/charts/${map.id}.webp" x="${-w}" y="${-h}" width="${2 * w}" height="${2 * h}" preserveAspectRatio="none"/>
    <path d="${path}" stroke="#021126" stroke-width="1.3" opacity=".72"/>
    <path d="${path}" stroke="currentColor" stroke-width="3.4" opacity=".1" />
    <path d="${path}" stroke="currentColor" stroke-width="1.6" opacity=".16" />
    ${routes}
    <path d="${path}" stroke="#fff6d6" stroke-width=".19" stroke-dasharray=".5 1.5" />
    <g fill="#7defff" stroke="#042630" stroke-width=".38">${gates}</g>
    <g transform="translate(${seed.x} ${seed.z})">
      <circle r="3.3" fill="#ff832d" opacity=".18"/>
      <circle r="2" stroke="#ff9e55" stroke-width=".32"/>
      ${lotus}
    </g>
  </svg>`
}

// Marker coordinates and curved approaches on the 1000 × 500 painting.
const sites = {
  temple: { x: 136, y: 340, approach: '' },
  kelp: { x: 302, y: 180, approach: 'C235 338 170 180' },
  ember: { x: 492, y: 365, approach: 'C447 152 344 350' },
  mirror: { x: 676, y: 170, approach: 'C612 326 509 175' },
  crown: { x: 863, y: 350, approach: 'C838 150 705 330' },
}

const lock =
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v4"/></svg>'
const check =
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"><path d="m4 12 5 5L21 5"/></svg>'

function passage(map: Level, i: number, reveal?: Level) {
  if (!i || !campaign.unlocked(map)) {
    return ''
  }

  const from = sites[levels[i - 1].id]
  const { x, y, approach } = sites[map.id]
  const d = `M${from.x} ${from.y} ${approach} ${x} ${y}`
  return `<g class="${map === reveal ? 'tracing' : ''}">
    <mask id="route-${i}"><path d="${d}" stroke="white" stroke-width="10" pathLength="1"/></mask>
    <g mask="url(#route-${i})" stroke-dasharray=".5 8">
      <path d="${d}" stroke="#231512" stroke-width="5.5"/>
      <path d="${d}" stroke="#ffe39a" stroke-width="3.4"/>
    </g>
  </g>`
}

// A single edge follows the channel between the last open reef and the
// first locked one. Matching Bézier controls let it recede on victory.
const inkEdge = {
  temple: 'M167 -80 C201 20 92 70 149 136 C195 185 277 165 279 251 C292 341 230 428 257 580',
  kelp: 'M463 -80 C520 14 447 102 409 136 C363 178 308 188 299 251 C312 341 256 428 303 580',
  ember: 'M508 -80 C569 14 463 102 496 136 C535 192 645 171 656 251 C672 341 615 428 630 580',
  mirror: 'M842 -80 C921 43 833 98 786 136 C755 173 690 181 683 251 C692 341 647 428 689 580',
  crown: 'M1130 -80 C1150 30 1110 100 1123 136 C1100 181 1120 209 1110 251 C1140 321 1100 409 1130 580',
}

function ink(reveal?: Level) {
  const last = campaign.current
  const previous = reveal && levels[levels.indexOf(reveal) - 1]
  const moving = previous && !matchMedia('(prefers-reduced-motion: reduce)').matches
  const clearing = last === levels.at(-1)
  if (clearing && !moving) {
    return ''
  }

  const edge = (map: Level) => inkEdge[map.id] + ' H1250 V-80 Z'
  const from = edge(moving ? previous : last)
  const animate = moving
    ? `<animate attributeName="d" from="${from}" to="${edge(last)}"
         begin=".2s" dur="1.65s" calcMode="spline" keySplines=".36 0 .24 1" fill="freeze"/>`
    : ''

  return `<svg class="ink${clearing ? ' clearing' : ''}" aria-hidden="true" viewBox="0 0 1000 500" preserveAspectRatio="none">
    <defs>
      <filter id="ink-feather" filterUnits="userSpaceOnUse" x="0" y="0" width="1000" height="500">
        <feGaussianBlur stdDeviation="23"/>
      </filter>
      <mask id="ink-cover" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="500">
        <path d="${from}" fill="white" filter="url(#ink-feather)">${animate}</path>
      </mask>
    </defs>
    <g mask="url(#ink-cover)">
      <image href="${current}" width="1000" height="500" preserveAspectRatio="none"/>
      <image href="${current}" width="1000" height="500" preserveAspectRatio="none"/>
    </g>
  </svg>`
}

function marker(map: Level, i: number, reveal?: Level) {
  const { x, y } = sites[map.id]
  const position = `left:${x / 10}%;top:${y / 5}%`
  if (!campaign.unlocked(map)) {
    return `<button class="waypoint" style="${position}" disabled aria-label="Reef ${i + 1} locked">
      ${lock}</button>`
  }

  const defended = i < campaign.defended
  return `<button class="waypoint ${map === reveal ? 'discovered' : ''}" style="${position}"
    data-menu="level" data-level="${map.id}" aria-label="${map.name}, ${defended ? 'defended' : 'unlocked'}">
    ${defended ? check : icon('flower')}
    <strong>${map.name}</strong>
  </button>`
}

export function reefMap(reveal?: Level) {
  return `<div class="campaign">
    <div class="waters" role="group" aria-label="Reefs">
      ${ink(reveal)}
      <svg class="passages" aria-hidden="true" viewBox="0 0 1000 500" preserveAspectRatio="none" fill="none" stroke-linecap="round">
        ${levels.map((map, i) => passage(map, i, reveal)).join('')}
      </svg>
      ${levels.map((map, i) => marker(map, i, reveal)).join('')}
    </div>
    <h2>Reef Map</h2>
    <div class="tally">${icon('flower')}${campaign.defended} / ${levels.length} defended</div>
    <div class="briefing" aria-live="polite"></div>
  </div>`
}

export function selectLevel(panel: HTMLElement, map: Level, resumeWave?: number) {
  for (const button of panel.querySelectorAll<HTMLButtonElement>('[data-level]')) {
    button.setAttribute('aria-pressed', String(button.dataset.level === map.id))
  }

  const index = levels.indexOf(map)
  const resume = map === level && resumeWave !== undefined
  const defended = index < campaign.defended
  const gates = map.entries.length
  const routes = map.routes.length
  const briefing = panel.querySelector<HTMLElement>('.briefing')!
  briefing.innerHTML = `<div class="course" style="color:${map.accent}">${chart(map)}</div>
    <div>
      <small>Reef ${String(index + 1).padStart(2, '0')} · ${defended ? 'Defended' : 'Unlocked'}</small>
      <h3>${map.name}</h3>
      <p>${gates} ${gates === 1 ? 'gate' : 'gates'} · ${routes} ${routes === 1 ? 'route' : 'routes'} · ${waveCount} waves</p>
    </div>
    <button class="primary" data-menu="launch">${resume ? 'Resume wave ' + resumeWave : defended ? 'Replay reef' : 'Defend reef'}</button>`
}
