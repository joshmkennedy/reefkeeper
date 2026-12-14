import current from './current.webp'
import { icon } from '../ui.ts'
import { expeditionEncounters } from '../encounters.ts'
import { chartImage, reefMaps, type Reef, type Point } from '../layout.ts'
import type { Expedition } from '../expedition.ts'
import { expeditionRoute } from '../expeditionTypes.ts'

export const route = expeditionRoute.map((id) => reefMaps.find((map) => map.id === id)!)

function course(points: Point[]) {
  return points
    .filter((_, i) => i % 6 === 0 || i === points.length - 1)
    .map(({ x, z }, i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${z.toFixed(2)}`)
    .join('')
}

const lotus =
  '<path d="M0 2q-3-1-3.5-4Q-1-2 0 2Q1-2 3.5-2 3 1 0 2ZM0 1q-3-2 0-5 3 3 0 5Z" fill="#ffd685" stroke="#fc924a" stroke-width=".24"/>'

export function chart(map: Reef) {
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

  // The seabed is an overhead render of this reef with a two-unit margin.
  // Routes and destinations stay tied to the live simulation data.
  return `${svg}
    <image href="${chartImage(map)}" x="${-w}" y="${-h}" width="${2 * w}" height="${2 * h}" preserveAspectRatio="none"/>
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

// The first three reefs occupy the left 610 units of the 1000 × 500 painting.
const sites = {
  temple: { x: 136, y: 296, approach: '' },
  kelp: { x: 302, y: 147, approach: 'C235 294 170 147' },
  ember: { x: 492, y: 310, approach: 'C447 119 344 295' },
}

const lock =
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v4"/></svg>'
const check =
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"><path d="m4 12 5 5L21 5"/></svg>'

function passage(i: number, reveal: boolean) {
  if (!i) {
    return ''
  }

  const from = sites[expeditionRoute[i - 1]]
  const { x, y, approach } = sites[expeditionRoute[i]]
  const d = `M${from.x} ${from.y} ${approach} ${x} ${y}`
  return `<g class="${reveal ? 'tracing' : ''}">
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
  ember: 'M730 -80 C750 30 710 100 723 136 C700 181 720 209 710 251 C740 321 700 409 730 580',
}

function ink(last: number, moving: boolean) {
  const clearing = last === route.length - 1
  if (clearing && !moving) {
    return ''
  }

  const edge = (index: number) => inkEdge[expeditionRoute[index]] + ' H1250 V-80 Z'
  const from = edge(moving ? last - 1 : last)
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

function marker(map: Reef, i: number, reclaimed: number, reveal: boolean) {
  const { x, y } = sites[expeditionRoute[i]]
  const position = `left:${x / 10}%;top:${y / 5}%`
  if (i > reclaimed) {
    return `<button class="waypoint" style="${position}" disabled aria-label="Reef ${i + 1} locked">
      ${lock}</button>`
  }

  return `<button class="waypoint ${reveal ? 'discovered' : ''}" style="${position}"
    data-menu="reef" data-reef="${map.id}" aria-label="${map.name}, ${i < reclaimed ? 'reclaimed' : 'unlocked'}">
    ${i < reclaimed ? check : icon('flower')}
    <strong>${map.name}</strong>
  </button>`
}

export function reefMap(expedition: Expedition | null) {
  const reclaimed = (expedition?.index ?? 0) + (expedition?.evolution ? 1 : 0)
  const reveal = !!expedition?.evolution && !matchMedia('(prefers-reduced-motion: reduce)').matches
  return `<div class="campaign">
    <div class="waters" role="group" aria-label="Reefs">
      ${ink(reclaimed, reveal)}
      <svg class="passages" aria-hidden="true" viewBox="0 0 1000 500" preserveAspectRatio="none" fill="none" stroke-linecap="round">
        ${route.slice(0, reclaimed + 1).map((_, i) => passage(i, reveal && i === reclaimed)).join('')}
      </svg>
      ${route.map((map, i) => marker(map, i, reclaimed, reveal && i === reclaimed)).join('')}
    </div>
    <h2>Reef Map</h2>
    <div class="tally">${icon('flower')}${reclaimed} / ${route.length} reclaimed</div>
    <div class="briefing" aria-live="polite"></div>
  </div>`
}

export function selectReef(panel: HTMLElement, map: Reef, expedition: Expedition | null) {
  for (const button of panel.querySelectorAll<HTMLButtonElement>('[data-reef]')) {
    button.setAttribute('aria-pressed', String(button.dataset.reef === map.id))
  }

  const index = route.indexOf(map)
  const active = expedition?.index ?? 0
  const status = index > active ? 'Up next' : index < active || expedition?.evolution ? 'Reclaimed' : 'Current'
  const launch = !expedition ? 'Defend reef' : expedition.evolution ? 'Evolve' : 'Resume wave ' + expedition.game.wave
  const waves = expeditionEncounters[expeditionRoute[index]].length
  const gates = map.entries.length
  const routes = map.routes.length
  const briefing = panel.querySelector<HTMLElement>('.briefing')!
  briefing.innerHTML = `<div class="course" style="color:${map.accent}">${chart(index === active && expedition ? expedition.game.map : map)}</div>
    <div>
      <small>Reef ${String(index + 1).padStart(2, '0')} · ${status}</small>
      <h3>${map.name}</h3>
      <p>${gates} ${gates === 1 ? 'gate' : 'gates'} · ${routes} ${routes === 1 ? 'route' : 'routes'} · ${waves} waves</p>
    </div>
    <button class="primary" data-menu="${index === active ? 'launch' : 'current'}">${index === active ? launch : 'Current reef'}</button>`
}
