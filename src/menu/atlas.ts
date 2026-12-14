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
  temple: { x: 136, y: 296, stop: null },
  kelp: { x: 302, y: 147, stop: { x: 217, y: 222, inlet: 'C185 296 183 222', outlet: 'S246 147' } },
  ember: { x: 492, y: 310, stop: { x: 397, y: 219, inlet: 'C369 147 350 219', outlet: 'S429 310' } },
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
  const { x, y, stop } = sites[expeditionRoute[i]]
  const approach = stop ? `${stop.inlet} ${stop.x} ${stop.y} ${stop.outlet}` : 'L'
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
  temple: 'M167 -80 C201 20 92 70 149 136 C176 169 142 199 189 251 C242 310 230 428 257 580',
  kelp: 'M463 -80 C520 14 447 102 409 136 C363 178 339 188 329 251 C312 341 256 428 303 580',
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

function shopMarker(x: number, y: number, open: boolean, reveal: boolean) {
  const position = `left:${x / 10}%;top:${y / 5}%`
  return `<button class="waypoint shop-stop ${reveal ? 'discovered' : ''}" style="${position}"
    ${open ? 'data-menu="shop" aria-label="Reef shop"' : 'disabled aria-label="Shop closed"'}>
    ${icon('shop')}${open ? '<strong>Reef shop</strong>' : ''}
  </button>`
}

export function reefMap(expedition: Expedition | null, arrival: boolean) {
  const current = expedition?.index ?? 0
  const reclaimed = current + (expedition?.evolution ? 1 : 0)
  const reveal = arrival && current > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches
  return `<div class="campaign">
    <div class="waters" role="group" aria-label="Reefs and shops">
      ${ink(current, reveal)}
      <svg class="passages" aria-hidden="true" viewBox="0 0 1000 500" preserveAspectRatio="none" fill="none" stroke-linecap="round">
        ${route.slice(0, current + 1).map((_, i) => passage(i, reveal && i === current)).join('')}
      </svg>
      ${route.map((map, i) => {
        const moving = reveal && i === current
        const { stop } = sites[expeditionRoute[i]]
        const shop = stop && i <= current ? shopMarker(stop.x, stop.y, i === current && !!expedition?.shop, moving) : ''
        return shop + marker(map, i, current, moving)
      }).join('')}
    </div>
    <h2>Reef Map</h2>
    <div class="tally">${icon('flower')}${reclaimed} / ${route.length} reclaimed</div>
    <div class="briefing" aria-live="polite"></div>
  </div>`
}

function shopDeparture(expedition: Expedition) {
  const { shells } = expedition.colony
  if (shells === undefined) {
    return 'Shop closes on entry.'
  }
  if (!shells) {
    return ''
  }
  if (expedition.index === route.length - 1) {
    // Don't send the player back for a leftover shell they can't spend.
    return expedition.shopHasOptions ? `Last shop · ${shells} unspent ${shells === 1 ? 'shell' : 'shells'}` : ''
  }
  return `${shells} ${shells === 1 ? 'shell carries' : 'shells carry'} over to the next shop.`
}

export function selectStop(panel: HTMLElement, stop: Reef | 'shop', expedition: Expedition | null) {
  for (const button of panel.querySelectorAll<HTMLButtonElement>('.waypoint:enabled')) {
    const selected = stop === 'shop' ? button.dataset.menu === 'shop' : button.dataset.reef === stop.id
    button.setAttribute('aria-pressed', String(selected))
  }

  const briefing = panel.querySelector<HTMLElement>('.briefing')!
  if (stop === 'shop') {
    if (expedition?.shop) {
      const next = route[expedition.index]
      const { pearls, shells } = expedition.colony
      const wallet = shells === undefined ? `${pearls} pearls · Recruits, mutations &amp; repairs`
        : `${shells} ${shells === 1 ? 'shell' : 'shells'} to spend · ${pearls} pearls to plant`
      briefing.innerHTML = `<div class="course shop-emblem">${icon('shop')}</div>
        <div>
          <small>Before ${next.name}</small>
          <h3>Reef shop</h3>
          <p>${wallet}</p>
        </div>
        <button class="primary" data-menu="visit-shop">Visit shop</button>`
    }
    return
  }

  const map = stop
  const index = route.indexOf(map)
  const active = expedition?.index ?? 0
  const status = index > active ? 'Up next' : index < active || expedition?.evolution ? 'Reclaimed' : 'Current'
  const shopping = !!expedition?.shop && active > 0
  const leaving = shopping && index === active ? shopDeparture(expedition) : ''
  const launch = !expedition || shopping ? 'Defend reef' : expedition.evolution ? 'Evolve'
    : expedition.game.phase === 'reward' ? 'Choose blessing' : 'Resume wave ' + expedition.game.wave
  const waves = expeditionEncounters[expeditionRoute[index]].length
  const gates = map.entries.length
  const routes = map.routes.length
  briefing.innerHTML = `<div class="course" style="color:${map.accent}">${chart(index === active && expedition ? expedition.game.map : map)}</div>
    <div>
      <small>Reef ${String(index + 1).padStart(2, '0')} · ${status}</small>
      <h3>${map.name}</h3>
      <p>${gates} ${gates === 1 ? 'gate' : 'gates'} · ${routes} ${routes === 1 ? 'route' : 'routes'} · ${waves} waves</p>
      ${leaving ? `<p>${leaving}</p>` : ''}
    </div>
    <button class="primary" data-menu="${index === active ? 'launch' : 'current'}">${index === active ? launch : 'Current reef'}</button>`
}
