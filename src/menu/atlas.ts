import { levels, type Level, type Point } from '../layout.ts'

// Draw the actual navigation paths. The small silhouettes use the same projection
// as the survey, including shared sections where two currents meet.
function course(points: Point[]) {
  return points
    .filter((_, i) => i % 6 === 0 || i === points.length - 1)
    .map(({ x, z }, i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${z.toFixed(2)}`)
    .join('')
}

function chart(map: Level, miniature = false) {
  const { bounds, seed, entries, lanes } = map
  const w = bounds.x + 2
  const h = bounds.z + 2
  const path = lanes.map(course).join(' ')
  const routes = `<path d="${path}" stroke="currentColor" stroke-width="${miniature ? 2.2 : 0.48}" />`
  const gates = entries.map((p) => `<circle cx="${p.x}" cy="${p.z}" r="1.28" />`).join('')
  const svg = `<svg aria-hidden="true" viewBox="${-w} ${-h} ${2 * w} ${2 * h}" fill="none" stroke-linecap="round" stroke-linejoin="round">`
  if (miniature) {
    return `${svg}${routes}<circle cx="${seed.x}" cy="${seed.z}" r="3.5" fill="#ffad63"/></svg>`
  }

  // A few contour lines follow each ledge, so open building space is legible.
  const contours = map.reefs
    .map(({ x, z, radius }, i) => {
      const edge = Array.from({ length: 32 }, (_, j) => {
        const a = (j * Math.PI) / 16
        const r = radius * (1 + 0.12 * Math.cos(3 * a + i) + 0.08 * Math.sin(a * 5 + i))
        return `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`
      }).join(' ')
      return `<g transform="translate(${x} ${z})"><polygon points="${edge}" transform="scale(1.42)" opacity=".21"/><polygon points="${edge}" fill="currentColor" fill-opacity=".12" opacity=".6"/></g>`
    })
    .join('')
  return `${svg}
    <g stroke="currentColor" stroke-width=".12">${contours}</g>
    <path d="${path}" stroke="currentColor" stroke-width="3.4" opacity=".1" />
    <path d="${path}" stroke="currentColor" stroke-width="1.6" opacity=".16" />
    ${routes}
    <g fill="#7defff" stroke="#042630" stroke-width=".38">${gates}</g>
    <g transform="translate(${seed.x} ${seed.z})">
      <circle r="3.3" fill="#ff832d" opacity=".18"/>
      <circle r="2" stroke="#ff9e55" stroke-width=".32"/>
      <circle r="1.1" fill="#ffba68"/>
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
            <span>${map.name}</span>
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
  const gates = map.entries.length
  const routes = map.routes.length
  survey.innerHTML = `<div class="sea-chart">${chart(map)}</div>
    <div class="legend"><span>${gates} ${gates === 1 ? 'gate' : 'gates'}</span><span>${routes} ${routes === 1 ? 'route' : 'routes'}</span><span>Seed</span></div>
    <h3>${map.name}</h3>
    <p>${map.description}</p>
    <button data-menu="launch">Play ${map.name}</button>`
}
