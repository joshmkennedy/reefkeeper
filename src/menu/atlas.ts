import { waveCount } from '../game.ts'
import { levels, type Level, type Point } from '../layout.ts'

// Draw the actual navigation paths. The small silhouettes use the same projection
// as the survey, including shared sections where two currents meet.
function course(points: Point[]) {
  return points
    .filter((_, i) => i % 6 === 0 || i === points.length - 1)
    .map(({ x, z }, i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${z.toFixed(2)}`)
    .join('')
}

const lotus = '<path d="M0 2q-3-1-3.5-4Q-1-2 0 2Q1-2 3.5-2 3 1 0 2ZM0 1q-3-2 0-5 3 3 0 5Z" fill="#ffd685" stroke="#fc924a" stroke-width=".24"/>'

export function chart(map: Level, miniature = false) {
  const { bounds, seed, entries, lanes } = map
  const w = bounds.x + 2
  const h = bounds.z + 2
  const path = lanes.map(course).join(' ')
  const routes = `<path d="${path}" stroke="currentColor" stroke-width="${miniature ? 2.2 : 0.48}" />`
  const gates = entries.map((p) => `<g transform="translate(${p.x} ${p.z})"><circle r="2.1" fill="none" stroke="#86eeff" stroke-width=".2"/><circle r="1.28"/></g>`).join('')
  const svg = `<svg aria-hidden="true" viewBox="${-w} ${-h} ${2 * w} ${2 * h}" fill="none" stroke-linecap="round" stroke-linejoin="round">`
  if (miniature) {
    return `${svg}${routes}<circle cx="${seed.x}" cy="${seed.z}" r="3.5" fill="#ffad63"/></svg>`
  }

  // The seabed is an overhead render of this level with a two-unit margin.
  // Routes and destinations stay tied to the live simulation data.
  return `${svg}
    <image href="/charts/${map.id}.webp" x="${-w}" y="${-h}" width="${2*w}" height="${2*h}" preserveAspectRatio="none"/>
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

export function levelPicker() {
  return `<h2>Choose level</h2>
    <div class="atlas">
      <div class="destinations" role="group" aria-label="Levels">
        ${levels
          .map(
            (map, i) => `
          <button data-menu="level" data-level="${map.id}" style="--reef:${map.accent}" aria-label="${map.name}">
            <span>${String(i + 1).padStart(2, '0')}</span>
            ${chart(map, true)}
            <span>${map.name}<small>${map.entries.length} ${map.entries.length === 1 ? 'gate' : 'gates'} · ${map.routes.length} ${map.routes.length === 1 ? 'route' : 'routes'}</small></span>
          </button>`,
          )
          .join('')}
      </div>
      <div class="survey" aria-live="polite"></div>
    </div>`
}

export function selectLevel(panel: HTMLElement, map: Level) {
  for (const button of panel.querySelectorAll<HTMLButtonElement>('[data-level]')) {
    button.setAttribute('aria-pressed', String(button.dataset.level === map.id))
  }
  const survey = panel.querySelector<HTMLElement>('.survey')!
  survey.style.setProperty('--reef', map.accent)
  survey.style.setProperty('--ratio', String((map.bounds.x + 2) / (map.bounds.z + 2)))
  const gates = map.entries.length
  const routes = map.routes.length
  survey.innerHTML = `<div class="sea-chart">${chart(map)}</div>
    <div class="legend"><span>${gates} ${gates === 1 ? 'gate' : 'gates'}</span><span>${routes} ${routes === 1 ? 'route' : 'routes'}</span><span><svg viewBox="-4 -4 8 7" aria-hidden="true">${lotus}</svg>Seed</span></div>
    <h3>${map.name}<small>${waveCount} waves</small></h3>
    <p>${map.description}</p>
    <button class="primary" data-menu="launch">Play ${map.name}</button>`
}
